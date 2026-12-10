import { User } from 'firebase/auth';

export type AccessSource = 'framepro' | 'frameplus' | 'admin' | 'none';

export function isUserAdmin(user: any, userProfile: any): boolean {
  if (!user && !userProfile) return false;

  const email = (user?.email || userProfile?.email || '').toLowerCase().trim();
  const isMaster =
    email === 'felipemachadophotography@gmail.com' ||
    email === 'isabelefelipefotografias@gmail.com' ||
    email === 'mariaisabelsocial@gmail.com';

  return Boolean(
    isMaster ||
    user?.role === 'admin' ||
    user?.isAdmin === true ||
    userProfile?.role === 'admin' ||
    userProfile?.isAdmin === true
  );
}

export function getCollectionStorageBytes(collection: any): number {
  if (!collection) return 0;

  // Galleries hosted on the user's own Google Drive do not consume FramePlus cloud storage
  if (collection.storageProvider === 'google_drive') {
    return 0;
  }

  // If explicitly calculated and saved
  if (typeof collection.totalStorageBytes === 'number' && collection.totalStorageBytes > 0) {
    return collection.totalStorageBytes;
  }

  let total = 0;
  const mediaSizes = collection.mediaSizes || {};
  const mediaMetadata = collection.mediaMetadata || [];

  if (Array.isArray(collection.media)) {
    for (const item of collection.media) {
      if (typeof item === 'object' && item?.size) {
        total += Number(item.size);
      } else if (typeof item === 'string') {
        if (mediaSizes[item] && typeof mediaSizes[item] === 'number') {
          total += Number(mediaSizes[item]);
        } else {
          const meta = Array.isArray(mediaMetadata) ? mediaMetadata.find((m: any) => m?.url === item) : null;
          if (meta?.size) {
            total += Number(meta.size);
          } else {
            // Realistic average size for high-resolution gallery photos (3.5 MB each)
            total += 3.5 * 1024 * 1024;
          }
        }
      }
    }
  }

  if (collection.image && typeof collection.image === 'string' && !collection.media?.includes(collection.image)) {
    total += 1.8 * 1024 * 1024;
  }

  return total;
}

export interface StorageInfo {
  totalBytes: number;
  totalMB: number;
  totalGB: number;
  baseGB: number;
  extraGB: number;
  limitGB: number;
  limitMB: number;
  percent: number;
  formattedUsed: string;
  formattedLimit: string;
  formattedPercent: string;
  isOverLimit: boolean;
  storagePlanName: string;
}

export function getResolvedStorageQuota(userProfile: any): {
  baseGB: number;
  extraGB: number;
  limitGB: number;
  storagePlanName: string;
} {
  const baseGB =
    typeof userProfile?.baseStorageGB === 'number' && userProfile.baseStorageGB > 0
      ? Number(userProfile.baseStorageGB)
      : 3;
  const extraGB =
    typeof userProfile?.extraStorageGB === 'number' && userProfile.extraStorageGB > 0
      ? Number(userProfile.extraStorageGB)
      : 0;
  const explicitLimit = Number(userProfile?.storageLimitGB || userProfile?.storageGB || 0);
  const stackedLimit = baseGB + extraGB;
  const limitGB = Math.max(3, explicitLimit > 0 ? Math.max(explicitLimit, stackedLimit) : stackedLimit);

  const storagePlanName =
    userProfile?.storagePlanName ||
    userProfile?.planName ||
    (extraGB > 0 ? `Basic (3 GB) + ${extraGB} GB` : 'Basic (3 GB)');

  return {
    baseGB,
    extraGB: Math.max(extraGB, Math.max(0, limitGB - baseGB)),
    limitGB,
    storagePlanName,
  };
}

export function calculateUserStorage(collections: any[] | null | undefined, userProfile: any): StorageInfo {
  const safeCollections = collections || [];
  const totalBytes = safeCollections.reduce((acc: number, c: any) => acc + getCollectionStorageBytes(c), 0);
  const totalMB = totalBytes / (1024 * 1024);
  const totalGB = totalBytes / (1024 * 1024 * 1024);

  const { baseGB, extraGB, limitGB, storagePlanName } = getResolvedStorageQuota(userProfile);
  const limitMB = limitGB * 1024;
  const percent = limitMB > 0 ? Math.min(100, (totalMB / limitMB) * 100) : 0;

  let formattedUsed = '';
  if (totalGB >= 1) {
    formattedUsed = `${totalGB.toFixed(2)} GB`;
  } else if (totalMB >= 0.1) {
    formattedUsed = `${totalMB.toFixed(1)} MB`;
  } else if (totalBytes > 0) {
    formattedUsed = `${(totalBytes / 1024).toFixed(0)} KB`;
  } else {
    formattedUsed = `0 MB`;
  }

  let formattedLimit = '';
  if (limitGB >= 1024) {
    const tb = limitGB / 1024;
    formattedLimit = Number.isInteger(tb) ? `${tb} TB` : `${tb.toFixed(1)} TB`;
  } else {
    formattedLimit = `${limitGB} GB`;
  }

  return {
    totalBytes,
    totalMB,
    totalGB,
    baseGB,
    extraGB,
    limitGB,
    limitMB,
    percent,
    formattedUsed,
    formattedLimit,
    formattedPercent: `${percent.toFixed(1)}%`,
    isOverLimit: percent >= 100,
    storagePlanName,
  };
}

