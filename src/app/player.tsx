import { useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { View } from "react-native";

import { resolveVideoUrl } from "@/sdui/sampleVideos";

type PlayerParams = {
  videoId?: string;
  title?: string;
};

export default function PlayerScreen() {
  const { videoId } = useLocalSearchParams<PlayerParams>();
  const source = resolveVideoUrl(videoId);

  const player = useVideoPlayer(source, (p) => {
    p.play();
  });

  return (
    <View className="flex-1 bg-black">
      <VideoView
        style={{ flex: 1 }}
        player={player}
        nativeControls
        contentFit="contain"
      />
    </View>
  );
}
