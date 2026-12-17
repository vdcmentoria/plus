// Core Facial Recognition Engine for Frame+ Galleries
// Architecture synthesized from Immich, PhotoPrism, LibrePhotos, Facet, and SmartGallery (see /facial.md)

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
  embedding: number[]; // L2-normalized 128-d vector
  avatarDataUrl: string;
  confidence: number;
  avatarScore: number;
  boxSize: number;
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
          faceapi.nets.faceLandmark68TinyNet.loadFromUri(baseUrl),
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
  // Strip query hash noise for regular URLs while keeping path unique
  return clean.split('#')[0];
}

export function l2Normalize(vec: ArrayLike<number>): number[] {
  let sumSq = 0;
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    sumSq += v * v;
  }
  const norm = Math.sqrt(sumSq) || 1;
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    // Round to 4 decimals to keep saved JSON compact while preserving precision
    out[i] = Math.round((vec[i] / norm) * 10000) / 10000;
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
  for (let i = 0; i < dim; i++) acc[i] /= vectors.length;
  return l2Normalize(acc);
}

// ============================================================================
// 3. CORS-Safe Image Loading & Smart Face Avatar Cropping (Facet-style)
// ============================================================================

function buildCorsSafeScanUrl(rawUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return '';
  if (clean.startsWith('data:') || clean.startsWith('blob:')) return clean;
  if (clean.startsWith('/api/drive-media/')) {
    return `/api/thumb-small?url=${encodeURIComponent(clean)}&w=960`;
  }
  if (clean.startsWith('/')) return clean;
  // Route external, R2, and Google Drive URLs through same-origin /api/thumb-small (w=960)
  return `/api/thumb-small?url=${encodeURIComponent(clean)}&w=960`;
}

function loadHtmlImage(src: string, timeoutMs = 14000): Promise<HTMLImageElement> {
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

function extractSmartFaceAvatar(
  img: HTMLImageElement,
  box: { x: number; y: number; width: number; height: number }
): string {
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  // Facet-inspired smart square crop with generous head/hair/chin padding
  const side = Math.max(box.width, box.height);
  const paddedSide = side * 1.68;
  const cx = box.x + box.width * 0.5;
  // Slight upward shift so forehead/hair fits nicely inside circular avatar
  const cy = box.y + box.height * 0.44;

  const sx = Math.max(0, Math.min(naturalW - 1, cx - paddedSide / 2));
  const sy = Math.max(0, Math.min(naturalH - 1, cy - paddedSide / 2));
  const sw = Math.max(16, Math.min(naturalW - sx, paddedSide));
  const sh = Math.max(16, Math.min(naturalH - sy, paddedSide));

  const outSize = 128;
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
    const webp = canvas.toDataURL('image/webp', 0.82);
    if (webp.startsWith('data:image/webp')) return webp;
  } catch {}
  try {
    return canvas.toDataURL('image/jpeg', 0.84);
  } catch {
    return '';
  }
}

// ============================================================================
// 4. Hybrid DBSCAN + Centroid Refinement Clustering (Immich / PhotoPrism)
// ============================================================================

