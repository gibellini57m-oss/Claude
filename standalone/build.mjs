// Construit dist/engineering-match.html : l'application complète dans un seul fichier.
// Usage : npm run build:standalone
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as esbuild from "esbuild";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "dist");
mkdirSync(out, { recursive: true });

// 1. JavaScript (React + pages réelles), navigation Next.js remplacée par des ancres.
const js = await esbuild.build({
  entryPoints: [join(root, "standalone/main.tsx")],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  write: false,
  logLevel: "warning",
  tsconfig: join(root, "tsconfig.json"),
  alias: {
    "next/link": join(root, "standalone/shims/next-link.tsx"),
    "next/navigation": join(root, "standalone/shims/next-navigation.ts"),
  },
  define: {
    "process.env.NODE_ENV": '"production"',
    "process.env.NEXT_PUBLIC_SUPABASE_URL": "undefined",
    "process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY": "undefined",
  },
});
const bundle = js.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

// 2. CSS Tailwind (mêmes styles que l'application).
const cssFile = join(out, "styles.css");
execFileSync("npx", ["@tailwindcss/cli", "-i", "src/app/globals.css", "-o", cssFile, "--minify"], { cwd: root, stdio: "inherit" });
const css = readFileSync(cssFile, "utf8");

// 3. Assemblage.
const html = readFileSync(join(root, "standalone/template.html"), "utf8")
  .replace("/*__CSS__*/", () => css)
  .replace("/*__JS__*/", () => bundle);
const target = join(out, "engineering-match.html");
writeFileSync(target, html);
console.log(`✔ ${target} (${(html.length / 1024).toFixed(0)} Ko)`);
