// Core Facial Recognition Engine for Frame+ Galleries
// Architecture synthesized from Immich, PhotoPrism, LibrePhotos, Facet, and SmartGallery (see /facial.md)
// Features:
//  - Multi-scale detection: SSD MobileNetV1 + TinyFaceDetector (608px) + overlapping zoom tiles + IoU NMS
//  - Full 68-point facial landmark alignment (faceLandmark68Net)
//  - Raw calibrated dlib ResNet-34 128-d Euclidean embeddings (no metric distortion)
//  - Hybrid DBSCAN + Centroid Drift Guard + HARD Cannot-Link Constraint (same-photo mutual exclusion)
//  - Individual tight circular face avatars (prevents adjacent faces bleeding in couple/group shots)

export interface FaceCluster {
  id: string;
  name?: string;
  avatarDataUrl: string;
  centroid: number[];
  photoCount: number;
  sampleScore: number;
  hidden?: boolean;
}

export interface PhotoFaceRecord {
  photoKey: string;
  clusterIds: string[];
  faceCount: number;
  scannedAt: string;
}

export interface GalleryFaceIndex {
  version: number;
  collectionId: string;
  enabled: boolean;
  updatedAt: string;
  scannedPhotoCount: number;
  totalFaceCount: number;
  clusters: FaceCluster[];
  photos: Record<string, PhotoFaceRecord>;
}

export type FaceMatchMode = 'all' | 'any';

export interface FaceScanProgress {
  phase: 'loading_models' | 'scanning' | 'clustering' | 'saving' | 'done';
  current: number;
  total: number;
  detectedFaces: number;
  message: string;
}

export interface SelfieMatchResult {
  clusterId: string;
  distance: number;
  similarity: number; // 0..100
}

interface RawDetectedFace {
  photoKey: string;
  embedding: number[]; // Calibrated 128-d dlib ResNet-34 vector
  avatarDataUrl: string;
  confidence: number;
  avatarScore: number;
  boxSize: number;
}

interface DetectionCandidate {
  box: { x: number; y: number; width: number; height: number };
  score: number;
  descriptor: Float32Array | number[];
  frontality: number;
  sourcePriority: number; // Higher = better-scaled detection (zoomed tile or SSD)
  landmarkCenter?: { cx: number; eyeY: number; eyeSpan: number };
}

// ============================================================================
// 1. Lazy @vladmandic/face-api Model Loader (0 KB initial bundle impact)
// ============================================================================

type FaceApiModule = typeof import('@vladmandic/face-api');

let faceApiPromise: Promise<FaceApiModule> | null = null;
let modelsLoadedPromise: Promise<FaceApiModule> | null = null;

async function getFaceApi(): Promise<FaceApiModule> {
  if (!faceApiPromise) {
    faceApiPromise = import('@vladmandic/face-api');
  }
  return faceApiPromise;
}

export async function ensureFaceModelsLoaded(): Promise<FaceApiModule> {
  if (modelsLoadedPromise) return modelsLoadedPromise;

  modelsLoadedPromise = (async () => {
    const faceapi = await getFaceApi();
    const modelBaseCandidates = [
      '/api/face-models',
      'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model'
    ];

    let lastErr: any = null;
    for (const baseUrl of modelBaseCandidates) {
      try {
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(baseUrl),
          faceapi.nets.tinyFaceDetector.loadFromUri(baseUrl),
          faceapi.nets.faceLandmark68Net.loadFromUri(baseUrl),
          faceapi.nets.faceRecognitionNet.loadFromUri(baseUrl),
        ]);
        return faceapi;
      } catch (err) {
        lastErr = err;
        console.warn(`[FaceAI] Falha ao carregar modelos em ${baseUrl}, tentando fallback...`, err);
      }
    }
    modelsLoadedPromise = null;
    throw new Error(
      `Não foi possível carregar os modelos de reconhecimento facial: ${lastErr?.message || 'erro desconhecido'}`
    );
  })();

  return modelsLoadedPromise;
}

// ============================================================================
// 2. Vector Math & Photo Key Normalization
// ============================================================================

export function normalizePhotoKey(rawUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  // Normalize Google Drive IDs so low-res, proxy, and direct URLs map identically
  const driveMatch =
    clean.match(/^\/api\/drive-media\/([a-zA-Z0-9_-]{10,120})(?:\?|$)/) ||
    clean.match(/drive\.google\.com\/.*?[?&]id=([a-zA-Z0-9_-]{10,120})/) ||
    clean.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]{10,120})/) ||
    clean.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,120})/);
  if (driveMatch?.[1]) {
    return `gdrive:${driveMatch[1]}`;
  }
  // Strip volatile query tokens if same path on R2 or local uploads
  try {
    if (clean.startsWith('http://') || clean.startsWith('https://')) {
      const u = new URL(clean);
      return `${u.origin}${u.pathname}`;
    }
  } catch {}
  return clean.split('?')[0];
}

// Keep raw calibrated dlib ResNet-34 scale (rounded to 4 decimals for compact JSON).
// IMPORTANT: Do NOT L2-normalize raw dlib embeddings — dlib ResNet-34 is trained directly
// for Euclidean distance (~0.45-0.55 threshold) on un-normalized vectors; dividing by norm
// shrinks inter-person distances and causes distinct people to merge!
export function roundEmbedding(vec: ArrayLike<number>): number[] {
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    out[i] = Math.round(vec[i] * 10000) / 10000;
  }
  return out;
}

export function euclideanDistance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  const len = Math.min(a.length, b.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const d = a[i] - b[i];
    sum += d * d;
  }
  return Math.sqrt(sum);
}

export function computeCentroid(vectors: number[][]): number[] {
  if (vectors.length === 0) return [];
  const dim = vectors[0].length;
  const acc = new Float64Array(dim);
  for (const v of vectors) {
    for (let i = 0; i < dim; i++) acc[i] += v[i];
  }
  const out = new Array<number>(dim);
  for (let i = 0; i < dim; i++) {
    out[i] = Math.round((acc[i] / vectors.length) * 10000) / 10000;
  }
  return out;
}

