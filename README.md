# Nova TV

A server-driven UI (SDUI) streaming app for Apple TV and Android TV, built with Expo +
`react-native-tvos`. The home screen is not a fixed layout shipped in the app binary — it's a
JSON tree assembled by a backend-for-frontend (BFF) and rendered by a small, fixed set of
client-owned primitives.

```
TMDB  →  BFF (assembles screen JSON)  →  TV client (registry renders the tree)
```

## Why server-driven UI

TV platforms update on a much slower cycle than phones: App Store / Play Store review for a TV
app can take days, and users update TV apps far less eagerly than mobile ones. If "what's on the
home screen" lives in client code, changing it (reordering rows, testing a new layout, reacting
to a licensing change) means shipping a new binary and waiting for the fleet to update — the
same pressure that pushed Netflix, and most large TV apps, toward rendering layout the server
decides rather than the client.

SDUI splits that problem in two:

- **The client owns the vocabulary** — a fixed, closed set of render primitives (`hero`, `row`,
  `tile`), each with a stable shape validated by Zod ([`src/sdui/schema.ts`](src/sdui/schema.ts)).
- **The backend owns the composition** — which primitives appear, in what order, with what data
  ([`bff/app/api/screen/home/route.ts`](bff/app/api/screen/home/route.ts)).

The client never hardcodes "Trending Now goes first." The BFF decides that, and can change it
(see `?variant=`) without a client release.

## Unknown-type graceful degradation

`Screen.components` is parsed as `unknown[]`, then each node is validated individually against
the closed `Component` union in [`src/sdui/registry.tsx`](src/sdui/registry.tsx). A node with a
type the client doesn't recognize — or one that fails validation — is dropped silently instead of
crashing the screen or rejecting the whole payload.

This is what lets the two sides release independently: the BFF can start emitting a new
component type (say, a `carousel`) before any client build knows how to render it. Older clients
just skip it; newer clients pick it up. Without this, every new primitive would require a
lockstep client-and-server deploy.

## The focus engine

TV navigation is D-pad/remote-driven, not touch, so focus state has to be explicit:

- **Initial focus** goes to the first hero's Play button, or the first row's first tile —
  whichever component appears first on the screen (`ScreenRenderer` in `registry.tsx`).
- **Focus restoration on refetch**: when TanStack Query revalidates `['screen','home']`, the
  screen tree is rebuilt. Naively, this would snap focus back to the top. Instead,
  [`src/sdui/focus.ts`](src/sdui/focus.ts) tracks the currently-focused node's `id` in a small
  registry (populated by each Tile/Hero's `onFocus`), and after the re-render commits, calls the
  native `focus` view command to put focus back where the viewer actually was. This is a deeper
  investment than shipping only initial-focus handling, but it's the difference between a screen
  that feels responsive versus one that fights the remote every time data refreshes.
- Rows are wrapped in `TVFocusGuideView` so vertical navigation between rows of different lengths
  stays predictable.

Focus states themselves (`focus:scale-110 focus:border-accent`) are NativeWind variants mapped
onto tvOS/Android TV's native `onFocus`/`onBlur` — no custom renderer, just React Native's
existing component model targeting a TV screen.

## How this relates to Netflix's TV apps

Netflix's TV clients are a thin React layer that renders whatever the server describes, so the
same UI can evolve independently of app releases across hundreds of device targets. Nova TV
borrows the same two ideas at portfolio scale: React's component model targeting a TV screen
instead of a phone or browser, and a server that owns layout composition while the client owns
only the vocabulary of what it knows how to draw. There's no custom renderer here — it's the same
React Native primitives, just pointed at a different screen and fed data from a backend instead
of hardcoded props.

## Project structure

```
src/
  app/            Expo Router screens (_layout, index/home, detail, player)
  components/     Render primitives — HeroBanner, Row, Tile — plus HomeSkeleton
  sdui/           schema.ts (Zod contract), registry.tsx (renderer), focus.ts,
                  actions.ts (action → navigation), fetchScreen.ts (fixture/BFF fetch)
  theme.ts        Design tokens (colors, poster size, focus scale)
fixtures/
  home.json       Static screen JSON — the client builds and runs against this
                  before the BFF exists or if it's unreachable
bff/
  app/api/screen/home/route.ts   Assembles screen JSON from TMDB
  lib/tmdb.ts, lib/mapToSdui.ts  TMDB fetch + mapping to the SDUI shape
```

## Running the client

```bash
yarn install
export EXPO_TV=1
npx expo prebuild --clean
npx expo run:ios       # Apple TV simulator
```

By default the client renders `fixtures/home.json` — no backend required. To point it at the
live BFF instead, set `EXPO_PUBLIC_BFF_URL` (e.g. in `.env.local`) to the BFF's URL, e.g.
`http://localhost:3000`.

Android TV isn't wired up in this environment (no Android SDK/emulator installed) but the app.json
TV config plugin already targets both platforms — `npx expo run:android` against a TV AVD should
work once the SDK is present.

## Running the BFF

```bash
cd bff
npm install
cp .env.example .env.local   # then fill in TMDB_READ_ACCESS_TOKEN
npm run dev
```

- `GET /api/screen/home` — default row order.
- `GET /api/screen/home?variant=scifi_first` — same data, Sci-Fi row promoted to the top. This is
  the "personalization" demonstration: identical client code renders a different layout because
  the server decided differently, not because the app was rebuilt.

`TMDB_READ_ACCESS_TOKEN` is TMDB's v4 Bearer read token (Account Settings → API), sent as
`Authorization: Bearer <token>` rather than an `?api_key=` query param, so it never ends up in a
URL, access log, or intermediary proxy log.

## Playback

There's no real CDN/DRM video here — every title (fixture or TMDB-driven) resolves to the same
open sample stream via `src/sdui/sampleVideos.ts`. Swapping in a real per-title stream is a
one-line change to that lookup.
