import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(root, "data");
const databaseFile = path.join(dataDir, "votes.json");
const artists = ["drake", "kanye"];
const platforms = ["spotify", "apple", "youtube", "amazon"];
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8",
};

await mkdir(dataDir, { recursive: true });
let database;
try {
  database = JSON.parse(await readFile(databaseFile, "utf8"));
  if (!database || typeof database.voters !== "object" || Array.isArray(database.voters)) {
    throw new Error("Vote database has an invalid format.");
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
  database = { voters: {} };
  await writeDatabase();
}

async function writeDatabase() {
  const temporaryFile = `${databaseFile}.${process.pid}.tmp`;
  await writeFile(temporaryFile, JSON.stringify(database), "utf8");
  await rename(temporaryFile, databaseFile);
}

function summarize(currentVote = null) {
  const totals = { drake: 0, kanye: 0 };
  const byPlatform = Object.fromEntries(platforms.map((platform) => [platform, { drake: 0, kanye: 0 }]));
  for (const vote of Object.values(database.voters)) {
    if (!artists.includes(vote.artist) || !platforms.includes(vote.platform)) continue;
    totals[vote.artist] += 1;
    byPlatform[vote.platform][vote.artist] += 1;
  }
  return {
    total: totals.drake + totals.kanye,
    artists: totals,
    platforms: byPlatform,
    currentVote: currentVote ? { artist: currentVote.artist, platform: currentVote.platform } : null,
  };
}

function respondJson(response, status, value, extraHeaders = {}) {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  response.end(body);
}

function getVoterId(request, response) {
  const cookies = request.headers.cookie || "";
  const match = cookies.match(/(?:^|;\s*)matchup_voter=([\da-f-]{36})(?:;|$)/i);
  if (match) return match[1];
  const voterId = randomUUID();
  const forwardedProtocol = String(request.headers["x-forwarded-proto"] || "").split(",")[0].trim();
  const secure = request.socket.encrypted || forwardedProtocol === "https" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `matchup_voter=${voterId}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`);
  return voterId;
}

async function readRequestJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
    if (Buffer.byteLength(body) > 2048) throw new Error("Request is too large.");
  }
  return JSON.parse(body);
}

let writeQueue = Promise.resolve();
function castBallot(voterId, artist, platform) {
  const operation = writeQueue.then(async () => {
    const previous = database.voters[voterId];
    const timestamp = new Date().toISOString();
    database.voters[voterId] = {
      artist,
      platform,
      createdAt: previous?.createdAt || timestamp,
      updatedAt: timestamp,
    };
    await writeDatabase();
    return summarize(database.voters[voterId]);
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

function isAllowedStaticPath(relativePath) {
  return relativePath === "index.html" || relativePath === "README.txt" ||
    relativePath.startsWith(`audio${path.sep}`) || relativePath.startsWith(`artists${path.sep}`) ||
    relativePath.startsWith(`covers${path.sep}`);
}

function parseByteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header || "");
  if (!match || size <= 0) return null;
  let start;
  let end;
  if (match[1] === "") {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return null;
    start = Math.max(0, size - suffixLength);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Number(match[2]);
  }
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start) return null;
  return { start, end: Math.min(end, size - 1) };
}

const server = createServer(async (request, response) => {
  let requestUrl;
  try {
    requestUrl = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  } catch {
    respondJson(response, 400, { error: "Invalid URL." });
    return;
  }

  if (request.method === "GET" && requestUrl.pathname === "/api/votes") {
    const voterId = getVoterId(request, response);
    respondJson(response, 200, summarize(database.voters[voterId] || null));
    return;
  }

  if (request.method === "POST" && requestUrl.pathname === "/api/vote") {
    const origin = request.headers.origin;
    if (origin && request.headers.host) {
      let originHost;
      try { originHost = new URL(origin).host; } catch {
        respondJson(response, 403, { error: "Cross-site votes are not accepted." });
        return;
      }
      if (originHost !== request.headers.host) {
        respondJson(response, 403, { error: "Cross-site votes are not accepted." });
        return;
      }
    }
    const voterId = getVoterId(request, response);
    try {
      const body = await readRequestJson(request);
      if (!artists.includes(body.artist) || !platforms.includes(body.platform)) {
        respondJson(response, 400, { error: "Choose a valid artist and platform." });
        return;
      }
      respondJson(response, 200, await castBallot(voterId, body.artist, body.platform));
    } catch (error) {
      const status = error.message === "Request is too large." ? 413 : 400;
      respondJson(response, status, { error: status === 413 ? error.message : "Vote could not be saved." });
    }
    return;
  }

  if ((request.method !== "GET" && request.method !== "HEAD") || requestUrl.pathname.startsWith("/api/")) {
    respondJson(response, 404, { error: "Not found." });
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(requestUrl.pathname).replace(/^\/+/, "").replaceAll("\\", "/");
  } catch {
    respondJson(response, 400, { error: "Invalid path." });
    return;
  }
  const relativePath = decodedPath || "index.html";
  const filePath = path.resolve(root, relativePath);
  const pathFromRoot = path.relative(root, filePath);
  if (pathFromRoot.startsWith("..") || path.isAbsolute(pathFromRoot) || !isAllowedStaticPath(pathFromRoot)) {
    respondJson(response, 404, { error: "Not found." });
    return;
  }

  try {
    const fileInfo = await stat(filePath);
    if (!fileInfo.isFile()) throw new Error("Not a file.");
    const rangeHeader = request.headers.range;
    const range = rangeHeader ? parseByteRange(rangeHeader, fileInfo.size) : null;
    if (rangeHeader && !range) {
      response.writeHead(416, { "Content-Range": `bytes */${fileInfo.size}`, "Accept-Ranges": "bytes" });
      response.end();
      return;
    }
    const headers = {
      "Content-Type": mimeTypes[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": path.extname(filePath) === ".html" ? "no-cache" : "public, max-age=86400",
    };
    if (range) {
      headers["Content-Length"] = range.end - range.start + 1;
      headers["Content-Range"] = `bytes ${range.start}-${range.end}/${fileInfo.size}`;
      response.writeHead(206, headers);
    } else {
      headers["Content-Length"] = fileInfo.size;
      response.writeHead(200, headers);
    }
    if (request.method === "HEAD") response.end();
    else createReadStream(filePath, range || undefined).pipe(response);
  } catch {
    respondJson(response, 404, { error: "Not found." });
  }
});

const port = Number(process.env.PORT) || 4173;
const host = process.env.HOST || "0.0.0.0";
server.listen(port, host, () => {
  console.log(`Music matchup site running at http://localhost:${port}`);
  console.log("Votes are shared by visitors using this server and stored in data/votes.json.");
  console.log("Keep this window open while the site is in use. Press Ctrl+C to stop.");
});
