// Core Facial Recognition Engine for Frame+ Galleries (v3 High-Precision)
// Architecture synthesized from Immich, PhotoPrism, LibrePhotos, Facet, and SmartGallery (see /facial.md)
// Features:
//  - High-precision SSD MobileNetV1 detection (full-frame + overlapping 2x zoom tiles + IoU NMS; zero TinyFace false positives)
//  - 68-point facial landmark geometric sanity validation (rejects non-faces, foliage/background artifacts, extreme occluded profiles)
//  - Raw calibrated dlib ResNet-34 128-d Euclidean embeddings (no metric distortion)
//  - Constrained Complete/Average-Linkage Core Clustering with Anchor-Only Centroids (eliminates DBSCAN chaining & mean-face black holes)
//  - HARD Cannot-Link Constraint (same-photo mutual exclusion) + Post-Clustering Outlier Purification Pass
//  - Individual studio-cropped circular avatars prioritizing frontal, sharp faces

export const FACE_INDEX_VERSION = 3;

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
  frontality: number; // 0..1 (1 = perfectly frontal)
  isAnchorQuality: boolean; // True only for sharp, high-confidence, near-frontal faces
  avatarScore: number;
  boxSize: number;
}

interface LandmarkGeometry {
  valid: boolean;
  frontality: number; // 0..1
  yawRatio: number; // 0 = frontal, >0.8 = heavy profile
  center: { cx: number; eyeY: number; eyeSpan: number };
}

