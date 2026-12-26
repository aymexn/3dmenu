import type {
  ArCapabilityReport,
  ArLaunchMode,
  InAppBrowserId,
  InAppBrowserInfo,
  OperatingSystem,
} from '@/types/ar';

export interface DeviceDetectionInput {
  userAgent: string;
  maxTouchPoints: number;
  supportsQuickLookRel: boolean;
  supportsWebXrImmersiveAr: boolean;
}

const IN_APP_PATTERNS: ReadonlyArray<{
  id: Exclude<InAppBrowserId, null | 'generic-webview'>;
  label: string;
  regex: RegExp;
}> = [
  { id: 'instagram', label: 'Instagram', regex: /Instagram/i },
  { id: 'facebook', label: 'Facebook', regex: /FBAN|FBAV|FB_IAB|FBIOS|FB4A|Messenger/i },
  { id: 'tiktok', label: 'TikTok', regex: /TikTok|musical_ly|BytedanceWebview|ByteLocale/i },
  { id: 'snapchat', label: 'Snapchat', regex: /Snapchat/i },
  { id: 'linkedin', label: 'LinkedIn', regex: /LinkedInApp/i },
  { id: 'x', label: 'X', regex: /Twitter/i },
  { id: 'line', label: 'LINE', regex: /\bLine\//i },
  { id: 'wechat', label: 'WeChat', regex: /MicroMessenger/i },
];

export function detectOperatingSystem(userAgent: string, maxTouchPoints: number): OperatingSystem {
  if (/Android/i.test(userAgent)) {
    return 'android';
  }
  if (/iPhone|iPad|iPod/i.test(userAgent)) {
    return 'ios';
  }
  // iPadOS 13+ reports Macintosh in the UA string with multi-touch support.
  if (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) {
    return 'ios';
  }
  if (/Windows|Macintosh|Linux|CrOS/i.test(userAgent)) {
    return 'desktop';
  }
  return 'unknown';
}

export function detectInAppBrowser(
  userAgent: string,
  os: OperatingSystem,
): InAppBrowserInfo {
  const recommendedBrowser =
    os === 'ios' ? 'Safari' : os === 'android' ? 'Chrome' : 'Chrome or Safari';

  for (const pattern of IN_APP_PATTERNS) {
    if (pattern.regex.test(userAgent)) {
      return {
        isInApp: true,
        appId: pattern.id,
        appLabel: pattern.label,
        recommendedBrowser,
      };
    }
  }

  // Android WebView marker ("; wv")
  if (os === 'android' && /;\s*wv\)|Version\/\d+\.\d+.*Chrome\//i.test(userAgent)) {
    return {
      isInApp: true,
      appId: 'generic-webview',
      appLabel: 'an embedded browser',
      recommendedBrowser: 'Chrome',
    };
  }

  // iOS WKWebView: AppleWebKit present, missing Safari/, and not a known full browser.
  if (
    os === 'ios' &&
    /AppleWebKit/i.test(userAgent) &&
    !/Safari\//i.test(userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(userAgent)
  ) {
    return {
      isInApp: true,
      appId: 'generic-webview',
      appLabel: 'an embedded browser',
      recommendedBrowser: 'Safari',
    };
  }

  return {
    isInApp: false,
    appId: null,
    appLabel: null,
    recommendedBrowser,
  };
}

