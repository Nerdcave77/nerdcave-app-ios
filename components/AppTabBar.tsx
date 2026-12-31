import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { BottomTabBar, type BottomTabBarProps } from 'expo-router/js-tabs';
import { COLORS } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { useShowsSideRail } from '@/hooks/useIsWide';

// App tab bar. On regular iPhones this renders the standard bottom bar,
// unchanged. On the iPhone Duo (open or folded) and iPad the tab buttons
// move to a vertical rail on the right side of the screen, paired with
// tabBarPosition: 'right' in the tabs layout so the content sits to the
// left of the rail instead of underneath it.
export default function AppTabBar(props: BottomTabBarProps) {
  const { colors } = useTheme();
  const rail = useShowsSideRail();
  const { height } = useWindowDimensions();

  if (!rail) {
    return <BottomTabBar {...props} />;
  }

  // Short screens (Duo sideways) get tighter buttons so the first one still
  // clears the status bar.
  const buttonPadding = height < 560 ? 7 : 12;

  const { state, descriptors, insets, emitter, navigateToTab } = props;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.rail,
        {
          backgroundColor: colors.cardDeep,
          paddingTop: Math.max(insets.top, 12),
          paddingBottom: Math.max(insets.bottom, 12) + 8,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const options = descriptors[route.key].options;
        const focused = state.index === index;
        const color = focused
          ? options.tabBarActiveTintColor ?? COLORS.yellow
          : options.tabBarInactiveTintColor ?? 'rgba(255,255,255,0.55)';
        const label =
          typeof options.tabBarLabel === 'string'
            ? options.tabBarLabel
            : options.title ?? route.name;

        // Press handling matches the stock SDK 58 BottomTabBar exactly:
        // emit tabPress on the bar's own emitter, then navigateToTab.
        // (Build 25 crashed on every rail tab tap: it reached for
        // descriptors[route.key].navigation emit/navigate, which is not
        // how this tab implementation works.)
        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };
        const onLongPress = () => {
          emitter.emit({ type: 'tabLongPress', target: route.key });
        };

        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            onLongPress={onLongPress}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
            testID={options.tabBarButtonTestID}
            style={[styles.button, { paddingVertical: buttonPadding }]}
          >
            {options.tabBarIcon?.({ focused, color, size: 26 })}
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.label, { color }]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: {
    width: 88,
    backgroundColor: COLORS.cardDeep,
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.12)',
    // Buttons sit at the bottom: the Duo's wifi and battery icons are drawn
    // over the top of the rail and covered News Feed when it was centered.
    justifyContent: 'flex-end',
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 11,
  },
});
