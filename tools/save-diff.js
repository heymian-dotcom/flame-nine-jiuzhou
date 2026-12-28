"use strict";
// Local, read-only comparison for a consenting operator. No names, item
// values, or raw JSON in the report. Empty arrays and objects count too.
const fs = require("node:fs");
function read(path) {
  const q = JSON.parse(fs.readFileSync(path, "utf8"));
  const p = q?.schema === 80 ? q.data : q;
  if (!p || !Number.isInteger(p.lv) || !p.r || !Array.isArray(p.gear))
    throw Error("Not a character export");
  return p;
}
function fields(value, path = "", out = new Map()) {
  if (value && typeof value === "object") {
    const a = Array.isArray(value);
    const keys = Object.keys(value);
    out.set(path, a ? "array" : "object");
    for (const k of keys)
      fields(
        value[k],
        path + "/" + k.replaceAll("~", "~0").replaceAll("/", "~1"),
        out,
      );
  } else out.set(path, JSON.stringify(value));
  return out;
}
function diff(a, b) {
  const left = fields(a),
    right = fields(b);
  const result = { unchanged: 0, missing: [], changed: [], added: [] };
  for (const [path, v] of left) {
    if (!right.has(path)) result.missing.push(path);
    else if (right.get(path) !== v) result.changed.push(path);
    else result.unchanged++;
  }
  for (const path of right.keys()) if (!left.has(path)) result.added.push(path);
  return result;
}
if (require.main === module) {
  try {
    if (process.argv.length !== 4) throw Error();
    const result = diff(read(process.argv[2]), read(process.argv[3]));
    console.log(JSON.stringify(result, null, 2));
    if (result.missing.length || result.changed.length) process.exitCode = 1;
  } catch {
    console.error(
      "請提供兩份有效嘅角色 JSON。用法　node tools/save-diff.js before.json after.json",
    );
    process.exitCode = 2;
  }
}
module.exports = { diff };