export function evaluateArCapabilities(input: DeviceDetectionInput): ArCapabilityReport {
  const os = detectOperatingSystem(input.userAgent, input.maxTouchPoints);
  const inAppBrowser = detectInAppBrowser(input.userAgent, os);
  const isMobile = os === 'android' || os === 'ios';

  const isSafariIos =
    os === 'ios' &&
    /Safari/i.test(input.userAgent) &&
    !/CriOS|FxiOS|EdgiOS|OPiOS/i.test(input.userAgent) &&
    !inAppBrowser.isInApp;

  const isChromeAndroid =
    os === 'android' &&
    /Chrome\//i.test(input.userAgent) &&
    !/EdgA|OPR|SamsungBrowser|DuckDuckGo/i.test(input.userAgent) &&
    !inAppBrowser.isInApp;

  const webXrSupported = input.supportsWebXrImmersiveAr;
  const quickLookSupported = input.supportsQuickLookRel && os === 'ios';
  // Scene Viewer availability depends on Google Play Services for AR (ARCore),
  // which cannot be reliably detected from JS before launching the intent.
  const sceneViewerLikelySupported = os === 'android' && !inAppBrowser.isInApp;

  const supportedModes: ArLaunchMode[] = [];
  if (webXrSupported) {
    supportedModes.push('webxr');
  }
  if (sceneViewerLikelySupported) {
    supportedModes.push('scene-viewer');
  }
  if (quickLookSupported) {
    supportedModes.push('quick-look');
  }

  let preferredMode: ArLaunchMode = 'none';
  if (os === 'ios' && quickLookSupported) {
    preferredMode = 'quick-look';
  } else if (webXrSupported) {
    preferredMode = 'webxr';
  } else if (sceneViewerLikelySupported) {
    preferredMode = 'scene-viewer';
  } else if (quickLookSupported) {
    preferredMode = 'quick-look';
  }

  const notes: string[] = [];
  if (inAppBrowser.isInApp) {
    notes.push(
      `You are inside ${inAppBrowser.appLabel ?? 'an in-app browser'}. Embedded webviews frequently restrict camera and native AR launching.`,
    );
  }
  if (os === 'ios') {
    notes.push(
      quickLookSupported
        ? 'Apple AR Quick Look requires a USDZ asset and opens outside the browser tab.'
        : 'This iOS browser did not advertise Quick Look AR support. Try Safari for best results.',
    );
  } else if (os === 'android') {
    if (webXrSupported) {
      notes.push('WebXR immersive-ar is supported in-browser on this device.');
    } else {
      notes.push('WebXR immersive-ar was not reported; Scene Viewer may be used instead.');
    }
    if (sceneViewerLikelySupported) {
      notes.push(
        'Google Scene Viewer opens as a native Android app outside the browser and requires ARCore compatibility.',
      );
    }
  } else {
    notes.push('Tabletop AR is designed for compatible iOS and Android phones.');
  }

  const exitsBrowserWhenLaunching =
    preferredMode === 'scene-viewer' || preferredMode === 'quick-look';

  return {
    ready: true,
    os,
    isMobile,
    isSafariIos,
    isChromeAndroid,
    webXrSupported,
    quickLookSupported,
    sceneViewerLikelySupported,
    preferredMode,
    supportedModes,
    notes,
    exitsBrowserWhenLaunching,
    inAppBrowser,
  };
}

export function getExternalBrowserInstructions(info: InAppBrowserInfo): string {
  if (info.recommendedBrowser === 'Safari') {
    return 'Tap the menu icon (••• or share icon) and choose "Open in Safari" or "Open in Browser".';
  }
  if (info.recommendedBrowser === 'Chrome') {
    return 'Tap the menu icon (⋮ or •••) and choose "Open in Chrome" or "Open in external browser".';
  }
  return 'Tap the menu icon and open this page in Chrome or Safari.';
}

export function checkQuickLookSupport(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const anchor = document.createElement('a');
  return Boolean(anchor.relList && typeof anchor.relList.supports === 'function' && anchor.relList.supports('ar'));
}

export async function checkWebXrImmersiveArSupport(): Promise<boolean> {
  if (typeof navigator === 'undefined') {
    return false;
  }
  const xr = (navigator as Navigator & { xr?: { isSessionSupported?: (mode: string) => Promise<boolean> } }).xr;
  if (!xr || typeof xr.isSessionSupported !== 'function') {
    return false;
  }
  try {
    return await xr.isSessionSupported('immersive-ar');
  } catch {
    return false;
  }
}

export function createInitialCapabilityReport(): ArCapabilityReport {
  return {
    ready: false,
    os: 'unknown',
    isMobile: false,
    isSafariIos: false,
    isChromeAndroid: false,
    webXrSupported: false,
    quickLookSupported: false,
    sceneViewerLikelySupported: false,
    preferredMode: 'none',
    supportedModes: [],
    notes: [],
    exitsBrowserWhenLaunching: false,
    inAppBrowser: {
      isInApp: false,
      appId: null,
      appLabel: null,
      recommendedBrowser: 'Chrome or Safari',
    },
  };
}