function parseValidDate(value: any): Date | null {
  if (!value) return null;
  if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    const ms = value < 1e12 ? value * 1000 : value;
    const d = new Date(ms);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === 'string' && value.trim()) {
    const d = new Date(value.trim());
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

export function getEffectiveAccessExpiration(userProfile: any): Date | null {
  if (!userProfile) return null;

  const candidates: Date[] = [];
  const fpExp = parseValidDate(userProfile.frameProExpiresAt);
  const standaloneExp = parseValidDate(userProfile.standaloneExpiresAt);
  const directExp = parseValidDate(userProfile.expiresAt);

  if (fpExp) candidates.push(fpExp);
  if (standaloneExp) candidates.push(standaloneExp);
  if (directExp) candidates.push(directExp);

  if (candidates.length > 0) {
    return candidates.reduce((latest, cur) => (cur.getTime() > latest.getTime() ? cur : latest));
  }

  // Fallback for legacy profiles that only had createdAt + trialDays > 0
  const trialDays = userProfile.trialDays !== undefined ? Number(userProfile.trialDays) : 0;
  if (Number.isFinite(trialDays) && trialDays > 0 && userProfile.createdAt) {
    const created = parseValidDate(userProfile.createdAt);
    if (created) {
      return new Date(created.getTime() + trialDays * 24 * 60 * 60 * 1000);
    }
  }

  return null;
}

export function getUserExpirationDate(userProfile: any): Date {
  const effective = getEffectiveAccessExpiration(userProfile);
  return effective || new Date(0);
}

export function getUserDaysRemaining(userProfile: any): number {
  if (!userProfile) return 0;
  const expDate = getEffectiveAccessExpiration(userProfile);
  if (!expDate) return 0;
  const diffMs = expDate.getTime() - Date.now();
  if (diffMs <= 0) return 0;
  return Math.ceil(diffMs / (24 * 60 * 60 * 1000));
}

export function getAccessSource(userProfile: any, user?: any): AccessSource {
  if (isUserAdmin(user, userProfile)) return 'admin';
  if (!userProfile) return 'none';

  const fpExp = parseValidDate(userProfile.frameProExpiresAt);
  const standaloneExp = parseValidDate(userProfile.standaloneExpiresAt);
  const now = Date.now();
  const fpActive = Boolean(fpExp && fpExp.getTime() > now);
  const standaloneActive = Boolean(standaloneExp && standaloneExp.getTime() > now);

  if (fpActive && (!standaloneActive || fpExp!.getTime() >= standaloneExp!.getTime())) {
    return 'framepro';
  }
  if (standaloneActive) {
    return 'frameplus';
  }

  if (userProfile.accessSource === 'framepro' || userProfile.accessSource === 'frameplus') {
    const exp = getEffectiveAccessExpiration(userProfile);
    if (exp && exp.getTime() > now) return userProfile.accessSource;
  }

  const directExp = getEffectiveAccessExpiration(userProfile);
  if (directExp && directExp.getTime() > now) {
    return userProfile.crmId || userProfile.authSource === 'framepro_sso' ? 'framepro' : 'frameplus';
  }

  return 'none';
}

export function getAccessSourceLabel(userProfile: any, user?: any): string {
  const source = getAccessSource(userProfile, user);
  switch (source) {
    case 'admin':
      return 'Administrador (Acesso Total)';
    case 'framepro':
      return 'FramePro (Sincronizado)';
    case 'frameplus':
      return 'Frame+ (Acesso Direto)';
    default:
      return 'Sem Plano de Uso Ativo';
  }
}

export function hasActiveAppAccess(userProfile: any, user?: any): boolean {
  if (isUserAdmin(user, userProfile)) return true;
  if (!userProfile) return false;
  const status = String(userProfile.status || 'Ativo').toLowerCase();
  if (status === 'inativo' || status === 'blocked' || status === 'banned') return false;
  return getUserDaysRemaining(userProfile) > 0;
}

export function isTrialExpired(userProfile: any): boolean {
  if (!userProfile) return false;
  if (isUserAdmin(null, userProfile)) return false;
  return !hasActiveAppAccess(userProfile);
}

export function getTrialDaysRemaining(userProfile: any): number {
  if (!userProfile) return 0;
  if (isUserAdmin(null, userProfile)) return 999;
  return Math.max(0, getUserDaysRemaining(userProfile));
}