// ============================================================================
// 3. CORS-Safe Image Loading, Multi-Scale Detection & Smart Avatar Cropping
// ============================================================================

function buildCorsSafeScanUrl(rawUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return clean;
  if (clean.startsWith('/api/drive-media/')) {
    return `/api/thumb-small?url=${encodeURIComponent(clean)}&w=1280`;
  }
  if (clean.startsWith('/')) return clean;
  // Route external, R2, and Google Drive URLs through same-origin /api/thumb-small (w=1280)
  return `/api/thumb-small?url=${encodeURIComponent(clean)}&w=1280`;
}

function loadHtmlImage(src: string, timeoutMs = 16000): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    let done = false;
    const timer = window.setTimeout(() => {
      if (!done) {
        done = true;
        reject(new Error('Timeout ao carregar imagem para análise facial'));
      }
    }, timeoutMs);
    img.onload = () => {
      if (!done) {
        done = true;
        window.clearTimeout(timer);
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          resolve(img);
        } else {
          reject(new Error('Imagem com dimensões inválidas'));
        }
      }
    };
    img.onerror = () => {
      if (!done) {
        done = true;
        window.clearTimeout(timer);
        reject(new Error('Falha ao carregar imagem'));
      }
    };
    img.src = src;
  });
}

function computeFrontalityBonus(landmarks: any): number {
  try {
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();
    const nose = landmarks.getNose();
    if (!leftEye?.length || !rightEye?.length || !nose?.length) return 0.85;

    const avgX = (pts: { x: number }[]) => pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const lx = avgX(leftEye);
    const rx = avgX(rightEye);
    const nx = nose[Math.floor(nose.length / 2)].x;
    const eyeSpan = Math.abs(rx - lx);
    if (eyeSpan < 4) return 0.7;

    const midX = (lx + rx) / 2;
    const yawRatio = Math.abs(nx - midX) / (eyeSpan * 0.5); // 0 = perfectly frontal
    return Math.max(0.62, 1 - yawRatio * 0.35);
  } catch {
    return 0.85;
  }
}

function extractLandmarkCenter(
  landmarks: any,
  offsetX = 0,
  offsetY = 0
): { cx: number; eyeY: number; eyeSpan: number } | undefined {
  try {
    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();
    const nose = landmarks.getNose();
    if (!leftEye?.length || !rightEye?.length || !nose?.length) return undefined;
    const avg = (pts: { x: number; y: number }[]) => ({
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length
    });
    const le = avg(leftEye);
    const re = avg(rightEye);
    const midNose = nose[Math.floor(nose.length / 2)];
    const eyeSpan = Math.hypot(re.x - le.x, re.y - le.y);
    if (eyeSpan < 4) return undefined;
    return {
      cx: (le.x + re.x + midNose.x) / 3 + offsetX,
      eyeY: (le.y + re.y) / 2 + offsetY,
      eyeSpan
    };
  } catch {
    return undefined;
  }
}

function extractSmartFaceAvatar(
  img: HTMLImageElement,
  box: { x: number; y: number; width: number; height: number },
  landmarkCenter?: { cx: number; eyeY: number; eyeSpan: number }
): string {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  // Studio-style individual portrait crop (matches Pic-Time circular portraits):
  // Centered on eyes + nose with eyes placed at ~43% from top, cleanly framing hair & chin
  const boxSide = Math.max(box.width, box.height);
  const paddedSide = landmarkCenter
    ? Math.max(boxSide * 1.38, landmarkCenter.eyeSpan * 3.1)
    : boxSide * 1.38;
  const cx = landmarkCenter ? landmarkCenter.cx : box.x + box.width * 0.5;
  const cy = landmarkCenter
    ? landmarkCenter.eyeY + paddedSide * 0.07
    : box.y + box.height * 0.45;

  const sx = Math.max(0, Math.min(naturalW - 1, cx - paddedSide / 2));
  const sy = Math.max(0, Math.min(naturalH - 1, cy - paddedSide / 2));
  const sw = Math.max(16, Math.min(naturalW - sx, paddedSide));
  const sh = Math.max(16, Math.min(naturalH - sy, paddedSide));

  const outSize = 144;
  const canvas = document.createElement('canvas');
  canvas.width = outSize;
  canvas.height = outSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Center-crop square from available region without distortion
  const cropSide = Math.min(sw, sh);
  const offsetX = sx + (sw - cropSide) / 2;
  const offsetY = sy + (sh - cropSide) / 2;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, offsetX, offsetY, cropSide, cropSide, 0, 0, outSize, outSize);

  try {
    const webp = canvas.toDataURL('image/webp', 0.84);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch {}
  try {
    return canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return '';
  }
}

function computeBoxIoU(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number }
): number {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const interW = Math.max(0, x2 - x1);
  const interH = Math.max(0, y2 - y1);
  const interArea = interW * interH;
  if (interArea <= 0) return 0;
  const areaA = a.width * a.height;
  const areaB = b.width * b.height;
  const unionArea = areaA + areaB - interArea;
  const iou = unionArea > 0 ? interArea / unionArea : 0;
  // Also catch nested boxes (e.g., tighter vs looser crop of same face)
  const minArea = Math.min(areaA, areaB);
  const containment = minArea > 0 ? interArea / minArea : 0;
  return Math.max(iou, containment * 0.85);
}

