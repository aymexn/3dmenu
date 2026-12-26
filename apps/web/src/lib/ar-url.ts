const SAFE_RELATIVE_PREFIX = '/';
const IOS_NO_SCALE_FRAGMENT = '#allowsContentScaling=0';

function isSafeHttpOrRelativeUrl(value: string): boolean {
  if (!value) {
    return false;
  }
  if (value.startsWith(SAFE_RELATIVE_PREFIX) && !value.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function appendCacheBust(rawPath: string, version: string | null): string {
  if (!isSafeHttpOrRelativeUrl(rawPath)) {
    throw new Error(`Refusing unsafe asset URL: ${rawPath}`);
  }
  const hashIndex = rawPath.indexOf('#');
  const withoutHash = hashIndex === -1 ? rawPath : rawPath.slice(0, hashIndex);
  const hashPart = hashIndex === -1 ? '' : rawPath.slice(hashIndex + 1);
  if (!version) {
    return rawPath;
  }
  const safeVersion = encodeURIComponent(version);
  const separator = withoutHash.includes('?') ? '&' : '?';
  const withQuery = `${withoutHash}${separator}v=${safeVersion}`;
  return hashPart ? `${withQuery}#${hashPart}` : withQuery;
}

/**
 * Generates an iOS Quick Look USDZ URL with #allowsContentScaling=0 so physical
 * scale remains locked at 1:1 on supported iPhone and iPad devices.
 */
export function buildIosQuickLookUrl(usdzPath: string, version: string | null): string {
  if (!isSafeHttpOrRelativeUrl(usdzPath)) {
    throw new Error(`Refusing unsafe USDZ URL: ${usdzPath}`);
  }
  const hashIndex = usdzPath.indexOf('#');
  const withoutHash = hashIndex === -1 ? usdzPath : usdzPath.slice(0, hashIndex);
  if (!withoutHash.toLowerCase().endsWith('.usdz')) {
    throw new Error(`USDZ URL must reference a .usdz file: ${usdzPath}`);
  }
  const versioned = appendCacheBust(withoutHash, version);
  return `${versioned}${IOS_NO_SCALE_FRAGMENT}`;
}

export function validateShareableUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (!parsed.hostname) {
      return null;
    }
    // Strip ephemeral fragments to keep QR payload compact and clean.
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return null;
  }
}
