import { backdropUrl, posterUrl, type TmdbMovie } from "./tmdb";

// Mirrors src/sdui/schema.ts on the client. The two aren't code-shared on
// purpose — that boundary IS the contract: the client only ever trusts what
// it receives over the wire, validated by its own Zod schema.
const SAMPLE_VIDEO_ID = "bipbop-adv";

function detailAction(movie: TmdbMovie) {
  return {
    type: "navigate" as const,
    target: "detail",
    params: {
      id: String(movie.id),
      title: movie.title,
      tagline: movie.overview,
      backdropUrl: backdropUrl(movie.backdrop_path),
      posterUrl: posterUrl(movie.poster_path),
      videoId: SAMPLE_VIDEO_ID,
    },
  };
}

export function toTile(movie: TmdbMovie) {
  return {
    type: "tile" as const,
    id: `tile-${movie.id}`,
    data: {
      title: movie.title,
      posterUrl: posterUrl(movie.poster_path),
      action: detailAction(movie),
    },
  };
}

export function toHero(movie: TmdbMovie) {
  return {
    type: "hero" as const,
    id: `hero-${movie.id}`,
    data: {
      title: movie.title,
      tagline: movie.overview,
      backdropUrl: backdropUrl(movie.backdrop_path),
      action: detailAction(movie),
    },
  };
}

export function toRow(id: string, title: string, movies: TmdbMovie[]) {
  return {
    type: "row" as const,
    id: `row-${id}`,
    data: {
      title,
      items: movies.slice(0, 12).map(toTile),
    },
  };
}