function deduplicateFaceCandidates(candidates: DetectionCandidate[]): DetectionCandidate[] {
  if (candidates.length <= 1) return candidates;
  // Prefer detections with higher confidence + higher scale priority (zoomed tile or SSD)
  const sorted = [...candidates].sort((a, b) => {
    const scoreA = a.score + a.sourcePriority * 0.08;
    const scoreB = b.score + b.sourcePriority * 0.08;
    return scoreB - scoreA;
  });

  const kept: DetectionCandidate[] = [];
  for (const cand of sorted) {
    const overlapsExisting = kept.some((k) => {
      if (computeBoxIoU(k.box, cand.box) >= 0.34) return true;
      // Also check if centers are extremely close relative to face width (duplicate box of same person)
      const cxA = k.box.x + k.box.width * 0.5;
      const cyA = k.box.y + k.box.height * 0.5;
      const cxB = cand.box.x + cand.box.width * 0.5;
      const cyB = cand.box.y + cand.box.height * 0.5;
      const dist = Math.hypot(cxA - cxB, cyA - cyB);
      const refSize = Math.min(Math.max(k.box.width, k.box.height), Math.max(cand.box.width, cand.box.height));
      return dist < refSize * 0.42;
    });
    if (!overlapsExisting) {
      kept.push(cand);
    }
  }
  return kept;
}

// Multi-scale detector: catches close-ups, couples, wide landscape shots & distant group faces
async function detectAllFacesMultiScale(
  faceapi: FaceApiModule,
  img: HTMLImageElement,
  tileCanvas: HTMLCanvasElement
): Promise<DetectionCandidate[]> {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  const imgMinDim = Math.min(naturalW, naturalH);
  const minFacePx = Math.max(16, imgMinDim * 0.014);

  const candidates: DetectionCandidate[] = [];

  // Pass 1: Full-frame SSD MobileNetV1 (fast, reliable for medium & close-up portraits)
  const ssdFull = await faceapi
    .detectAllFaces(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.30, maxResults: 40 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  for (const r of ssdFull) {
    const b = r.detection.box;
    if (Math.min(b.width, b.height) < minFacePx) continue;
    candidates.push({
      box: { x: b.x, y: b.y, width: b.width, height: b.height },
      score: r.detection.score,
      descriptor: r.descriptor,
      frontality: computeFrontalityBonus(r.landmarks),
      sourcePriority: 1,
      landmarkCenter: extractLandmarkCenter(r.landmarks)
    });
  }

  // Pass 2: Full-frame TinyFaceDetector at high resolution (608px) — detects smaller / angled faces
  try {
    const tinyFull = await faceapi
      .detectAllFaces(
        img,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: 0.28 })
      )
      .withFaceLandmarks()
      .withFaceDescriptors();

    for (const r of tinyFull) {
      const b = r.detection.box;
      if (Math.min(b.width, b.height) < minFacePx) continue;
      candidates.push({
        box: { x: b.x, y: b.y, width: b.width, height: b.height },
        score: r.detection.score,
        descriptor: r.descriptor,
        frontality: computeFrontalityBonus(r.landmarks),
        sourcePriority: 0.6,
        landmarkCenter: extractLandmarkCenter(r.landmarks)
      });
    }
  } catch {}

  const preliminary = deduplicateFaceCandidates(candidates);

  // Pass 3: Overlapping 2x Zoom Tile Scan for wide-angle editorial/wedding shots!
  // Triggered whenever <= 2 faces were found OR faces are relatively small (< 14% of image)
  const maxFaceSize = preliminary.reduce(
    (mx, c) => Math.max(mx, Math.max(c.box.width, c.box.height)),
    0
  );
  const needsZoomTiles =
    naturalW >= 420 &&
    naturalH >= 420 &&
    (preliminary.length <= 2 || maxFaceSize < imgMinDim * 0.16);

  if (needsZoomTiles) {
    // 5 overlapping crops covering 100% of frame at ~1.8x zoom (center + 4 quadrants)
    const tileW = Math.round(naturalW * 0.56);
    const tileH = Math.round(naturalH * 0.56);
    const rightX = Math.max(0, naturalW - tileW);
    const bottomY = Math.max(0, naturalH - tileH);
    const centerX = Math.round((naturalW - tileW) / 2);
    const centerY = Math.round((naturalH - tileH) / 2);

    const tileRects = [
      { x: centerX, y: centerY, w: tileW, h: tileH },
      { x: 0, y: 0, w: tileW, h: tileH },
      { x: rightX, y: 0, w: tileW, h: tileH },
      { x: 0, y: bottomY, w: tileW, h: tileH },
      { x: rightX, y: bottomY, w: tileW, h: tileH }
    ];

    const tileCtx = tileCanvas.getContext('2d');
    if (tileCtx) {
      const tileOpts = new faceapi.SsdMobilenetv1Options({
        minConfidence: 0.34,
        maxResults: 20
      });

      for (const rect of tileRects) {
        tileCanvas.width = rect.w;
        tileCanvas.height = rect.h;
        tileCtx.clearRect(0, 0, rect.w, rect.h);
        tileCtx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);

        try {
          const tileResults = await faceapi
            .detectAllFaces(tileCanvas, tileOpts)
            .withFaceLandmarks()
            .withFaceDescriptors();

          for (const r of tileResults) {
            const b = r.detection.box;
            if (Math.min(b.width, b.height) < minFacePx) continue;
            // Reject heavily clipped faces right on the inner border of a tile
            const clippedLeft = rect.x > 0 && b.x < 4;
            const clippedTop = rect.y > 0 && b.y < 4;
            const clippedRight = rect.x + rect.w < naturalW && b.x + b.width > rect.w - 4;
            const clippedBottom = rect.y + rect.h < naturalH && b.y + b.height > rect.h - 4;
            if (clippedLeft || clippedTop || clippedRight || clippedBottom) continue;

            candidates.push({
              box: {
                x: b.x + rect.x,
                y: b.y + rect.y,
                width: b.width,
                height: b.height
              },
              score: r.detection.score,
              descriptor: r.descriptor,
              frontality: computeFrontalityBonus(r.landmarks),
              // Zoomed tile descriptors have higher alignment accuracy for small faces!
              sourcePriority: 1.5,
              landmarkCenter: extractLandmarkCenter(r.landmarks, rect.x, rect.y)
            });
          }
        } catch {}
      }
    }
  }

  return deduplicateFaceCandidates(candidates);
}

