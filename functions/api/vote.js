import { jsonResponse, makeVoterCookie, readVoterId, summarizeVotes, validBallot } from "../_lib/votes.js";

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  try {
    if (origin && new URL(origin).origin !== new URL(request.url).origin) {
      return jsonResponse({ error: "Cross-site votes are not accepted." }, 403);
    }
  } catch {
    return jsonResponse({ error: "Cross-site votes are not accepted." }, 403);
  }

  let body;
  try {
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > 2048) {
      return jsonResponse({ error: "The vote request is too large." }, 413);
    }
    body = JSON.parse(text);
  } catch {
    return jsonResponse({ error: "The vote request is invalid." }, 400);
  }

  if (!validBallot(body?.artist, body?.platform)) {
    return jsonResponse({ error: "Choose a valid artist and platform." }, 400);
  }

  const existingVoterId = readVoterId(request);
  const voterId = existingVoterId || crypto.randomUUID();
  const timestamp = new Date().toISOString();
  const statement = env.DB.prepare(
    "INSERT INTO voters (voter_id, artist, platform, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?4) " +
    "ON CONFLICT(voter_id) DO UPDATE SET artist = excluded.artist, platform = excluded.platform, updated_at = excluded.updated_at"
  ).bind(voterId, body.artist, body.platform, timestamp);

  try {
    await statement.run();
    const summary = await summarizeVotes(env.DB, voterId);
    const headers = existingVoterId ? {} : { "Set-Cookie": makeVoterCookie(voterId) };
    return jsonResponse(summary, 200, headers);
  } catch (error) {
    console.error("Vote could not be saved.", error);
    return jsonResponse({ error: "The vote service is temporarily unavailable." }, 503);
  }
}
