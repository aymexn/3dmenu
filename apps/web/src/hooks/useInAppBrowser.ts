'use client';

import { useEffect, useState } from 'react';
import type { InAppBrowserInfo } from '@/types/ar';
import { detectInAppBrowser, detectOperatingSystem } from '@/lib/device-detection';

const DEFAULT_IN_APP_STATE: InAppBrowserInfo = {
  isInApp: false,
  appId: null,
  appLabel: null,
  recommendedBrowser: 'Chrome or Safari',
};

export function useInAppBrowser(): InAppBrowserInfo {
  const [info, setInfo] = useState<InAppBrowserInfo>(DEFAULT_IN_APP_STATE);

  useEffect(() => {
    const userAgent = navigator.userAgent || '';
    const maxTouchPoints = navigator.maxTouchPoints || 0;
    const os = detectOperatingSystem(userAgent, maxTouchPoints);
    setInfo(detectInAppBrowser(userAgent, os));
  }, []);

  return info;
}
