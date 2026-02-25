# Architecture & API Documentation

This document covers the system architecture, database schema (with ER diagram), and full API reference for the restaurant ordering backend.

---

## 1. System Architecture Overview

The backend follows a **layered architecture**: HTTP and Socket.IO sit on top; business logic is in services; data access is in repositories.

### 1.1 Request Flow (REST)

```
Client  →  Express  →  Route  →  Controller  →  Service  →  Repository  →  MongoDB
                ↓
         CORS, JSON, Session
                ↓
         Error middleware  ←  (errors from any layer)
```

- **Routes** — Mount paths and delegate to controllers via async handlers.
- **Controllers** — Parse request (params, body), call services, send response.
- **Services** — Business rules: validation, transactions, stock checks, status transitions, Socket emits.
- **Repositories** — Mongoose operations (find, create, update) with optional session for transactions.

### 1.2 Architecture Diagram

```mermaid
flowchart TB
    subgraph Client
        Web[Frontend]
    end

    subgraph Backend["Backend (Node.js)"]
        subgraph HTTP["HTTP Layer"]
            CORS[CORS]
            Session[express-session]
            Routes[Routes]
        end

        subgraph App["Application Layer"]
            MenuCtrl[Menu Controller]
            OrderCtrl[Order Controller]
            CartCtrl[Cart Controller]
        end

        subgraph Services["Service Layer"]
            MenuSvc[Menu Service]
            OrderSvc[Order Service]
        end

        subgraph Data["Data Layer"]
            MenuRepo[Menu Repository]
            OrderRepo[Order Repository]
        end
    end

    subgraph External["External"]
        MongoDB[(MongoDB)]
        SocketIO[Socket.IO]
    end

    Web -->|REST| CORS --> Session --> Routes
    Routes --> MenuCtrl
    Routes --> OrderCtrl
    Routes --> CartCtrl
    MenuCtrl --> MenuSvc
    OrderCtrl --> OrderSvc
    CartCtrl -->|session| CartCtrl
    MenuSvc --> MenuRepo
    OrderSvc --> OrderRepo
    MenuRepo --> MongoDB
    OrderRepo --> MongoDB
    OrderSvc -->|emit| SocketIO
    SocketIO --> Web
```

### 1.3 Real-Time (Socket.IO)

- **Server** — Socket.IO is attached to the same HTTP server as Express. Initialized once; access via `getIO()`.
- **Kitchen** — Listens globally for `order_created` and `order_status_updated`.
- **Customer** — Emits `join_order_room` with order ID; receives `order_status_updated` in that room.

---

## 2. Database Schema & ER Diagram

### 2.1 Collections

| Collection   | Description |
|-------------|--------------|
| `menu_items`| Menu items (name, category, price, stock, etc.). |
| `orders`   | Orders with line items and status. |

### 2.2 Entity-Relationship Diagram

```mermaid
erDiagram
    MENU_ITEMS {
        ObjectId _id PK
        string name
        string category
        number price
        number stock
        string image
        array dietaryTags
        number preparationTime
        boolean available
        number version
        date createdAt
        date updatedAt
    }

    ORDERS {
        ObjectId _id PK
        number totalAmount
        string status
        date createdAt
        date updatedAt
    }

    ORDER_ITEMS {
        ObjectId menuItemId FK
        string name
        number quantity
        number priceSnapshot
        object customizations
    }

    ORDERS ||--o{ ORDER_ITEMS : contains
    MENU_ITEMS ||--o{ ORDER_ITEMS : "snapshot ref"
```

### 2.3 Schema Details

**MenuItem (collection: `menu_items`)**

| Field           | Type     | Required | Notes |
|----------------|----------|----------|--------|
| name           | string   | yes      | |
| category       | string   | yes      | Enum: Main Course, Appetizers, Desserts, Beverages |
| price          | number   | yes      | min 0 |
| description    | string   | no       | |
| image          | string   | no       | URL |
| dietaryTags    | string[] | no       | e.g. ["vegetarian"] |
| preparationTime| number   | no       | minutes |
| available      | boolean  | no       | default true |
| stock          | number   | no       | default 10, min 0 |
| version        | number   | no       | default 1 |
| createdAt      | date     | auto     | |
| updatedAt      | date     | auto     | |

**Index:** `category` (for filtering by category.)

---

**Order (collection: `orders`)**

| Field       | Type     | Required | Notes |
|------------|----------|----------|--------|
| items      | array    | yes      | At least one item; see OrderItem below. |
| totalAmount| number   | yes      | min 0 |
| status     | string   | yes      | PENDING \| PREPARING \| READY \| COMPLETED (default PENDING) |
| createdAt  | date     | auto     | |
| updatedAt  | date     | auto     | |

**OrderItem (embedded in `items`)**

| Field         | Type   | Required | Notes |
|---------------|--------|----------|--------|
| menuItemId    | ObjectId | yes   | Ref to MenuItem |
| name          | string | yes      | Snapshot at order time |
| quantity      | number | yes      | min 1 |
| priceSnapshot | number | yes      | Price at order time |
| customizations| object | no       | Optional key-value |

**Index:** `status` (for filtering by status.)

---

## 3. API Documentation

Base URL: `http://localhost:5000` (or your deployed URL).

All JSON responses use UTF-8. Error responses use the shape: `{ "success": false, "message": "<string>" }`.

---

### 3.1 Menu

#### GET /menu

Returns the full menu.

**Request:** No body.

**Response:** `200 OK`

