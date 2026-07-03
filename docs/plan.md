# PLAN.md — Nova TV: A Server-Driven UI Streaming App (Apple TV / Android TV)

> Claude Code handoff document. Build a portfolio-grade TV streaming app whose home
> screen is **server-driven** (the client renders whatever layout the backend describes),
> with a proper focus-managed grid and a clean, intentional visual design.
>
> The headline engineering story is **SDUI**: the client owns the _vocabulary_ (a fixed set
> of render primitives), the backend owns the _composition_ (which primitives, in what order,
> with what data). This mirrors the most important idea in how Netflix builds TV UI, without
> building a custom renderer.

---

## 0. Goals & non-goals

**Goals**

- Runs on Apple TV (tvOS simulator) and Android TV (emulator) from one codebase.
- Home screen is fully server-driven: a BFF returns a JSON tree; the client renders it.
- Robust **focus management** (D-pad / remote), including focus restoration on re-fetch.
- Detail screen + video playback.
- Deliberate visual design with clear focus states (scale + glow + border).
- Graceful handling of **unknown component types** (forward-compatibility) validated with Zod.

**Non-goals (keep scope tight for a portfolio piece)**

- No auth, no real user accounts, no payments.
- No real CDN/DRM video — use open sample streams.
- No personalization engine; the BFF just needs to _demonstrate_ it decides layout.

---

## 1. Tech stack (all confirmed current as of mid-2026)

| Concern          | Choice                                       | Notes                                                                  |
| ---------------- | -------------------------------------------- | ---------------------------------------------------------------------- |
| Framework        | Expo (SDK 56, RN 0.85) + `react-native-tvos` | CNG model: one codebase → mobile or TV                                 |
| Scaffold         | `create-expo-app -e with-router-tv`          | Official Expo TV template w/ Expo Router                               |
| Navigation       | Expo Router (file-based)                     | Comes with the template                                                |
| Styling / design | **NativeWind** (Tailwind for RN)             | `focus:` variant maps to TV onFocus/onBlur — ideal for TV focus states |
| Lists            | `@shopify/flash-list`                        | TV-supported, performant for large rows                                |
| Images           | `expo-image`                                 | TV-supported, caching + blurhash placeholders                          |
| Video            | `expo-video`                                 | TV-supported cross-platform playback                                   |
| Validation       | **Zod**                                      | Parse/validate the SDUI payload at the boundary                        |
| Data fetching    | TanStack Query                               | Caching, revalidation, focus-safe refetch                              |
| Backend (BFF)    | Next.js route handler (App Router)           | Assembles screen JSON from TMDB                                        |
| Content source   | TMDB API (free)                              | Metadata + artwork; sample MP4/HLS for playback                        |

> **Package manager:** use **yarn** — the react-native-tvos maintainers recommend it and
> warn against globally installing `react-native`/`react-native-tvos`.

---

## 2. Scaffolding (do this first, verify it boots before writing app code)

### 2.1 Create the project from the official TV template

```bash
npx create-expo-app NovaTV -e with-router-tv
cd NovaTV
```

This gives an Expo Router project already wired for TV (the `with-tv` variant exists too, but
we want Router for the multi-screen navigation).

### 2.2 Confirm the TV config plugin is present

`app.json` should already list it. If not:

```bash
npx expo install @react-native-tvos/config-tv -- --dev
```

Ensure `app.json` has:

```json
{ "plugins": ["@react-native-tvos/config-tv"] }
```

And `package.json` pins the TV fork + excludes it from version validation:

```json
{
  "dependencies": { "react-native": "npm:react-native-tvos@0.85-stable" },
  "expo": { "install": { "exclude": ["react-native"] } }
}
```

(Match the `-stable` line to the Expo SDK — SDK 56 → `0.85-stable`.)

### 2.3 Prebuild + run for TV

```bash
export EXPO_TV=1
npx expo prebuild --clean
npx expo run:ios      # Apple TV simulator (needs Xcode 16+, tvOS SDK 17+)
npx expo run:android  # Android TV emulator (create a TV AVD first)
```

> If tvOS SDK isn't installed: `xcodebuild -downloadAllPlatforms`.
> To go back to phone builds: `unset EXPO_TV && npx expo prebuild --clean`.

**Gate:** Do not proceed to Section 3 until the template boots on at least one TV target and
the remote D-pad moves focus between the template's default elements.

