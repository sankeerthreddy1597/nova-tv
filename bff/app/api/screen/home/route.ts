import { NextRequest, NextResponse } from "next/server";

import { toHero, toRow } from "../../../../lib/mapToSdui";
import {
  fetchByGenre,
  fetchTopRated,
  fetchTrending,
  GENRE_SCI_FI,
} from "../../../../lib/tmdb";

type RowKey = "trending" | "top_rated" | "scifi";

// This ordering IS the "personalization" demonstration: the client renders
// whatever row order it's told, with no code changes, so reordering here (or
// via ?variant=) is a pure backend decision.
const VARIANTS: Record<string, RowKey[]> = {
  default: ["trending", "top_rated", "scifi"],
  scifi_first: ["scifi", "trending", "top_rated"],
};

export async function GET(request: NextRequest) {
  const variant = request.nextUrl.searchParams.get("variant") ?? "default";
  const order = VARIANTS[variant] ?? VARIANTS.default;

  try {
    const [trending, topRated, scifi] = await Promise.all([
      fetchTrending(),
      fetchTopRated(),
      fetchByGenre(GENRE_SCI_FI),
    ]);

    const rows: Record<RowKey, { title: string; movies: typeof trending }> = {
      trending: { title: "Trending Now", movies: trending },
      top_rated: { title: "Top Rated", movies: topRated },
      scifi: { title: "Sci-Fi Picks", movies: scifi },
    };

    const heroSource = trending[0];

    const components = [
      ...(heroSource ? [toHero(heroSource)] : []),
      ...order.map((key) => toRow(key, rows[key].title, rows[key].movies)),
    ];

    return NextResponse.json({
      screen: "home",
      version: 1,
      components,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}
