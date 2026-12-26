import type { VideoConfig } from 'remotion';

export type WelcomeHeroLoopProps = {
  /**
   * Relative path inside apps/video-studio/public/ (e.g. "models/pepsi.glb"),
   * or null to render the deterministic studio metallic placeholder.
   */
  modelStaticPath: string | null;
  eyebrowText: string;
  headlineText: string;
  footerText: string;
};

export const WELCOME_HERO_FPS = 30;
export const WELCOME_HERO_DURATION_FRAMES = 180; // 6 seconds at 30 FPS

export const DEFAULT_WELCOME_HERO_PROPS: WelcomeHeroLoopProps = {
  modelStaticPath: null,
  eyebrowText: 'TABLETOP AUGMENTED REALITY',
  headlineText: 'BLACK & WHITE BURGER',
  footerText: 'BLACK & WHITE BURGER • MONS',
};

export function getNormalizedProgress(
  frame: number,
  config: Pick<VideoConfig, 'durationInFrames'>,
): number {
  if (config.durationInFrames <= 0) {
    return 0;
  }
  return (frame % config.durationInFrames) / config.durationInFrames;
}
