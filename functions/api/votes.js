import { jsonResponse, makeVoterCookie, readVoterId, summarizeVotes } from "../_lib/votes.js";

export async function onRequestGet({ request, env }) {
  const existingVoterId = readVoterId(request);
  const voterId = existingVoterId || crypto.randomUUID();

  try {
    const summary = await summarizeVotes(env.DB, voterId);
    const headers = existingVoterId ? {} : { "Set-Cookie": makeVoterCookie(voterId) };
    return jsonResponse(summary, 200, headers);
  } catch (error) {
    console.error("Vote summary could not be loaded.", error);
    return jsonResponse({ error: "The vote service is temporarily unavailable." }, 503);
  }
}
