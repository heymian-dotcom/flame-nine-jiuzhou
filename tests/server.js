// Serve only the static files a release would expose. Do not serve .git,
// package caches, test artifacts, or files outside the release root.
const http = require("node:http");
const fs = require("node:fs");
// Isolated contexts deliberately start with cold HTTP caches. Serve
// each file's bytes from memory for the lifetime of this test process.
const types = {
  html: "text/html; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8",
  mp3: "audio/mpeg",
  webp: "image/webp",
  woff: "font/woff",
  jpg: "image/jpeg",
  png: "image/png",
  json: "application/json",
  txt: "text/plain",
  webmanifest: "application/manifest+json",
};
const profiles = [
  [8, 80],
  [20, 40],
  [50, 30],
];
function serve(root = ".", [mbps, latency] = [0, 0]) {
  const cache = new Map();
  // One shared, round-robin wire. A socket with backpressure rejoins on drain.
  const queue = [];
  let busy = false,
    next = 0;
  function pump() {
    if (busy || !queue.length) return;
    busy = true;
    const { data, offset, res } = queue.shift(),
      part = data.subarray(offset, offset + 16384);
    const now = performance.now();
    next = Math.max(next, now - 1) + (part.length * 8) / (1000 * mbps);
    setTimeout(
      () => {
        if (!res.destroyed) {
          const more = offset + part.length < data.length;
          if (!more) res.end(part);
          else {
            const enqueue = () => {
              queue.push({ res, data, offset: offset + part.length });
              pump();
            };
            if (res.write(part)) enqueue();
            else res.once("drain", enqueue);
          }
        }
        busy = false;
        pump();
      },
      Math.max(0, next - now),
    );
  }
  return http.createServer((req, res) => {
    const path = req.url.split("?")[0];
    const name = path === "/" ? "index.html" : path.slice(1);
    const file = require("node:path").join(root, name);
    const mime = types[name.split(".").at(-1)];
    if (
      !/^[\w-]+\.[a-z0-9]+$/.test(name) ||
      !mime ||
      !fs.lstatSync(file, { throwIfNoEntry: false })?.isFile()
    ) {
      res.writeHead(404).end();
      return;
    }
    if (!cache.has(name)) cache.set(name, fs.readFileSync(file));
    const data = cache.get(name);
    res.writeHead(200, { "Content-Type": mime, "Content-Length": data.length });
    if (!mbps) return res.end(data);
    setTimeout(() => {
      queue.push({ res, data, offset: 0 });
      pump();
    }, latency);
  });
}
module.exports = { serve, profiles };
if (require.main === module)
  serve(".", process.argv.slice(3, 5).map(Number)).listen(
    Number(process.argv[2]),
    "127.0.0.1",
  );
