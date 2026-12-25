import { build } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const out = "../web/replay.js";
await build({ entryPoints: ["replay.js"], bundle: true, minify: true, legalComments: "inline", outfile: out });
// Normalize trailing whitespace in embedded upstream shader sources.
writeFileSync(out, readFileSync(out, "utf8").replace(/[ \t]+$/gm, ""));