// ============================================================================
// 4. Hybrid DBSCAN + Centroid Refinement + HARD Cannot-Link Constraint
//    (Immich / PhotoPrism / Facet / LibrePhotos synthesis)
// ============================================================================

const DBSCAN_EPS = 0.47;             // Strict core distance on raw calibrated dlib ResNet-34 128-d vectors
const DBSCAN_MIN_PTS = 2;            // Min detections to form a dense cluster
const MAX_CENTROID_DRIFT = 0.49;     // Anti-chaining guard (prevents snowball merging across angles)
const SINGLETON_ASSIGN_DIST = 0.49;  // Assign isolated detection to closest dense cluster
const MERGE_CENTROID_DIST = 0.43;    // Second-pass centroid consolidation (only when zero shared photos!)
const EXISTING_MATCH_DIST = 0.48;    // Incremental matching to existing clusters
const SELFIE_MATCH_DIST = 0.54;      // Selfie query matching threshold

function hasSharedPhotoKey(setA: Set<string>, setB: Set<string>): boolean {
  const [smaller, larger] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
  for (const key of smaller) {
    if (larger.has(key)) return true;
  }
  return false;
}

function clusterDetectionsHybrid(
  detections: RawDetectedFace[],
  existingIndex: GalleryFaceIndex | null,
  collectionId: string
): GalleryFaceIndex {
  const nowIso = new Date().toISOString();

  // Start from existing clusters if incremental update
  const clusters: FaceCluster[] = existingIndex?.clusters
    ? existingIndex.clusters.map((c) => ({ ...c, centroid: [...c.centroid] }))
    : [];
  const photosMap: Record<string, PhotoFaceRecord> = existingIndex?.photos
    ? { ...existingIndex.photos }
    : {};

  // Track cluster vector pools & photoKeys (for HARD Cannot-Link same-photo exclusion!)
  const clusterVectors = new Map<string, number[][]>();
  const clusterBestScore = new Map<string, number>();
  const clusterPhotoKeys = new Map<string, Set<string>>();

  for (const c of clusters) {
    clusterVectors.set(c.id, [c.centroid]);
    clusterBestScore.set(c.id, c.sampleScore || 0);
    clusterPhotoKeys.set(c.id, new Set<string>());
  }
  for (const [pk, rec] of Object.entries(photosMap)) {
    for (const cid of rec.clusterIds || []) {
      const s = clusterPhotoKeys.get(cid);
      if (s) s.add(pk);
    }
  }

  let nextPersonNum = clusters.reduce((max, c) => {
    const m = String(c.id).match(/person_(\d+)/);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0) + 1;

  const assignments = new Map<number, string>(); // detectionIndex -> clusterId
  const unassignedIndices: number[] = [];

  // Phase 1: Incremental match to existing clusters (respecting same-photo Cannot-Link!)
  // Process detections grouped by photo so two faces in the same photo never claim the same cluster
  if (clusters.length > 0) {
    const byPhoto = new Map<string, number[]>();
    for (let i = 0; i < detections.length; i++) {
      const pk = detections[i].photoKey;
      if (!byPhoto.has(pk)) byPhoto.set(pk, []);
      byPhoto.get(pk)!.push(i);
    }

    for (const [pk, detIdxs] of byPhoto.entries()) {
      // Greedy best-pair assignment within this photo (prevents 2 faces in 1 photo sharing a cluster)
      const usedClustersInPhoto = new Set<string>();
      const scoredPairs: { detIdx: number; clusterId: string; dist: number }[] = [];

      for (const detIdx of detIdxs) {
        const det = detections[detIdx];
        for (const c of clusters) {
          if (!c.centroid || c.centroid.length === 0) continue;
          if (clusterPhotoKeys.get(c.id)?.has(pk)) continue;
          const d = euclideanDistance(det.embedding, c.centroid);
          if (d <= EXISTING_MATCH_DIST) {
            scoredPairs.push({ detIdx, clusterId: c.id, dist: d });
          }
        }
      }

      scoredPairs.sort((a, b) => a.dist - b.dist);
      const matchedInPhoto = new Set<number>();

      for (const pair of scoredPairs) {
        if (matchedInPhoto.has(pair.detIdx) || usedClustersInPhoto.has(pair.clusterId)) continue;
        matchedInPhoto.add(pair.detIdx);
        usedClustersInPhoto.add(pair.clusterId);
        assignments.set(pair.detIdx, pair.clusterId);

        const det = detections[pair.detIdx];
        const target = clusters.find((c) => c.id === pair.clusterId)!;
        const vecs = clusterVectors.get(pair.clusterId) || [];
        vecs.push(det.embedding);
        clusterVectors.set(pair.clusterId, vecs);
        target.centroid = computeCentroid(vecs);
        clusterPhotoKeys.get(pair.clusterId)?.add(pk);

        if (det.avatarScore > (clusterBestScore.get(pair.clusterId) || 0) && det.avatarDataUrl) {
          target.avatarDataUrl = det.avatarDataUrl;
          target.sampleScore = det.avatarScore;
          clusterBestScore.set(pair.clusterId, det.avatarScore);
        }
      }

      for (const detIdx of detIdxs) {
        if (!matchedInPhoto.has(detIdx)) unassignedIndices.push(detIdx);
      }
    }
  } else {
    for (let i = 0; i < detections.length; i++) unassignedIndices.push(i);
  }

  // Phase 2: Constrained DBSCAN with Centroid Drift Guard + HARD Same-Photo Mutual Exclusion
  const n = unassignedIndices.length;
  const visited = new Uint8Array(n);
  const localClusterOf = new Int32Array(n).fill(-1);
  const newClusterMembers: number[][] = [];
  const newClusterPhotoSets: Set<string>[] = [];

  const regionQuery = (localIdx: number): number[] => {
    const srcDet = detections[unassignedIndices[localIdx]];
    const neighbors: number[] = [localIdx];
    for (let j = 0; j < n; j++) {
      if (j === localIdx) continue;
      const candDet = detections[unassignedIndices[j]];
      // HARD CANNOT-LINK: two faces from the same photo are NEVER neighbors!
      if (candDet.photoKey === srcDet.photoKey) continue;
      if (euclideanDistance(srcDet.embedding, candDet.embedding) <= DBSCAN_EPS) {
        neighbors.push(j);
      }
    }
    return neighbors;
  };

  // Seed clusters from highest-confidence frontal faces first for cleanest initial centroids
  const visitOrder = Array.from({ length: n }, (_, idx) => idx).sort(
    (a, b) =>
      detections[unassignedIndices[b]].avatarScore -
      detections[unassignedIndices[a]].avatarScore
  );

  for (const i of visitOrder) {
    if (visited[i]) continue;
    visited[i] = 1;
    const neighbors = regionQuery(i);
    if (neighbors.length < DBSCAN_MIN_PTS) continue;

    const cid = newClusterMembers.length;
    const firstGlobalIdx = unassignedIndices[i];
    const members: number[] = [firstGlobalIdx];
    const memberPhotoSet = new Set<string>([detections[firstGlobalIdx].photoKey]);
    localClusterOf[i] = cid;
    let runningCentroid = [...detections[firstGlobalIdx].embedding];

    // Sort initial neighbors closest-first so the centroid stabilizes on the true person
    const sortedNeighbors = neighbors
      .filter((nb) => nb !== i)
      .sort(
        (a, b) =>
          euclideanDistance(detections[unassignedIndices[a]].embedding, runningCentroid) -
          euclideanDistance(detections[unassignedIndices[b]].embedding, runningCentroid)
      );

    const queue = [...sortedNeighbors];
    const inQueue = new Set<number>([i, ...sortedNeighbors]);

    for (let q = 0; q < queue.length; q++) {
      const nb = queue[q];
      const nbGlobalIdx = unassignedIndices[nb];
      const nbDet = detections[nbGlobalIdx];

      if (!visited[nb]) {
        visited[nb] = 1;
        const nbNeighbors = regionQuery(nb);
        if (nbNeighbors.length >= DBSCAN_MIN_PTS) {
          for (const nn of nbNeighbors) {
            if (!inQueue.has(nn)) {
              inQueue.add(nn);
              queue.push(nn);
            }
          }
        }
      }

      if (localClusterOf[nb] === -1) {
        // HARD CANNOT-LINK: never add a second face from a photo already represented in this cluster!
        if (memberPhotoSet.has(nbDet.photoKey)) continue;

        // Anti-chaining check against running centroid
        if (euclideanDistance(nbDet.embedding, runningCentroid) <= MAX_CENTROID_DRIFT) {
          localClusterOf[nb] = cid;
          members.push(nbGlobalIdx);
          memberPhotoSet.add(nbDet.photoKey);
          runningCentroid = computeCentroid(members.map((idx) => detections[idx].embedding));
        }
      }
    }

    newClusterMembers.push(members);
    newClusterPhotoSets.push(memberPhotoSet);
  }

  // Build temporary objects for new dense clusters
  const newClustersTemp = newClusterMembers.map((memberIdxs, idx) => {
    const centroid = computeCentroid(memberIdxs.map((mIdx) => detections[mIdx].embedding));
    return {
      memberIdxs,
      photoKeys: newClusterPhotoSets[idx],
      centroid
    };
  });

  // Phase 3: Assign remaining detections to closest dense cluster (respecting Cannot-Link)
  // OR promote every distinct face into its own standalone person cluster!
  const remainingUnassigned: number[] = [];
  for (let i = 0; i < n; i++) {
    if (localClusterOf[i] === -1) remainingUnassigned.push(unassignedIndices[i]);
  }
  // Process best-quality faces first so standalone promotions pick crisp anchors
  remainingUnassigned.sort((a, b) => detections[b].avatarScore - detections[a].avatarScore);

  for (const globalIdx of remainingUnassigned) {
    const det = detections[globalIdx];

    let bestTempIdx = -1;
    let bestDist = SINGLETON_ASSIGN_DIST;
    for (let cIdx = 0; cIdx < newClustersTemp.length; cIdx++) {
      // HARD CANNOT-LINK: cannot join a cluster that already has another face in the same photo!
      if (newClustersTemp[cIdx].photoKeys.has(det.photoKey)) continue;
      const d = euclideanDistance(det.embedding, newClustersTemp[cIdx].centroid);
      if (d <= bestDist) {
        bestDist = d;
        bestTempIdx = cIdx;
      }
    }

    if (bestTempIdx >= 0) {
      newClustersTemp[bestTempIdx].memberIdxs.push(globalIdx);
      newClustersTemp[bestTempIdx].photoKeys.add(det.photoKey);
      newClustersTemp[bestTempIdx].centroid = computeCentroid(
        newClustersTemp[bestTempIdx].memberIdxs.map((idx) => detections[idx].embedding)
      );
    } else if (det.confidence >= 0.34 && det.boxSize >= 18 && det.avatarDataUrl) {
      // Distinct individual person (even in 1 photo or wide shot) gets their own selectable cluster!
      newClustersTemp.push({
        memberIdxs: [globalIdx],
        photoKeys: new Set<string>([det.photoKey]),
        centroid: [...det.embedding]
      });
    }
  }

  // Phase 4: Second-pass centroid consolidation (STRICTLY forbids merging clusters with any shared photo!)
  const mergedAlive = new Array<boolean>(newClustersTemp.length).fill(true);
  for (let i = 0; i < newClustersTemp.length; i++) {
    if (!mergedAlive[i]) continue;
    for (let j = i + 1; j < newClustersTemp.length; j++) {
      if (!mergedAlive[j]) continue;
      // HARD CANNOT-LINK: if two clusters appear together in even ONE photo, they are DIFFERENT people!
      if (hasSharedPhotoKey(newClustersTemp[i].photoKeys, newClustersTemp[j].photoKeys)) {
        continue;
      }
      if (
        euclideanDistance(newClustersTemp[i].centroid, newClustersTemp[j].centroid) <=
        MERGE_CENTROID_DIST
      ) {
        newClustersTemp[i].memberIdxs.push(...newClustersTemp[j].memberIdxs);
        for (const pk of newClustersTemp[j].photoKeys) {
          newClustersTemp[i].photoKeys.add(pk);
        }
        newClustersTemp[i].centroid = computeCentroid(
          newClustersTemp[i].memberIdxs.map((idx) => detections[idx].embedding)
        );
        mergedAlive[j] = false;
      }
    }
  }

  // Materialize new clusters
  for (let i = 0; i < newClustersTemp.length; i++) {
    if (!mergedAlive[i]) continue;
    const { memberIdxs, centroid } = newClustersTemp[i];
    if (memberIdxs.length === 0) continue;

    // Pick highest quality representative face avatar
    let bestDet = detections[memberIdxs[0]];
    for (const idx of memberIdxs) {
      if (detections[idx].avatarScore > bestDet.avatarScore && detections[idx].avatarDataUrl) {
        bestDet = detections[idx];
      }
    }
    if (!bestDet.avatarDataUrl) continue;

    const id = `person_${nextPersonNum++}`;
    clusters.push({
      id,
      avatarDataUrl: bestDet.avatarDataUrl,
      centroid,
      photoCount: 0,
      sampleScore: Math.round(bestDet.avatarScore * 1000) / 1000,
      hidden: false
    });
    for (const idx of memberIdxs) {
      assignments.set(idx, id);
    }
  }

  // Populate photo -> clusterIds mapping for all scanned photos in this batch
  const batchPhotoMap = new Map<string, { clusterIds: Set<string>; faceCount: number }>();
  for (let i = 0; i < detections.length; i++) {
    const det = detections[i];
    if (!batchPhotoMap.has(det.photoKey)) {
      batchPhotoMap.set(det.photoKey, { clusterIds: new Set(), faceCount: 0 });
    }
    const entry = batchPhotoMap.get(det.photoKey)!;
    entry.faceCount += 1;
    const cid = assignments.get(i);
    if (cid) entry.clusterIds.add(cid);
  }

  for (const [photoKey, entry] of batchPhotoMap.entries()) {
    photosMap[photoKey] = {
      photoKey,
      clusterIds: Array.from(entry.clusterIds),
      faceCount: entry.faceCount,
      scannedAt: nowIso
    };
  }

  return recalculateClusterStats({
    version: 2,
    collectionId,
    enabled: existingIndex ? existingIndex.enabled : true,
    updatedAt: nowIso,
    scannedPhotoCount: Object.keys(photosMap).length,
    totalFaceCount: Object.values(photosMap).reduce((sum, p) => sum + (p.faceCount || 0), 0),
    clusters,
    photos: photosMap
  });
}

export function recalculateClusterStats(index: GalleryFaceIndex): GalleryFaceIndex {
  const counts = new Map<string, number>();
  for (const rec of Object.values(index.photos || {})) {
    const uniq = new Set(rec.clusterIds || []);
    for (const cid of uniq) {
      counts.set(cid, (counts.get(cid) || 0) + 1);
    }
  }

  const nextClusters = (index.clusters || [])
    .map((c) => ({
      ...c,
      photoCount: counts.get(c.id) || 0
    }))
    .filter((c) => c.photoCount > 0)
    .sort((a, b) => {
      if (b.photoCount !== a.photoCount) return b.photoCount - a.photoCount;
      return (b.sampleScore || 0) - (a.sampleScore || 0);
    });

  return {
    ...index,
    clusters: nextClusters,
    scannedPhotoCount: Object.keys(index.photos || {}).length,
    totalFaceCount: Object.values(index.photos || {}).reduce((s, p) => s + (p.faceCount || 0), 0),
    updatedAt: new Date().toISOString()
  };
}

// ============================================================================
// 5. Gallery Scanner (Full or Incremental, Multi-Scale, Cancellable)
// ============================================================================

export async function scanCollectionFaces(options: {
  collectionId: string;
  mediaUrls: string[];
  mediaMetadata?: any[];
  existingIndex?: GalleryFaceIndex | null;
  forceFullRescan?: boolean;
  signal?: AbortSignal;
  onProgress?: (progress: FaceScanProgress) => void;
}): Promise<GalleryFaceIndex> {
  const {
    collectionId,
    mediaUrls,
    mediaMetadata,
    existingIndex = null,
    forceFullRescan = false,
    signal,
    onProgress
  } = options;

  onProgress?.({
    phase: 'loading_models',
    current: 0,
    total: mediaUrls.length,
    detectedFaces: 0,
    message: 'Carregando redes neurais de reconhecimento facial...'
  });

  const faceapi = await ensureFaceModelsLoaded();
  if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError');

  // Filter out videos cleanly
  const videoUrlSet = new Set<string>();
  if (Array.isArray(mediaMetadata)) {
    for (const m of mediaMetadata) {
      if (m?.url && (m.isVideo || m.type === 'video')) {
        videoUrlSet.add(m.url);
      }
    }
  }

  const photoItems = (mediaUrls || [])
    .filter((u) => {
      if (!u || videoUrlSet.has(u)) return false;
      const lower = u.toLowerCase().split('?')[0];
      if (/\.(mp4|mov|webm|m4v|mkv|avi)$/.test(lower)) return false;
      return true;
    })
    .map((url) => ({ url, photoKey: normalizePhotoKey(url) }))
    .filter((item) => Boolean(item.photoKey));

  // If upgrading from v1 index (which used L2-normalized vectors), force full re-cluster compatibility
  const isIncompatibleVersion = Boolean(existingIndex && (existingIndex.version || 1) < 2);
  const effectiveFullRescan = forceFullRescan || isIncompatibleVersion;
  const baseIndex = effectiveFullRescan ? null : existingIndex;
  const alreadyScannedKeys = new Set(Object.keys(baseIndex?.photos || {}));
  const toScan = effectiveFullRescan
    ? photoItems
    : photoItems.filter((item) => !alreadyScannedKeys.has(item.photoKey));

  const allDetections: RawDetectedFace[] = [];
  const scannedEmptyKeys: string[] = [];
  const reusableTileCanvas = document.createElement('canvas');
  let processed = 0;

  for (const item of toScan) {
    if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
    processed += 1;

    onProgress?.({
      phase: 'scanning',
      current: processed,
      total: toScan.length,
      detectedFaces: allDetections.length,
      message: `Analisando foto ${processed} de ${toScan.length}...`
    });

    try {
      const scanUrl = buildCorsSafeScanUrl(item.url);
      const img = await loadHtmlImage(scanUrl);

      const candidates = await detectAllFacesMultiScale(faceapi, img, reusableTileCanvas);
      const imgMinDim = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);

      let photoHadValidFace = false;
      for (const cand of candidates) {
        const box = cand.box;
        const conf = cand.score;
        const boxSize = Math.min(box.width, box.height);
        const areaRatio = Math.min(
          1,
          (box.width * box.height) / Math.max(1, imgMinDim * imgMinDim * 0.04)
        );
        const aspect = Math.min(box.width, box.height) / Math.max(1, Math.max(box.width, box.height));
        const avatarScore =
          conf * conf * (0.45 + 0.55 * areaRatio) * (0.7 + 0.3 * aspect) * cand.frontality;

        const avatarDataUrl = extractSmartFaceAvatar(img, box, cand.landmarkCenter);
        const embedding = roundEmbedding(cand.descriptor);

        allDetections.push({
          photoKey: item.photoKey,
          embedding,
          avatarDataUrl,
          confidence: conf,
          avatarScore,
          boxSize
        });
        photoHadValidFace = true;
      }

      if (!photoHadValidFace) {
        scannedEmptyKeys.push(item.photoKey);
      }
    } catch (err) {
      console.warn('[FaceAI] Ignorando foto com erro de leitura:', item.url, err);
    }

    // Yield to browser UI thread every photo to prevent freezing
    await new Promise((r) => window.setTimeout(r, 15));
  }

  onProgress?.({
    phase: 'clustering',
    current: toScan.length,
    total: toScan.length,
    detectedFaces: allDetections.length,
    message: 'Separando e agrupando cada rosto individualmente...'
  });

  // Yield briefly so UI renders clustering status
  await new Promise((r) => window.setTimeout(r, 30));

  const nextIndex = clusterDetectionsHybrid(allDetections, baseIndex, collectionId);

  // Record scanned photos with 0 faces so incremental scans don't re-scan scenery/decor photos
  const nowIso = new Date().toISOString();
  for (const emptyKey of scannedEmptyKeys) {
    if (!nextIndex.photos[emptyKey]) {
      nextIndex.photos[emptyKey] = {
        photoKey: emptyKey,
        clusterIds: [],
        faceCount: 0,
        scannedAt: nowIso
      };
    }
  }
  nextIndex.scannedPhotoCount = Object.keys(nextIndex.photos).length;

  return nextIndex;
}

