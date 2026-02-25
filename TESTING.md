# Testing Guide

This project uses **Jest** with **ts-jest**, **supertest** (HTTP), and **mongodb-memory-server** for integration tests. Tests run against an in-memory MongoDB replica set so that transactions (order creation with atomic stock) work correctly.

## Running tests

```bash
npm test
```

Watch mode (re-run on file changes):

```bash
npm run test:watch
```

## Test structure

| Location | Type | Description |
|----------|------|--------------|
| `src/__tests__/env-setup.js` | Setup | Sets `MONGO_URI` and `PORT` before any app/config load so tests don’t depend on `.env`. |
| `src/__tests__/api/menu.test.ts` | Integration | GET /menu, 404 for unknown routes. |
| `src/__tests__/api/orders.test.ts` | Integration | GET /orders, POST /orders, PATCH /orders/:id/status with real DB and mocked Socket.IO. |
| `src/__tests__/unit/order.service.test.ts` | Unit | Order service validation and status transitions with mocked repositories and sockets. |

## Coverage

- **Menu API:** Empty menu, menu with items, 404 for unknown route.
- **Orders API:**
  - **GET /orders:** Empty list, list ordered by newest first.
  - **POST /orders:** Success (201, price snapshot, stock decrement), empty items (400), invalid quantity (400), missing menu item (404), insufficient stock (400), multi-item with one insufficient stock (400).
  - **PATCH /orders/:id/status:** Valid flow PENDING→PREPARING→READY→COMPLETED (200), order not found (404), invalid transitions PENDING→COMPLETED and COMPLETED→PREPARING (400), invalid status value (400).
- **Order service (unit):** Empty items, invalid quantity, invalid status, order not found, invalid status transitions, valid transition calling repository.

## Notes

- **Replica set:** Order creation uses MongoDB transactions. Integration tests use `MongoMemoryReplSet` so the in-memory server supports transactions.
- **Socket.IO:** Sockets are mocked in API and unit tests so `getIO()` does not throw and no real server is needed.
- **Run in band:** Tests use `--runInBand` to avoid parallel in-memory DB conflicts.
