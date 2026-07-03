import type { ComponentType } from "react";

import { HeroBanner } from "@/components/HeroBanner";
import { Row } from "@/components/Row";
import { Tile } from "@/components/Tile";
import { Component } from "@/sdui/schema";

// The entire "engine": a closed vocabulary the client knows how to render.
// Adding a primitive means adding it here (and to schema.ts) — nothing else
// in the app needs to change for the backend to start using it.
const registry = {
  hero: HeroBanner,
  row: Row,
  tile: Tile,
} as const;

function Node({ node, autoFocus }: { node: unknown; autoFocus: boolean }) {
  const parsed = Component.safeParse(node);
  if (!parsed.success) {
    // Unknown/invalid type -> render nothing, never crash. This is what lets
    // the backend ship new component types ahead of client support.
    if (__DEV__) {
      console.warn("[sdui] dropping unknown/invalid node:", parsed.error.message);
    }
    return null;
  }

  const El = registry[parsed.data.type] as ComponentType<any>;
  const focusProp =
    parsed.data.type === "row"
      ? { autoFocusFirstItem: autoFocus }
      : { hasTVPreferredFocus: autoFocus };

  return <El {...parsed.data} {...focusProp} />;
}

export function ScreenRenderer({ components }: { components: unknown[] }) {
  // Initial focus (Section 6): first hero's Play button, or first row's
  // first tile — whichever component appears first on the screen.
  const firstFocusableIndex = components.findIndex((n) => {
    const type = (n as { type?: unknown } | null)?.type;
    return type === "hero" || type === "row" || type === "tile";
  });

  return (
    <>
      {components.map((node, index) => (
        <Node
          key={(node as { id?: string } | null)?.id ?? index}
          node={node}
          autoFocus={index === firstFocusableIndex}
        />
      ))}
    </>
  );
}