const DBSCAN_EPS = 0.50;             // Core neighbor distance on L2 128-d ResNet embeddings
const DBSCAN_MIN_PTS = 2;            // Min detections to form a dense cluster
const MAX_CENTROID_DRIFT = 0.54;     // Anti-chaining guard (prevents snowball merging)
const SINGLETON_ASSIGN_DIST = 0.51;  // Assign isolated detection to closest dense cluster
const MERGE_CENTROID_DIST = 0.46;    // Second-pass centroid consolidation threshold
const EXISTING_MATCH_DIST = 0.50;    // Incremental matching to existing clusters
const SELFIE_MATCH_DIST = 0.54;      // Selfie query matching threshold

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

  // Track cluster vector pools for centroid updates
  const clusterVectors = new Map<string, number[][]>();
  const clusterBestScore = new Map<string, number>();
  for (const c of clusters) {
    clusterVectors.set(c.id, [c.centroid]);
    clusterBestScore.set(c.id, c.sampleScore || 0);
  }

  let nextPersonNum = clusters.reduce((max, c) => {
    const m = String(c.id).match(/person_(\d+)/);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0) + 1;

  const assignments = new Map<number, string>(); // detectionIndex -> clusterId
  const unassignedIndices: number[] = [];

  // Phase 1: Incremental match to existing clusters (preserves photographer renames/merges!)
  if (clusters.length > 0) {
    for (let i = 0; i < detections.length; i++) {
      const det = detections[i];
      let bestId: string | null = null;
      let bestDist = EXISTING_MATCH_DIST;
      for (const c of clusters) {
        if (!c.centroid || c.centroid.length === 0) continue;
        const d = euclideanDistance(det.embedding, c.centroid);
        if (d <= bestDist) {
          bestDist = d;
          bestId = c.id;
        }
      }
      if (bestId) {
        assignments.set(i, bestId);
        const target = clusters.find((c) => c.id === bestId)!;
        const vecs = clusterVectors.get(bestId) || [];
        vecs.push(det.embedding);
        clusterVectors.set(bestId, vecs);
        target.centroid = computeCentroid(vecs);
        if (det.avatarScore > (clusterBestScore.get(bestId) || 0) && det.avatarDataUrl) {
          target.avatarDataUrl = det.avatarDataUrl;
          target.sampleScore = det.avatarScore;
          clusterBestScore.set(bestId, det.avatarScore);
        }
      } else {
        unassignedIndices.push(i);
      }
    }
  } else {
    for (let i = 0; i < detections.length; i++) unassignedIndices.push(i);
  }

  // Phase 2: DBSCAN with Centroid Drift Guard on remaining detections
  const n = unassignedIndices.length;
  const visited = new Uint8Array(n);
  const localClusterOf = new Int32Array(n).fill(-1);
  const newClusterMembers: number[][] = []; // each entry holds global detection indices

  const regionQuery = (localIdx: number): number[] => {
    const srcEmb = detections[unassignedIndices[localIdx]].embedding;
    const neighbors: number[] = [];
    for (let j = 0; j < n; j++) {
      if (euclideanDistance(srcEmb, detections[unassignedIndices[j]].embedding) <= DBSCAN_EPS) {
        neighbors.push(j);
      }
    }
    return neighbors;
  };

  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    visited[i] = 1;
    const neighbors = regionQuery(i);
    if (neighbors.length < DBSCAN_MIN_PTS) continue;

    const cid = newClusterMembers.length;
    const members: number[] = [unassignedIndices[i]];
    localClusterOf[i] = cid;
    let runningCentroid = [...detections[unassignedIndices[i]].embedding];

    const queue = [...neighbors];
    const inQueue = new Set<number>(neighbors);

    for (let q = 0; q < queue.length; q++) {
      const nb = queue[q];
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
        // Anti-chaining check against running centroid (PhotoPrism/Immich technique)
        const candEmb = detections[unassignedIndices[nb]].embedding;
        if (euclideanDistance(candEmb, runningCentroid) <= MAX_CENTROID_DRIFT) {
          localClusterOf[nb] = cid;
          members.push(unassignedIndices[nb]);
          runningCentroid = computeCentroid(members.map((idx) => detections[idx].embedding));
        }
      }
    }
    newClusterMembers.push(members);
  }

  // Build temporary objects for new dense clusters
  const newClustersTemp = newClusterMembers.map((memberIdxs) => {
    const centroid = computeCentroid(memberIdxs.map((idx) => detections[idx].embedding));
    return { memberIdxs, centroid };
  });

  // Phase 3: Assign remaining noise/singletons to closest dense cluster OR promote clear singletons
  for (let i = 0; i < n; i++) {
    if (localClusterOf[i] !== -1) continue;
    const globalIdx = unassignedIndices[i];
    const det = detections[globalIdx];

    let bestTempIdx = -1;
    let bestDist = SINGLETON_ASSIGN_DIST;
    for (let cIdx = 0; cIdx < newClustersTemp.length; cIdx++) {
      const d = euclideanDistance(det.embedding, newClustersTemp[cIdx].centroid);
      if (d <= bestDist) {
        bestDist = d;
        bestTempIdx = cIdx;
      }
    }

    if (bestTempIdx >= 0) {
      newClustersTemp[bestTempIdx].memberIdxs.push(globalIdx);
      newClustersTemp[bestTempIdx].centroid = computeCentroid(
        newClustersTemp[bestTempIdx].memberIdxs.map((idx) => detections[idx].embedding)
      );
    } else if (det.confidence >= 0.72 && det.boxSize >= 40 && det.avatarDataUrl) {
      // High-quality guest who appears in 1 photo — still searchable!
      newClustersTemp.push({
        memberIdxs: [globalIdx],
        centroid: [...det.embedding]
      });
    }
  }

  // Phase 4: Second-pass centroid consolidation (merges split profile/frontal clusters of same person)
  const mergedAlive = new Array<boolean>(newClustersTemp.length).fill(true);
  for (let i = 0; i < newClustersTemp.length; i++) {
    if (!mergedAlive[i]) continue;
    for (let j = i + 1; j < newClustersTemp.length; j++) {
      if (!mergedAlive[j]) continue;
      if (euclideanDistance(newClustersTemp[i].centroid, newClustersTemp[j].centroid) <= MERGE_CENTROID_DIST) {
        newClustersTemp[i].memberIdxs.push(...newClustersTemp[j].memberIdxs);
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
    version: 1,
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
// 5. Gallery Scanner (Full or Incremental, Cancellable, Low-Freeze Yielding)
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

  const baseIndex = forceFullRescan ? null : existingIndex;
  const alreadyScannedKeys = new Set(Object.keys(baseIndex?.photos || {}));
  const toScan = forceFullRescan
    ? photoItems
    : photoItems.filter((item) => !alreadyScannedKeys.has(item.photoKey));

  const detectorOptions = new faceapi.SsdMobilenetv1Options({
    minConfidence: 0.50,
    maxResults: 24
  });

  const allDetections: RawDetectedFace[] = [];
  const scannedEmptyKeys: string[] = [];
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

      const results = await faceapi
        .detectAllFaces(img, detectorOptions)
        .withFaceLandmarks(true)
        .withFaceDescriptors();

      const imgMinDim = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
      const minFacePx = Math.max(26, imgMinDim * 0.022); // PhotoPrism/Immich quality floor

      let photoHadValidFace = false;
      for (const res of results) {
        const box = res.detection.box;
        const conf = res.detection.score;
        const boxSize = Math.min(box.width, box.height);
        if (boxSize < minFacePx) continue;

        const frontality = computeFrontalityBonus(res.landmarks);
        const areaRatio = Math.min(1, (box.width * box.height) / Math.max(1, imgMinDim * imgMinDim * 0.04));
        const aspect = Math.min(box.width, box.height) / Math.max(1, Math.max(box.width, box.height));
        const avatarScore = conf * conf * (0.45 + 0.55 * areaRatio) * (0.7 + 0.3 * aspect) * frontality;

        const avatarDataUrl = extractSmartFaceAvatar(img, box);
        const embedding = l2Normalize(res.descriptor);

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
    message: 'Agrupando rostos por identidade (DBSCAN)...'
  });

  // Yield briefly so UI renders clustering status
  await new Promise((r) => window.setTimeout(r, 30));

  const nextIndex = clusterDetectionsHybrid(allDetections, baseIndex, collectionId);

  // Record scanned photos with 0 faces so incremental scans don't re-scan scenery/decor photos!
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
    .detectAllFaces(imageElement, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.42, maxResults: 5 }))
    .withFaceLandmarks(true)
    .withFaceDescriptors();

  if (!detections || detections.length === 0) return [];

  // Pick the largest / most prominent face in the selfie
  const primaryFace = detections.reduce((best, cur) => {
    const bestArea = best.detection.box.width * best.detection.box.height;
    const curArea = cur.detection.box.width * cur.detection.box.height;
    return curArea > bestArea ? cur : best;
  }, detections[0]);

  const queryVec = l2Normalize(primaryFace.descriptor);

  const scored = visibleClusters
    .map((cluster) => {
      const distance = euclideanDistance(queryVec, cluster.centroid);
      // Map L2 distance (0..1.41) to intuitive cosine similarity %
      const cosine = Math.max(0, Math.min(1, 1 - (distance * distance) / 2));
      return {
        clusterId: cluster.id,
        distance,
        similarity: Math.round(cosine * 100)
      };
    })
    .filter((m) => m.distance <= SELFIE_MATCH_DIST)
    .sort((a, b) => a.distance - b.distance);

  return scored.slice(0, 3);
}

