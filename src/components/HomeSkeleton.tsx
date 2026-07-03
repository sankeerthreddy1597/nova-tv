import { View } from "react-native";

import { Theme } from "@/theme";

function SkeletonRow() {
  return (
    <View className="mb-10">
      <View className="mb-3 ml-[6%] h-6 w-40 rounded bg-surface" />
      <View className="flex-row px-[6%]">
        {Array.from({ length: 5 }).map((_, index) => (
          <View
            key={index}
            className="mr-4 rounded-xl bg-surface"
            style={{ width: Theme.poster.width, height: Theme.poster.height }}
          />
        ))}
      </View>
    </View>
  );
}

// Mimics the shape of a hero + rows so the layout doesn't jump once real
// data (and images) arrive — the screen tree resolves fast, images are what
// take time.
export function HomeSkeleton() {
  return (
    <View className="flex-1 bg-base">
      <View className="mb-10 h-[65vh] w-full bg-surface" />
      <SkeletonRow />
      <SkeletonRow />
    </View>
  );
}
