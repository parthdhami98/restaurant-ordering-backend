# Restaurant Ordering System — Backend

Backend API and real-time layer for a restaurant ordering application. Built with Node.js, Express, TypeScript, MongoDB, and Socket.IO. Supports menu management, order creation with atomic stock handling, order status workflow, session-based cart, and real-time updates for kitchen and customers.

---

## Tech Stack

| Layer        | Technology        |
|-------------|--------------------|
| Runtime     | Node.js            |
| Framework   | Express 5          |
| Language    | TypeScript         |
| Database    | MongoDB (Mongoose) |
| Real-time   | Socket.IO          |
| Session     | express-session    |
| Testing     | Jest, Supertest, mongodb-memory-server |

---

## Project Overview

- **Menu API** — List menu items; get current prices for cart/checkout.
- **Order API** — Create orders (with atomic stock decrement and price snapshot), list orders, update order status (PENDING → PREPARING → READY → COMPLETED).
- **Cart API** — Session-based cart (GET/PUT) for persisting cart across requests.
- **Real-time** — Socket.IO: `order_created` (kitchen), `order_status_updated` (kitchen + customer room).
- **Edge handling** — Concurrent orders (no over-sell), session timeout, stale price handling via price snapshot at checkout.

See [ARCHITECTURE.md](./ARCHITECTURE.md) for system design, database schema, and full API documentation.

---

## Prerequisites

- **Node.js** 18+ (LTS recommended)
- **MongoDB** — Local instance or [MongoDB Atlas](https://www.mongodb.com/atlas) connection string
- **npm** (or yarn/pnpm)

---

## Setup

### 1. Clone and install

```bash
git clone <repository-url>
cd restaurant-ordering-app-backend
npm install
```

### 2. Environment variables

Copy the example env file and set your values:

```bash
cp .env.example .env
```

Edit `.env` with your settings (see [Environment variables](#environment-variables) below).

### 3. Run the application

**Development (with hot reload):**

```bash
npm run dev
```

**Production:**

```bash
npm run build
npm start
```

The server listens on the port set in `PORT` (default `5000`). On first run, the app seeds the menu if the `menu_items` collection is empty.

---

## Environment Variables

| Variable           | Required | Default                 | Description |
|--------------------|----------|-------------------------|-------------|
| `PORT`             | No       | `5000`                  | HTTP server port. |
| `MONGO_URI`        | **Yes**  | —                       | MongoDB connection string (e.g. `mongodb+srv://user:pass@cluster.mongodb.net/dbname`). |
| `CORS_ORIGIN`      | No       | `http://localhost:5173` | Allowed frontend origin(s). Comma-separated for multiple; use `*` to allow any (with credentials the server still reflects the request origin). |
| `SESSION_SECRET`   | No       | (dev default)           | Secret for signing session cookies. **Set a strong value in production.** |
| `SESSION_MAX_AGE_MS` | No    | `86400000` (24h)        | Session lifetime in milliseconds. |

**Example `.env`:**

```env
PORT=5000
MONGO_URI=mongodb+srv://user:password@cluster.mongodb.net/restaurant-db
CORS_ORIGIN=http://localhost:5173
SESSION_SECRET=your-secure-random-secret
SESSION_MAX_AGE_MS=86400000
```

---

## How to Run

| Command           | Description |
|-------------------|-------------|
| `npm run dev`     | Start dev server with nodemon (ts-node). |
| `npm run build`   | Compile TypeScript to `dist/`. |
| `npm start`       | Run production server (`node dist/server.js`). |
| `npm test`        | Run Jest test suite (in-band, with in-memory MongoDB for integration tests). |
| `npm run test:watch` | Run tests in watch mode. |

---

## Project Structure

```
src/
├── config/          # DB connection, env config
├── controllers/     # HTTP handlers (menu, orders, cart)
├── middleware/      # Error handler
├── models/          # Mongoose schemas (MenuItem, Order) and shared types
├── repositories/    # Data access (menu, order)
├── routes/          # Express routers (menu, orders, cart)
├── services/        # Business logic (order creation, status updates)
├── sockets/         # Socket.IO setup and getIO
├── utils/           # Logger, asyncHandler, validation, seed
├── app.ts           # Express app (middleware, routes)
└── server.ts        # HTTP server, Socket.IO init, DB connect, listen
```

---

## Testing

- **Unit tests** — Order service (validation, status transitions) with mocked repositories.
- **Integration tests** — Menu, orders, and cart APIs against an in-memory MongoDB replica set (for transaction support).

Run all tests:

```bash
npm test
```

See [TESTING.md](./TESTING.md) for test layout and coverage notes.

---

## Related Documentation

- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture, database schema (ER diagram), and **full API documentation** (endpoints, request/response formats).
- [TESTING.md](./TESTING.md) — How to run and structure tests.
- [MANUAL_TESTING.md](./MANUAL_TESTING.md) — Manual testing scenarios.
- [EDGE_CASES.md](./EDGE_CASES.md) — Concurrent orders, session/cart, stale prices.
