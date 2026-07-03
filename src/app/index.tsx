import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { ScrollView, Text, View } from "react-native";

import { HomeSkeleton } from "@/components/HomeSkeleton";
import { fetchHomeScreen } from "@/sdui/fetchScreen";
import { restoreLastFocus } from "@/sdui/focus";
import { ScreenRenderer } from "@/sdui/registry";

export default function HomeScreen() {
  const { data, isLoading, isError, dataUpdatedAt } = useQuery({
    queryKey: ["screen", "home"],
    queryFn: () => fetchHomeScreen(),
  });

  const hasLoadedOnce = useRef(false);

  useEffect(() => {
    if (!data) return;
    if (!hasLoadedOnce.current) {
      // First load: initial focus is handled by ScreenRenderer itself.
      hasLoadedOnce.current = true;
      return;
    }
    // A refetch replaced the screen tree — restore focus to wherever the
    // viewer was instead of snapping back to the top of the screen.
    const raf = requestAnimationFrame(() => restoreLastFocus());
    return () => cancelAnimationFrame(raf);
  }, [dataUpdatedAt, data]);

  if (isLoading) {
    return <HomeSkeleton />;
  }

  if (isError || !data) {
    return (
      <View className="flex-1 items-center justify-center bg-base px-[10%]">
        <Text className="text-center text-lg text-white">
          Couldn't load the home screen. Check your connection and try again.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      className="flex-1 bg-base"
      contentContainerStyle={{ paddingBottom: 64 }}
    >
      <ScreenRenderer components={data.components} />
    </ScrollView>
  );
}
