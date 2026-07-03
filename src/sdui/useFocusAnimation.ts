import { useCallback } from "react";
import {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { Theme } from "@/theme";

// NativeWind's `focus:` variant didn't reliably reset on blur for list items
// on tvOS (the previous focused tile's scale/border would stick after moving
// focus elsewhere). Driving the scale/border explicitly off onFocus/onBlur
// with Reanimated sidesteps that and gives us a genuinely smooth transition
// instead of a hard class toggle.
export function useFocusAnimation() {
  const progress = useSharedValue(0);

  const onFocus = useCallback(() => {
    progress.value = withTiming(1, { duration: Theme.focus.durationMs });
  }, [progress]);

  const onBlur = useCallback(() => {
    progress.value = withTiming(0, { duration: Theme.focus.durationMs });
  }, [progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + progress.value * (Theme.focus.scale - 1) }],
    borderColor: interpolateColor(
      progress.value,
      [0, 1],
      [Theme.colors.accentTransparent, Theme.colors.accent],
    ),
  }));

  return { animatedStyle, onFocus, onBlur };
}
