import { FlashList } from "@shopify/flash-list";
import { Text, View } from "react-native";

import { TVFocusGuideView } from "@/components/tv-focus-guide";
import { Tile } from "@/components/Tile";
import type { Row as RowNode } from "@/sdui/schema";
import { Theme } from "@/theme";

type Props = RowNode & { autoFocusFirstItem?: boolean };

// The poster grows by (scale - 1) on focus, split evenly above/below its
// resting bounds — reserve that much extra room (plus title + margin) so a
// focused poster's top edge doesn't clip against the row above it.
const POSTER_OVERSHOOT = Theme.poster.height * (Theme.focus.scale - 1);
const ROW_HEIGHT = Theme.poster.height + POSTER_OVERSHOOT + 48;

export function Row({ data, autoFocusFirstItem }: Props) {
  return (
    <View className="mb-10">
      <Text className="mb-3 px-[6%] text-xl font-semibold text-white">
        {data.title}
      </Text>
      <TVFocusGuideView autoFocus style={{ height: ROW_HEIGHT }}>
        <FlashList
          horizontal
          data={data.items}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: "6%" as any,
            paddingTop: POSTER_OVERSHOOT / 2,
          }}
          renderItem={({ item, index }) => (
            <Tile {...item} hasTVPreferredFocus={autoFocusFirstItem && index === 0} />
          )}
        />
      </TVFocusGuideView>
    </View>
  );
}
