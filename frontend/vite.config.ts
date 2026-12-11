import http from "node:http";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

const apiProxyAgent = new http.Agent({ keepAlive: true, keepAliveMsecs: 10_000, maxSockets: 50 });

// https://vitejs.dev/config/
/** Vite proxy connects here; use 127.0.0.1 so Node does not try IPv6 ::1 first on Windows (ECONNREFUSED). Keep .env as http://localhost:5000 for humans. */
function proxyTargetUrl(raw: string): string {
  const base = raw || "http://localhost:5000";
  return base.replace(/\/\/localhost\b/i, "//127.0.0.1");
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(__dirname, "."), "");
  const apiProxyTarget = proxyTargetUrl(env.VITE_API_PROXY_TARGET);

  return {
    server: {
      host: "::",
      port: 8080,
      hmr: {
        overlay: false,
      },
      proxy: {
        "/api": {
          target: apiProxyTarget,
          changeOrigin: true,
          ws: false,
          agent: apiProxyAgent,
          timeout: 120_000,
          proxyTimeout: 120_000,
          configure(proxy) {
            proxy.on("error", (err) => {
              console.error("[vite proxy /api]", err.message, "→ is the backend running on port 5000?");
            });
          },
        },
      },
    },
    plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime", "@tanstack/react-query", "@tanstack/query-core"],
    },
  };
});
