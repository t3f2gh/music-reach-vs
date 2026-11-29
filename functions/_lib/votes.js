const ARTISTS = ["drake", "kanye"];
const PLATFORMS = ["spotify", "apple", "youtube", "amazon"];
const VOTER_COOKIE = "matchup_voter";

export function readVoterId(request) {
  const cookies = request.headers.get("Cookie") || "";
  const match = cookies.match(/(?:^|;\s*)matchup_voter=([\da-f-]{36})(?:;|$)/i);
  return match ? match[1] : null;
}

export function makeVoterCookie(voterId) {
  return VOTER_COOKIE + "=" + voterId + "; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax";
}

export function validBallot(artist, platform) {
  return ARTISTS.includes(artist) && PLATFORMS.includes(platform);
}

export function jsonResponse(value, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

export async function summarizeVotes(database, voterId) {
  if (!database) throw new Error("D1 database binding is missing.");

  const [counts, currentVote] = await Promise.all([
    database.prepare("SELECT artist, platform, COUNT(*) AS count FROM voters GROUP BY artist, platform").all(),
    database.prepare("SELECT artist, platform FROM voters WHERE voter_id = ?1 LIMIT 1").bind(voterId).first(),
  ]);

  const artists = { drake: 0, kanye: 0 };
  const platforms = Object.fromEntries(PLATFORMS.map((name) => [name, { drake: 0, kanye: 0 }]));
  for (const row of counts.results || []) {
    if (!ARTISTS.includes(row.artist) || !PLATFORMS.includes(row.platform)) continue;
    const count = Number(row.count) || 0;
    artists[row.artist] += count;
    platforms[row.platform][row.artist] += count;
  }

  return {
    total: artists.drake + artists.kanye,
    artists,
    platforms,
    currentVote: currentVote ? { artist: currentVote.artist, platform: currentVote.platform } : null,
  };
}
