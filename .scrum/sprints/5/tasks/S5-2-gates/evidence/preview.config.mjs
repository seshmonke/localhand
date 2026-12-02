// Local test-only Vite config: an isolated loopback API and the built web.
// Invoke from the repository root with pnpm preview --config "$PWD/<this file>".
const port = Number(process.env.GATES_API_PORT ?? "33092");
if (!Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error("GATES_API_PORT must be an unprivileged TCP port");
}

export default {
  preview: {
    host: "127.0.0.1",
    port: 44173,
    strictPort: true,
    proxy: {
      "/api": {
        target: `http://127.0.0.1:${port}`,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
};
