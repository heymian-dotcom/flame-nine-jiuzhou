// Classic scripts share global bindings across files. Keep their order and
// translate parser/rule locations back to the original file for review.
const fs = require("node:fs");
const { Linter } = require("eslint");
const { browser } = require("globals");

function check(html) {
  const chunks = [];
  let source = "",
    line = 1;
  const scripts = fs
    .readFileSync(html, "utf8")
    .matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi);
  for (const [, attrs, body] of scripts) {
    const src = /\bsrc\s*=\s*["']([^"'?#]+)/i.exec(attrs)?.[1];
    const js = (src ? fs.readFileSync(src, "utf8") : body) + "\n;\n";
    chunks.push({ name: src || html, line });
    source += js;
    line += js.split("\n").length - 1;
  }
  if (!chunks.length) throw new Error("No scripts in " + html);
  const messages = new Linter().verify(source, {
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: browser,
    },
    linterOptions: { noInlineConfig: true },
    rules: { "no-undef": "error", "no-redeclare": "error" },
  });
  for (const issue of messages) {
    const chunk = chunks.findLast((c) => c.line <= issue.line);
    console.error(
      `${chunk.name}:${issue.line - chunk.line + 1}:${issue.column} ${issue.ruleId || "parser"} ${issue.message}`,
    );
  }
  console.log(`${html} · ${chunks.length} scripts · ${messages.length} issues`);
  if (messages.length) process.exitCode = 1;
}
check("index.html");
check("three.html");
