require("dotenv").config();
const connectDB = require("./config/db");
const app = require("./server-app");

connectDB();
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`GlowTrack backend: http://localhost:${PORT}`));
