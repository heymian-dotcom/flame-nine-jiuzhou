// Serve only the static files a release would expose. Do not serve .git,
// package caches, test artifacts, or files outside the release root.
const http = require("node:http");
const fs = require("node:fs");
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
http
  .createServer((req, res) => {
    const path = req.url.split("?")[0];
    const name = path === "/" ? "index.html" : path.slice(1);
    const mime = types[name.split(".").at(-1)];
    if (
      !/^[\w-]+\.[a-z0-9]+$/.test(name) ||
      !mime ||
      !fs.lstatSync(name, { throwIfNoEntry: false })?.isFile()
    ) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": mime });
    fs.createReadStream(name).pipe(res);
  })
  .listen(Number(process.argv[2]), "127.0.0.1");
