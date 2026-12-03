const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
};

function findImages() {
  const candidates = [
    { dir: path.join(ROOT_DIR, "images"), urlPrefix: "./images/" },
    { dir: path.join(ROOT_DIR, "public", "images"), urlPrefix: "./public/images/" },
  ];

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate.dir)) continue;
    const files = fs
      .readdirSync(candidate.dir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && IMAGE_EXTS.has(path.extname(entry.name).toLowerCase()))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

    if (files.length > 0) {
      return files.map((file) => `${candidate.urlPrefix}${encodeURIComponent(file)}`);
    }
  }
  return [];
}

const server = http.createServer((req, res) => {
  const reqUrl = (req.url || "/").split("?")[0];

  if (reqUrl === "/api/images") {
    const images = findImages();
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ images }));
    return;
  }

  let safePath = decodeURIComponent(reqUrl === "/" ? "/index.html" : reqUrl);
  const resolved = path.resolve(ROOT_DIR, `.${safePath}`);

  if (!resolved.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.stat(resolved, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
    });
    fs.createReadStream(resolved).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`Birthday Surprise App running at http://localhost:${PORT}`);
});