// ============================================================================
// 6. Selfie / Uploaded Photo Search (100% Local in Visitor's Browser)
// ============================================================================

export async function matchSelfieToClusters(
  imageElement: HTMLImageElement | HTMLCanvasElement | HTMLVideoElement,
  faceIndex: GalleryFaceIndex
): Promise<SelfieMatchResult[]> {
  const faceapi = await ensureFaceModelsLoaded();
  const visibleClusters = (faceIndex.clusters || []).filter((c) => !c.hidden && c.centroid?.length > 0);
  if (visibleClusters.length === 0) return [];

  let detections = await faceapi
    .detectAllFaces(
      imageElement,
      new faceapi.SsdMobilenetv1Options({ minConfidence: 0.32, maxResults: 5 })
    )
    .withFaceLandmarks()
    .withFaceDescriptors();

  if (!detections || detections.length === 0) {
    detections = await faceapi
      .detectAllFaces(
        imageElement,
        new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.25 })
      )
      .withFaceLandmarks()
      .withFaceDescriptors();
  }

  if (!detections || detections.length === 0) return [];

  // Pick the largest / most prominent face in the selfie
  const primaryFace = detections.reduce((best, cur) => {
    const bestArea = best.detection.box.width * best.detection.box.height;
    const curArea = cur.detection.box.width * cur.detection.box.height;
    return curArea > bestArea ? cur : best;
  });

  const queryVec = roundEmbedding(primaryFace.descriptor);

  const scored: SelfieMatchResult[] = visibleClusters
    .map((cluster) => {
      const dist = euclideanDistance(queryVec, cluster.centroid);
      // Map Euclidean distance [0.22..0.75] into intuitive 0..100% similarity score
      const similarity = Math.max(0, Math.min(100, Math.round((1 - dist / 0.85) * 100)));
      return {
        clusterId: cluster.id,
        distance: dist,
        similarity
      };
    })
    .filter((r) => r.distance <= SELFIE_MATCH_DIST)
    .sort((a, b) => a.distance - b.distance);

  return scored.slice(0, 3);
}

