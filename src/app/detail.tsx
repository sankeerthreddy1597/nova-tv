import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Pressable, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { DEFAULT_VIDEO_ID } from "@/sdui/sampleVideos";
import { useFocusAnimation } from "@/sdui/useFocusAnimation";

type DetailParams = {
  id?: string;
  title?: string;
  tagline?: string;
  backdropUrl?: string;
  posterUrl?: string;
  videoId?: string;
};

export default function DetailScreen() {
  const params = useLocalSearchParams<DetailParams>();
  const router = useRouter();
  const { animatedStyle, onFocus, onBlur } = useFocusAnimation();

  const play = () =>
    router.push({
      pathname: "/player",
      params: { videoId: params.videoId ?? DEFAULT_VIDEO_ID, title: params.title ?? "" },
    });

  return (
    <ScrollView className="flex-1 bg-base">
      <View className="h-[70vh] w-full justify-end overflow-hidden bg-surface">
        {params.backdropUrl ? (
          <Image
            source={{ uri: params.backdropUrl }}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
            contentFit="cover"
            transition={200}
          />
        ) : null}
        <LinearGradient
          colors={["transparent", "rgba(5,5,10,0.85)", "#05050A"]}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        />
        <View className="px-[6%] pb-12">
          <Text className="mb-3 text-5xl font-bold text-white">
            {params.title}
          </Text>
          {params.tagline ? (
            <Text className="mb-8 max-w-2xl text-lg text-textSecondary">
              {params.tagline}
            </Text>
          ) : null}
          <Pressable
            hasTVPreferredFocus
            onPress={play}
            onFocus={onFocus}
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
    </ScrollView>
  );
}
