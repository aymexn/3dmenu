import React from 'react';
import { Composition } from 'remotion';
import { WelcomeHeroLoop } from './compositions/WelcomeHeroLoop';
import {
  DEFAULT_WELCOME_HERO_PROPS,
  WELCOME_HERO_DURATION_FRAMES,
  WELCOME_HERO_FPS,
  type WelcomeHeroLoopProps,
} from './types';

export const RemotionRoot: React.FC = () => {
  const defaultProps: WelcomeHeroLoopProps = DEFAULT_WELCOME_HERO_PROPS;

  return (
    <>
      <Composition
        id="WelcomeHeroLoop"
        component={WelcomeHeroLoop}
        durationInFrames={WELCOME_HERO_DURATION_FRAMES}
        fps={WELCOME_HERO_FPS}
        width={720}
        height={1280}
        defaultProps={defaultProps}
      />

      <Composition
        id="WelcomeHeroLoopSquare"
        component={WelcomeHeroLoop}
        durationInFrames={WELCOME_HERO_DURATION_FRAMES}
        fps={WELCOME_HERO_FPS}
        width={1080}
        height={1080}
        defaultProps={defaultProps}
      />
    </>
  );
};
