import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from 'react';
import { useFocusEffect } from 'expo-router';
import {
  useAnimatedScrollHandler,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';

interface SlabMotion {
  clock: SharedValue<number>;
  scrollY: SharedValue<number>;
  push: SharedValue<number>;
  still: boolean;
}

const MotionContext = createContext<SlabMotion | null>(null);

// One clock and one scroll position per list, shared by all of its slabs.
// The clock stops when the tab is not on screen or Reduce Motion is on.
export function useSlabMotion() {
  const clock = useSharedValue(0);
  const scrollY = useSharedValue(0);
  const push = useSharedValue(0);
  const still = useReducedMotion();

  const frame = useFrameCallback((info) => {
    'worklet';
    const dt = Math.min(info.timeSincePreviousFrame ?? 16, 50);
    clock.value += dt;
    push.value *= Math.pow(0.9, dt / 16);
  }, false);

  useFocusEffect(
    useCallback(() => {
      frame.setActive(!still);
      return () => frame.setActive(false);
    }, [frame, still])
  );

  const onScroll = useAnimatedScrollHandler((e) => {
    const y = e.contentOffset.y;
    const next = push.value + (y - scrollY.value) * 0.05;
    push.value = Math.max(-10, Math.min(10, next));
    scrollY.value = y;
  });

  const motion = useMemo(
    () => ({ clock, scrollY, push, still }),
    [clock, scrollY, push, still]
  );
  return { motion, onScroll };
}

export function SlabMotionProvider({
  motion,
  children,
}: {
  motion: SlabMotion;
  children: ReactNode;
}) {
  return (
    <MotionContext.Provider value={motion}>{children}</MotionContext.Provider>
  );
}

export function useSlabMotionContext(): SlabMotion {
  const motion = useContext(MotionContext);
  if (!motion) throw new Error('Slab must be inside SlabMotionProvider');
  return motion;
}
