# E-Commerce Backend

A REST API backend for an e-commerce application, built with **Node.js**, **Express**, and **MongoDB**. It manages three core resources — **users**, **products**, and **orders** — with JWT-based authentication and role-based access control.

## Features

- **Authentication** — register/login with hashed passwords (bcrypt) and JWT tokens
- **Products** — full CRUD, public browsing, admin-only writes, search and category filters
- **Orders** — place orders against real product stock, automatic total calculation, stock decrement, order history, admin order management
- **Role-based access** — `customer` vs `admin`, enforced via middleware
- **Centralized error handling** — consistent JSON error shape, proper HTTP status codes
- **Request logging** — via Morgan in development

## Tech Stack

| Layer          | Technology            |
|----------------|------------------------|
| Runtime        | Node.js               |
| Framework      | Express                |
| Database       | MongoDB (Mongoose ODM) |
| Auth           | JWT + bcryptjs         |
| Dev tooling    | nodemon, dotenv, morgan|

## Project Structure

```
ecommerce-backend/
├── server.js                # App entry point
├── config/
│   └── db.js                 # MongoDB connection
├── models/
│   ├── User.js                # User schema (password hashing)
│   ├── Product.js             # Product schema
│   └── Order.js               # Order schema (embedded order items)
├── controllers/
│   ├── authController.js      # register / login / me
│   ├── productController.js   # product CRUD
│   └── orderController.js     # order creation & management
├── routes/
│   ├── authRoutes.js
│   ├── productRoutes.js
│   └── orderRoutes.js
├── middleware/
│   ├── authMiddleware.js      # JWT verification + role guard
│   └── errorMiddleware.js     # 404 + centralized error handler
├── utils/
│   └── generateToken.js       # JWT signing helper
├── .env.example
└── package.json
```

## Getting Started

### Prerequisites
- Node.js (v18+)
- MongoDB running locally, or a MongoDB Atlas connection string

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# then edit .env with your MongoDB URI and a JWT secret

# 3. Run in development (auto-restart)
npm run dev

# ...or run normally
npm start
```

The server starts on `http://localhost:5000` by default.

## Environment Variables

| Variable         | Description                                  |
|-------------------|-----------------------------------------------|
| `PORT`            | Port the server listens on (default `5000`)   |
| `NODE_ENV`        | `development` or `production`                 |
| `MONGO_URI`       | MongoDB connection string                     |
| `JWT_SECRET`      | Secret used to sign JWTs                       |
| `JWT_EXPIRES_IN`  | Token lifetime (e.g. `7d`)                     |

## API Reference

### Auth — `/api/auth`

| Method | Endpoint          | Access  | Description                    |
|--------|-------------------|---------|---------------------------------|
| POST   | `/register`       | Public  | Create a new account            |
| POST   | `/login`          | Public  | Log in, receive a JWT           |
| GET    | `/me`             | Private | Get the logged-in user's profile|

**Register / Login body:**
```json
{ "name": "Rasswanth", "email": "user@example.com", "password": "secret123" }
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "662f1...",
    "name": "Rasswanth",
    "email": "user@example.com",
    "role": "customer",
    "token": "eyJhbGciOi..."
  }
}
```

Use the returned `token` on all private routes:
```
Authorization: Bearer <token>
```

### Products — `/api/products`

| Method | Endpoint      | Access       | Description                         |
|--------|---------------|--------------|---------------------------------------|
| GET    | `/`           | Public       | List products (`?category=`, `?search=`) |
| GET    | `/:id`        | Public       | Get a single product                  |
| POST   | `/`           | Admin only   | Create a product                      |
| PUT    | `/:id`        | Admin only   | Update a product                      |
| DELETE | `/:id`        | Admin only   | Delete a product                      |

**Create/Update body:**
```json
{
  "name": "Laptop",
  "description": "14-inch, 16GB RAM",
  "price": 60000,
  "category": "electronics",
  "stock": 25,
  "imageUrl": "https://example.com/laptop.jpg"
}
```

### Orders — `/api/orders`

All order routes require `Authorization: Bearer <token>`.

| Method | Endpoint         | Access       | Description                          |
|--------|------------------|--------------|----------------------------------------|
| POST   | `/`              | Private      | Place a new order                     |
| GET    | `/my`            | Private      | Get the logged-in user's own orders   |
| GET    | `/:id`           | Private      | Get one order (owner or admin)        |
| GET    | `/`              | Admin only   | Get all orders                        |
| PUT    | `/:id/status`    | Admin only   | Update order status                   |

**Create order body:**
```json
{
  "items": [
    { "productId": "662f1a2b3c4d5e6f7a8b9c0d", "quantity": 2 },
    { "productId": "662f1a2b3c4d5e6f7a8b9c0e", "quantity": 1 }
  ]
}
```

The server looks up each product, checks stock, calculates `totalAmount` from live prices, decrements stock, and stores a snapshot of each item (name + price at time of purchase) so the order stays accurate even if the product changes later.

## Error Format

All errors return a consistent shape:
```json
{ "success": false, "message": "Product not found" }
```

Status codes used: `400` bad request, `401` not authenticated, `403` not authorized, `404` not found, `409` conflict (e.g. duplicate email, insufficient stock), `500` server error.

## Notes / Next Steps

- Add pagination to `GET /api/products` and `GET /api/orders`
- Add a payment-gateway integration to move orders from `pending` → `paid`
- Add automated tests (Jest + Supertest)
- Add rate limiting on `/api/auth` routes
