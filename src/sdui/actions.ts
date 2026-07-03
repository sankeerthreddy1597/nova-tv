import { useRouter } from "expo-router";
import { useCallback } from "react";

import type { Action } from "@/sdui/schema";

const ROUTE_BY_TARGET: Record<string, string> = {
  detail: "/detail",
  player: "/player",
};

export function useRunAction() {
  const router = useRouter();

  return useCallback(
    (action: Action) => {
      const pathname =
        (action.target && ROUTE_BY_TARGET[action.target]) ??
        (action.type === "play" ? "/player" : "/detail");

      router.push({
        pathname: pathname as any,
        params: action.params as Record<string, string> | undefined,
      });
    },
    [router],
  );
}
