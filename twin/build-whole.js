import { build } from "esbuild";
await build({ entryPoints: ["whole/page.js"], bundle: true, minify: true, legalComments: "inline", outfile: "../web/build.js" });
