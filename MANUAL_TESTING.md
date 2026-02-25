# Manual Testing Guide – Restaurant Ordering App

Use this to verify the full flow: backend APIs, real-time sockets, and frontend behaviour.

---

## Prerequisites

- **Backend** running: `npm run dev` (e.g. http://localhost:5000)
- **Frontend** running (e.g. http://localhost:5173)
- **MongoDB** connected (backend logs "MongoDB connected")
- Optional: **Browser DevTools** open (Network tab, Console) and/or **Postman/Insomnia** for API checks

---

## 1. Menu & Orders API (no frontend)

### 1.1 GET menu

```bash
curl http://localhost:5000/menu
```

- **Expect:** 200, JSON array of menu items (id, name, category, price, stock, etc.).

### 1.2 GET orders (kitchen list)

```bash
curl http://localhost:5000/orders
```

- **Expect:** 200, JSON array of orders (may be empty `[]`).

### 1.3 POST order (create order)

```bash
curl -X POST http://localhost:5000/orders \
  -H "Content-Type: application/json" \
  -d '{"items":[{"menuItemId":"<PASTE_MENU_ITEM_ID>","quantity":2}]}'
```

- Replace `<PASTE_MENU_ITEM_ID>` with an `_id` from step 1.1 (e.g. first item’s `_id`).
- **Expect:** 201, JSON order with `_id`, `items` (name, priceSnapshot, quantity), `totalAmount`, `status: "PENDING"`.

### 1.4 PATCH order status

```bash
curl -X PATCH http://localhost:5000/orders/<ORDER_ID>/status \
  -H "Content-Type: application/json" \
  -d '{"status":"PREPARING"}'
```

- Replace `<ORDER_ID>` with an order `_id` from 1.2 or 1.3.
- **Expect:** 200, order JSON with `status: "PREPARING"`.
- Repeat with `"READY"` then `"COMPLETED"` (must follow: PENDING → PREPARING → READY → COMPLETED).

### 1.5 Error cases (API only)

- **Invalid status transition:** PATCH same order again with `"status":"COMPLETED"` (already COMPLETED) → 400, message about invalid transition.
- **Stock:** Order quantity > available stock for an item → 400, “Insufficient stock” message.

---

## 2. Full flow with frontend (customer + kitchen)

### 2.1 Kitchen open first, then order (real-time)

1. Open **Kitchen** page (e.g. http://localhost:5173/kitchen).
2. Confirm:
   - Existing orders load (GET /orders) if any.
   - Socket connects (e.g. “Connected” or no connection errors in console).
3. In another tab/window, open **Customer** flow (e.g. home or menu).
4. **Place an order** (add items, submit).
5. **On Kitchen page:** New order appears **without refresh** (socket `order_created`).
6. **On Kitchen:** Change status (e.g. PENDING → PREPARING → READY → COMPLETED).
7. **On Customer order-tracking page:** Status updates **without refresh** (socket `order_status_updated` in order room).

### 2.2 Order first, then open kitchen (GET /orders)

1. **Customer** places an order (any page that calls POST /orders).
2. Open **Kitchen** page **after** the order was created.
3. **Expect:** Kitchen still shows that order (loaded via GET /orders on page load).
4. Update status from Kitchen; if customer has tracking open, it updates in real time.

### 2.3 Customer tracking (socket room)

1. Customer places order → note **order ID** (or open “track order” / order confirmation with that order).
2. Customer page should **join order room**: e.g. `socket.emit("join_order_room", orderId)`.
3. On Kitchen, move order through PENDING → PREPARING → READY → COMPLETED.
4. **Expect:** Customer tracking view updates for each status change (socket `order_status_updated` to that room).

---

## 3. Quick checklist

| # | Step | What to check |
|---|------|----------------|
| 1 | Backend running | No crash; “MongoDB connected”; “Server listening” on port 5000 |
| 2 | GET /menu | Returns list of items |
| 3 | GET /orders | Returns list (empty or with orders) |
| 4 | POST /orders | 201 + order with items, totalAmount, status PENDING |
| 5 | PATCH status | 200 + order with new status; only valid transitions work |
| 6 | Kitchen page load | Shows existing orders (GET /orders) |
| 7 | New order while Kitchen open | Order appears on Kitchen without refresh |
| 8 | Status change on Kitchen | Customer tracking (same order) updates without refresh |
| 9 | Invalid transition | 400 with clear message |
| 10 | Over order stock | 400 “Insufficient stock” |

---

## 4. Optional: two browsers (multi-user)

- **Browser A:** Kitchen (e.g. /kitchen).
- **Browser B (or incognito):** Customer; place order.
- **Expect:** Order shows on Kitchen (A) in real time.
- **Browser A:** Update status.
- **Browser B:** On order tracking for that order ID, status updates in real time.

---

## 5. Finding IDs for curl

- **Menu item ID:** From `curl http://localhost:5000/menu`, copy `_id` of any item (e.g. first one).
- **Order ID:** From `curl http://localhost:5000/orders` or from the 201 response of POST /orders, copy `_id`.

Example (Unix):

```bash
# Get first menu item ID
curl -s http://localhost:5000/menu | head -c 200

# Get latest order ID (after creating one)
curl -s http://localhost:5000/orders | head -c 300
```

Use those IDs in the curl examples in section 1.