### 2.4 Add libraries

```bash
npx expo install nativewind tailwindcss @shopify/flash-list expo-image expo-video
yarn add zod @tanstack/react-query
```

Configure NativeWind per its RN setup (babel plugin + `tailwind.config.js` + global CSS).
Reference the `NativewindMultiplatform` example repo from react-native-tvos for the exact
TV wiring of `focus:` variants and custom focus scale factors.

---

## 3. The SDUI contract (build this BEFORE any UI — the contract is the artifact)

Define everything in `src/sdui/schema.ts` with Zod. This file is the single source of truth
shared conceptually by client and BFF.

### 3.1 Core principles (enforce these)

- Every node has a stable `id` and a closed-enum `type`.
- `type` (how to render) is separate from `data` (what to render).
- Payload is **versioned**.
- Actions are data: nodes carry an `action` describing intent; the client interprets it.
- Unknown `type` → render nothing (never crash). This enables shipping new components
  server-side before every client supports them.

### 3.2 Schema (target shape)

```ts
import { z } from "zod";

const Action = z.object({
  type: z.enum(["navigate", "play"]),
  target: z.string().optional(), // e.g. "detail"
  params: z.record(z.any()).optional(), // e.g. { videoId }
});

const Tile = z.object({
  type: z.literal("tile"),
  id: z.string(),
  data: z.object({
    title: z.string(),
    posterUrl: z.string().url(),
    action: Action,
  }),
});

const Row = z.object({
  type: z.literal("row"),
  id: z.string(),
  data: z.object({
    title: z.string(),
    items: z.array(Tile),
  }),
});

const Hero = z.object({
  type: z.literal("hero"),
  id: z.string(),
  data: z.object({
    title: z.string(),
    tagline: z.string().optional(),
    backdropUrl: z.string().url(),
    action: Action,
  }),
});

// Closed union — the client's known vocabulary.
const Component = z.discriminatedUnion("type", [Hero, Row, Tile]);

export const Screen = z.object({
  screen: z.string(),
  version: z.number(),
  components: z.array(z.unknown()), // parse leniently, filter unknowns (see renderer)
});
export type Screen = z.infer<typeof Screen>;
```

> Parse `components` as `unknown[]` at the top level, then attempt `Component.safeParse` per
> node so one unknown/new node type doesn't reject the whole screen.

---

## 4. The client renderer (registry pattern)

`src/sdui/registry.tsx`

```tsx
const registry = {
  hero: HeroBanner,
  row: Row,
  tile: Tile,
} as const;

function Node({ node }: { node: unknown }) {
  const parsed = Component.safeParse(node);
  if (!parsed.success) return null; // graceful unknown
  const El = registry[parsed.data.type];
  if (!El) return null;
  return <El {...(parsed.data as any)} />;
}

export function ScreenRenderer({ components }: { components: unknown[] }) {
  return (
    <>
      {components.map((n, i) => (
        <Node key={(n as any)?.id ?? i} node={n} />
      ))}
    </>
  );
}
```

The entire "engine" is this file plus the primitives. Everything else is making each
primitive good and handling focus.

---

## 5. Render primitives (3 to start)

Build these in `src/components/`:

1. **HeroBanner** — full-bleed backdrop (`expo-image`), title + tagline, one focusable
   "Play" button. Focused button gets `focus:scale-110 focus:border-white`.
2. **Row** — a title + a horizontal `FlashList` of Tiles. Must expose focus so the D-pad
   moves left/right through tiles and up/down between rows.
3. **Tile** — poster image in a focusable pressable. Focus state = scale up + glow/border
   - optional parallax (RNTV provides Apple-recommended parallax on tvOS).

Design tokens (put in `theme.ts` + tailwind config):

- Dark cinematic base (near-black background), one accent color.
- Focus = `scale 1.08–1.12` + 2px accent border + soft shadow/glow, `transition duration-200`.
- Generous 10% safe-area margins (TVs overscan).
- Large type; rows spaced for 10-foot readability.

---

## 6. Focus management (the genuinely hard/impressive part)

- Use `react-native-tvos` focus primitives (`TVFocusGuideView`, `hasTVPreferredFocus`,
  `onFocus`/`onBlur`) plus NativeWind `focus:` variants for styling.
