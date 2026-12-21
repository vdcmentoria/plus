import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Palette,
  RotateCcw,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import {
  BorderStyle,
  COVER_MATERIALS,
  CoverMaterial,
  GapStyle,
  LayoutCell,
  PhotobookCoverConfig,
  PhotobookPageCaption,
  PhotobookSlotTransform,
  getPageDimensionsCm,
} from './photobookTypes';
import {
  renderCoverBackToCanvas,
  renderCoverFrontToCanvas,
  renderCoverSpineToCanvas,
  renderSinglePageToCanvas,
} from './photobookCanvasRenderer';

interface Photobook3DViewerProps {
  coverConfig: PhotobookCoverConfig;
  pages: string[][];
  pageLayouts: Record<number, number>;
  customCells?: Record<number, LayoutCell[]>;
  captions?: Record<number, PhotobookPageCaption>;
  panoSpreads: number[];
  albumSize: string;
  bgColor: string;
  borderType: BorderStyle;
  borderColor: string;
  gapSize: GapStyle;
  showPageNumbers?: boolean;
  pageMarginPct?: number;
  includeTitleSpread?: boolean;
  titlePageHideLogo?: boolean;
  titlePageLogoScale?: number;
  titlePageLogoDecoupled?: boolean;
  titlePageLogoX?: number;
  titlePageLogoY?: number;
  titlePageHideIdentity?: boolean;
  titlePageIdentityScale?: number;
  titlePageIdentityDecoupled?: boolean;
  titlePageHiddenParts?: ('ornament' | 'logo' | 'title' | 'subtitle' | 'date')[];
  titlePagePartPos?: Partial<
    Record<
      'ornament' | 'logo' | 'title' | 'subtitle' | 'date',
      { x: number; y: number; scale?: number }
    >
  >;
  slotTransforms?: Record<string, PhotobookSlotTransform>;
  collection?: any;
  initialSpread?: number;
  onUpdateCoverMaterial?: (material: CoverMaterial) => void;
  onClose: () => void;
}

type CameraPreset = 'hero' | 'front' | 'top' | 'spine';

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) {
      const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
      return /swiftshader|llvmpipe|software|mesa offscreen/i.test(renderer);
    }
  } catch {
    // ignore
  }
  return false;
}