interface DetectionCandidate {
  box: { x: number; y: number; width: number; height: number };
  score: number;
  descriptor: Float32Array | number[];
  frontality: number;
  yawRatio: number;
  sourcePriority: number; // Higher = better-scaled detection (zoomed tile or SSD)
  landmarkCenter: { cx: number; eyeY: number; eyeSpan: number };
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
// for Euclidean distance on un-normalized vectors.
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
// 3. CORS-Safe Image Loading, Strict Landmark Gate & High-Precision Detection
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

// Geometric 68-point sanity check (PhotoPrism + Facet principle):
// Rejects hallucinated boxes on horses, foliage, dress folds, hands, or extreme occluded back-of-head angles.
function analyzeFaceLandmarks(
  landmarks: any,
  box: { x: number; y: number; width: number; height: number },
  offsetX = 0,
  offsetY = 0
): LandmarkGeometry {
  const fallbackInvalid: LandmarkGeometry = {
    valid: false,
    frontality: 0,
    yawRatio: 2,
    center: {
      cx: box.x + box.width * 0.5 + offsetX,
      eyeY: box.y + box.height * 0.42 + offsetY,
      eyeSpan: box.width * 0.35
    }
  };

  try {
    // Aspect ratio guard (normal human face boxes are roughly 0.55..1.45 width/height)
    const whRatio = box.width / Math.max(1, box.height);
    if (whRatio < 0.52 || whRatio > 1.5) return fallbackInvalid;

    const leftEye = landmarks.getLeftEye();
    const rightEye = landmarks.getRightEye();
    const nose = landmarks.getNose();
    const mouth = landmarks.getMouth();
    if (!leftEye?.length || !rightEye?.length || !nose?.length || !mouth?.length) {
      return fallbackInvalid;
    }

    const avg = (pts: { x: number; y: number }[]) => ({
      x: pts.reduce((s, p) => s + p.x, 0) / pts.length,
      y: pts.reduce((s, p) => s + p.y, 0) / pts.length
    });

    const le = avg(leftEye);
    const re = avg(rightEye);
    const noseTip = nose[Math.min(nose.length - 1, Math.floor(nose.length * 0.55))];
    const mouthCenter = avg(mouth);

    const eyeSpan = Math.hypot(re.x - le.x, re.y - le.y);
    const eyeMidX = (le.x + re.x) / 2;
    const eyeMidY = (le.y + re.y) / 2;

    // Eyes must be clearly separated and proportional to the bounding box
    if (eyeSpan < Math.max(8, box.width * 0.17)) return fallbackInvalid;
    if (eyeSpan > box.width * 0.85) return fallbackInvalid;

    // Vertical facial order sanity check (eyes -> nose -> mouth)
    const eyeToMouthY = mouthCenter.y - eyeMidY;
    if (eyeToMouthY < box.height * 0.16) return fallbackInvalid;
    if (noseTip.y < eyeMidY - box.height * 0.05) return fallbackInvalid;
    if (mouthCenter.y < noseTip.y - box.height * 0.04) return fallbackInvalid;

    // Roll angle guard (reject upside-down or wildly tilted hallucinations > 48 deg)
    const rollRad = Math.abs(Math.atan2(re.y - le.y, re.x - le.x));
    if (rollRad > 0.84) return fallbackInvalid;

    // Yaw asymmetry: 0 = perfectly frontal, ~0.5 = 3/4 turn, >= 1.0 = full side profile
    const yawRatio = Math.abs(noseTip.x - eyeMidX) / Math.max(1, eyeSpan * 0.5);
    const frontality = Math.max(0.25, Math.min(1, 1 - yawRatio * 0.42));

    return {
      valid: true,
      frontality,
      yawRatio,
      center: {
        cx: (le.x + re.x + noseTip.x) / 3 + offsetX,
        eyeY: eyeMidY + offsetY,
        eyeSpan
      }
    };
  } catch {
    return fallbackInvalid;
  }
}

function extractSmartFaceAvatar(
  img: HTMLImageElement,
  box: { x: number; y: number; width: number; height: number },
  landmarkCenter?: { cx: number; eyeY: number; eyeSpan: number }
): string {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  // Studio-style individual portrait crop (Pic-Time circular portraits):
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
  const minArea = Math.min(areaA, areaB);
  const containment = minArea > 0 ? interArea / minArea : 0;
  return Math.max(iou, containment * 0.85);
}

function deduplicateFaceCandidates(candidates: DetectionCandidate[]): DetectionCandidate[] {
  if (candidates.length <= 1) return candidates;
  const sorted = [...candidates].sort((a, b) => {
    const scoreA = a.score + a.sourcePriority * 0.08;
    const scoreB = b.score + b.sourcePriority * 0.08;
    return scoreB - scoreA;
  });

  const kept: DetectionCandidate[] = [];
  for (const cand of sorted) {
    const overlapsExisting = kept.some((k) => {
      if (computeBoxIoU(k.box, cand.box) >= 0.34) return true;
      const cxA = k.box.x + k.box.width * 0.5;
      const cyA = k.box.y + k.box.height * 0.5;
      const cxB = cand.box.x + cand.box.width * 0.5;
      const cyB = cand.box.y + cand.box.height * 0.5;
      const dist = Math.hypot(cxA - cxB, cyA - cyB);
      const refSize = Math.min(
        Math.max(k.box.width, k.box.height),
        Math.max(cand.box.width, cand.box.height)
      );
      return dist < refSize * 0.45;
    });
    if (!overlapsExisting) {
      kept.push(cand);
    }
  }
  return kept;
}

// High-precision multi-scale detector using SSD MobileNetV1 + overlapping 2x zoom tiles
// Drops TinyFaceDetector (major source of false positives on horses/foliage/dress textures)
async function detectAllFacesHighPrecision(
  faceapi: FaceApiModule,
  img: HTMLImageElement,
  tileCanvas: HTMLCanvasElement
): Promise<DetectionCandidate[]> {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  const imgMinDim = Math.min(naturalW, naturalH);

  // PhotoPrism/Facet minimum face size rule: below ~28-32px ResNet-34 loses identity discrimination
  const minFullFrameFacePx = Math.max(30, imgMinDim * 0.022);
  const minTileFacePx = Math.max(26, imgMinDim * 0.019);

  const candidates: DetectionCandidate[] = [];

  // Pass 1: Full-frame SSD MobileNetV1 with strict confidence threshold (>= 0.52)
  const ssdFull = await faceapi
    .detectAllFaces(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.52, maxResults: 32 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  for (const r of ssdFull) {
    const b = r.detection.box;
    const minSide = Math.min(b.width, b.height);
    if (minSide < minFullFrameFacePx) continue;

    const geom = analyzeFaceLandmarks(r.landmarks, b);
    if (!geom.valid) continue;

    // Extreme side profiles require higher detection confidence to prevent false matches
    if (geom.yawRatio > 1.05 && r.detection.score < 0.72) continue;

    candidates.push({
      box: { x: b.x, y: b.y, width: b.width, height: b.height },
      score: r.detection.score,
      descriptor: r.descriptor,
      frontality: geom.frontality,
      yawRatio: geom.yawRatio,
      sourcePriority: 1,
      landmarkCenter: geom.center
    });
  }

  const preliminary = deduplicateFaceCandidates(candidates);

  // Pass 2: Overlapping 2x Zoom Tile Scan ONLY for wide-angle editorial/group shots
  // Uses stricter SSD confidence (>= 0.58) so background textures never leak in
  const maxFaceSize = preliminary.reduce(
    (mx, c) => Math.max(mx, Math.max(c.box.width, c.box.height)),
    0
  );
  const needsZoomTiles =
    naturalW >= 500 &&
    naturalH >= 500 &&
    (preliminary.length <= 2 || maxFaceSize < imgMinDim * 0.14);

  if (needsZoomTiles) {
    const tileW = Math.round(naturalW * 0.55);
    const tileH = Math.round(naturalH * 0.55);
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
        minConfidence: 0.58,
        maxResults: 18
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
            if (Math.min(b.width, b.height) < minTileFacePx) continue;

            // Reject faces clipped on the inner edge of a zoom tile
            const clippedLeft = rect.x > 0 && b.x < 8;
            const clippedTop = rect.y > 0 && b.y < 8;
            const clippedRight = rect.x + rect.w < naturalW && b.x + b.width > rect.w - 8;
            const clippedBottom = rect.y + rect.h < naturalH && b.y + b.height > rect.h - 8;
            if (clippedLeft || clippedTop || clippedRight || clippedBottom) continue;

            const geom = analyzeFaceLandmarks(r.landmarks, b, rect.x, rect.y);
            if (!geom.valid) continue;
            if (geom.yawRatio > 1.0 && r.detection.score < 0.74) continue;

            candidates.push({
              box: {
                x: b.x + rect.x,
                y: b.y + rect.y,
                width: b.width,
                height: b.height
              },
              score: r.detection.score,
              descriptor: r.descriptor,
              frontality: geom.frontality,
              yawRatio: geom.yawRatio,
              sourcePriority: 1.4,
              landmarkCenter: geom.center
            });
          }
        } catch {}
      }
    }
  }

  return deduplicateFaceCandidates(candidates);
}

