'use client';

import { useEffect, useState } from 'react';
import type { ArCapabilityReport } from '@/types/ar';
import {
  checkQuickLookSupport,
  checkWebXrImmersiveArSupport,
  createInitialCapabilityReport,
  evaluateArCapabilities,
} from '@/lib/device-detection';

export function useArCapabilities(): ArCapabilityReport {
  const [capabilities, setCapabilities] = useState<ArCapabilityReport>(
    createInitialCapabilityReport,
  );

  useEffect(() => {
    let active = true;

    async function probe() {
      const userAgent = navigator.userAgent || '';
      const maxTouchPoints = navigator.maxTouchPoints || 0;
      const supportsQuickLookRel = checkQuickLookSupport();
      const supportsWebXrImmersiveAr = await checkWebXrImmersiveArSupport();

      if (!active) {
        return;
      }

      setCapabilities(
        evaluateArCapabilities({
          userAgent,
          maxTouchPoints,
          supportsQuickLookRel,
          supportsWebXrImmersiveAr,
        }),
      );
    }

    void probe();

    return () => {
      active = false;
    };
  }, []);

  return capabilities;
}
