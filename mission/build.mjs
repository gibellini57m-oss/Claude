// Construit dist/mission/ : index.html (application) + atom.js (scène 3D chargée en différé).
// Usage : npm run build:mission
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist/mission");
mkdirSync(out, { recursive: true });
const common = { bundle: true, minify: true, format: "iife", target: "es2020", write: false, logLevel: "warning", tsconfig: join(root, "tsconfig.json") };

const app = await esbuild.build({
  ...common,
  entryPoints: [join(root, "mission/main.tsx")],
  jsx: "automatic",
  alias: {
    "next/link": join(root, "standalone/shims/next-link.tsx"),
    "next/navigation": join(root, "standalone/shims/next-navigation.ts"),
  },
  define: {
    __MISSION__: "true",
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": "undefined",
  },
});
const atom = await esbuild.build({ ...common, entryPoints: [join(root, "mission/atom.ts")] });
writeFileSync(join(out, "atom.js"), atom.outputFiles[0].text);

const cssFile = join(out, "styles.css");
execFileSync("npx", ["@tailwindcss/cli", "-i", "mission/mission.css", "-o", cssFile, "--minify"], { cwd: root, stdio: "inherit" });
const html = readFileSync(join(root, "mission/template.html"), "utf8")
  .replace("/*__CSS__*/", () => readFileSync(cssFile, "utf8"))
  .replace("/*__JS__*/", () => app.outputFiles[0].text.replace(/<\/script/gi, "<\\/script"));
writeFileSync(join(out, "index.html"), html);
console.log(`✔ dist/mission/index.html (${(html.length / 1024).toFixed(0)} Ko) + atom.js (${(atom.outputFiles[0].text.length / 1024).toFixed(0)} Ko)`);
