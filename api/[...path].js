// Vercel serverless entry point: every /api/* request is handled by the
// same Express app used locally. DB connection is cached across warm
// invocations (see backend/src/config/db.js) and demo data auto-seeds on
// first run (see backend/src/server-app.js).
const app = require("../backend/src/server-app");

module.exports = (req, res) => app(req, res);
