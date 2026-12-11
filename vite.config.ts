/// <reference types="vitest/config" />
import { copyFile } from "node:fs/promises";
import { join } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

/** The API's origin, for the Content-Security-Policy; empty if not set. */
function apiOrigin(url: string | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).origin;
  } catch {
    throw new Error(`VITE_API_URL is not a valid URL: ${url}`);
  }
}

/**
 * Production builds only:
 * - a Content-Security-Policy that allows scripts, styles and fonts from the
 *   site itself and network requests only to the API, so the page can't load
 *   anything from a third party;
 * - `404.html`, a copy of `index.html`: GitHub Pages serves it for any unknown
 *   path, so deep links like `/orders` open the app.
 */
function pagesBuild(api: string): Plugin {
  let outDir = "dist";
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    // Inline style attributes (covers, glows) and the e-mail HTML.
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data:",
    `connect-src 'self'${api ? ` ${api}` : ""}`,
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
  return {
    name: "pages-build",
    apply: "build",
    configResolved(config) {
      outDir = config.build.outDir;
    },
    transformIndexHtml: {
      order: "pre",
      handler: () => [
        {
          tag: "meta",
          attrs: { "http-equiv": "Content-Security-Policy", content: csp },
          injectTo: "head-prepend",
        },
      ],
    },
    async writeBundle() {
      await copyFile(join(outDir, "index.html"), join(outDir, "404.html"));
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  // GitHub Pages serves a project site under /<repo>/; CI passes the path.
  const base = process.env.BASE_PATH || "/";
  return {
    base: base.endsWith("/") ? base : `${base}/`,
    plugins: [react(), pagesBuild(apiOrigin(env.VITE_API_URL))],
    server: { port: 5173, strictPort: true },
    preview: { port: 4173, strictPort: true },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      env: { VITE_API_URL: "http://api.test" },
      restoreMocks: true,
      unstubGlobals: true,
      css: false,
    },
  };
});
