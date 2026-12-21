// Vercel serverless entry point for ALL /api/* routes.
// vercel.json rewrites /api/(.*) -> /api/index.js?__path=$1 because the
// [...path] catch-all only matched single-segment routes (nested routes
// like /api/auth/login returned Vercel 404). Reconstruct the original
// /api/... URL so Express routing sees the real path.
const app = require("../backend/src/server-app");

module.exports = (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    const p = url.searchParams.get("__path");
    if (p !== null) {
      url.searchParams.delete("__path");
      const qs = url.searchParams.toString();
      req.url = "/api/" + p + (qs ? "?" + qs : "");
    }
  } catch (e) { /* fall through with original url */ }
  return app(req, res);
};
