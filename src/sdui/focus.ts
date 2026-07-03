import { useEffect, useRef } from "react";
import type { View } from "react-native";
// react-native-tvos doesn't expose an imperative `.focus()` on refs publicly,
// but the underlying View native component supports a `focus` command (the
// same one react-native's own TVFocusGuideView uses internally for
// `setDestinations`). We use it to restore focus after a screen re-renders
// (e.g. on TanStack Query refetch) instead of letting the TV OS default back
// to the first focusable element.
// eslint-disable-next-line import/no-internal-modules
import { Commands } from "react-native/Libraries/Components/View/ViewNativeComponent";

type ViewRef = React.RefObject<View | null>;

const nodeRefs = new Map<string, ViewRef>();
let lastFocusedId: string | null = null;

export function useFocusRegistration(id: string) {
  const ref = useRef<View>(null);

  useEffect(() => {
    nodeRefs.set(id, ref);
    return () => {
      if (nodeRefs.get(id) === ref) nodeRefs.delete(id);
    };
  }, [id]);

  return {
    ref,
    onFocus: () => {
      lastFocusedId = id;
    },
  };
}

export function getLastFocusedId() {
  return lastFocusedId;
}

/**
 * Re-focus the last-known-focused node after the tree re-renders. Returns
 * whether a matching, currently-mounted node was found.
 */
export function restoreLastFocus(): boolean {
  if (!lastFocusedId) return false;
  const instance = nodeRefs.get(lastFocusedId)?.current;
  if (!instance) return false;
  Commands.focus(instance);
  return true;
}
