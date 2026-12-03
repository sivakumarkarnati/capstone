# EcoCollect - Smart E-Waste Recycling and Management System

A full-stack web platform designed to help citizens dispose of electronic waste responsibly, schedule doorstep pickups, locate CPCB-verified recycling centres on an interactive map, track collections across 7 transparent stages, and earn EcoPoints after verified recycling.

---

## Technology Stack

- **Frontend:** React.js (Vite), Tailwind CSS, Chart.js (`react-chartjs-2`), Lucide React, Google Maps JavaScript API, Axios
- **Backend:** Python Flask, REST API, PyJWT (JWT authentication), Werkzeug (`pbkdf2:sha256` password hashing), Pillow (image validation & metadata inspection)
- **Database:** MySQL (14 normalized relational tables with foreign keys & indexes)

---

## Project Structure

```text
smart-ewaste-management/
├── frontend/
│   ├── src/
│   │   ├── assets/         # Illustrations
│   │   ├── components/     # Reusable UI components (Navbar, Footer, Badges, Cards)
│   │   ├── hooks/          # AuthContext & useAuth hook
│   │   ├── layouts/        # PublicLayout & DashboardLayout
│   │   ├── pages/          # Public, User, Partner/Agent, and Admin pages
│   │   └── services/       # Axios API client & upload URL helpers
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── backend/
│   ├── app/                # Flask factory, config, MySQL DB layer
│   ├── middleware/         # JWT verification & RBAC decorators
│   ├── models/             # Domain constants, tracking stages, reward catalog
│   ├── routes/             # REST API blueprints
│   ├── services/           # Business logic (bookings, rewards, notifications, AI demo)
│   ├── tests/              # Pytest API & RBAC test suite
│   ├── uploads/            # Uploaded product & collection proof images
│   ├── init_db.py          # One-command MySQL schema + seed initializer
│   ├── requirements.txt
│   └── run.py
├── database/
│   ├── schema.sql          # 14 MySQL tables
│   └── seed.sql            # Realistic demo dataset
├── .env.example
└── README.md
```

---

## Prerequisites

Make sure the following are installed on your system:

1. **Python 3.10+**
2. **Node.js 18+ & npm**
3. **MySQL Server 8.0+** (or MariaDB 10.6+)

### Google Maps Setup

1. Create a Google Cloud project and enable **Maps JavaScript API**, **Places API (New)**, **Routes API**, and **Geocoding API**.
2. Create a browser-restricted API key and set `VITE_GOOGLE_MAPS_API_KEY` in `frontend/.env`.
3. Set `GOOGLE_MAPS_API_KEY` in `backend/.env` for server-side Google Maps integrations.
4. Restrict the browser key to the application's frontend origins. Never commit real API keys.

---

## Setup & Execution Instructions

### 1. Configure Environment Variables

Copy `.env.example` into `backend/.env` and update `DB_USER`, `DB_PASSWORD`, `SECRET_KEY`, and `JWT_SECRET_KEY`:

```bash
cp .env.example backend/.env
```

*(On Windows PowerShell: `Copy-Item .env.example backend\.env`)*

### 2. Initialize MySQL Database

Ensure your MySQL server is running, then initialize the schema and sample seed data either via the helper script or MySQL CLI:

**Option A (via Python helper):**
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python init_db.py
```

**Option B (via MySQL CLI):**
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 3. Run the Flask Backend API

Inside `backend/` (with virtual environment active):

```bash
python run.py
```

The REST API will start on `http://127.0.0.1:5000`.
Health check: `GET http://127.0.0.1:5000/api/health`

### 4. Run the React Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend will start on `http://localhost:5173` (with `/api` and `/uploads` automatically proxied to Flask on port `5000`).

To build for production:
```bash
npm run build
```

---

## Public Deployment (Vercel + Railway)

Vercel hosts the React frontend. The Flask API, MySQL database, uploads, and Socket.IO tracking require a separate backend host; this project is configured to run those on Railway.

### Deploy the backend to Railway

1. Push this project to a GitHub repository and create a Railway project from it. Add a MySQL service to the same project. Railway uses the root `Dockerfile`.
2. In the app service, set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` to the corresponding private MySQL service values. Railway service-variable references can be used, for example `${{MySQL.MYSQLHOST}}`; replace `MySQL` with the actual database service name.
3. Set `SECRET_KEY` and `JWT_SECRET_KEY` to separate, unique random values. Set `CORS_ORIGINS` to the Vercel site's exact HTTPS origin (for example `https://your-project.vercel.app`). Set `GOOGLE_MAPS_API_KEY` if map features need it.
4. Deploy once, then initialize the database schema from the app service shell with `python init_db.py --schema-only`. This intentionally excludes the demo accounts, whose credentials are public in this repository. **Run schema initialization only against a new/empty database:** `database/schema.sql` drops and recreates its tables.
5. Add a Railway volume mounted at `/app/backend/uploads` if uploaded images must survive redeployments. Without persistent storage, uploads are temporary.
6. Generate a public domain for the app service and verify `https://<your-api-domain>/api/health`.

The Railway liveness check uses `/` so the app can start before its database schema is initialized; `/api/health` checks the database connection. The service health check is configured in `railway.toml`. Production startup refuses to use the development secret defaults; do not commit real secrets or paste them into chat. Do not run `python init_db.py` on a public database because it also loads well-known demo accounts.

### Deploy the frontend to Vercel

1. Import the same GitHub repository in Vercel and set the project **Root Directory** to `frontend`. `frontend/vercel.json` configures the Vite build and client-side route fallback.
2. In Vercel project settings, add `VITE_API_BASE_URL` with the Railway API URL ending in `/api` (for example `https://your-api-domain.up.railway.app/api`). Add `VITE_GOOGLE_MAPS_API_KEY` if map features need it.
3. Redeploy after setting environment variables. Add the final Vercel domain to Railway's `CORS_ORIGINS` and redeploy the backend if needed.
4. Open the Vercel URL and verify the site loads and its API-backed pages can reach the backend.

Vercel environment variables are embedded at frontend build time. Never put backend secrets or database credentials in `VITE_*` variables.

---

## Demo Accounts (Seeded in `database/seed.sql`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Administrator** | `admin@ecorecycle.in` | `Admin@123` |
| **Recycling Partner / Agent** | `partner@ecorecycle.in` | `Partner@123` |
| **Normal User (Citizen)** | `aarav@example.com` | `User@123` |
| **Collection Centre Staff** | `staff@ecorecycle.in` | `Staff@123` |

---

## Key Features & Verification Rules

1. **7-Stage Pickup Tracking:** `Booking Submitted` → `Booking Confirmed` → `Pickup Agent Assigned` → `Pickup in Progress` → `Waste Collected` → `Sent for Recycling` → `Recycling Completed`.
2. **Verified-Only Authorized Centres:** `GET /api/centres` strictly filters `is_verified = TRUE`, and the public Google Maps locator only displays registered and verified centres.
3. **Verified-Only EcoPoints:** Points are never awarded upon booking creation—they are credited inside a database transaction only once status reaches `Recycling Completed`.
4. **AI-Ready E-Waste Identifier (Demo Classification Mode):** Clearly labelled rule + image-metadata heuristic classifier in `backend/services/ai_classifier_service.py` ready to swap in a trained CV/ML model.
5. **Role-Based Access Control:** Admin (`/api/admin/*`) and Partner (`/api/partner/*`) routes enforce strict JWT role checks, and public registration blocks `admin` role creation.

---

## Running Backend Tests

```bash
cd backend
pytest -v
```