// ============================================================================
// 7. Filtering, Co-Occurrence Suggestions & Photographer Cluster Actions
// ============================================================================

export function filterMediaByFacesAndKeyword(options: {
  media: string[];
  faceIndex: GalleryFaceIndex | null;
  selectedClusterIds: string[];
  matchMode: FaceMatchMode;
  keyword?: string;
  mediaMetadata?: any[];
}): string[] {
  const {
    media,
    faceIndex,
    selectedClusterIds,
    matchMode,
    keyword = '',
    mediaMetadata
  } = options;

  const cleanKeyword = keyword.trim().toLowerCase();
  const hasFaceFilter = selectedClusterIds.length > 0;
  const hasKeyword = cleanKeyword.length > 0;

  if (!hasFaceFilter && !hasKeyword) return media;

  // Map cluster names for keyword matching
  const keywordMatchedClusterIds = new Set<string>();
  if (hasKeyword && faceIndex?.clusters) {
    for (const c of faceIndex.clusters) {
      if (!c.hidden && c.name && c.name.toLowerCase().includes(cleanKeyword)) {
        keywordMatchedClusterIds.add(c.id);
      }
    }
  }

  // Optional filename lookup from mediaMetadata
  const metaNameByUrl = new Map<string, string>();
  if (hasKeyword && Array.isArray(mediaMetadata)) {
    for (const m of mediaMetadata) {
      if (m?.url) {
        const label = [m.name, m.filename, m.originalName, m.caption, m.folder]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (label) metaNameByUrl.set(m.url, label);
      }
    }
  }

  return media.filter((url) => {
    const photoKey = normalizePhotoKey(url);
    const photoRec = faceIndex?.photos?.[photoKey];
    const photoClusterIds = photoRec?.clusterIds || [];

    // 1. Face filter (supports 1, 2, or 3+ selected faces in AND ['all'] or OR ['any'] mode)
    if (hasFaceFilter) {
      if (!photoRec || photoClusterIds.length === 0) return false;
      const faceOk =
        matchMode === 'all'
          ? selectedClusterIds.every((cid) => photoClusterIds.includes(cid))
          : selectedClusterIds.some((cid) => photoClusterIds.includes(cid));
      if (!faceOk) return false;
    }

    // 2. Keyword filter (matches named person in photo OR filename/metadata)
    if (hasKeyword) {
      const matchesPersonName = photoClusterIds.some((cid) => keywordMatchedClusterIds.has(cid));
      const metaText = metaNameByUrl.get(url) || '';
      const urlFile = decodeURIComponent(url.split('?')[0].split('/').pop() || '').toLowerCase();
      if (!matchesPersonName && !metaText.includes(cleanKeyword) && !urlFile.includes(cleanKeyword)) {
        return false;
      }
    }

    return true;
  });
}

