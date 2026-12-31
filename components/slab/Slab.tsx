import { memo, useEffect, useMemo, useState } from 'react';
import {
  Image,
  PanResponder,
  PixelRatio,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ART, type SlabArt } from '@/components/slab/art';
import { fitBox, fitLine, lineCount, lineWidth } from '@/components/slab/fit';
import { useSlabMotionContext } from '@/components/slab/motion';

// The case was 3D-rendered at 11 angles, -15 to 15 degrees in steps of 3.
// Its card window is see-through apart from the glare, so any picture can sit
// behind the glass. All slabs share these 11 images.
const CASES = [
  require('@/assets/images/slab/case-0.png'),
  require('@/assets/images/slab/case-1.png'),
  require('@/assets/images/slab/case-2.png'),
  require('@/assets/images/slab/case-3.png'),
  require('@/assets/images/slab/case-4.png'),
  require('@/assets/images/slab/case-5.png'),
  require('@/assets/images/slab/case-6.png'),
  require('@/assets/images/slab/case-7.png'),
  require('@/assets/images/slab/case-8.png'),
  require('@/assets/images/slab/case-9.png'),
  require('@/assets/images/slab/case-10.png'),
];
const STEP = 3;
const MAX = 15;

// Design size of the slab in points; everything scales from the width.
export const SLAB_W = 178;
export const SLAB_H = 290;

export interface SlabProps {
  width: number;
  /** Position in the list, so neighbours do not move in step. */
  index: number;
  band: string;
  line1: string;
  line2?: string;
  big?: string;
  unit?: string;
  art: SlabArt;
  imageUrl?: string;
  title: string;
  meta?: string;
  metaColor?: string;
  titleSize?: number;
  onPress?: () => void;
  accessibilityLabel: string;
  accessibilityRole?: 'button' | 'link';
}

