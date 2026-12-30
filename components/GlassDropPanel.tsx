import { useCallback, useEffect, useState } from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { SymbolView } from 'expo-symbols';
import * as WebBrowser from 'expo-web-browser';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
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

const PANEL_EASE = Easing.bezier(0.2, 0.9, 0.2, 1);

export default function GlassDropPanel({
  drop,
  reduceMotion,
  reduceTransparency,
  onClose,
}: {
  drop: Drop | null;
  reduceMotion: boolean;
  reduceTransparency: boolean;
  onClose: () => void;
}) {
  const progress = useSharedValue(0);
  const [rendered, setRendered] = useState<Drop | null>(drop);
  const visible = !!drop;
  const shown = drop ?? rendered;
  const destination = shown ? dropDestination(shown) : null;
  const imageUrl = shown ? dropImageUrl(shown) : null;

  useEffect(() => {
    if (drop) setRendered(drop);
    progress.value = withTiming(visible ? 1 : 0, {
      duration: reduceMotion ? 0 : 500,
      easing: PANEL_EASE,
    });
    if (!drop) {
      const timer = setTimeout(
        () => setRendered(null),
        reduceMotion ? 0 : 500
      );
      return () => clearTimeout(timer);
    }
  }, [drop, progress, reduceMotion, visible]);

  const openDestination = useCallback(() => {
    if (destination) WebBrowser.openBrowserAsync(destination);
  }, [destination]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - progress.value) * 420 }],
  }));

  if (!shown) return null;

  return (
    <Modal
      visible={visible || !!rendered}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        </Animated.View>
        <Animated.View style={[styles.panelWrap, panelStyle]}>
          {reduceTransparency ? (
            <View style={[styles.panel, styles.panelSolid]} />
          ) : (
            <BlurView
              intensity={22}
              tint="dark"
              style={styles.panel}
            />
          )}
          <View style={styles.panelContent}>
            <View style={styles.handle} />
            <View style={styles.artFrame}>
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.artImage} />
              ) : (
                <LinearGradient
                  colors={[...dropCategoryGradient(shown.type)]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.artFallback}
                >
                  <SymbolView
                    name={dropCategoryIcon(shown.type)}
                    tintColor="rgba(255,255,255,0.92)"
                    size={48}
                    fallback={
                      <Text style={styles.artFallbackIcon}>
                        {shown.type === 'physical' ? '▦' : shown.type === 'comics' ? '▤' : '✦'}
                      </Text>
                    }
                  />
                </LinearGradient>
              )}
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.date}>
                {formatDropDate(shown.date, shown.timeLabel, shown.status).toUpperCase()}
              </Text>
              {!isTbaDrop(shown) && (
                <View style={styles.countdown}>
                  <Text style={styles.countdownText}>
                    {timeUntil(shown.date, shown.status)}
                  </Text>
                </View>
              )}
            </View>
            <Text style={styles.title}>{shown.name}</Text>
            <Text
              style={[
                styles.status,
                shown.status === 'confirmed'
                  ? styles.statusConfirmed
                  : shown.status === 'rumor'
                    ? styles.statusRumor
                    : styles.statusWatch,
              ]}
            >
              {shown.status === 'confirmed'
                ? 'CONFIRMED'
                : shown.status === 'rumor'
                  ? 'RUMOR'
                  : 'WATCH'}
            </Text>
            <Text style={styles.details}>
              {shown.brand} · {dropTypeLabel(shown.type)}
            </Text>
            <View style={styles.actions}>
              <DropRemindButton dropId={shown.id} variant="glass" />
              <Pressable
                onPress={openDestination}
                style={styles.goButton}
                disabled={!destination}
              >
                <Text style={styles.goText}>Go to drop</Text>
              </Pressable>
            </View>
            <Pressable onPress={onClose} style={styles.close}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(2,13,36,0.45)',
  },
  panelWrap: {
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
    overflow: 'hidden',
  },
  panel: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    borderTopLeftRadius: 38,
    borderTopRightRadius: 38,
  },
  panelSolid: {
    backgroundColor: '#17396f',
  },
  panelContent: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 28,
    backgroundColor: 'rgba(2,13,36,0.28)',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.35)',
    marginBottom: 14,
  },
  artFrame: {
    height: 176,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 14,
    backgroundColor: '#0a2450',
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
    fontSize: 42,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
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
  title: {
    marginTop: 8,
    color: '#ffffff',
    fontSize: 21,
    fontWeight: '700',
    lineHeight: 26,
  },
  status: {
    marginTop: 8,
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
    marginTop: 16,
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
  close: {
    alignSelf: 'center',
    marginTop: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  closeText: {
    color: '#d5e0f7',
    fontSize: 14,
    fontWeight: '600',
  },
});
