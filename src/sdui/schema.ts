import { z } from "zod";

/**
 * The SDUI contract: the client owns this vocabulary (type + shape of each
 * node), the backend owns composition (which nodes, in what order, with what
 * data). Unknown/invalid nodes are dropped by the renderer, never crash it —
 * see registry.tsx.
 */

export const Action = z.object({
  type: z.enum(["navigate", "play"]),
  target: z.string().optional(),
  params: z.record(z.string(), z.any()).optional(),
});
export type Action = z.infer<typeof Action>;

export const Tile = z.object({
  type: z.literal("tile"),
  id: z.string(),
  data: z.object({
    title: z.string(),
    posterUrl: z.string(),
    action: Action,
  }),
});
export type Tile = z.infer<typeof Tile>;

export const Row = z.object({
  type: z.literal("row"),
  id: z.string(),
  data: z.object({
    title: z.string(),
    items: z.array(Tile),
  }),
});
export type Row = z.infer<typeof Row>;

export const Hero = z.object({
  type: z.literal("hero"),
  id: z.string(),
  data: z.object({
    title: z.string(),
    tagline: z.string().optional(),
    backdropUrl: z.string(),
    action: Action,
  }),
});
export type Hero = z.infer<typeof Hero>;

// Closed union — the client's known vocabulary. Adding a new primitive means
// adding a branch here AND to the registry; the backend can start emitting a
// new type before the client ships support for it without breaking anything.
export const Component = z.discriminatedUnion("type", [Hero, Row, Tile]);
export type Component = z.infer<typeof Component>;

export const Screen = z.object({
  screen: z.string(),
  version: z.number(),
  // Parsed leniently at the top level; each node is validated individually
  // by the renderer so one unknown/new node type doesn't reject the screen.
  components: z.array(z.unknown()),
});
export type Screen = z.infer<typeof Screen>;