function Slab({
  width,
  index,
  band,
  line1,
  line2,
  big,
  unit,
  art,
  imageUrl,
  title,
  meta,
  metaColor,
  titleSize = 13,
  onPress,
  accessibilityLabel,
  accessibilityRole = 'button',
}: SlabProps) {
  const { clock, scrollY, push, still } = useSlabMotionContext();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [imageUrl]);

  const s = width / SLAB_W;
  const height = SLAB_H * s;
  const frameW = PixelRatio.roundToNearestPixel(278 * s);
  const frameH = PixelRatio.roundToNearestPixel(390 * s);
  const perspective = 1319 * s;
  const side = index % 2 ? 1 : -1;
  const lead = index === 0;

  const drag = useSharedValue(0);
  const held = useSharedValue(0);

  const yaw = useDerivedValue(() => {
    const idle = still
      ? 0
      : Math.sin(clock.value / (lead ? 1700 : 2300) + index * 1.7) *
          (lead ? 8 : 3) +
        side * Math.sin(scrollY.value / 260 + index * 0.9) * (lead ? 4 : 7) +
        side * push.value;
    const y = idle * (1 - held.value) + drag.value;
    return Math.max(-MAX, Math.min(MAX, y));
  });
  const frame = useDerivedValue(() => Math.round(yaw.value / STEP));

  const floatStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: still ? 0 : Math.sin(clock.value / 1500 + index * 1.3) * 3,
      },
    ],
  }));
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ perspective }, { rotateY: `${yaw.value}deg` }],
  }));
  const caseStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective },
      { rotateY: `${yaw.value - frame.value * STEP}deg` },
    ],
  }));
  const stripStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -(frame.value + MAX / STEP) * frameW }],
  }));

  // Sideways drags turn the slab; vertical ones still scroll the list.
  const pan = useMemo(() => {
    let from = 0;
    const release = () => {
      drag.value = withSpring(0, { damping: 9, stiffness: 60 });
      held.value = withTiming(0, { duration: 700 });
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 6 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderGrant: () => {
        from = yaw.value;
        drag.value = from;
        held.value = 1;
      },
      onPanResponderMove: (_, g) => {
        drag.value = Math.max(-MAX, Math.min(MAX, from + g.dx * 0.2));
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderRelease: release,
      onPanResponderTerminate: release,
    });
  }, [drag, held, yaw]);

  const px = (n: number) => n * s;
  const small = Math.max(9.5, px(11));
  // Shrink text that would not fit, so nothing on the slab gets cut off.
  const bigText = big ?? '';
  const bigSize = px(bigText.length > 4 ? 17 : 22);
  const bigWidth = bigText
    ? lineWidth(bigText, bigSize) +
      (unit ? lineWidth(` ${unit}`, small) : 0) +
      4
    : 0;
  const lineSize = (text: string) => fitLine(text, px(140) - bigWidth, small);
  const line1Size = line2 ? lineSize(line1) : small;
  const line2Size = line2 ? lineSize(line2) : small;
  // The plate text may scale up to 1.1 with the system text size.
  const plateW = px(124) / 1.1;
  const metaSize = meta ? fitLine(meta, plateW, small) : small;
  const metaLines = meta ? Math.min(2, lineCount(meta, plateW, metaSize)) : 0;
  const titlePx = fitBox(
    title,
    plateW,
    (px(70) - px(3)) / 1.1 - metaLines * metaSize * 1.25,
    px(titleSize),
  );
  const showPhoto = !!imageUrl && !failed;

  return (
    <View style={{ width, height }} {...pan.panHandlers}>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessible
        accessibilityRole={onPress ? accessibilityRole : undefined}
        accessibilityLabel={accessibilityLabel}
        style={styles.fill}
      >
        <Animated.View style={[styles.fill, floatStyle]}>
          {/* iOS depth-sorts tilted siblings, so the half of a layer turned
              away would vanish behind the case. A plain View around each layer
              flattens its tilt and keeps the order: card, case, text. */}
          <View collapsable={false} style={styles.fill}>
            <Animated.View style={[styles.fill, cardStyle]}>
              <Image
                source={showPhoto ? { uri: imageUrl } : ART[art].image}
                onError={showPhoto ? () => setFailed(true) : undefined}
                resizeMode="cover"
                style={{
                  position: 'absolute',
                  left: px(20),
                  top: px(77),
                  width: px(138),
                  height: px(120),
                  backgroundColor: ART[art].plate,
                }}
              />
              <View
                style={{
                  position: 'absolute',
                  left: px(20),
                  top: px(199),
                  width: px(138),
                  height: px(75),
                  backgroundColor: ART[art].plate,
                }}
              />
            </Animated.View>
          </View>

          <View collapsable={false} pointerEvents="none" style={styles.fill}>
            <Animated.View
              style={[
                styles.case,
                {
                  left: px(89) - frameW / 2,
                  top: px(145) - frameH / 2,
                  width: frameW,
                  height: frameH,
                },
                caseStyle,
              ]}
            >
              <Animated.View
                style={[
                  styles.strip,
                  { width: frameW * CASES.length },
                  stripStyle,
                ]}
              >
                {CASES.map((source, i) => (
                  <Image
                    key={i}
                    source={source}
                    fadeDuration={0}
                    style={{ width: frameW, height: frameH }}
                  />
                ))}
              </Animated.View>
            </Animated.View>
          </View>

          <View collapsable={false} pointerEvents="none" style={styles.fill}>
            <Animated.View style={[styles.fill, cardStyle]}>
              <Text
                maxFontSizeMultiplier={1}
                numberOfLines={1}
                style={[
                  styles.band,
                  {
                    right: px(20),
                    top: px(13.5),
                    fontSize: px(7.5),
                    lineHeight: px(10),
                  },
                ]}
              >
                {band}
              </Text>
              <View
                style={[
                  styles.label,
                  { left: px(19), right: px(19), top: px(27), height: px(34) },
                ]}
              >
                <View style={styles.lines}>
                  <Text
                    maxFontSizeMultiplier={1}
                    numberOfLines={line2 ? 1 : 2}
                    style={[
                      styles.line,
                      { fontSize: line1Size, lineHeight: line1Size * 1.25 },
                    ]}
                  >
                    {line1}
                  </Text>
                  {!!line2 && (
                    <Text
                      maxFontSizeMultiplier={1}
                      numberOfLines={1}
                      style={[
                        styles.line,
                        { fontSize: line2Size, lineHeight: line2Size * 1.25 },
                      ]}
                    >
                      {line2}
                    </Text>
                  )}
                </View>
                {!!big && (
                  <Text
                    maxFontSizeMultiplier={1}
                    numberOfLines={1}
                    style={[styles.big, { fontSize: bigSize }]}
                  >
                    {big}
                    {!!unit && (
                      <Text style={{ fontSize: small, letterSpacing: 0 }}>
                        {' '}
                        {unit}
                      </Text>
                    )}
                  </Text>
                )}
              </View>
              <View
                style={[
                  styles.plate,
                  { left: px(27), right: px(27), top: px(202), height: px(70) },
                ]}
              >
                <Text
                  maxFontSizeMultiplier={1.1}
                  numberOfLines={5}
                  style={[
                    styles.title,
                    { fontSize: titlePx, lineHeight: titlePx * 1.2 },
                  ]}
                >
                  {title}
                </Text>
                {!!meta && (
                  <Text
                    maxFontSizeMultiplier={1.1}
                    numberOfLines={2}
                    style={[
                      styles.meta,
                      {
                        fontSize: metaSize,
                        lineHeight: metaSize * 1.25,
                        marginTop: px(3),
                      },
                      !!metaColor && { color: metaColor },
                    ]}
                  >
                    {meta}
                  </Text>
                )}
              </View>
            </Animated.View>
          </View>
        </Animated.View>
      </Pressable>
    </View>
  );
}

export default memo(Slab);

const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  case: { position: 'absolute', overflow: 'hidden' },
  strip: { flexDirection: 'row' },
  band: { position: 'absolute', color: '#ffd60a', fontWeight: '800' },
  label: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  lines: { flexShrink: 1 },
  line: { color: '#0a1c40', fontWeight: '700' },
  big: {
    flexShrink: 0,
    color: '#0a1c40',
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  plate: { position: 'absolute', justifyContent: 'center' },
  title: { color: '#ffffff', fontWeight: '700' },
  meta: { color: '#dbe4f8', fontWeight: '600' },
});
