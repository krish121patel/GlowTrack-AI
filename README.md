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

## Screenshots
_Add screenshots here after running locally (landing, dashboard, analysis, progress)._

## Notes
- Never commit `.env` files or API keys.
- Weather and dermatologist data are mock/demo data.