```json
[
  {
    "_id": "...",
    "name": "Margherita Pizza",
    "category": "Main Course",
    "price": 299,
    "stock": 10,
    "image": "https://...",
    "dietaryTags": ["vegetarian"],
    "preparationTime": 15,
    "available": true,
    "version": 1,
    "createdAt": "...",
    "updatedAt": "..."
  }
]
```

---

#### POST /menu/prices

Returns current prices for given menu item IDs (e.g. for stale-price check before checkout).

**Request:** `application/json`

```json
{
  "ids": ["<menuItemId1>", "<menuItemId2>"]
}
```

**Response:** `200 OK`

```json
[
  { "id": "<menuItemId1>", "price": 299 },
  { "id": "<menuItemId2>", "price": 99 }
]
```

If `ids` is missing or empty, returns `[]`.

---

### 3.2 Orders

#### GET /orders

Returns all orders, newest first (for kitchen dashboard).

**Request:** No body.

**Response:** `200 OK`

```json
[
  {
    "_id": "...",
    "items": [
      {
        "menuItemId": "...",
        "name": "Margherita Pizza",
        "quantity": 2,
        "priceSnapshot": 299,
        "customizations": null
      }
    ],
    "totalAmount": 598,
    "status": "PENDING",
    "createdAt": "...",
    "updatedAt": "..."
  }
]
```

---

#### POST /orders

Creates an order. Uses **current** menu prices (price snapshot); reserves stock in a transaction.

**Request:** `application/json`

```json
{
  "items": [
    {
      "menuItemId": "<valid menu item _id>",
      "quantity": 2,
      "customizations": { "notes": "No onions" }
    }
  ]
}
```

| Field        | Type   | Required | Notes |
|-------------|--------|----------|--------|
| items       | array  | yes      | Non-empty. |
| items[].menuItemId | string | yes | Valid MongoDB ObjectId of a menu item. |
| items[].quantity  | number | yes | ≥ 1. |
| items[].customizations | object | no | Optional. |

**Response:** `201 Created`

```json
{
  "_id": "...",
  "items": [
    {
      "menuItemId": "...",
      "name": "Margherita Pizza",
      "quantity": 2,
      "priceSnapshot": 299,
      "customizations": { "notes": "No onions" }
    }
  ],
  "totalAmount": 598,
  "status": "PENDING",
  "createdAt": "...",
  "updatedAt": "..."
}
```

**Errors:**

| Status | Condition |
|--------|-----------|
| 400 | `items` empty or invalid; or insufficient stock for one or more items. |
| 404 | One or more `menuItemId` not found. |
| 500 | Transaction/conflict (client may retry). |

---

#### PATCH /orders/:id/status

Updates order status. Valid flow: **PENDING → PREPARING → READY → COMPLETED**. Same status is allowed (no-op, 200).

**Request:** `application/json`

```json
{
  "status": "PREPARING"
}
```

`status` must be one of: `PENDING`, `PREPARING`, `READY`, `COMPLETED`.

**Response:** `200 OK`

Full updated order object (same shape as in GET /orders).

**Errors:**

| Status | Condition |
|--------|-----------|
| 400 | Invalid `status` or invalid transition (e.g. PENDING → COMPLETED). |
| 404 | Order `id` not found. |
| 500 | Update failed. |

---

### 3.3 Cart (session-based)

Requires cookies (session). Use `credentials: 'include'` (or equivalent) when calling from another origin.

#### GET /cart

Returns the current session cart.

**Request:** No body.

**Response:** `200 OK`

```json
{
  "items": [
    {
      "menuItemId": "...",
      "quantity": 2,
      "customizations": null
    }
  ]
}
```

If no cart in session, `items` is `[]`.

---

#### PUT /cart

Replaces the session cart.

**Request:** `application/json`

```json
{
  "items": [
    { "menuItemId": "...", "quantity": 1 },
    { "menuItemId": "...", "quantity": 2, "customizations": {} }
  ]
}
```

Each item must have `menuItemId` (string) and `quantity` (number ≥ 0). Items with quantity 0 are removed.

**Response:** `200 OK`

```json
{
  "items": [ ... ]
}
```

**Errors:**

| Status | Condition |
|--------|-----------|
| 400 | `items` not an array or invalid item shape. |
| 500 | Session not available. |

---

### 3.4 Errors & 404

- **Unknown route** — `404` body: `{ "success": false, "message": "Not found" }`.
- **All other errors** — `4xx`/`5xx` body: `{ "success": false, "message": "<description>" }`.

---

## 4. Socket.IO Events

**Server URL:** Same as API (e.g. `http://localhost:5000`).

**Connection:** Use same CORS/origin as API; with credentials if needed.

### 4.1 Server → Client

| Event                 | When           | Payload   | Audience      |
|-----------------------|----------------|-----------|---------------|
| `order_created`       | New order created (POST /orders) | Order object | All (kitchen) |
| `order_status_updated`| Order status updated (PATCH)     | Order object | All (kitchen) + room `orderId` (customer) |

### 4.2 Client → Server

| Event             | Payload   | Description |
|-------------------|-----------|-------------|
| `join_order_room` | orderId (string) | Join room for that order to receive `order_status_updated`. |

---

## 5. Status Flow Summary

| Current  | Allowed next   |
|----------|----------------|
| PENDING  | PREPARING      |
| PREPARING| READY          |
| READY    | COMPLETED      |
| COMPLETED| (none)         |

Same status as current is accepted and returns 200 without changing the order.
