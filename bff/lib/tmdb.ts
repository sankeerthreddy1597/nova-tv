const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";

export const GENRE_SCI_FI = 878;

export type TmdbMovie = {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
};

function requireAccessToken(): string {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) {
    throw new Error(
      "TMDB_READ_ACCESS_TOKEN is not set — add it to bff/.env.local.",
    );
  }
  return token;
}

async function tmdbGet(
  path: string,
  params: Record<string, string> = {},
): Promise<TmdbMovie[]> {
  const url = new URL(`${TMDB_BASE}${path}`);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  // v4 auth (Bearer read access token) — never embedded in the URL, so it
  // can't leak into server access logs or intermediary proxy logs the way an
  // ?api_key= query param can.
  const response = await fetch(url.toString(), {
    headers: { Authorization: `Bearer ${requireAccessToken()}` },
    next: { revalidate: 3600 },
  });
  if (!response.ok) {
    throw new Error(`TMDB ${path} responded ${response.status}`);
  }
  const json = await response.json();
  return json.results as TmdbMovie[];
}

export function fetchTrending() {
  return tmdbGet("/trending/movie/day");
}

export function fetchTopRated() {
  return tmdbGet("/movie/top_rated");
}

export function fetchByGenre(genreId: number) {
  return tmdbGet("/discover/movie", { with_genres: String(genreId) });
}

export function posterUrl(path: string | null): string {
  return path ? `${IMAGE_BASE}/w500${path}` : "https://picsum.photos/seed/fallback-poster/500/750";
}

export function backdropUrl(path: string | null): string {
  return path ? `${IMAGE_BASE}/w1280${path}` : "https://picsum.photos/seed/fallback-backdrop/1920/1080";
}