// ============================================================================
// 4. Constrained Complete/Average-Linkage Core Clustering (v3 Precision)
//    Eliminates DBSCAN single-linkage chaining & mean-face black-hole drift
//    (Immich / PhotoPrism / LibrePhotos / Facet synthesis)
// ============================================================================

// Calibrated strict Euclidean thresholds on raw dlib ResNet-34 128-d vectors:
const CORE_PAIR_DIST = 0.40;            // Strict mutual neighbor distance to seed a cluster
const PROFILE_PAIR_DIST = 0.36;         // Even stricter when a face is angled/profile
const MAX_CENTROID_JOIN_DIST = 0.40;    // Max distance to cluster's anchor-only centroid
const MAX_AVG_LINK_DIST = 0.42;         // Average-linkage cap across cluster's anchor faces
const MAX_COMPLETE_LINK_P90 = 0.46;     // 90th-percentile pairwise cap (prevents chaining!)
const MAX_COMPLETE_LINK_HARD = 0.50;    // Absolute hard ceiling vs ANY anchor in the cluster
const SECONDARY_CENTROID_DIST = 0.41;   // Strict secondary assignment to anchor centroid
const SECONDARY_AVG_LINK_DIST = 0.43;   // Strict secondary average-linkage cap
const SECONDARY_MAX_LINK_DIST = 0.48;   // Strict secondary complete-linkage cap
const MERGE_CENTROID_DIST = 0.37;       // Conservative cross-cluster centroid consolidation
const MERGE_CROSS_AVG_DIST = 0.41;      // Cross-cluster average pairwise anchor distance
const MERGE_CROSS_MAX_DIST = 0.47;      // Cross-cluster max pairwise anchor distance
const OUTLIER_PURIFY_DIST = 0.44;       // Post-clustering outlier eviction radius
const EXISTING_MATCH_DIST = 0.40;       // Incremental match to existing clusters
const SELFIE_MATCH_DIST = 0.50;         // Selfie query matching threshold

