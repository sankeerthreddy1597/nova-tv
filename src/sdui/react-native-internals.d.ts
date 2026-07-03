// react-native-tvos doesn't ship types for this internal module, but it does
// export the native `focus` command we rely on in focus.ts to restore focus
// imperatively (see the comment there for why).
declare module "react-native/Libraries/Components/View/ViewNativeComponent" {
  import type { View } from "react-native";

  export const Commands: {
    focus: (viewRef: View | null) => void;
    setDestinations: (viewRef: View | null, destinations: (View | null)[]) => void;
  };
}
