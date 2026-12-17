# Group Expense Splitter & Trip Budget Manager (Full Stack)

A full-stack web application built with **MongoDB (Mongoose)**, **Express.js**, **React (Vite)**, and **Node.js** for managing shared group expenses, trip budgets, and simplified debt settlements.

## Features

- **React + Vite Frontend (`client/`)**: Auth screens, trip/group sidebar, live budget utilization & category bars, multi-split expense form (`equal`, `exact`, `percentage`), search/filter, CSV download, one-click settlement prefill, and member management.
- **JWT Authentication & Security**: Registration, login (`bcryptjs`), protected routes, `helmet`, `cors`, and auth rate limiting.
- **Groups & Trip Budgets**: Create trip/hostel groups, manage admins & members, track total spend, remaining budget, utilization percentage, and category breakdown.
- **Flexible Expense Splitting**: Supports `equal`, `exact`, and `percentage` splits using **integer minor-unit arithmetic** (paise/cents) so rounding errors never occur.
- **Greedy Debt Simplification**: Computes net member balances and generates a minimized set of settlement transfers.
- **Settlement Tracking & CSV Export**: Record payments (`upi`, `cash`, `bank_transfer`, `card`) and export group expenses as `.csv`.
- **Interactive API Docs**: Built-in Swagger UI at `/api-docs` plus `postman_collection.json`.

## Project Structure

```text
client/          # React + Vite frontend UI
src/             # Node.js + Express + Mongoose backend API
  config/        # Environment config & MongoDB connection
  controllers/   # HTTP request/response handlers
  docs/          # OpenAPI 3.0 specification for Swagger UI
  middleware/    # JWT auth, Zod validation, 404 & global error handler
  models/        # Mongoose schemas (User, Group, Expense, Settlement)
  routes/        # Modular Express routers
  services/      # Core business logic & authorization rules
  utils/         # Integer money math, debt simplification, CSV export
  validators/    # Zod request schemas
  app.js         # Express app configuration
  server.js      # Database connection & HTTP server startup
tests/           # Node test runner unit & route tests
```

## Getting Started

### 1. Prerequisites
- Node.js 18+ (tested on Node 26)
- MongoDB running locally (`mongodb://127.0.0.1:27017`) or a free MongoDB Atlas connection string

### 2. Configure Environment
Copy `.env.example` to `.env`:
```cmd
copy .env.example .env
```
Update `MONGODB_URI` and `JWT_SECRET` in `.env` if needed.

### 3. Run Backend & Frontend
Terminal 1 (Backend on port 5000):
```cmd
npm install
npm run dev
```

Terminal 2 (React Frontend on port 5173):
```cmd
cd client
npm install
npm run dev
```

- **React App:** `http://localhost:5173`
- **API Base URL:** `http://localhost:5000/api/v1`
- **Swagger UI:** `http://localhost:5000/api-docs`
- **Health Check:** `http://localhost:5000/api/v1/health`

### 4. Run Tests
```bash
npm test
```

## API Endpoints Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Register a user & get JWT |
| `POST` | `/api/v1/auth/login` | Login & get JWT |
| `GET` | `/api/v1/auth/me` | Get current user profile |
| `POST` | `/api/v1/groups` | Create a trip/expense group |
| `GET` | `/api/v1/groups` | List user's groups |
| `GET` | `/api/v1/groups/:groupId` | Group details + budget & category summary |
| `PATCH` | `/api/v1/groups/:groupId` | Update group / budget (admin) |
| `POST` | `/api/v1/groups/:groupId/members` | Add member by email (admin) |
| `DELETE` | `/api/v1/groups/:groupId/members/:userId` | Remove settled member |
| `POST` | `/api/v1/groups/:groupId/expenses` | Record expense (equal/exact/percentage) |
| `GET` | `/api/v1/groups/:groupId/expenses` | List/filter/paginate expenses |
| `GET` | `/api/v1/groups/:groupId/expenses/export/csv` | Export expenses to CSV |
| `GET` | `/api/v1/groups/:groupId/balances` | Net balances + simplified transfers |
| `POST` | `/api/v1/groups/:groupId/settlements` | Record a settlement payment |
| `GET` | `/api/v1/groups/:groupId/settlements` | List settlement history |