interface TempCluster {
  memberIdxs: number[];
  anchorIdxs: number[]; // High-quality frontal/3-4 core faces ONLY (never corrupted by blurry profiles)
  photoKeys: Set<string>;
  centroid: number[];   // Computed strictly from anchorIdxs (or memberIdxs if no anchor)
}

function hasSharedPhotoKey(setA: Set<string>, setB: Set<string>): boolean {
  const [smaller, larger] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
  for (const key of smaller) {
    if (larger.has(key)) return true;
  }
  return false;
}

function getClusterReferenceIndices(cluster: TempCluster): number[] {
  return cluster.anchorIdxs.length > 0 ? cluster.anchorIdxs : cluster.memberIdxs;
}

function recomputeAnchorCentroid(cluster: TempCluster, detections: RawDetectedFace[]): number[] {
  const refIdxs = getClusterReferenceIndices(cluster);
  return computeCentroid(refIdxs.map((idx) => detections[idx].embedding));
}

// Complete-linkage + Average-linkage coherence verification:
// Guarantees a candidate face truly matches the actual people in the cluster, not just a drifted mean!
function evaluateCandidateClusterFit(
  det: RawDetectedFace,
  cluster: TempCluster,
  detections: RawDetectedFace[],
  limits: {
    maxCentroid: number;
    maxAvg: number;
    maxP90: number;
    maxHard: number;
  }
): { ok: boolean; scoreDist: number } {
  // HARD CANNOT-LINK: two faces from the same photo can NEVER belong to the same cluster!
  if (cluster.photoKeys.has(det.photoKey)) {
    return { ok: false, scoreDist: Infinity };
  }

  // Tighter tolerance for profile/lower-confidence detections so noisy faces can't sneak in
  const qualityPenalty = det.frontality < 0.62 || det.confidence < 0.60 ? 0.025 : 0;
  const effCentroid = limits.maxCentroid - qualityPenalty;
  const effAvg = limits.maxAvg - qualityPenalty;
  const effP90 = limits.maxP90 - qualityPenalty;
  const effHard = limits.maxHard - qualityPenalty;

  const centroidDist = euclideanDistance(det.embedding, cluster.centroid);
  if (centroidDist > effCentroid) {
    return { ok: false, scoreDist: centroidDist };
  }

  const refIdxs = getClusterReferenceIndices(cluster);
  // Sample up to 24 highest-quality anchors for O(1) bounded speed on huge galleries
  const step = refIdxs.length > 24 ? Math.ceil(refIdxs.length / 24) : 1;
  const dists: number[] = [];
  let sum = 0;
  let maxD = 0;

  for (let i = 0; i < refIdxs.length; i += step) {
    const d = euclideanDistance(det.embedding, detections[refIdxs[i]].embedding);
    dists.push(d);
    sum += d;
    if (d > maxD) maxD = d;
    if (d > effHard) {
      return { ok: false, scoreDist: d };
    }
  }

  const avgDist = dists.length > 0 ? sum / dists.length : centroidDist;
  if (avgDist > effAvg) {
    return { ok: false, scoreDist: avgDist };
  }

  if (dists.length >= 3) {
    dists.sort((a, b) => a - b);
    const p90Idx = Math.min(dists.length - 1, Math.floor(dists.length * 0.88));
    if (dists[p90Idx] > effP90) {
      return { ok: false, scoreDist: dists[p90Idx] };
    }
  } else if (maxD > effP90) {
    return { ok: false, scoreDist: maxD };
  }

  return { ok: true, scoreDist: (centroidDist + avgDist) * 0.5 };
}

