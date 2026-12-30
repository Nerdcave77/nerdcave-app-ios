import { useCallback, useEffect } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import Animated, {
  Easing,
  measure,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import {
  formatDropDate,
  isTbaDrop,
  timeUntil,
  type Drop,
} from '@/lib/api';
import { dropDestination } from '@/lib/brands';
import {
  dropCategoryGradient,
  dropCategoryIcon,
  dropImageUrl,
  dropTypeLabel,
} from '@/lib/drop-art';
import DropRemindButton from '@/components/DropRemindButton';

const TILE_EASE = Easing.bezier(0.2, 0.8, 0.2, 1);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function StatusLabel({ status }: { status: Drop['status'] }) {
  const label =
    status === 'confirmed' ? 'CONFIRMED' : status === 'rumor' ? 'RUMOR' : 'WATCH';
  return (
    <Text
      style={[
        styles.status,
        status === 'confirmed'
          ? styles.statusConfirmed
          : status === 'rumor'
            ? styles.statusRumor
            : styles.statusWatch,
      ]}
    >
      {label}
    </Text>
  );
}

function DropArt({
  drop,
  height,
  float,
  reduceMotion,
  tiltX,
  tiltY,
}: {
  drop: Drop;
  height: number;
  float: boolean;
  reduceMotion: boolean;
  tiltX: SharedValue<number>;
  tiltY: SharedValue<number>;
}) {
  const imageUrl = dropImageUrl(drop);
  const floatY = useSharedValue(0);

  useEffect(() => {
    if (!float || reduceMotion) {
      floatY.value = 0;
      return;
    }
    floatY.value = withRepeat(
      withTiming(-7, { duration: 2500, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, [float, floatY, reduceMotion]);

  const artStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tiltY.value },
      { translateY: -tiltX.value + floatY.value },
    ],
  }));

  return (
    <View style={[styles.artFrame, { height }]}>
      <Animated.View style={[styles.artInner, artStyle]}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.artImage} />
        ) : (
          <LinearGradient
            colors={[...dropCategoryGradient(drop.type)]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.artFallback}
          >
            <SymbolView
              name={dropCategoryIcon(drop.type)}
              tintColor="rgba(255,255,255,0.92)"
              size={height > 140 ? 54 : 36}
              fallback={
                <Text style={styles.artFallbackIcon}>
                  {drop.type === 'physical' ? '▦' : drop.type === 'comics' ? '▤' : '✦'}
                </Text>
              }
            />
          </LinearGradient>
        )}
      </Animated.View>
    </View>
  );
}

