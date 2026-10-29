#!/usr/bin/env node
// Removes the backslash literals from ECC's inline hook launcher so the hooks
// stop failing on Windows. Only the WSL branch of the launcher uses them.
//
// Usage:
//   node patch_ecc_hooks.js [path/to/hooks.json] [--write]
// Without a path it patches every installed version under
// ~/.claude/plugins/cache/ecc/ecc/*/hooks/hooks.json.
// Without --write it only reports what it would change.
const fs = require("fs");
const os = require("os");
const path = require("path");

const write = process.argv.includes("--write");
const given = process.argv.slice(2).filter((a) => a !== "--write");

function installedHookFiles() {
  const root = path.join(os.homedir(), ".claude", "plugins", "cache", "ecc", "ecc");
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .map((v) => path.join(root, v, "hooks", "hooks.json"))
    .filter((f) => fs.existsSync(f));
}

const BS = String.fromCharCode(92);
const B = BS.repeat(8); // 8 backslashes in the JSON text = 4 in the command string
const swaps = [
  [":[" + B + "/]/)", ":/)"],
  [".replace(/" + B + "/g,'/')", ".split(String.fromCharCode(92)).join('/')"],
];

function patch(file) {
  console.log("==", file);
  let raw = fs.readFileSync(file, "utf8");
  let found = 0;
  for (const [from, to] of swaps) {
    const count = raw.split(from).length - 1;
    found += count;
    console.log("  found", count, "x", JSON.stringify(from));
    raw = raw.split(from).join(to);
  }

  const hooks = JSON.parse(raw).hooks;
  let n = 0;
  let bad = 0;
  for (const entries of Object.values(hooks))
    for (const entry of entries)
      for (const h of entry.hooks) {
        if (typeof h.command !== "string") continue;
        n++;
        if (h.command.includes(BS)) {
          bad++;
          console.log("  still has a backslash:", h.command.slice(-80));
        }
        const m = h.command.match(/^node -e "([\s\S]*?)" /);
        if (m) {
          try {
            new Function(m[1]);
          } catch (e) {
            bad++;
            console.log("  launcher does not parse:", e.message);
          }
        }
      }
  console.log("  commands", n, "problems", bad);

  if (bad) return console.log("  not written: the launcher changed shape, check it by hand");
  if (!found) return console.log("  nothing to patch");
  if (!write) return console.log("  dry run; pass --write to apply");
  const backup = file + ".orig";
  if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
  fs.writeFileSync(file, raw);
  console.log("  written (original kept as hooks.json.orig)");
}

const files = given.length ? given : installedHookFiles();
if (!files.length) {
  console.log("No ECC hooks.json found.");
  process.exit(1);
}
files.forEach(patch);
