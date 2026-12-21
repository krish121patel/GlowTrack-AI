require("dotenv").config();
const connectDB = require("./config/db");
const app = require("./server-app");

// Local development only. On Vercel, api/[...path].js is the entry point
// and there is no long-running listen() server.
connectDB().catch((err) => console.error("MongoDB connection failed:", err.message));
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`GlowTrack backend: http://localhost:${PORT}`));