function createMaterialBumpTexture(material: CoverMaterial): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (material === 'linen' || material === 'canvas') {
    const step = material === 'linen' ? 4 : 3;
    for (let y = 0; y < size; y += step) {
      ctx.fillStyle = y % (step * 2) === 0 ? '#a4a4a4' : '#646464';
      ctx.fillRect(0, y, size, 1.4);
    }
    for (let x = 0; x < size; x += step) {
      ctx.fillStyle = x % (step * 2) === 0 ? 'rgba(200,200,200,0.5)' : 'rgba(60,60,60,0.5)';
      ctx.fillRect(x, 0, 1.4, size);
    }
  } else if (material === 'leather') {
    for (let i = 0; i < 1400; i++) {
      const x = (i * 97) % size;
      const y = (i * 53 + Math.floor(i / 8) * 19) % size;
      const v = 90 + (i % 75);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (material === 'velvet') {
    for (let i = 0; i < 2000; i++) {
      const x = (i * 131) % size;
      const y = (i * 71) % size;
      const v = 115 + (i % 28);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(material === 'matte' ? 1 : 4, material === 'matte' ? 1 : 4);
  return tex;
}

function createPageEdgeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#EFE9DD';
  ctx.fillRect(0, 0, 16, 256);
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, y, 16, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createTableTexture(dark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 360);
  if (dark) {
    grad.addColorStop(0, '#2c2926');
    grad.addColorStop(0.65, '#1d1b1a');
    grad.addColorStop(1, '#121111');
  } else {
    grad.addColorStop(0, '#ebe6df');
    grad.addColorStop(0.65, '#ddd6cc');
    grad.addColorStop(1, '#c8c0b4');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  // Subtle mineral stone grain
  for (let i = 0; i < 4500; i++) {
    const x = (i * 193) % 512;
    const y = (i * 97 + Math.floor(i / 20) * 13) % 512;
    ctx.fillStyle = dark
      ? `rgba(255,255,255,${(i % 5) * 0.005})`
      : `rgba(0,0,0,${(i % 5) * 0.005})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEndpaperTexture(coverColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#F6F2EA';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(0,0,0,0.03)';
  for (let i = 0; i < 256; i += 4) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
  }
  // Tiny subtle inner trim referencing cover hue
  ctx.fillStyle = coverColor;
  ctx.globalAlpha = 0.08;
  ctx.fillRect(0, 0, 256, 256);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Generates curved turning-page geometry positioned on pivot at x=0 (spine).
 * Deforms two offset surfaces (`frontGeo` facing +N and `backGeo` facing -N)
 * so front/back faces never z-fight, never clip into either resting page block,
 * and back-side left pages stay properly oriented left-to-right.
 * `curl` ranges from 0 (flat on right) to 1 (flat on left).
 */
function deformTurningSheet(
  frontGeo: THREE.PlaneGeometry,
  backGeo: THREE.PlaneGeometry,
  pageWidth: number,
  curl: number,
  rightTopY: number,
  leftTopY: number
) {
  const posF = frontGeo.attributes.position as THREE.BufferAttribute;
  const posB = backGeo.attributes.position as THREE.BufferAttribute;
  const params = frontGeo.parameters as { widthSegments: number; heightSegments: number; height: number };
  const cols = params.widthSegments + 1;
  const rows = params.heightSegments + 1;

  const t = easeInOutCubic(Math.max(0, Math.min(1, curl)));
  const sinArc = Math.sin(t * Math.PI);
  const clearance = 0.014;
  const spineY = Math.max(rightTopY, leftTopY) + clearance;
  const endY = THREE.MathUtils.lerp(rightTopY + clearance, leftTopY + clearance, t);
  const angle = t * Math.PI; // 0 = right, PI = left
  const bendAmp = sinArc * (pageWidth * 0.11);
  const halfThick = 0.0022;

  for (let i = 0; i < posF.count; i++) {
    const u = (i % cols) / (cols - 1); // 0 at spine -> 1 at fore-edge
    const row = Math.floor(i / cols);
    const v = row / (rows - 1) - 0.5;
    // Matches BoxGeometry top-face (+Y) orientation: row 0 (uv.y=1, top of image) sits at -Z
    const z = v * params.height;

    const localX = u * pageWidth;
    // Gentle lag on fore-edge gives thick layflat board feel while staying strictly above the blocks
    const tipLag = sinArc * (u * u) * 0.07;
    const effectiveAngle = Math.max(0, Math.min(Math.PI, angle - tipLag));

    const cosA = Math.cos(effectiveAngle);
    const sinA = Math.sin(effectiveAngle);
    const arch = Math.sin(u * Math.PI) * bendAmp;
    const baseY = THREE.MathUtils.lerp(spineY, endY, u);

    const x = cosA * localX;
    let y = baseY + sinA * localX + arch * (0.45 + 0.55 * Math.abs(cosA)) + sinArc * u * 0.04;
    // Hard safety floor: never dip into left or right resting page block
    const floorY = (x >= 0 ? rightTopY : leftTopY) + 0.006;
    if (y < floorY) y = floorY;

    posF.setXYZ(i, x, y, z);
    posB.setXYZ(i, x, y, z);
  }

  posF.needsUpdate = true;
  frontGeo.computeVertexNormals();
  const nrm = frontGeo.attributes.normal as THREE.BufferAttribute;
  const nrmB = backGeo.attributes.normal as THREE.BufferAttribute;

  // Push front/back slightly apart along unit vertex normal to eliminate z-fighting
  for (let i = 0; i < posF.count; i++) {
    const nx = nrm.getX(i);
    const ny = nrm.getY(i);
    const nz = nrm.getZ(i);
    const fx = posF.getX(i);
    const fy = posF.getY(i);
    const fz = posF.getZ(i);
    posF.setXYZ(i, fx + nx * halfThick, fy + ny * halfThick, fz + nz * halfThick);
    posB.setXYZ(i, fx - nx * halfThick, fy - ny * halfThick, fz - nz * halfThick);
    nrmB.setXYZ(i, nx, ny, nz);
  }

  posF.needsUpdate = true;
  posB.needsUpdate = true;
  nrmB.needsUpdate = true;
}

export const Photobook3DViewer: React.FC<Photobook3DViewerProps> = ({
  coverConfig,
  pages,
  pageLayouts,
  customCells,
  captions,
  panoSpreads,
  albumSize,
  bgColor,
  borderType,
  borderColor,
  gapSize,
  showPageNumbers = true,
  pageMarginPct = 11,
  includeTitleSpread = false,
  titlePageHideLogo = false,
  titlePageLogoScale = 0.42,
  titlePageLogoDecoupled = false,
  titlePageLogoX = 50,
  titlePageLogoY = 36,
  titlePageHideIdentity = false,
  titlePageIdentityScale = 1,
  titlePageIdentityDecoupled = false,
  titlePageHiddenParts,
  titlePagePartPos,
  slotTransforms,
  collection,
  initialSpread = 0,
  onUpdateCoverMaterial,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [darkStudio, setDarkStudio] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [spreadIndex, setSpreadIndex] = useState(() =>
    Math.max(0, Math.min(Math.max(0, Math.ceil(pages.length / 2) - 1), initialSpread))
  );
  const [activeMaterial, setActiveMaterial] = useState<CoverMaterial>(coverConfig.material);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [isLoadingTextures, setIsLoadingTextures] = useState(true);

  const totalSpreads = Math.max(1, Math.ceil(pages.length / 2));

  // Refs shared with the WebGL engine without tearing down the renderer
  const sceneStateRef = useRef({
    targetOpen: 0, // 0 = closed, 1 = open
    currentOpen: 0,
    turningActive: false,
    turningDirection: 1 as 1 | -1,
    turningProgress: 0,
    spreadIndex: Math.max(0, Math.min(Math.max(0, Math.ceil(pages.length / 2) - 1), initialSpread)),
    pendingSpread: null as number | null,
    pendingLeftCanvas: null as HTMLCanvasElement | null,
    pendingRightCanvas: null as HTMLCanvasElement | null,
    spreadTexVersion: 0,
    cameraTargetPos: null as THREE.Vector3 | null,
    cameraTargetLook: null as THREE.Vector3 | null,
  });

  const engineApiRef = useRef<{
    requestRender: () => void;
    setPreset: (preset: CameraPreset) => void;
    updateStudioTheme: (dark: boolean) => void;
    updateCoverTextures: (cfg: PhotobookCoverConfig, mat: CoverMaterial) => Promise<void>;
    updateSpreadTextures: (idx: number) => Promise<void>;
    triggerFlip: (nextIdx: number) => Promise<void>;
  } | null>(null);

  const pageDims = useMemo(() => getPageDimensionsCm(albumSize), [albumSize]);
  const bookSpec = useMemo(() => {
    const scale = 3.2 / Math.max(pageDims.width, pageDims.height);
    const pageW = pageDims.width * scale;
    const pageH = pageDims.height * scale;
    const boardOverhang = 0.08;
    const coverW = pageW + boardOverhang;
    const coverH = pageH + boardOverhang * 2;
    const boardThick = 0.065;
    const blockThick = Math.max(0.22, Math.min(0.56, 0.14 + totalSpreads * 0.022));
    return { pageW, pageH, coverW, coverH, boardThick, blockThick, boardOverhang };
  }, [pageDims, totalSpreads]);

  // Cache rendered canvas & GPU CanvasTexture objects per page so flipping never re-uploads textures
  const pageCanvasCacheRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const pageTextureCacheRef = useRef<Map<string, THREE.CanvasTexture>>(new Map());
  const initialCoverMountedRef = useRef(false);

  const pageClickRef = useRef<{
    onClickOpen: () => void;
    onClickRightPage: () => void;
    onClickLeftPage: () => void;
  }>({
    onClickOpen: () => {},
    onClickRightPage: () => {},
    onClickLeftPage: () => {},
  });

  const getPageCacheKey = (pageIdx: number, isLeft: boolean): string => {
    const spreadIdx = Math.floor(pageIdx / 2);
    const isPano = panoSpreads.includes(spreadIdx);
    const safeImgs = pages[pageIdx] || [];
    const layoutIdx = pageLayouts[pageIdx] || 0;
    const titleSig =
      includeTitleSpread && pageIdx === 1 && safeImgs.length === 0
        ? `|T:${coverConfig.styleId}|${coverConfig.title}|${coverConfig.subtitle}|${coverConfig.dateText}|${coverConfig.foilColor || ''}|${coverConfig.textColor || ''}|${coverConfig.ornamentId ?? ''}|${coverConfig.fontPairing || ''}|${coverConfig.logoBlendMode || ''}|${coverConfig.identityBlendMode || ''}|${coverConfig.logoUrl || ''}|${coverConfig.logoTint || ''}|${titlePageHideLogo ? 1 : 0}|${titlePageLogoScale}|${titlePageLogoDecoupled ? 1 : 0}|${titlePageLogoX}|${titlePageLogoY}|${titlePageHideIdentity ? 1 : 0}|${titlePageIdentityScale}|${titlePageIdentityDecoupled ? 1 : 0}|${(titlePageHiddenParts || []).join(',')}|${JSON.stringify(titlePagePartPos || {})}`
        : '';
    return `${pageIdx}:${isLeft ? 'L' : 'R'}:${isPano ? 'P' : 'N'}:${layoutIdx}:${bgColor}:${borderType}:${borderColor}:${gapSize}:${showPageNumbers ? 1 : 0}:${pageMarginPct}:${includeTitleSpread ? 1 : 0}${titleSig}:${JSON.stringify(customCells?.[pageIdx] || '')}:${JSON.stringify(captions?.[pageIdx] || '')}:${JSON.stringify(slotTransforms?.[`${pageIdx}:0`] || '')}:${safeImgs.join('|')}`;
  };

  const renderPageCanvasCached = async (pageIdx: number, isLeft: boolean): Promise<HTMLCanvasElement> => {
    const spreadIdx = Math.floor(pageIdx / 2);
    const isPano = panoSpreads.includes(spreadIdx);
    const safeImgs = pages[pageIdx] || [];
    const layoutIdx = pageLayouts[pageIdx] || 0;
    const key = getPageCacheKey(pageIdx, isLeft);
    const existing = pageCanvasCacheRef.current.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    const h = 820;
    const w = Math.max(420, Math.round(h * (pageDims.width / pageDims.height)));

    if (isPano) {
      // Render full panoramic spread then slice left or right half cleanly
      const leftImgs = pages[spreadIdx * 2] || [];
      const rightImgs = pages[spreadIdx * 2 + 1] || [];
      const fullCanvas = document.createElement('canvas');
      const fullW = w * 2;
      fullCanvas.width = fullW;
      fullCanvas.height = h;
      const { renderSpreadToCanvas } = await import('./photobookCanvasRenderer');
      await renderSpreadToCanvas(
        fullCanvas,
        {
          leftImages: leftImgs,
          rightImages: rightImgs,
          leftLayoutIdx: pageLayouts[spreadIdx * 2] || 0,
          rightLayoutIdx: pageLayouts[spreadIdx * 2 + 1] || 0,
          leftCustomCells: customCells?.[spreadIdx * 2],
          leftCaption: captions?.[spreadIdx * 2],
          isPanoramic: true,
          pageNumberStart: spreadIdx * 2 + 1,
          bgColor,
          borderType,
          borderColor,
          gapSize,
          slotTransforms,
          collection,
          includePageNumbers: false,
          includeCreaseShadow: true,
          pageMarginPct,
        },
        { width: fullW, height: h }
      );
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(fullCanvas, isLeft ? 0 : w, 0, w, h, 0, 0, w, h);
    } else {
      await renderSinglePageToCanvas(
        canvas,
        {
          images: safeImgs,
          layoutIdx,
          customCells: customCells?.[pageIdx],
          caption: captions?.[pageIdx],
          pageIndex: pageIdx,
          pageNumber: pageIdx + 1,
          bgColor,
          borderType,
          borderColor,
          gapSize,
          slotTransforms,
          collection,
          includePageNumbers: showPageNumbers,
          includeCreaseShadow: true,
          isLeftPage: isLeft,
          pageMarginPct,
          titleSpreadText:
            includeTitleSpread && pageIdx === 1 && safeImgs.length === 0
              ? {
                  styleId: coverConfig.styleId,
                  title: coverConfig.title,
                  subtitle: coverConfig.subtitle,
                  dateText: coverConfig.dateText,
                  foilColor: coverConfig.foilColor,
                  textColor: coverConfig.textColor,
                  ornamentId: coverConfig.ornamentId,
                  fontPairing: coverConfig.fontPairing,
                  logoBlendMode: coverConfig.logoBlendMode,
                  identityBlendMode: coverConfig.identityBlendMode,
                  logoUrl: coverConfig.logoUrl,
                  logoTint: coverConfig.logoTint,
                  hideLogo: titlePageHideLogo,
                  logoScale: titlePageLogoScale,
                  logoDecoupled: titlePageLogoDecoupled,
                  logoX: titlePageLogoX,
                  logoY: titlePageLogoY,
                  hideIdentity: titlePageHideIdentity,
                  identityScale: titlePageIdentityScale,
                  identityDecoupled: titlePageIdentityDecoupled,
                  hiddenParts: titlePageHiddenParts,
                  partPos: titlePagePartPos,
                }
              : undefined,
        },
        { width: w, height: h }
      );
    }

    pageCanvasCacheRef.current.set(key, canvas);
    return canvas;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(280, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    const isSoftGl = detectSoftwareGl(renderer.getContext());
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Calibrated NoToneMapping preserves exact photographer sRGB exposure, skin tones & deep blacks
    // when lit at ~0.90 linear irradiance with zero specular glare.
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Only re-render shadows when book geometry actually moves — massive orbit/zoom FPS boost at identical 2048px quality
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(darkStudio ? '#161514' : '#ded8cf');
    scene.fog = new THREE.Fog(darkStudio ? '#161514' : '#ded8cf', 14, 30);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.25;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 80);
    camera.position.set(1.9, 4.9, 5.8);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftGl;
    controls.dampingFactor = 0.085;
    controls.minDistance = 2.6;
    controls.maxDistance = 13.5;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.08;
    controls.target.set(0, 0.25, 0);
    controls.update();

    // Balanced studio lighting calibrated so pure white paper (#FFFFFF) reads ~0.90-0.92 linear
    // (crisp gallery white sRGB ~242-245) without blowing out photo highlights.
    const hemiLight = new THREE.HemisphereLight(0xfafbff, 0x4a453e, darkStudio ? 1.25 : 1.48);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffaf4, darkStudio ? 1.65 : 1.50);
    keyLight.position.set(4.2, 8.8, 3.8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(isSoftGl ? 1024 : 2048, isSoftGl ? 1024 : 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 20;
    const d = 6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe8efff, darkStudio ? 0.38 : 0.32);
    rimLight.position.set(-5.2, 3.8, -4.5);
    scene.add(rimLight);

    // Grounded matte studio tabletop
    let tableTex = createTableTexture(darkStudio);
    const tableMat = new THREE.MeshStandardMaterial({
      map: tableTex,
      roughness: 0.96,
      metalness: 0.01,
      envMapIntensity: 0.06,
    });
    const table = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.2, 64), tableMat);
    table.position.y = -0.105;
    table.receiveShadow = true;
    scene.add(table);

    // Book root group centered on tabletop
    const bookGroup = new THREE.Group();
    scene.add(bookGroup);

    const { pageW, pageH, coverW, coverH, boardThick, blockThick } = bookSpec;
    const baseMaterialCfg = COVER_MATERIALS.find((m) => m.id === activeMaterial) || COVER_MATERIALS[0];
    let bumpTex = createMaterialBumpTexture(activeMaterial);
    const edgeTex = createPageEdgeTexture();
    const endpaperTex = createEndpaperTexture(coverConfig.coverColor);

    const makeBoardMat = (color: string, map?: THREE.Texture | null) =>
      new THREE.MeshStandardMaterial({
        color: map ? 0xffffff : color,
        map: map || null,
        bumpMap: bumpTex,
        bumpScale: baseMaterialCfg.bumpScale,
        roughness: Math.max(0.94, baseMaterialCfg.roughness),
        metalness: 0.0,
        envMapIntensity: 0.0,
      });

    const frontOutsideMat = makeBoardMat(coverConfig.coverColor);
    const backOutsideMat = makeBoardMat(coverConfig.coverColor);
    const spineOutsideMat = makeBoardMat(coverConfig.coverColor);
    const boardEdgeMat = makeBoardMat(coverConfig.coverColor);
    const endpaperMat = new THREE.MeshLambertMaterial({
      map: endpaperTex,
    });

    const paperEdgeMat = new THREE.MeshLambertMaterial({
      map: edgeTex,
    });
    // Pure matte Lambertian fine-art photographic paper: ZERO specular glare, exact sRGB reproduction & faster GPU shader
    const leftTopPageMat = new THREE.MeshLambertMaterial({
      color: bgColor || '#ffffff',
    });
    const rightTopPageMat = new THREE.MeshLambertMaterial({
      color: bgColor || '#ffffff',
    });
    const turnFrontMat = new THREE.MeshLambertMaterial({
      color: bgColor || '#ffffff',
      side: THREE.FrontSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const turnBackMat = new THREE.MeshLambertMaterial({
      color: bgColor || '#ffffff',
      side: THREE.BackSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Back cover board (hinged resting flat on right side x in [0, coverW])
    const backBoardGeo = new THREE.BoxGeometry(coverW, boardThick, coverH);
    const backBoard = new THREE.Mesh(backBoardGeo, [
      boardEdgeMat, // +X
      boardEdgeMat, // -X
      endpaperMat,  // +Y (inside)
      backOutsideMat, // -Y (bottom/outside when closed)
      boardEdgeMat, // +Z
      boardEdgeMat, // -Z
    ]);
    backBoard.position.set(coverW / 2, boardThick / 2, 0);
    backBoard.castShadow = true;
    backBoard.receiveShadow = true;
    bookGroup.add(backBoard);

    // Cloth headbands (top & bottom spine details)
    const headbandMat = new THREE.MeshStandardMaterial({
      color: coverConfig.foilColor || '#D4AF37',
      roughness: 0.38,
      metalness: 0.72,
      envMapIntensity: 0.85,
    });
    const headbandGeo = new THREE.CylinderGeometry(0.032, 0.032, blockThick + 0.02, 12);
    const hbTop = new THREE.Mesh(headbandGeo, headbandMat);
    hbTop.rotation.z = Math.PI / 2;
    hbTop.position.set(0.02, boardThick + blockThick / 2, -pageH / 2 + 0.01);
    const hbBottom = hbTop.clone();
    hbBottom.position.z = pageH / 2 - 0.01;
    bookGroup.add(hbTop, hbBottom);

    // Right page block (starts full thickness when closed)
    const rightBlockGeo = new THREE.BoxGeometry(pageW, blockThick, pageH);
    const rightBlock = new THREE.Mesh(rightBlockGeo, [
      paperEdgeMat,
      paperEdgeMat,
      rightTopPageMat, // +Y visible spread page
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
    ]);
    rightBlock.position.set(pageW / 2, boardThick + blockThick / 2, 0);
    rightBlock.castShadow = true;
    rightBlock.receiveShadow = true;
    bookGroup.add(rightBlock);

    // Left page block (hidden/thin when closed, grows when flipped open)
    const leftBlockGeo = new THREE.BoxGeometry(pageW, blockThick, pageH);
    const leftBlock = new THREE.Mesh(leftBlockGeo, [
      paperEdgeMat,
      paperEdgeMat,
      leftTopPageMat, // +Y visible spread page
      paperEdgeMat,
      paperEdgeMat,
      paperEdgeMat,
    ]);
    leftBlock.position.set(-pageW / 2, boardThick + blockThick / 2, 0);
    leftBlock.scale.y = 0.001;
    leftBlock.visible = false;
    leftBlock.castShadow = true;
    leftBlock.receiveShadow = true;
    bookGroup.add(leftBlock);

    // Front cover pivot at spine (x=0, y=boardThick + blockThick)
    const frontCoverPivot = new THREE.Group();
    bookGroup.add(frontCoverPivot);

    const frontBoardGeo = new THREE.BoxGeometry(coverW, boardThick, coverH);
    const frontBoard = new THREE.Mesh(frontBoardGeo, [
      boardEdgeMat,
      boardEdgeMat,
      frontOutsideMat, // +Y (outside when closed!)
      endpaperMat,     // -Y (inside when opened!)
      boardEdgeMat,
      boardEdgeMat,
    ]);
    frontBoard.position.set(coverW / 2, boardThick / 2, 0);
    frontBoard.castShadow = true;
    frontBoard.receiveShadow = true;
    frontCoverPivot.add(frontBoard);

    // Articulated Spine Mesh (rotates to lie flat when book opens)
    const spineGeo = new THREE.BoxGeometry(boardThick, blockThick + boardThick * 2, coverH);
    const spineMesh = new THREE.Mesh(spineGeo, [
      boardEdgeMat,
      spineOutsideMat, // -X outer spine face
      boardEdgeMat,
      boardEdgeMat,
      boardEdgeMat,
      boardEdgeMat,
    ]);
    spineMesh.position.set(-boardThick / 2, (blockThick + boardThick * 2) / 2, 0);
    spineMesh.castShadow = true;
    spineMesh.receiveShadow = true;
    bookGroup.add(spineMesh);

    // Subdivided dual-surface turning sheet (front & back offset with un-mirrored back UVs)
    const turnFrontGeo = new THREE.PlaneGeometry(pageW, pageH, 24, 1);
    const turnBackGeo = new THREE.PlaneGeometry(pageW, pageH, 24, 1);
    const backUv = turnBackGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < backUv.count; i++) {
      backUv.setX(i, 1 - backUv.getX(i));
    }
    backUv.needsUpdate = true;

    deformTurningSheet(turnFrontGeo, turnBackGeo, pageW, 0, boardThick + blockThick, boardThick);
    const turnGroup = new THREE.Group();
    turnGroup.renderOrder = 2;
    const turnFrontMesh = new THREE.Mesh(turnFrontGeo, turnFrontMat);
    const turnBackMesh = new THREE.Mesh(turnBackGeo, turnBackMat);
    turnFrontMesh.castShadow = true;
    turnBackMesh.castShadow = true;
    turnFrontMesh.receiveShadow = true;
    turnBackMesh.receiveShadow = true;
    turnGroup.add(turnFrontMesh, turnBackMesh);
    turnGroup.visible = false;
    bookGroup.add(turnGroup);

    // Sync book pose cleanly from sceneStateRef
    const syncBookPose = () => {
      const s = sceneStateRef.current;
      const openT = s.currentOpen; // 0 closed -> 1 open
      const totalS = Math.max(1, Math.ceil(pages.length / 2));
      const frac = totalS > 1 ? s.spreadIndex / (totalS - 1) : 0.5;

      // Center book horizontally depending on closed vs open
      bookGroup.position.x = -coverW * 0.5 * (1 - openT);

      const leftThickness = Math.max(0.03, blockThick * (0.14 + 0.86 * frac));
      const rightThickness = Math.max(0.03, blockThick * (0.14 + 0.86 * (1 - frac)));

      const activeLeftH = openT < 0.08 ? 0.001 : leftThickness * Math.min(1, openT * 1.4);
      const activeRightH = openT < 0.08 ? blockThick : rightThickness;

      rightBlock.scale.y = activeRightH / blockThick;
      rightBlock.position.y = boardThick + activeRightH / 2;

      leftBlock.visible = openT > 0.08;
      leftBlock.scale.y = Math.max(0.001, activeLeftH / blockThick);
      leftBlock.position.y = boardThick + activeLeftH / 2;

      const rightTopY = boardThick + activeRightH;
      const leftTopY = boardThick + (leftBlock.visible ? activeLeftH : 0);

      // Hinge front cover cleanly above resting pages so cover never intersects blocks
      const hingeLift = openT < 0.9 ? Math.max(activeRightH, activeLeftH) + 0.008 : activeLeftH * 0.1;
      const hingeY = boardThick + THREE.MathUtils.lerp(Math.max(activeRightH, activeLeftH) + 0.006, 0, Math.pow(openT, 1.8));
      frontCoverPivot.position.set(0, Math.max(boardThick, Math.min(hingeY, boardThick + hingeLift)), 0);
      frontCoverPivot.rotation.z = openT * Math.PI;

      // Flatten spine & hide headbands when open so layflat panoramic spreads look seamless
      spineMesh.visible = openT < 0.72;
      spineMesh.scale.y = Math.max(0.15, 1 - openT * 0.75);
      spineMesh.position.y = (blockThick * spineMesh.scale.y + boardThick * 2) / 2;
      spineMesh.position.x = -boardThick / 2 - openT * 0.04;
      hbTop.visible = openT < 0.65;
      hbBottom.visible = openT < 0.65;

      // Turning sheet position: ALWAYS in bookGroup local origin (0,0,0), deformed strictly above both blocks
      if (s.turningActive && openT > 0.25) {
        turnGroup.visible = true;
        turnGroup.position.set(0, 0, 0);
        const curlVal = s.turningDirection === 1 ? s.turningProgress : 1 - s.turningProgress;
        deformTurningSheet(turnFrontGeo, turnBackGeo, pageW, curlVal, rightTopY, leftTopY);
      } else {
        turnGroup.visible = false;
      }
    };

    syncBookPose();

    let poseDirty = true;
    let shadowDirty = true;
    let lastShadowUpdateMs = 0;
    let rafId = 0;
    let needsRender = true;
    let lastTime = performance.now();

    const applyCameraTransition = (dt: number) => {
      const s = sceneStateRef.current;
      if (!s.cameraTargetPos || !s.cameraTargetLook) return;
      // Frame-rate independent exponential damping (silky identical feel at 60/90/120/144Hz)
      const alpha = isSoftGl ? 1 : 1 - Math.exp(-8.5 * dt);
      camera.position.lerp(s.cameraTargetPos, alpha);
      controls.target.lerp(s.cameraTargetLook, alpha);
      if (
        camera.position.distanceTo(s.cameraTargetPos) < 0.015 &&
        controls.target.distanceTo(s.cameraTargetLook) < 0.015
      ) {
        camera.position.copy(s.cameraTargetPos);
        controls.target.copy(s.cameraTargetLook);
        s.cameraTargetPos = null;
        s.cameraTargetLook = null;
      } else {
        needsRender = true;
      }
    };

    const requestRender = () => {
      needsRender = true;
      if (!rafId && !disposed) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = sceneStateRef.current;
      let animating = false;
      let settledThisFrame = false;

      // Animate open/close cover with true frame-rate independent exponential damping
      const openDiff = s.targetOpen - s.currentOpen;
      if (Math.abs(openDiff) > 0.0015) {
        const openAlpha = isSoftGl ? 1 : 1 - Math.exp(-8.2 * dt);
        s.currentOpen += openDiff * openAlpha;
        if (Math.abs(s.targetOpen - s.currentOpen) <= 0.0025) {
          s.currentOpen = s.targetOpen;
          settledThisFrame = true;
        }
        poseDirty = true;
        shadowDirty = true;
        animating = true;
        needsRender = true;
      }

      // Animate curved turning sheet with synchronous texture commit on completion (zero flash!)
      if (s.turningActive) {
        s.turningProgress = Math.min(1, s.turningProgress + (isSoftGl ? 1 : dt * 1.9));
        if (s.turningProgress >= 1) {
          finishActiveFlipSync();
          settledThisFrame = true;
        }
        poseDirty = true;
        shadowDirty = true;
        animating = true;
        needsRender = true;
      }

      applyCameraTransition(dt);

      // Rebuild page-turn geometry only when book pose changed; throttle 2048px shadow pass (~24Hz during motion + crisp final settle) so motion stays locked at 120fps!
      if (poseDirty) {
        poseDirty = false;
        syncBookPose();
      }
      if (shadowDirty && (settledThisFrame || now - lastShadowUpdateMs >= 42)) {
        shadowDirty = false;
        lastShadowUpdateMs = now;
        renderer.shadowMap.needsUpdate = true;
      }

      const dampingChanged = controls.update();
      if (dampingChanged) {
        animating = true;
        needsRender = true;
      }

      if (needsRender) {
        needsRender = false;
        renderer.render(scene, camera);
      }

      if (animating || s.cameraTargetPos || shadowDirty) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const cancelCameraGlide = () => {
      sceneStateRef.current.cameraTargetPos = null;
      sceneStateRef.current.cameraTargetLook = null;
    };
    controls.addEventListener('start', cancelCameraGlide);
    controls.addEventListener('change', requestRender);

    // Click-on-page raycasting (click cover to open; click right page to advance; click left page to go back / close)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let pointerDownMs = 0;
    let lastHoverCheckMs = 0;
    let isPointerDown = false;

    const getHitPageRole = (clientX: number, clientY: number): 'open' | 'left' | 'right' | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const s = sceneStateRef.current;
      if (s.targetOpen < 0.5) {
        const hits = raycaster.intersectObjects([frontBoard, backBoard, spineMesh, rightBlock], false);
        return hits.length > 0 ? 'open' : null;
      }
      const hits = raycaster.intersectObjects([rightBlock, leftBlock, frontBoard, backBoard], false);
      if (hits.length === 0) return null;
      const hitObj = hits[0].object;
      if (hitObj === rightBlock || hitObj === backBoard) return 'right';
      return 'left';
    };

    const onDomPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      isPointerDown = true;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      pointerDownMs = performance.now();
    };

    const onDomPointerMove = (e: PointerEvent) => {
      if (isPointerDown) return;
      const now = performance.now();
      if (now - lastHoverCheckMs < 70) return;
      lastHoverCheckMs = now;
      const role = getHitPageRole(e.clientX, e.clientY);
      renderer.domElement.style.cursor = role ? 'pointer' : 'grab';
    };

    const onDomPointerUp = (e: PointerEvent) => {
      isPointerDown = false;
      if (e.button !== 0) return;
      const dist = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      const elapsed = performance.now() - pointerDownMs;
      if (dist > 6 || elapsed > 380) return;
      const role = getHitPageRole(e.clientX, e.clientY);
      if (role === 'open') {
        pageClickRef.current.onClickOpen();
      } else if (role === 'right') {
        pageClickRef.current.onClickRightPage();
      } else if (role === 'left') {
        pageClickRef.current.onClickLeftPage();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onDomPointerDown);
    renderer.domElement.addEventListener('pointermove', onDomPointerMove);
    renderer.domElement.addEventListener('pointerup', onDomPointerUp);

    const getCachedPageTexture = (key: string, canvas: HTMLCanvasElement): THREE.CanvasTexture => {
      let tex = pageTextureCacheRef.current.get(key);
      if (!tex) {
        tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
        tex.needsUpdate = true;
        pageTextureCacheRef.current.set(key, tex);
      }
      return tex;
    };

    const setTextureSafe = (
      mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial,
      nextTex: THREE.Texture,
      isCached = false
    ) => {
      const prev = mat.map;
      if (prev === nextTex) return;
      const hadNullChange = (prev === null) !== (nextTex === null);
      if (!isCached) {
        nextTex.colorSpace = THREE.SRGBColorSpace;
        nextTex.anisotropy = maxAniso;
        nextTex.needsUpdate = true;
      }
      mat.map = nextTex;
      mat.color.setHex(0xffffff);
      // Avoid unnecessary shader recompile checks when swapping one CanvasTexture for another
      if (hadNullChange) mat.needsUpdate = true;
      if (prev && !isCached) {
        // Only dispose untracked cover textures; page textures remain pooled in pageTextureCacheRef
        let inPool = false;
        pageTextureCacheRef.current.forEach((v) => {
          if (v === prev) inPool = true;
        });
        if (!inPool) prev.dispose();
      }
    };

    let pendingLeftKey = '';
    let pendingRightKey = '';
    let prefetchTimer: number | null = null;

    const schedulePrefetchNeighbors = (centerIdx: number) => {
      if (prefetchTimer !== null) window.clearTimeout(prefetchTimer);
      prefetchTimer = window.setTimeout(async () => {
        if (disposed) return;
        const order = [centerIdx + 1, centerIdx - 1, centerIdx + 2]
          .filter((i) => i >= 0 && i < totalSpreads);
        for (const idx of order) {
          if (disposed) return;
          const [lC, rC] = await Promise.all([
            renderPageCanvasCached(idx * 2, true),
            renderPageCanvasCached(idx * 2 + 1, false),
          ]);
          if (disposed) return;
          getCachedPageTexture(getPageCacheKey(idx * 2, true), lC);
          getCachedPageTexture(getPageCacheKey(idx * 2 + 1, false), rC);
        }
      }, 120);
    };

    const finishActiveFlipSync = () => {
      const s = sceneStateRef.current;
      s.turningActive = false;
      s.turningProgress = 0;
      if (s.pendingSpread !== null) {
        s.spreadIndex = s.pendingSpread;
        s.pendingSpread = null;
      }
      if (s.pendingLeftCanvas && pendingLeftKey) {
        setTextureSafe(leftTopPageMat, getCachedPageTexture(pendingLeftKey, s.pendingLeftCanvas), true);
        s.pendingLeftCanvas = null;
        pendingLeftKey = '';
      }
      if (s.pendingRightCanvas && pendingRightKey) {
        setTextureSafe(rightTopPageMat, getCachedPageTexture(pendingRightKey, s.pendingRightCanvas), true);
        s.pendingRightCanvas = null;
        pendingRightKey = '';
      }
      turnGroup.visible = false;
      poseDirty = true;
      schedulePrefetchNeighbors(s.spreadIndex);
    };

    const updateCoverTextures = async (cfg: PhotobookCoverConfig, matId: CoverMaterial) => {
      if (disposed) return;
      setIsLoadingTextures(true);
      try {
        const matCfg = COVER_MATERIALS.find((m) => m.id === matId) || COVER_MATERIALS[0];
        const nextBump = createMaterialBumpTexture(matId);
        const oldBump = bumpTex;
        bumpTex = nextBump;
        [frontOutsideMat, backOutsideMat, spineOutsideMat, boardEdgeMat].forEach((m) => {
          m.bumpMap = nextBump;
          m.bumpScale = matCfg.bumpScale;
          m.roughness = Math.max(0.94, matCfg.roughness);
          m.metalness = 0.0;
          m.envMapIntensity = 0.0;
          m.needsUpdate = true;
        });
        boardEdgeMat.color.set(cfg.coverColor);
        headbandMat.color.set(cfg.foilColor || '#D4AF37');
        oldBump.dispose();

        const frontC = document.createElement('canvas');
        const backC = document.createElement('canvas');
        const spineC = document.createElement('canvas');
        const h = 880;
        const w = Math.max(480, Math.round(h * (pageDims.width / pageDims.height)));
        await Promise.all([
          renderCoverFrontToCanvas(frontC, { ...cfg, material: matId }, collection, { width: w, height: h }),
          renderCoverBackToCanvas(backC, { ...cfg, material: matId }, collection, { width: w, height: h }),
          renderCoverSpineToCanvas(spineC, { ...cfg, material: matId }, { width: 140, height: h }),
        ]);
        if (disposed) return;
        setTextureSafe(frontOutsideMat, new THREE.CanvasTexture(frontC));
        setTextureSafe(backOutsideMat, new THREE.CanvasTexture(backC));
        setTextureSafe(spineOutsideMat, new THREE.CanvasTexture(spineC));
        renderer.shadowMap.needsUpdate = true;
        requestRender();
      } finally {
        if (!disposed) setIsLoadingTextures(false);
      }
    };

    const updateSpreadTextures = async (idx: number) => {
      if (disposed) return;
      const safeIdx = Math.max(0, Math.min(totalSpreads - 1, idx));
      const ver = ++sceneStateRef.current.spreadTexVersion;
      const [leftC, rightC] = await Promise.all([
        renderPageCanvasCached(safeIdx * 2, true),
        renderPageCanvasCached(safeIdx * 2 + 1, false),
      ]);
      if (disposed || ver !== sceneStateRef.current.spreadTexVersion || sceneStateRef.current.turningActive) {
        return;
      }
      setTextureSafe(leftTopPageMat, getCachedPageTexture(getPageCacheKey(safeIdx * 2, true), leftC), true);
      setTextureSafe(rightTopPageMat, getCachedPageTexture(getPageCacheKey(safeIdx * 2 + 1, false), rightC), true);
      requestRender();
      schedulePrefetchNeighbors(safeIdx);
    };

    const triggerFlip = async (nextIdx: number) => {
      const s = sceneStateRef.current;
      const clamped = Math.max(0, Math.min(totalSpreads - 1, nextIdx));
      if (s.turningActive) {
        finishActiveFlipSync();
      }
      if (clamped === s.spreadIndex) return;

      const ver = ++s.spreadTexVersion;
      const dir: 1 | -1 = clamped > s.spreadIndex ? 1 : -1;
      const oldLKey = getPageCacheKey(s.spreadIndex * 2, true);
      const oldRKey = getPageCacheKey(s.spreadIndex * 2 + 1, false);
      const newLKey = getPageCacheKey(clamped * 2, true);
      const newRKey = getPageCacheKey(clamped * 2 + 1, false);

      // Zero-latency synchronous fast path when neighbor canvases are already prefetched!
      let oldL = pageCanvasCacheRef.current.get(oldLKey) || null;
      let oldR = pageCanvasCacheRef.current.get(oldRKey) || null;
      let newL = pageCanvasCacheRef.current.get(newLKey) || null;
      let newR = pageCanvasCacheRef.current.get(newRKey) || null;

      if (!oldL || !oldR || !newL || !newR) {
        const fetched = await Promise.all([
          oldL ? Promise.resolve(oldL) : renderPageCanvasCached(s.spreadIndex * 2, true),
          oldR ? Promise.resolve(oldR) : renderPageCanvasCached(s.spreadIndex * 2 + 1, false),
          newL ? Promise.resolve(newL) : renderPageCanvasCached(clamped * 2, true),
          newR ? Promise.resolve(newR) : renderPageCanvasCached(clamped * 2 + 1, false),
        ]);
        if (disposed || ver !== s.spreadTexVersion) return;
        [oldL, oldR, newL, newR] = fetched;
      }

      if (dir === 1) {
        setTextureSafe(leftTopPageMat, getCachedPageTexture(oldLKey, oldL), true);
        setTextureSafe(rightTopPageMat, getCachedPageTexture(newRKey, newR), true);
        setTextureSafe(turnFrontMat, getCachedPageTexture(oldRKey, oldR), true);
        setTextureSafe(turnBackMat, getCachedPageTexture(newLKey, newL), true);
      } else {
        setTextureSafe(leftTopPageMat, getCachedPageTexture(newLKey, newL), true);
        setTextureSafe(rightTopPageMat, getCachedPageTexture(oldRKey, oldR), true);
        setTextureSafe(turnFrontMat, getCachedPageTexture(newRKey, newR), true);
        setTextureSafe(turnBackMat, getCachedPageTexture(oldLKey, oldL), true);
      }

      s.turningDirection = dir;
      s.turningProgress = 0;
      s.turningActive = true;
      s.pendingSpread = clamped;
      s.pendingLeftCanvas = newL;
      s.pendingRightCanvas = newR;
      pendingLeftKey = newLKey;
      pendingRightKey = newRKey;
      poseDirty = true;
      shadowDirty = true;
      syncBookPose();
      requestRender();
    };

    const setPreset = (preset: CameraPreset) => {
      const s = sceneStateRef.current;
      if (preset === 'hero') {
        s.cameraTargetPos = new THREE.Vector3(s.targetOpen > 0.5 ? 0 : 2.1, s.targetOpen > 0.5 ? 5.6 : 4.5, s.targetOpen > 0.5 ? 5.8 : 5.4);
        s.cameraTargetLook = new THREE.Vector3(0, 0.2, 0);
      } else if (preset === 'front') {
        s.cameraTargetPos = new THREE.Vector3(0, 5.8, 1.5);
        s.cameraTargetLook = new THREE.Vector3(0, 0.2, 0);
      } else if (preset === 'top') {
        s.cameraTargetPos = new THREE.Vector3(0, 7.6, 0.45);
        s.cameraTargetLook = new THREE.Vector3(0, 0.15, 0);
      } else if (preset === 'spine') {
        s.cameraTargetPos = new THREE.Vector3(-4.4, 2.2, 3.2);
        s.cameraTargetLook = new THREE.Vector3(-0.6, 0.25, 0);
      }
      requestRender();
    };

    const updateStudioTheme = (dark: boolean) => {
      const bgHex = dark ? '#161514' : '#ded8cf';
      scene.background = new THREE.Color(bgHex);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.set(bgHex);
      const nextTable = createTableTexture(dark);
      const prevTable = tableTex;
      tableTex = nextTable;
      tableMat.map = nextTable;
      tableMat.needsUpdate = true;
      prevTable.dispose();
      hemiLight.intensity = dark ? 1.25 : 1.48;
      keyLight.intensity = dark ? 1.65 : 1.50;
      rimLight.intensity = dark ? 0.38 : 0.32;
      requestRender();
    };

    engineApiRef.current = {
      requestRender,
      setPreset,
      updateStudioTheme,
      updateCoverTextures,
      updateSpreadTextures,
      triggerFlip,
    };

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (disposed || !container) return;
      const rw = Math.max(300, container.clientWidth);
      const rh = Math.max(240, container.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
      requestRender();
    });
    ro.observe(container);

    // Pre-warm shaders on GPU once so first flip/orbit never stutters
    if (!isSoftGl) {
      renderer.compile(scene, camera);
    }

    // Initial texture build (single pass)
    initialCoverMountedRef.current = true;
    Promise.all([
      updateCoverTextures(coverConfig, activeMaterial),
      updateSpreadTextures(sceneStateRef.current.spreadIndex),
    ]).then(() => requestRender());

    // Initial frame
    requestRender();

    return () => {
      disposed = true;
      engineApiRef.current = null;
      if (prefetchTimer !== null) window.clearTimeout(prefetchTimer);
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', cancelCameraGlide);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onDomPointerDown);
      renderer.domElement.removeEventListener('pointermove', onDomPointerMove);
      renderer.domElement.removeEventListener('pointerup', onDomPointerUp);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      pageTextureCacheRef.current.forEach((tex) => tex.dispose());
      pageTextureCacheRef.current.clear();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m && 'map' in m) {
              const sm = m as THREE.MeshStandardMaterial;
              sm.map?.dispose();
              sm.bumpMap?.dispose();
            }
            m?.dispose();
          });
        }
      });
      bumpTex.dispose();
      edgeTex.dispose();
      endpaperTex.dispose();
      tableTex.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, [bookSpec]);

  // Sync studio theme toggle without rebuilding scene
  useEffect(() => {
    engineApiRef.current?.updateStudioTheme(darkStudio);
  }, [darkStudio]);

  // Sync cover edits live (skip duplicate initial call right after mount)
  useEffect(() => {
    if (!initialCoverMountedRef.current) return;
    engineApiRef.current?.updateCoverTextures(coverConfig, activeMaterial);
  }, [coverConfig, activeMaterial]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ') {
        e.preventDefault();
        handleToggleOpen();
      }
      if (e.key === 'ArrowRight' && isOpen) handleNextSpread();
      if (e.key === 'ArrowLeft' && isOpen) handlePrevSpread();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, spreadIndex, totalSpreads]);

  const handleToggleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    sceneStateRef.current.targetOpen = next ? 1 : 0;
    engineApiRef.current?.setPreset('hero');
    engineApiRef.current?.requestRender();
  };

  const handleCloseBook = () => {
    if (!isOpen) return;
    setIsOpen(false);
    sceneStateRef.current.targetOpen = 0;
    engineApiRef.current?.setPreset('hero');
    engineApiRef.current?.requestRender();
  };

  const handlePrevSpread = () => {
    if (!isOpen) {
      handleToggleOpen();
      return;
    }
    if (spreadIndex <= 0) {
      handleCloseBook();
      return;
    }
    const next = spreadIndex - 1;
    setSpreadIndex(next);
    engineApiRef.current?.triggerFlip(next);
  };

  const handleNextSpread = () => {
    if (!isOpen) {
      handleToggleOpen();
      return;
    }
    if (spreadIndex >= totalSpreads - 1) return;
    const next = spreadIndex + 1;
    setSpreadIndex(next);
    engineApiRef.current?.triggerFlip(next);
  };

  const handleJumpSpread = (val: number) => {
    if (!isOpen) {
      setIsOpen(true);
      sceneStateRef.current.targetOpen = 1;
    }
    setSpreadIndex(val);
    engineApiRef.current?.triggerFlip(val);
  };

  pageClickRef.current = {
    onClickOpen: () => {
      if (!isOpen) handleToggleOpen();
    },
    onClickRightPage: () => {
      if (!isOpen) {
        handleToggleOpen();
      } else {
        handleNextSpread();
      }
    },
    onClickLeftPage: () => {
      if (!isOpen) {
        handleToggleOpen();
      } else {
        handlePrevSpread();
      }
    },
  };

  return (
    <div
      className={`fixed inset-0 z-[180] flex flex-col select-none ${
        darkStudio ? 'bg-[#161514] text-white' : 'bg-[#ded8cf] text-neutral-900'
      }`}
    >
      {/* Top minimal chrome (zero backdrop-filter over WebGL) */}
      <div
        className={`h-14 px-5 flex items-center justify-between border-b shrink-0 ${
          darkStudio ? 'bg-[#1b1918] border-white/10' : 'bg-[#eae5dd] border-black/10'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate">{coverConfig.title || 'Fotolivro 3D'}</h2>
            <p className={`text-[10px] uppercase tracking-[0.16em] ${darkStudio ? 'text-neutral-400' : 'text-neutral-600'}`}>
              Prévia Interativa 3D · {albumSize} cm · {totalSpreads} {totalSpreads === 1 ? 'lâmina' : 'lâminas'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDarkStudio((d) => !d)}
            className={`p-2 rounded-md border transition-colors cursor-pointer ${
              darkStudio
                ? 'border-white/15 hover:bg-white/10 text-neutral-200'
                : 'border-black/15 hover:bg-black/5 text-neutral-800'
            }`}
            title={darkStudio ? 'Mesa clara' : 'Mesa escura'}
          >
            {darkStudio ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
              darkStudio
                ? 'border-white/15 hover:bg-white/10 text-white'
                : 'border-black/15 hover:bg-black/5 text-neutral-900'
            }`}
          >
            <X className="w-4 h-4" /> Voltar
          </button>
        </div>
      </div>

      {/* 3D Viewport */}
      <div className="flex-1 relative overflow-hidden">
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {isLoadingTextures && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-md bg-black/75 text-white text-[10px] uppercase tracking-[0.18em]">
            Preparando texturas reais do álbum...
          </div>
        )}

        {contextLost && (
          <div className="absolute inset-0 bg-black/85 text-white flex flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm font-medium">Contexto gráfico 3D temporariamente interrompido.</p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-[#D4AF37] text-black text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              Fechar Prévia
            </button>
          </div>
        )}

        {/* Single collapsible bottom dock (no backdrop-filter over WebGL!) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[780px] z-20">
          <div
            className={`rounded-xl border shadow-2xl overflow-hidden ${
              darkStudio
                ? 'bg-[#1c1a19] border-white/12 text-white'
                : 'bg-[#f4f1ec] border-black/12 text-neutral-900'
            }`}
          >
            <div className="px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleOpen}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#D4AF37] hover:bg-[#e1bf54] text-black text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  {isOpen ? 'Fechar Capa' : 'Abrir Álbum'}
                </button>

                <div className={`flex items-center gap-1 rounded-md border px-1 py-0.5 ${darkStudio ? 'border-white/12 bg-black/30' : 'border-black/12 bg-white'}`}>
                  <button
                    type="button"
                    disabled={isOpen && spreadIndex === 0}
                    onClick={handlePrevSpread}
                    className="p-1 disabled:opacity-25 hover:text-[#D4AF37] cursor-pointer"
                    title="Lâmina anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-[11px] font-semibold tabular-nums px-2 min-w-[76px] text-center">
                    {isOpen ? `Lâm. ${spreadIndex + 1}/${totalSpreads}` : 'Capa'}
                  </span>
                  <button
                    type="button"
                    disabled={isOpen && spreadIndex >= totalSpreads - 1}
                    onClick={handleNextSpread}
                    className="p-1 disabled:opacity-25 hover:text-[#D4AF37] cursor-pointer"
                    title="Próxima lâmina"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-1 min-w-[140px] max-w-[230px]">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, totalSpreads - 1)}
                  value={spreadIndex}
                  onChange={(e) => handleJumpSpread(Number(e.target.value))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                  aria-label="Navegar entre lâminas"
                />
              </div>

              <button
                type="button"
                onClick={() => setDockExpanded((v) => !v)}
                className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
                  darkStudio ? 'border-white/10 hover:bg-white/10' : 'border-black/10 hover:bg-black/5'
                }`}
                title={dockExpanded ? 'Recolher controles' : 'Expandir controles'}
              >
                {dockExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>

            {dockExpanded && (
              <div
                className={`px-4 py-2.5 border-t flex items-center justify-between gap-4 flex-wrap text-[10px] ${
                  darkStudio ? 'border-white/10 bg-black/20' : 'border-black/10 bg-black/[0.025]'
                }`}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={`uppercase tracking-widest mr-1 ${darkStudio ? 'text-neutral-400' : 'text-neutral-500'}`}>
                    Câmera:
                  </span>
                  {([
                    { id: 'hero', label: 'Destaque' },
                    { id: 'front', label: 'Capa' },
                    { id: 'top', label: 'Topo' },
                    { id: 'spine', label: 'Lombada' },
                  ] as const).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => engineApiRef.current?.setPreset(p.id)}
                      className={`px-2.5 py-1 rounded border font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                        darkStudio
                          ? 'border-white/12 hover:bg-white/10 text-neutral-200'
                          : 'border-black/12 hover:bg-black/5 text-neutral-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => engineApiRef.current?.setPreset('hero')}
                    className={`p-1 rounded border cursor-pointer ${
                      darkStudio ? 'border-white/12 hover:bg-white/10' : 'border-black/12 hover:bg-black/5'
                    }`}
                    title="Resetar câmera"
                  >
                    <RotateCcw className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <Palette className="w-3 h-3 text-[#D4AF37]" />
                  {COVER_MATERIALS.map((mat) => (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() => {
                        setActiveMaterial(mat.id);
                        onUpdateCoverMaterial?.(mat.id);
                      }}
                      className={`px-2 py-1 rounded border font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                        activeMaterial === mat.id
                          ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]'
                          : darkStudio
                          ? 'border-white/10 text-neutral-400 hover:text-white'
                          : 'border-black/10 text-neutral-600 hover:text-black'
                      }`}
                    >
                      {mat.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