function canSafelyMergeClusters(
  a: TempCluster,
  b: TempCluster,
  detections: RawDetectedFace[]
): boolean {
  // HARD CANNOT-LINK: if two clusters appear together in even ONE photo, they are DIFFERENT people!
  if (hasSharedPhotoKey(a.photoKeys, b.photoKeys)) return false;

  const cDist = euclideanDistance(a.centroid, b.centroid);
  if (cDist > MERGE_CENTROID_DIST) return false;

  const refsA = getClusterReferenceIndices(a);
  const refsB = getClusterReferenceIndices(b);
  const stepA = refsA.length > 14 ? Math.ceil(refsA.length / 14) : 1;
  const stepB = refsB.length > 14 ? Math.ceil(refsB.length / 14) : 1;

  let sum = 0;
  let count = 0;
  let maxD = 0;

  for (let i = 0; i < refsA.length; i += stepA) {
    const embA = detections[refsA[i]].embedding;
    for (let j = 0; j < refsB.length; j += stepB) {
      const d = euclideanDistance(embA, detections[refsB[j]].embedding);
      if (d > MERGE_CROSS_MAX_DIST) return false;
      sum += d;
      count += 1;
      if (d > maxD) maxD = d;
    }
  }

  if (count === 0) return false;
  const avgCross = sum / count;
  return avgCross <= MERGE_CROSS_AVG_DIST && maxD <= MERGE_CROSS_MAX_DIST;
}

