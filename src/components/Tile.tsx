import { Image } from "expo-image";
import { Pressable, Text } from "react-native";
import Animated from "react-native-reanimated";

import { useRunAction } from "@/sdui/actions";
import { useFocusRegistration } from "@/sdui/focus";
import { useFocusAnimation } from "@/sdui/useFocusAnimation";
import type { Tile as TileNode } from "@/sdui/schema";
import { Theme } from "@/theme";

type Props = TileNode & { hasTVPreferredFocus?: boolean };

export function Tile({ id, data, hasTVPreferredFocus }: Props) {
  const runAction = useRunAction();
  const { ref, onFocus: registerFocus } = useFocusRegistration(id);
  const { animatedStyle, onFocus, onBlur } = useFocusAnimation();

  return (
    <Pressable
      ref={ref}
      hasTVPreferredFocus={hasTVPreferredFocus}
      onPress={() => runAction(data.action)}
      onFocus={() => {
        registerFocus();
        onFocus();
      }}
      onBlur={onBlur}
      className="mr-4"
      style={{ width: Theme.poster.width }}
    >
      {/* Only the poster scales/glows on focus — the title stays put below
          it so it never gets clipped by the row's fixed-height container. */}
      <Animated.View
        className="overflow-hidden rounded-xl border-2 bg-surface"
        style={[
          { width: Theme.poster.width, height: Theme.poster.height },
          animatedStyle,
        ]}
      >
        <Image
          source={{ uri: data.posterUrl }}
          style={{ width: "100%", height: "100%" }}
          contentFit="cover"
          transition={200}
        />
      </Animated.View>
      <Text numberOfLines={1} className="mt-2 text-base font-medium text-white">
        {data.title}
      </Text>
    </Pressable>
  );
}
