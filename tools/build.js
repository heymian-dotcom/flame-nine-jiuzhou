"use strict";
// Keep order and global bindings for classic scripts, inline handlers and
// same-origin iframe calls. The iframe has its own isolated global realm.
const fs = require("node:fs"),
  path = require("node:path"),
  esbuild = require("esbuild");
const dir = "dist";
const read = (f) => fs.readFileSync(f, "utf8");
function emit(name, bytes) {
  fs.writeFileSync(path.join(dir, name), bytes);
}
function pack(html) {
  const entry = html === "index.html";
  const source = read(html);
  const styles = [],
    scripts = [];
  let out = source
    .replace(
      /<link rel="stylesheet" href="([^"?]+)(?:\?[^"]+)?"\s*\/>/g,
      (_, file) => {
        styles.push(read(file).replace(/@import url\("pads.css[^"]*"\);/g, ""));
        return "";
      },
    )
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (_, attrs, body) => {
      const src = attrs.match(/src="([^"?]+)(?:\?[^"]*)?"/);
      scripts.push(src ? read(src[1]) : body);
      return "";
    });
  if (!scripts.length || !styles.length) throw Error("empty bundle " + html);
  // esbuild keeps top-level names, including functions used only by onclick.
  const js = esbuild.transformSync(scripts.join("\n;\n"), {
    charset: "utf8",
    target: "es2022",
    minifyWhitespace: true,
    minifySyntax: true,
    minifyIdentifiers: false,
    treeShaking: false,
    legalComments: "none",
  }).code;
  const css = esbuild.transformSync([read("pads.css"), ...styles].join("\n"), {
    loader: "css",
    charset: "utf8",
    minify: true,
    legalComments: "none",
  }).code;
  let tags, links;
  if (entry) {
    const name = (bytes, ext) =>
      "jiuzhou-" +
      require("node:crypto")
        .createHash("sha256")
        .update(bytes)
        .digest("hex")
        .slice(0, 16) +
      "." +
      ext;
    const app = name(js, "js"),
      skin = name(css, "css");
    emit(app, js);
    emit(skin, css);
    links = '<link rel="stylesheet" href="' + skin + '">';
    tags = '<script src="' + app + '"></script>';
  } else {
    links = "<style>" + css + "</style>";
    tags = "<script>" + js.replace(/<\/script/gi, "<\\/script") + "</script>";
  }
  out = out
    .replace("</head>", () => links + "\n</head>")
    .replace("</body>", () => tags + "\n</body>")
    .replace(/\n\s*\n/g, "\n");
  emit(html, out);
  console.log(
    html,
    scripts.length,
    "scripts",
    Buffer.byteLength(js),
    "JS bytes",
    Buffer.byteLength(css),
    "CSS bytes",
  );
}
fs.mkdirSync(dir, { recursive: true });
for (const f of fs.readdirSync(dir))
  if (/^jiuzhou-[\da-f]{16}\.(js|css)$/.test(f))
    fs.unlinkSync(path.join(dir, f));
for (const f of fs.readdirSync(".")) {
  if (
    !/\.(webp|jpg|png|gif|svg|woff2?|mp3|webmanifest|ico)$|^rig_[0-5]\.json$|^(?:guide\.html|OFL\.txt|\.nojekyll|_headers|_redirects|CNAME)$/.test(
      f,
    )
  )
    continue;
  fs.copyFileSync(f, path.join(dir, f));
}
pack("index.html");
pack("three.html");
if (!fs.existsSync(dir + "/.nojekyll")) emit(".nojekyll", "");
