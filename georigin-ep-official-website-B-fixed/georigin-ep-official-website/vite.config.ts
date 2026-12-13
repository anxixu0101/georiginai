import devServer from "@hono/vite-dev-server"
import { copyFileSync, cpSync, mkdirSync, readdirSync, readFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "path"
const __dirname = import.meta.dirname
import react from "@vitejs/plugin-react"
import { defineConfig, type Connect, type Plugin } from "vite"
import { inspectAttr } from 'plugin-inspect-react-code'

// Sunny is an editable static site. Keep its relative URLs, CSS and deferred
// scripts separate from the React application used for the other routes.
const sunny = path.resolve(__dirname, "../../EP-Sunny-01-VSCode/EP-Sunny-01")
const home = path.join(sunny, "dist")
const reactRoutes: Connect.NextHandleFunction = (req, _res, next) => {
  const pathname = req.url?.split("?")[0]
  if (pathname && pathname !== "/" && !pathname.includes(".") &&
      !pathname.startsWith("/api/") && !pathname.startsWith("/@") &&
      (req.headers.accept?.includes("text/html") || /^\/(games|devlog)(\/|$)/.test(pathname))) {
    req.url = "/404.html"
  }
  next()
}

const sunnyHome: Plugin = {
  name: "georigin-sunny-home",
  configureServer(server) {
    const { serve } = createRequire(import.meta.url)(path.join(sunny, "tools/preview.cjs"))
    server.middlewares.use(reactRoutes)
    server.middlewares.use(serve)
  },
  configurePreviewServer(server) {
    server.middlewares.use(reactRoutes)
  },
  transformIndexHtml(html, ctx) {
    if (ctx.path !== "/404.html") return html
    // Use the same domain guard, embed, callback and analytics on every page.
    const source = readFileSync(path.join(home, "index.html"), "utf8")
    const template = source.match(/<template id="mailerlite-embed">[\s\S]*?<\/template>/)?.[0]
    if (!template) throw new Error("Missing Sunny MailerLite template")
    return html.replace("</body>", `${template}\n<script defer src="/site.js"></script>\n</body>`)
  },
  writeBundle({ dir }) {
    if (!dir) return
    cpSync(home, dir, { recursive: true })

    // GitHub Pages serves directory indexes with HTTP 200 on direct visits.
    // Keep 404.html for unknown routes and reuse its built React entry.
    const articles = readdirSync(path.join(__dirname, "src/content/posts"))
      .filter(file => !file.startsWith(".") && file.endsWith(".md"))
      .map(file => path.join("devlog", path.basename(file, ".md")))
    for (const route of ["games", "devlog", ...articles]) {
      mkdirSync(path.join(dir, route), { recursive: true })
      copyFileSync(path.join(dir, "404.html"), path.join(dir, route, "index.html"))
    }
  },
}

export default defineConfig({
  appType: "mpa",
  plugins: [
    sunnyHome,
    devServer({ entry: "api/boot.ts", exclude: [/^\/(?!api\/).*$/] }),
    inspectAttr(), react()],
  server: {
    port: 3000,
    watch: {
      // Windows: editor preview tooling spawns Chrome with its profile inside
      // the project (.chrome-cdp, .chrome-preview), and fs.watch on those
      // locked cache files crashes the server with EBUSY. Polling avoids
      // per-file fs.watch entirely; the regex also skips those dirs.
      usePolling: true,
      interval: 300,
      ignored: [/[/\\]\.chrome[^/\\]*[/\\]/],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@contracts": path.resolve(__dirname, "./contracts"),
      "@db": path.resolve(__dirname, "./db"),
      "db": path.resolve(__dirname, "./db"),
    },
  },
  envDir: path.resolve(__dirname),
  build: {
    rollupOptions: { input: path.resolve(__dirname, "404.html") },
    outDir: path.resolve(__dirname, "dist/public"),
    emptyOutDir: true,
  },
});