function clusterDetectionsHighPrecision(
  detections: RawDetectedFace[],
  existingIndex: GalleryFaceIndex | null,
  collectionId: string
): GalleryFaceIndex {
  const nowIso = new Date().toISOString();

  const clusters: FaceCluster[] = existingIndex?.clusters
    ? existingIndex.clusters.map((c) => ({ ...c, centroid: [...c.centroid] }))
    : [];
  const photosMap: Record<string, PhotoFaceRecord> = existingIndex?.photos
    ? { ...existingIndex.photos }
    : {};

  const clusterAnchorVectors = new Map<string, number[][]>();
  const clusterBestScore = new Map<string, number>();
  const clusterPhotoKeys = new Map<string, Set<string>>();

  for (const c of clusters) {
    clusterAnchorVectors.set(c.id, [c.centroid]);
    clusterBestScore.set(c.id, c.sampleScore || 0);
    clusterPhotoKeys.set(c.id, new Set<string>());
  }
  for (const [pk, rec] of Object.entries(photosMap)) {
    for (const cid of rec.clusterIds || []) {
      const s = clusterPhotoKeys.get(cid);
      if (s) s.add(pk);
    }
  }

  let nextPersonNum =
    clusters.reduce((max, c) => {
      const m = String(c.id).match(/person_(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;

  const assignments = new Map<number, string>();
  const unassignedIndices: number[] = [];

  // Phase 1: Incremental match to existing clusters (strict distance + same-photo Cannot-Link)
  if (clusters.length > 0) {
    const byPhoto = new Map<string, number[]>();
    for (let i = 0; i < detections.length; i++) {
      const pk = detections[i].photoKey;
      if (!byPhoto.has(pk)) byPhoto.set(pk, []);
      byPhoto.get(pk)!.push(i);
    }

    for (const [pk, detIdxs] of byPhoto.entries()) {
      const usedClustersInPhoto = new Set<string>();
      const scoredPairs: { detIdx: number; clusterId: string; dist: number }[] = [];

      for (const detIdx of detIdxs) {
        const det = detections[detIdx];
        const maxDist = det.isAnchorQuality ? EXISTING_MATCH_DIST : EXISTING_MATCH_DIST - 0.03;
        for (const c of clusters) {
          if (!c.centroid || c.centroid.length === 0) continue;
          if (clusterPhotoKeys.get(c.id)?.has(pk)) continue;
          const d = euclideanDistance(det.embedding, c.centroid);
          if (d <= maxDist) {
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
        // Only high-quality anchor faces update the stored centroid (prevents drift!)
        if (det.isAnchorQuality) {
          const vecs = clusterAnchorVectors.get(pair.clusterId) || [];
          vecs.push(det.embedding);
          clusterAnchorVectors.set(pair.clusterId, vecs);
          target.centroid = computeCentroid(vecs);
        }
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

  // Phase 2: Constrained Complete/Average-Linkage Core Clustering
  // Step 2a: Precompute tight mutual neighbor lists (respecting Cannot-Link)
  const n = unassignedIndices.length;
  const tightNeighbors: number[][] = Array.from({ length: n }, () => []);

  for (let i = 0; i < n; i++) {
    const detI = detections[unassignedIndices[i]];
    for (let j = i + 1; j < n; j++) {
      const detJ = detections[unassignedIndices[j]];
      if (detI.photoKey === detJ.photoKey) continue; // Hard Cannot-Link
      const pairLimit =
        detI.frontality < 0.60 || detJ.frontality < 0.60 ? PROFILE_PAIR_DIST : CORE_PAIR_DIST;
      if (euclideanDistance(detI.embedding, detJ.embedding) <= pairLimit) {
        tightNeighbors[i].push(j);
        tightNeighbors[j].push(i);
      }
    }
  }

  // Step 2b: Order candidate seeds by (anchorQuality, neighbor density, avatarScore)
  // Highest-quality recurring faces (e.g. bride, groom, key family) ALWAYS seed first!
  const seedOrder = Array.from({ length: n }, (_, idx) => idx).sort((a, b) => {
    const detA = detections[unassignedIndices[a]];
    const detB = detections[unassignedIndices[b]];
    const anchorDiff = (detB.isAnchorQuality ? 1 : 0) - (detA.isAnchorQuality ? 1 : 0);
    if (anchorDiff !== 0) return anchorDiff;
    const degDiff = tightNeighbors[b].length - tightNeighbors[a].length;
    if (degDiff !== 0) return degDiff;
    return detB.avatarScore - detA.avatarScore;
  });

  const localClusterOf = new Int32Array(n).fill(-1);
  const newClustersTemp: TempCluster[] = [];

  for (const seedLocal of seedOrder) {
    if (localClusterOf[seedLocal] !== -1) continue;
    const seedGlobal = unassignedIndices[seedLocal];
    const seedDet = detections[seedGlobal];

    // Only anchor-quality faces (or strong detections with >= 1 tight neighbor) can seed a multi-photo cluster
    const unclusteredNeighbors = tightNeighbors[seedLocal].filter((nb) => localClusterOf[nb] === -1);
    if (unclusteredNeighbors.length === 0) continue;
    if (!seedDet.isAnchorQuality && unclusteredNeighbors.length < 2) continue;

    const cid = newClustersTemp.length;
    const cluster: TempCluster = {
      memberIdxs: [seedGlobal],
      anchorIdxs: seedDet.isAnchorQuality ? [seedGlobal] : [],
      photoKeys: new Set<string>([seedDet.photoKey]),
      centroid: [...seedDet.embedding]
    };
    localClusterOf[seedLocal] = cid;

    // Collect 1-hop AND 2-hop candidate pool, sorted strictly closest-first to seed!
    // Every single candidate MUST pass Complete-Linkage + Average-Linkage check against ALL cluster anchors!
    const candidatePoolSet = new Set<number>(unclusteredNeighbors);
    for (const nb of unclusteredNeighbors) {
      for (const hop2 of tightNeighbors[nb]) {
        if (localClusterOf[hop2] === -1 && hop2 !== seedLocal) {
          candidatePoolSet.add(hop2);
        }
      }
    }

    const sortedPool = Array.from(candidatePoolSet).sort((a, b) => {
      const detA = detections[unassignedIndices[a]];
      const detB = detections[unassignedIndices[b]];
      // Anchors first, then closest to seed
      const dA = euclideanDistance(detA.embedding, seedDet.embedding) - (detA.isAnchorQuality ? 0.02 : 0);
      const dB = euclideanDistance(detB.embedding, seedDet.embedding) - (detB.isAnchorQuality ? 0.02 : 0);
      return dA - dB;
    });

    for (const candLocal of sortedPool) {
      if (localClusterOf[candLocal] !== -1) continue;
      const candGlobal = unassignedIndices[candLocal];
      const candDet = detections[candGlobal];

      const fit = evaluateCandidateClusterFit(candDet, cluster, detections, {
        maxCentroid: MAX_CENTROID_JOIN_DIST,
        maxAvg: MAX_AVG_LINK_DIST,
        maxP90: MAX_COMPLETE_LINK_P90,
        maxHard: MAX_COMPLETE_LINK_HARD
      });

      if (fit.ok) {
        localClusterOf[candLocal] = cid;
        cluster.memberIdxs.push(candGlobal);
        cluster.photoKeys.add(candDet.photoKey);
        if (candDet.isAnchorQuality) {
          cluster.anchorIdxs.push(candGlobal);
          cluster.centroid = recomputeAnchorCentroid(cluster, detections);
        } else if (cluster.anchorIdxs.length === 0) {
          cluster.centroid = recomputeAnchorCentroid(cluster, detections);
        }
      }
    }

    newClustersTemp.push(cluster);
  }

  // Phase 3: Strict Secondary Assignment (Complete-Linkage Verified) + High-Quality Standalone Promotion
  const remainingUnassigned: number[] = [];
  for (let i = 0; i < n; i++) {
    if (localClusterOf[i] === -1) remainingUnassigned.push(unassignedIndices[i]);
  }
  remainingUnassigned.sort((a, b) => detections[b].avatarScore - detections[a].avatarScore);

  for (const globalIdx of remainingUnassigned) {
    const det = detections[globalIdx];

    let bestClusterIdx = -1;
    let bestScore = Infinity;

    for (let cIdx = 0; cIdx < newClustersTemp.length; cIdx++) {
      const fit = evaluateCandidateClusterFit(det, newClustersTemp[cIdx], detections, {
        maxCentroid: SECONDARY_CENTROID_DIST,
        maxAvg: SECONDARY_AVG_LINK_DIST,
        maxP90: SECONDARY_MAX_LINK_DIST,
        maxHard: MAX_COMPLETE_LINK_HARD
      });
      if (fit.ok && fit.scoreDist < bestScore) {
        bestScore = fit.scoreDist;
        bestClusterIdx = cIdx;
      }
    }

    if (bestClusterIdx >= 0) {
      const target = newClustersTemp[bestClusterIdx];
      target.memberIdxs.push(globalIdx);
      target.photoKeys.add(det.photoKey);
      if (det.isAnchorQuality) {
        target.anchorIdxs.push(globalIdx);
        target.centroid = recomputeAnchorCentroid(target, detections);
      }
    } else if (
      det.confidence >= 0.66 &&
      det.boxSize >= 38 &&
      det.frontality >= 0.56 &&
      det.avatarDataUrl
    ) {
      // Crisp individual person in a single photo gets their own clean standalone cluster
      // Blurry/tiny/profile noise detections are dropped instead of polluting real people!
      newClustersTemp.push({
        memberIdxs: [globalIdx],
        anchorIdxs: det.isAnchorQuality ? [globalIdx] : [],
        photoKeys: new Set<string>([det.photoKey]),
        centroid: [...det.embedding]
      });
    }
  }

  // Phase 4: Conservative Complete-Linkage Cluster Consolidation (zero shared photos + cross-pair check)
  const mergedAlive = new Array<boolean>(newClustersTemp.length).fill(true);
  for (let i = 0; i < newClustersTemp.length; i++) {
    if (!mergedAlive[i]) continue;
    for (let j = i + 1; j < newClustersTemp.length; j++) {
      if (!mergedAlive[j]) continue;
      if (canSafelyMergeClusters(newClustersTemp[i], newClustersTemp[j], detections)) {
        newClustersTemp[i].memberIdxs.push(...newClustersTemp[j].memberIdxs);
        newClustersTemp[i].anchorIdxs.push(...newClustersTemp[j].anchorIdxs);
        for (const pk of newClustersTemp[j].photoKeys) {
          newClustersTemp[i].photoKeys.add(pk);
        }
        newClustersTemp[i].centroid = recomputeAnchorCentroid(newClustersTemp[i], detections);
        mergedAlive[j] = false;
      }
    }
  }

  // Phase 5: Post-Clustering Outlier Purification Pass (PhotoPrism principle)
  // Evicts any fringe member whose distance to the final Anchor Centroid exceeds OUTLIER_PURIFY_DIST
  for (let i = 0; i < newClustersTemp.length; i++) {
    if (!mergedAlive[i]) continue;
    const c = newClustersTemp[i];
    if (c.memberIdxs.length < 3) continue;

    c.centroid = recomputeAnchorCentroid(c, detections);
    const keptMembers = c.memberIdxs.filter(
      (idx) => euclideanDistance(detections[idx].embedding, c.centroid) <= OUTLIER_PURIFY_DIST
    );
    if (keptMembers.length > 0 && keptMembers.length < c.memberIdxs.length) {
      c.memberIdxs = keptMembers;
      c.anchorIdxs = keptMembers.filter((idx) => detections[idx].isAnchorQuality);
      c.photoKeys = new Set(keptMembers.map((idx) => detections[idx].photoKey));
      c.centroid = recomputeAnchorCentroid(c, detections);
    }
  }

  // Materialize new clusters
  for (let i = 0; i < newClustersTemp.length; i++) {
    if (!mergedAlive[i]) continue;
    const { memberIdxs, centroid } = newClustersTemp[i];
    if (memberIdxs.length === 0) continue;

    // Pick highest quality frontal face avatar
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
    version: FACE_INDEX_VERSION,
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
// 5. Gallery Scanner (Full or Incremental, High-Precision, Cancellable)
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

  // Automatically force clean full rescan when upgrading from older v1/v2 indexes
  const isIncompatibleVersion = Boolean(
    existingIndex && (existingIndex.version || 1) < FACE_INDEX_VERSION
  );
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

      const candidates = await detectAllFacesHighPrecision(faceapi, img, reusableTileCanvas);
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
        // Strongly reward frontal, high-confidence, sharp faces for the circular avatar
        const avatarScore =
          conf * conf * (0.4 + 0.6 * areaRatio) * (0.7 + 0.3 * aspect) * (cand.frontality * cand.frontality);

        const isAnchorQuality = conf >= 0.62 && boxSize >= 36 && cand.frontality >= 0.62;
        const avatarDataUrl = extractSmartFaceAvatar(img, box, cand.landmarkCenter);
        const embedding = roundEmbedding(cand.descriptor);

        allDetections.push({
          photoKey: item.photoKey,
          embedding,
          avatarDataUrl,
          confidence: conf,
          frontality: cand.frontality,
          isAnchorQuality,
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
    message: 'Agrupando cada pessoa com verificação de alta precisão...'
  });

  await new Promise((r) => window.setTimeout(r, 30));

  const nextIndex = clusterDetectionsHighPrecision(allDetections, baseIndex, collectionId);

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

  const detections = await faceapi
    .detectAllFaces(
      imageElement,
      new faceapi.SsdMobilenetv1Options({ minConfidence: 0.45, maxResults: 5 })
    )
    .withFaceLandmarks()
    .withFaceDescriptors();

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
      const similarity = Math.max(0, Math.min(100, Math.round((1 - dist / 0.80) * 100)));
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

  const keywordMatchedClusterIds = new Set<string>();
  if (hasKeyword && faceIndex?.clusters) {
    for (const c of faceIndex.clusters) {
      if (!c.hidden && c.name && c.name.toLowerCase().includes(cleanKeyword)) {
        keywordMatchedClusterIds.add(c.id);
      }
    }
  }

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

    if (hasFaceFilter) {
      if (!photoRec || photoClusterIds.length === 0) return false;
      const faceOk =
        matchMode === 'all'
          ? selectedClusterIds.every((cid) => photoClusterIds.includes(cid))
          : selectedClusterIds.some((cid) => photoClusterIds.includes(cid));
      if (!faceOk) return false;
    }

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
      const keepSourceAvatar =
        (source.sampleScore || 0) > (target.sampleScore || 0) && Boolean(source.avatarDataUrl);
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

// PhotoPrism / LibrePhotos style manual false-positive removal from a specific person cluster
export function removePhotoFromFaceCluster(
  index: GalleryFaceIndex,
  photoUrlOrKey: string,
  clusterId: string
): GalleryFaceIndex {
  const key = normalizePhotoKey(photoUrlOrKey) || photoUrlOrKey;
  const existing = index.photos?.[key];
  if (!existing) return index;

  const nextClusterIds = (existing.clusterIds || []).filter((cid) => cid !== clusterId);
  const nextPhotos: Record<string, PhotoFaceRecord> = {
    ...index.photos,
    [key]: {
      ...existing,
      clusterIds: nextClusterIds
    }
  };

  return recalculateClusterStats({
    ...index,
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