// Immich / LibrePhotos / Pic-Time style "Suggested for you:" co-occurrence ranking
export function getSuggestedCoOccurringClusters(
  faceIndex: GalleryFaceIndex | null,
  selectedClusterIds: string[],
  limit = 4
): FaceCluster[] {
  if (!faceIndex || !faceIndex.clusters?.length || selectedClusterIds.length === 0) return [];

  const selectedSet = new Set(selectedClusterIds);
  const visibleMap = new Map<string, FaceCluster>();
  for (const c of faceIndex.clusters) {
    if (!c.hidden) visibleMap.set(c.id, c);
  }

  const coCounts = new Map<string, number>();

  for (const rec of Object.values(faceIndex.photos || {})) {
    const ids = rec.clusterIds || [];
    if (ids.length < 2) continue;
    // Prefer photos that contain ALL selected faces; fallback score if partial overlap
    const allMatch = selectedClusterIds.every((sid) => ids.includes(sid));
    const anyMatch = !allMatch && selectedClusterIds.some((sid) => ids.includes(sid));
    if (!allMatch && !anyMatch) continue;

    const weight = allMatch ? 3 : 1;
    for (const cid of ids) {
      if (!selectedSet.has(cid) && visibleMap.has(cid)) {
        coCounts.set(cid, (coCounts.get(cid) || 0) + weight);
      }
    }
  }

  return Array.from(coCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([cid]) => visibleMap.get(cid)!)
    .filter(Boolean);
}

