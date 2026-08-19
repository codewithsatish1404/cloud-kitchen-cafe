# Cloud Kitchen Café

Internal **Recipe & Kitchen Management System** for cloud-kitchen owners and workers.

## Project Structure

```
cloud-kitchen-cafe/
├── backend/          # Node.js + Express + MongoDB API
└── frontend/         # Angular 21 SPA
```

## Prerequisites

- Node.js 20+
- npm

## Getting Started

### Backend

```bash
cd backend
npm install
npm run dev
```

API runs at `http://localhost:5000`

Environment variables are in `backend/.env`:

- `PORT=5000`
- `MONGODB_URI` — MongoDB Atlas connection
- `CLIENT_URL=http://localhost:4200`

### Frontend

```bash
cd frontend
npm install
npm start
```

App runs at `http://localhost:4200`

## Routes

| Path | Description |
|------|-------------|
| `/home` | Landing page |
| `/recipes` | All recipes (placeholder) |
| `/recipes/:id` | Recipe detail (placeholder) |
| `/kitchen-setup` | Kitchen setup (placeholder) |
| `/login` | Authentication (placeholder) |
| `/register` | Worker registration (placeholder) |
| `/Admin` | Admin dashboard (placeholder) |

## Tech Stack

- **Frontend:** Angular 21, TypeScript, SCSS
- **Backend:** Node.js, Express, Mongoose, TypeScript
- **Database:** MongoDB Atlas (existing `CafeRecipes` database)
