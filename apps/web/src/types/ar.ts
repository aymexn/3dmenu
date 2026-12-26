export type OperatingSystem = 'android' | 'ios' | 'desktop' | 'unknown';

export type InAppBrowserId =
  | 'instagram'
  | 'facebook'
  | 'tiktok'
  | 'snapchat'
  | 'linkedin'
  | 'x'
  | 'line'
  | 'wechat'
  | 'generic-webview'
  | null;

export interface InAppBrowserInfo {
  isInApp: boolean;
  appId: InAppBrowserId;
  appLabel: string | null;
  recommendedBrowser: 'Chrome' | 'Safari' | 'Chrome or Safari';
}

export type ArLaunchMode = 'webxr' | 'scene-viewer' | 'quick-look' | 'none';

export interface ArCapabilityReport {
  ready: boolean;
  os: OperatingSystem;
  isMobile: boolean;
  isSafariIos: boolean;
  isChromeAndroid: boolean;
  webXrSupported: boolean;
  quickLookSupported: boolean;
  sceneViewerLikelySupported: boolean;
  preferredMode: ArLaunchMode;
  supportedModes: ArLaunchMode[];
  notes: string[];
  exitsBrowserWhenLaunching: boolean;
  inAppBrowser: InAppBrowserInfo;
}

export type ArViewerPhase =
  | 'pending'
  | 'initializing'
  | 'loading'
  | 'ready'
  | 'error'
  | 'missing';

export type ArSessionState =
  | 'not-presenting'
  | 'session-started'
  | 'object-placed'
  | 'failed';
