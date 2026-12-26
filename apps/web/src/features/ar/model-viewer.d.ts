import type { DetailedHTMLProps, HTMLAttributes, RefObject } from 'react';

export interface ModelViewerElement extends HTMLElement {
  src?: string;
  'ios-src'?: string;
  poster?: string;
  alt?: string;
  ar?: boolean;
  'ar-modes'?: string;
  'ar-scale'?: 'auto' | 'fixed';
  'camera-controls'?: boolean;
  'shadow-intensity'?: string;
  'environment-image'?: string;
  'auto-rotate'?: boolean;
  reveal?: 'auto' | 'manual';
  loading?: 'auto' | 'lazy' | 'eager';
  canActivateAR?: boolean;
  activateAR?: () => Promise<void> | void;
  resetTurntableRotation?: (theta?: number) => void;
  turntableRotation?: number;
  jumpCameraToGoal?: () => void;
}

export type ModelViewerIntrinsicProps = DetailedHTMLProps<
  HTMLAttributes<ModelViewerElement> & {
    ref?: RefObject<ModelViewerElement | null>;
    src?: string;
    'ios-src'?: string;
    poster?: string;
    alt?: string;
    ar?: boolean;
    'ar-modes'?: string;
    'ar-scale'?: 'auto' | 'fixed';
    'camera-controls'?: boolean;
    'shadow-intensity'?: string;
    'shadow-softness'?: string;
    exposure?: string;
    'environment-image'?: string;
    'auto-rotate'?: boolean;
    'auto-rotate-delay'?: string;
    'rotation-per-second'?: string;
    'interaction-prompt'?: 'auto' | 'none';
    'touch-action'?: string;
    reveal?: 'auto' | 'manual';
    loading?: 'auto' | 'lazy' | 'eager';
    'disable-pan'?: boolean;
    'camera-orbit'?: string;
    'field-of-view'?: string;
    'min-camera-orbit'?: string;
    'max-camera-orbit'?: string;
  },
  ModelViewerElement
>;

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': ModelViewerIntrinsicProps;
    }
  }
}

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': ModelViewerIntrinsicProps;
    }
  }
}

export {};
