<div align="center">

# ✈️ AAI Asset Intelligence Platform

### AI-powered IT asset lifecycle management for Airports Authority of India

Track every desktop, printer, scanner, UPS and biometric device from **purchase to retirement**, with health scoring, approval workflows, bulk Excel import and a built-in AI copilot.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=flat-square)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white&style=flat-square)
![Tailwind](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white&style=flat-square)
![Node](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white&style=flat-square)
![SQLite](https://img.shields.io/badge/SQLite-sql.js-003B57?logo=sqlite&logoColor=white&style=flat-square)
![Three.js](https://img.shields.io/badge/Three.js-3D-000000?logo=threedotjs&logoColor=white&style=flat-square)

[Features](#-features) · [Screenshots](#-screenshots) · [Quick Start](#-quick-start) · [AI Engine](#-ai-engine) · [Roles](#-role-based-access) · [Security](#-security)

<img src="docs/screenshots/dashboard.png" alt="Admin dashboard" width="100%"/>

</div>

---

## 📖 Overview

Managing thousands of IT assets across buildings, departments and regional offices usually means spreadsheets and reactive firefighting. **AAI Asset Intelligence Platform** replaces that with one system of record that doesn't just store assets, it reasons about them: how healthy each one is, who holds it, when it is likely to fail and what replacement will cost.

## ✨ Features

| | |
|---|---|
| 📦 **Asset Lifecycle** | Full records (specs, network, procurement, warranty, location), assignment and transfer, maintenance logs, complete history timeline |
| 🧠 **AI Insights** | Health score, failure probability, predictive maintenance, replacement recommendations, budget forecasting, duplicate and ghost-asset detection |
| 💬 **AI Copilot** | Natural-language queries over inventory, scoped to what each user is allowed to see |
| 📊 **Dashboards** | Separate Admin, Manager and Employee views with KPIs, charts, heatmap and warranty calendar |
| 🔄 **Approvals** | Employee request → Manager approval → IT approval → fulfilment, with real-time updates (SSE) |
| 📥 **Bulk Import** | Multi-sheet Excel upload with preview, duplicate-serial conflict handling, background jobs and reports |
| 📑 **Reports** | One-click PDF and Excel export |
| 🔐 **Security** | JWT auth, bcrypt, Helmet, server and client RBAC, full audit log |
| ⚡ **Productivity** | Command palette (`Ctrl/⌘ + K`) for global search, immersive 3D landing scene |

## 📸 Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/login.png" alt="Login"/><br/><sub><b>Role-based secure login</b></sub></td>
    <td width="50%"><img src="docs/screenshots/inventory.png" alt="Inventory"/><br/><sub><b>Inventory with lifecycle status</b></sub></td>
  </tr>
</table>

## 🤖 AI Engine

All intelligence runs locally in `server/services/aiEngine.js`. There is no external AI API, so no data leaves your network. Asset health (0–100) is a transparent weighted score:

| Factor | Weight |
|---|:---:|
| Age vs. expected life | 30% |
| Repair history | 20% |
| Hardware specs | 20% |
| Warranty status | 15% |
| Usage | 15% |

## 🛠 Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Vite, Tailwind CSS 4, Framer Motion |
| Visualisation | Recharts, Three.js, React Three Fiber |
| Backend | Node.js (ES Modules), Express 4 |
| Database | SQLite via `sql.js`, auto-saved to disk |
| Auth & Security | JWT, bcryptjs, Helmet, CORS |
| Files & Reports | Multer, SheetJS, ExcelJS, PDFKit |

## 🚀 Quick Start

**Prerequisite:** Node.js 18+

```bash
git clone https://github.com/<your-username>/aai-asset-manager.git
cd aai-asset-manager
npm install
```

**Development** (Windows: run `start-dev.bat`)

```bash
npm run dev --prefix server    # API → http://localhost:5000
npm run dev --prefix client    # UI  → http://localhost:5173
```

**Production**

```bash
npm run build
NODE_ENV=production npm start  # API + UI → http://localhost:5000
```

The database is created and seeded automatically on first run.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@aai.gov.in` | `Admin@123` |
| Manager | `inventory@aai.gov.in` | `Admin@123` |
| Employee | `ravi.kumar@aai.gov.in` | `Admin@123` |

### Environment variables (optional, `server/.env`)

```env
PORT=5000
NODE_ENV=production
JWT_SECRET=change-me
DATABASE_PATH=./data/database.sqlite
CORS_ORIGIN=http://localhost:5173
```

## 🛡 Role-Based Access

| Capability | Admin | Manager | Employee |
|---|:---:|:---:|:---:|
| Manage assets, employees, imports | ✅ | ✅ | — |
| AI Insights & Copilot | ✅ | ✅ | — |
| Raise requests | ✅ | ✅ | ✅ |
| Final IT approval, user management, audit log | ✅ | — | — |

Permissions are enforced on both the client (route guards) and the server (middleware).

## 📁 Project Structure

```
aai-asset-manager/
├── client/          # React app: pages, charts, components, 3D scene
├── server/          # Express API: routes, controllers, middleware, AI engine, seeds
├── docs/            # Screenshots
├── start-dev.bat
└── start-production.bat
```

API base path: `/api/v1` · Health check: `GET /api/v1/health`

## 🔒 Security

Before a real production rollout:

- [ ] Set a strong, unique `JWT_SECRET`
- [ ] Remove demo accounts and the `password_plain` column
- [ ] Re-enable the rate limiter and restrict CORS to your front-end origin
- [ ] Use a persistent volume or a server database for the data file

## 🗺 Roadmap

- [ ] PostgreSQL support
- [ ] Email alerts for warranty expiry and maintenance
- [ ] QR / barcode asset tagging
- [ ] Docker image
- [ ] Automated tests and CI

## 📄 License

Private. Add a `LICENSE` file if you plan to open-source it.