export function mergeFaceClusters(
  index: GalleryFaceIndex,
  sourceClusterId: string,
  targetClusterId: string
): GalleryFaceIndex {
  if (!sourceClusterId || !targetClusterId || sourceClusterId === targetClusterId) return index;

  const source = index.clusters.find((c) => c.id === sourceClusterId);
  const target = index.clusters.find((c) => c.id === targetClusterId);
  if (!source || !target) return index;

  // Weighted centroid merge
  const wS = Math.max(1, source.photoCount || 1);
  const wT = Math.max(1, target.photoCount || 1);
  const dim = Math.min(source.centroid.length, target.centroid.length);
  const mergedVec = new Array<number>(dim);
  for (let i = 0; i < dim; i++) {
    mergedVec[i] =
      Math.round(((source.centroid[i] * wS + target.centroid[i] * wT) / (wS + wT)) * 10000) /
      10000;
  }

  const nextPhotos: Record<string, PhotoFaceRecord> = {};
  for (const [k, rec] of Object.entries(index.photos || {})) {
    const replaced = rec.clusterIds.map((cid) => (cid === sourceClusterId ? targetClusterId : cid));
    nextPhotos[k] = {
      ...rec,
      clusterIds: Array.from(new Set(replaced))
    };
  }

  const nextClusters = index.clusters
    .filter((c) => c.id !== sourceClusterId)
    .map((c) => {
      if (c.id !== targetClusterId) return c;
      const keepSourceAvatar = (source.sampleScore || 0) > (target.sampleScore || 0) && Boolean(source.avatarDataUrl);
      return {
        ...c,
        name: target.name?.trim() || source.name?.trim() || undefined,
        avatarDataUrl: keepSourceAvatar ? source.avatarDataUrl : target.avatarDataUrl,
        sampleScore: Math.max(source.sampleScore || 0, target.sampleScore || 0),
        centroid: mergedVec
      };
    });

  return recalculateClusterStats({
    ...index,
    clusters: nextClusters,
    photos: nextPhotos
  });
}

export function renameFaceCluster(
  index: GalleryFaceIndex,
  clusterId: string,
  newName: string
): GalleryFaceIndex {
  return {
    ...index,
    clusters: index.clusters.map((c) =>
      c.id === clusterId ? { ...c, name: newName.trim() || undefined } : c
    ),
    updatedAt: new Date().toISOString()
  };
}

export function toggleHideFaceCluster(
  index: GalleryFaceIndex,
  clusterId: string
): GalleryFaceIndex {
  return {
    ...index,
    clusters: index.clusters.map((c) =>
      c.id === clusterId ? { ...c, hidden: !c.hidden } : c
    ),
    updatedAt: new Date().toISOString()
  };
}
