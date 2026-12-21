# GlowTrack AI — Smart Skin Health Platform

Final-year project · **Group G4203 (UDP)** · Mentor: **Vaishali Patel**
Leader: Raval Dhruv Rakeshkumar (23BECE30588) · Members: Patel Krish Anilkumar (23BECE30531), 23BECE30598, 23BECE30506

GlowTrack AI analyses a user's selfie to give a skin health score with face-zone
breakdown, generates a personalised skincare routine by budget, checks product
ingredients for safety and conflicts, tracks skin progress weekly, logs diet &
lifestyle, gives weather/UV advice, answers skincare questions in Gujarati and
English, and connects users to dermatologists. Cosmetic guidance only — not a
medical diagnosis.

## Tech stack
- **Frontend:** React.js (Vite) + Tailwind CSS
- **Backend:** Node.js + Express.js, JWT authentication, bcrypt password hashing
- **Database:** MongoDB (Mongoose) — local or MongoDB Atlas
- **AI:** Google Gemini Vision API (optional). Without a key the app uses a
  clearly-labelled sample analysis + rule-based chatbot so the demo never breaks.

## Project structure
```
glowtrack-ai-app/
  frontend/   React + Vite + Tailwind app
  backend/    Express API + Mongoose models
    src/models/     User, SkinReport, Routine, Product, IngredientCheck, DietLog, Appointment
    src/routes/     authRoutes, skinRoutes, miscRoutes
    src/utils/ai.js Gemini integration + sample fallback + ingredient/chat logic
    src/seed.js     demo products + demo/admin users
```

## How to run locally
Prerequisites: Node.js 18+, MongoDB running locally **or** a free MongoDB Atlas cluster.

### 1. Backend
```bash
cd backend
cp .env.example .env        # set MONGO_URI, JWT_SECRET, optional GEMINI_API_KEY
npm install
npm run seed                # products + demo users
npm run dev                 # http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

### Demo logins (after seed)
- User: `demo@glowtrack.in` / `demo1234`
- Admin: `admin@glowtrack.in` / `admin1234`

## Environment variables
Backend (`backend/.env`):
- `PORT` (default 5000)
- `MONGO_URI` — e.g. `mongodb://127.0.0.1:27017/glowtrack` or Atlas `mongodb+srv://...`
- `JWT_SECRET` — long random string
- `GEMINI_API_KEY` — optional; enables real AI selfie analysis + chatbot
- `CLIENT_URL` — frontend origin for CORS (default allows all in dev)

Frontend (`frontend/.env`):
- `VITE_API_URL` — backend base URL

## API endpoints
- `POST /api/auth/register`, `POST /api/auth/login` → JWT
- `POST /api/skin/analyze` (auth, multipart `image`) → skin report
- `GET /api/skin/reports`, `GET /api/skin/latest` (auth)
- `POST /api/skin/routine` `{budget, skinType}`, `GET /api/skin/routine`,
  `POST /api/skin/routine/complete` (auth, streak)
- `POST /api/ingredients/check`, `GET /api/ingredients/history` (auth)
- `POST /api/diet`, `GET /api/diet` (auth)
- `GET /api/products?maxPrice=&category=&skinType=`
- `GET /api/weather?city=` (mock data, labelled)
- `GET /api/dermatologists`, `POST/GET /api/appointments`,
  `PATCH /api/appointments/:id/cancel` (auth)
- `POST /api/chat` `{message, lang: "en"|"gu"}` (auth)
- `GET /api/admin/stats` (admin only)
- `GET /api/health`

## Deploy free (Vercel + MongoDB Atlas)

One Vercel deployment serves everything: the React build as static files and
the Express backend as a serverless function under `/api/*`
(`api/[...path].js` + `vercel.json`). Same domain, so no CORS setup and no
`VITE_API_URL` needed in production. Demo products and demo/admin users
auto-seed into the database on the first API request.

### 1. MongoDB Atlas (free M0)
1. Create a free account at mongodb.com/atlas and a free **M0** cluster.
2. Database Access → add a database user (username + password).
3. Network Access → **Allow access from anywhere** (`0.0.0.0/0`) — required
   because Vercel functions have dynamic IPs.
4. Connect → Drivers → copy the connection string and add the database name:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/glowtrack?retryWrites=true&w=majority`

### 2. Vercel (free Hobby)
1. Sign up at vercel.com with GitHub.
2. **Add New → Project → Import** `krish121patel/GlowTrack-AI`.
   Keep Root Directory as `./` — `vercel.json` already sets the build command
   and output directory.
3. Before deploying, add Environment Variables:
   - `MONGO_URI` — Atlas connection string from step 1 (required)
   - `JWT_SECRET` — any long random string (required)
   - `GEMINI_API_KEY` — optional; real AI analysis + chatbot
   - `SEED_SECRET` — optional; protects `POST /api/seed`
   - Do **not** set `VITE_API_URL` (same-domain `/api` is used automatically).
4. Deploy. Every future push to `main` redeploys automatically.
5. Verify: open `https://<your-app>.vercel.app/api/health` →
   `{"ok":true,"db":"connected",...}`, then log in with the demo account.

### Notes
- First request after idle can take a few seconds (serverless cold start +
  DB connect); after that it is fast.
- Free tiers: Vercel Hobby + Atlas M0 (512 MB) are enough for this project.

## Screenshots
_Add screenshots here after running locally (landing, dashboard, analysis, progress)._

## Notes
- Never commit `.env` files or API keys.
- Weather and dermatologist data are mock/demo data.

## Payments (Razorpay)
Plan buttons (Free / Pro ₹199/mo / Clinic ₹999/mo, yearly = 25% off) use
Razorpay. Without keys, a clearly-labelled **Demo / Test Mode** checkout runs
and the plan + payment record are saved in MongoDB (`payments` collection,
`plan`/`planExpiresAt` on the user) — ideal for showing sir.

To switch to the real Razorpay **test** popup:
1. Create a free account at razorpay.com → Settings → API Keys → generate
   **Test** keys (`rzp_test_...`).
2. In Vercel → Project → Settings → Environment Variables add
   `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (Production + Preview).
3. Redeploy. Checkout now opens the real Razorpay popup; the backend creates
   the order (`POST /api/payments/create-order`) and verifies the signature
   (`POST /api/payments/verify`) before activating the plan.
   Test payment: UPI `success@razorpay` or card `4111 1111 1111 1111`.
Never commit real keys to GitHub.