export default function GlassDropTile({
  drop,
  size,
  width,
  scrollY,
  screenHeight,
  reduceMotion,
  reduceTransparency,
  onPress,
}: {
  drop: Drop;
  size: 'main' | 'small';
  width: number;
  scrollY: SharedValue<number>;
  screenHeight: number;
  reduceMotion: boolean;
  reduceTransparency: boolean;
  onPress: () => void;
}) {
  const tileRef = useAnimatedRef<Animated.View>();
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const scale = useSharedValue(1);
  const destination = dropDestination(drop);
  const main = size === 'main';
  const artHeight = main ? 176 : 112;

  const openDestination = useCallback(() => {
    if (destination) WebBrowser.openBrowserAsync(destination);
  }, [destination]);

  const resetTouch = () => {
    touchX.value = withTiming(0, { duration: 350, easing: TILE_EASE });
    touchY.value = withTiming(0, { duration: 350, easing: TILE_EASE });
    scale.value = withTiming(1, { duration: 180, easing: TILE_EASE });
  };

  const onTouchMove = (event: GestureResponderEvent) => {
    if (reduceMotion) return;
    const { locationX, locationY } = event.nativeEvent;
    const nx = Math.max(-1, Math.min(1, (locationX / Math.max(width, 1) - 0.5) * 2));
    const ny = Math.max(
      -1,
      Math.min(1, (locationY / Math.max(artHeight + 120, 1) - 0.5) * 2)
    );
    touchY.value = nx * 9;
    touchX.value = -ny * 7;
  };

  const tileStyle = useAnimatedStyle(() => {
    if (reduceMotion) {
      return { transform: [{ scale: scale.value }] };
    }
    const measured = measure(tileRef);
    let scrollRotX = 0;
    if (measured) {
      const tileCenter = measured.pageY + measured.height / 2;
      scrollRotX = (screenHeight / 2 - tileCenter) / 30;
      if (scrollRotX > 9) scrollRotX = 9;
      if (scrollRotX < -9) scrollRotX = -9;
    }
    // Read scrollY so this style recomputes while the list moves.
    const _scroll = scrollY.value;
    void _scroll;
    return {
      transform: [
        { perspective: 900 },
        { rotateX: `${scrollRotX + touchX.value}deg` },
        { rotateY: `${touchY.value}deg` },
        { scale: scale.value },
      ],
    };
  });

  return (
    <Animated.View
      ref={tileRef}
      style={[{ width }, styles.tileOuter]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.shadowPlate,
          reduceTransparency && styles.shadowWrapSolid,
        ]}
      />
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => {
          if (!reduceMotion) {
            scale.value = withTiming(0.97, { duration: 90 });
          }
        }}
        onPressOut={resetTouch}
        onTouchMove={onTouchMove}
        style={[styles.tile, tileStyle]}
      >
        {reduceTransparency ? (
          <View style={styles.solidFill} />
        ) : (
          <>
            <LinearGradient
              colors={[
                'rgba(255,255,255,0.24)',
                'rgba(255,255,255,0.08)',
                'rgba(255,255,255,0.12)',
              ]}
              locations={[0, 0.42, 1]}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.85, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={['rgba(255,255,255,0.30)', 'rgba(255,255,255,0)']}
              start={{ x: 0.5, y: 0 }}
              end={{ x: 0.5, y: 0.34 }}
              style={styles.highlight}
            />
            <View style={styles.edgeTop} />
            <View style={styles.edgeLeft} />
            <View style={styles.edgeBottom} />
          </>
        )}

        <DropArt
          drop={drop}
          height={artHeight}
          float={main}
          reduceMotion={reduceMotion}
          tiltX={touchX}
          tiltY={touchY}
        />

        <View style={styles.body}>
          <View style={[styles.metaRow, !main && styles.metaRowSmall]}>
            <Text style={styles.date} numberOfLines={main ? 1 : 2}>
              {formatDropDate(drop.date, drop.timeLabel, drop.status).toUpperCase()}
            </Text>
            {!isTbaDrop(drop) && (
              <View style={styles.countdown}>
                <Text style={styles.countdownText}>
                  {timeUntil(drop.date, drop.status)}
                </Text>
              </View>
            )}
          </View>
          <Text
            style={main ? styles.titleMain : styles.titleSmall}
            numberOfLines={main ? 3 : 2}
          >
            {drop.name}
          </Text>
          <StatusLabel status={drop.status} />
          <Text style={styles.details} numberOfLines={1}>
            {drop.brand} · {dropTypeLabel(drop.type)}
          </Text>
          {main && (
            <View
              style={styles.actions}
              onStartShouldSetResponder={() => true}
            >
              <DropRemindButton dropId={drop.id} variant="glass" />
              {!!destination && (
                <Pressable onPress={openDestination} style={styles.goButton}>
                  <Text style={styles.goText}>Go to drop</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </AnimatedPressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tileOuter: {
    marginBottom: 16,
  },
  shadowPlate: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    bottom: 2,
    borderRadius: 28,
    backgroundColor: 'rgba(2,13,36,0.35)',
    shadowColor: '#000000',
    shadowOpacity: 0.67,
    shadowOffset: { width: 0, height: 22 },
    shadowRadius: 30,
  },
  shadowWrapSolid: {
    shadowOpacity: 0.35,
  },
  tile: {
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  solidFill: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#17396f',
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '34%',
  },
  edgeTop: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.63)',
  },
  edgeLeft: {
    position: 'absolute',
    top: 1,
    bottom: 1,
    left: 1,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  edgeBottom: {
    position: 'absolute',
    bottom: 1,
    left: 1,
    right: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  artFrame: {
    marginTop: 9,
    marginHorizontal: 9,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#0a2450',
  },
  artInner: {
    flex: 1,
  },
  artImage: {
    width: '100%',
    height: '100%',
  },
  artFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artFallbackIcon: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 36,
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRowSmall: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  date: {
    flex: 1,
    color: '#ffd60a',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  countdown: {
    backgroundColor: 'rgba(2,13,36,0.72)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minWidth: 92,
    alignItems: 'center',
  },
  countdownText: {
    color: '#ffd60a',
    fontSize: 13,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  titleMain: {
    marginTop: 6,
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 26,
  },
  titleSmall: {
    marginTop: 6,
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 19,
  },
  status: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  statusConfirmed: {
    color: '#5df0a0',
  },
  statusRumor: {
    color: '#fdba74',
  },
  statusWatch: {
    color: 'rgba(255,255,255,0.6)',
  },
  details: {
    marginTop: 4,
    color: '#d5e0f7',
    fontSize: 13,
  },
  actions: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  goButton: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  goText: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    fontWeight: '600',
  },
});
