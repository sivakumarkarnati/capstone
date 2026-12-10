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