- **Initial focus:** first tile of the first row (or the Hero Play button) on mount.
- **Focus restoration on re-fetch:** when TanStack Query revalidates the screen, do NOT
  yank focus to the top. Track the focused node `id` and restore it after the tree updates.
  Call this out explicitly in the README — it's the detail that reads as senior.
- Wrap rows in `TVFocusGuideView` so vertical navigation between rows is predictable even
  when rows have different lengths.

---

## 7. Screens (Expo Router)

```
app/
  _layout.tsx          # QueryClientProvider, theme, fonts
  index.tsx            # Home — fetches screen JSON, renders <ScreenRenderer/>
  detail.tsx           # Detail — title, backdrop, "Play" -> player
  player.tsx           # expo-video full-screen playback
```

- `index.tsx`: `useQuery(['screen','home'])` → BFF → `ScreenRenderer`. Show per-component
  skeletons while loading (the tree arrives before images).
- Actions: a `tile`/`hero` `action` of `navigate` pushes `/detail?...`; `play` pushes `/player`.
- Cache last good screen JSON so the app opens instantly, then revalidate.

---

## 8. The BFF (server-driven part)

A minimal Next.js App Router API that assembles the screen JSON — this is where you _show_
that the server decides layout.

```
bff/ (separate Next.js app, or /api route)
  app/api/screen/home/route.ts
```

Responsibilities:

1. Fetch a few TMDB endpoints (trending, top rated, by genre).
2. Decide **row order** (e.g., put "Trending" first) — this is the "personalization"
   demonstration hook. Add a `?variant=` query param that reorders rows to prove the client
   renders whatever it's told without code changes.
3. Emit JSON matching the Section 3 schema (map TMDB fields → `tile`/`hero`/`row`).
4. Include a Hero at the top chosen from trending.

Keep a **static fixture** (`fixtures/home.json`) too: the client should build and run against
the fixture before the BFF exists. Decoupling client from server via a static contract IS the
SDUI thesis — say this in the README.

---

## 9. Build order (do in sequence; each step should run before the next)

1. **Scaffold** from `with-router-tv`, boot on a TV target (Section 2). ✅ gate.
2. **Schema + Zod types** (Section 3). No UI yet.
3. **Renderer + registry** (Section 4) against `fixtures/home.json`.
4. **Three primitives** Hero / Row / Tile (Section 5) — static data.
5. **Focus management** (Section 6) — initial focus + row navigation.
6. **Detail + Player** screens (Section 7) via actions.
7. **BFF** (Section 8) — swap fixture for live TMDB-driven JSON; add `?variant=`.
8. **Focus restoration on refetch** + caching (Sections 6–7).
9. **Polish**: skeletons, empty/error states, README with architecture diagram.

---

## 10. README / portfolio framing (write this — it's half the value)

Explain, in order:

- **What SDUI is** and why TV pushed the industry toward it (slow OS update cycles →
  render layout from the server so you can change UI without shipping a new app).
- The **client-owns-vocabulary / server-owns-composition** split.
- The **unknown-type graceful degradation** and why it enables independent client/server release.
- The **focus engine** and focus-restoration-on-refetch decision.
- A diagram: `TMDB → BFF (assembles screen JSON) → TV client (registry renders tree)`.
- One paragraph: "How this relates to how Netflix builds TV apps" — React component model
  rendering to a TV target + server-driven layout, without a custom renderer.

---

## 11. Reference repos (for exact wiring — read, don't copy blindly)

- `expo/examples` → `with-router-tv` (scaffold baseline)
- `react-native-tvos/NativewindMultiplatform` (TV `focus:` styling, focus scale factors)
- `react-native-tvos/IgniteTV` and `SkiaMultiplatform` (structure references)
- Expo "Build apps for TV" guide (SDK/version compatibility table)

---

## 12. Gotchas to pre-empt

- Do NOT globally install `react-native`/`react-native-tvos` (linker errors on tvOS).
- Match `react-native-tvos@X-stable` to the Expo SDK's RN version.
- Always `npx expo prebuild --clean` when toggling `EXPO_TV`.
- Apple TV EAS features (login/build listing) are limited; local/tunneled packager is fine
  for dev.
- Overscan: keep interactive elements inside ~90% safe area.
- FlashList on TV: verify focus traversal works with your row `estimatedItemSize`.
