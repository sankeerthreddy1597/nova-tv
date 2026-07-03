import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { Pressable, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { useRunAction } from "@/sdui/actions";
import { useFocusRegistration } from "@/sdui/focus";
import { useFocusAnimation } from "@/sdui/useFocusAnimation";
import type { Hero as HeroNode } from "@/sdui/schema";

type Props = HeroNode & { hasTVPreferredFocus?: boolean };

export function HeroBanner({ id, data, hasTVPreferredFocus }: Props) {
  const runAction = useRunAction();
  const { ref, onFocus: registerFocus } = useFocusRegistration(id);
  const { animatedStyle, onFocus, onBlur } = useFocusAnimation();

  return (
    <View className="mb-10 h-[65vh] w-full justify-end overflow-hidden bg-surface">
      <Image
        source={{ uri: data.backdropUrl }}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        contentFit="cover"
        transition={200}
      />
      <LinearGradient
        colors={["transparent", "rgba(5,5,10,0.85)", "#05050A"]}
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
      />
      <View className="px-[6%] pb-10">
        <Text className="mb-2 text-5xl font-bold text-white">{data.title}</Text>
        {data.tagline ? (
          <Text className="mb-6 max-w-2xl text-lg text-textSecondary">
            {data.tagline}
          </Text>
        ) : null}
        <Pressable
          ref={ref}
          hasTVPreferredFocus={hasTVPreferredFocus}
          onPress={() => runAction(data.action)}
          onFocus={() => {
            registerFocus();
            onFocus();
          }}
          onBlur={onBlur}
          className="self-start"
        >
          <Animated.View
            className="rounded-lg border-2 bg-white/90 px-8 py-3"
            style={animatedStyle}
          >
            <Text className="text-lg font-semibold text-black">▶  Play</Text>
          </Animated.View>
        </Pressable>
      </View>
    </View>
  );
}