// ============================================================================
// 7. Filtering, Co-Occurrence Suggestions & Cluster Management Helpers
// ============================================================================

export function filterMediaByFacesAndKeyword(options: {
  media: string[];
  faceIndex: GalleryFaceIndex | null;
  selectedClusterIds: string[];
  matchMode: FaceMatchMode;
  keyword?: string;
  mediaMetadata?: any[];
}): string[] {
  const { media, faceIndex, selectedClusterIds, matchMode, keyword, mediaMetadata } = options;
  if (!Array.isArray(media) || media.length === 0) return [];

  const cleanKeyword = String(keyword || '').trim().toLowerCase();
  const hasFaces = selectedClusterIds.length > 0;
  const hasKeyword = cleanKeyword.length > 0;

  if (!hasFaces && !hasKeyword) return media;

  // Map named clusters matching keyword
  const keywordMatchedClusterIds = new Set<string>();
  if (hasKeyword && faceIndex?.clusters) {
    for (const c of faceIndex.clusters) {
      if (!c.hidden && c.name && c.name.toLowerCase().includes(cleanKeyword)) {
        keywordMatchedClusterIds.add(c.id);
      }
    }
  }

  // Metadata lookup by URL for filename/title keyword search
  const metaNameByUrl = new Map<string, string>();
  if (hasKeyword && Array.isArray(mediaMetadata)) {
    for (const m of mediaMetadata) {
      if (m?.url) {
        const hay = `${m.name || ''} ${m.originalName || ''} ${m.folderName || ''} ${m.category || ''}`.toLowerCase();
        metaNameByUrl.set(m.url, hay);
      }
    }
  }

  return media.filter((url) => {
    const key = normalizePhotoKey(url);
    const rec = faceIndex?.photos?.[key];
    const photoClusterIds = rec?.clusterIds || [];

    // 1. Face identity filter (AND = todas juntas | OR = qualquer uma)
    if (hasFaces) {
      if (photoClusterIds.length === 0) return false;
      const effectiveMode: FaceMatchMode = selectedClusterIds.length >= 2 ? matchMode : 'any';
      const faceOk =
        effectiveMode === 'all'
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
    mergedVec[i] = (source.centroid[i] * wS + target.centroid[i] * wT) / (wS + wT);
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
        centroid: l2Normalize(mergedVec)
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
