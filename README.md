# node-multitenant-ecommerce-api

A production-ready REST API for multi-tenant e-commerce platforms built with Node.js, Express, and MongoDB. Supports multiple independent storefronts operating under a single deployment, each with fully isolated data.

## Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                     API Gateway                         │
│              (Rate Limiting + Helmet)                   │
└────────────────────────┬────────────────────────────────┘
                         │
          ┌──────────────▼──────────────┐
          │     Authentication Layer    │
          │   (JWT Access + Refresh)    │
          └──────────────┬──────────────┘
                         │
          ┌──────────────▼──────────────┐
          │   Tenant Isolation Layer    │
          │  (all queries scoped by     │
          │     tenantId index)         │
          └──────────────┬──────────────┘
                         │
     ┌───────────────────┼───────────────────┐
     │                   │                   │
┌────▼─────┐      ┌──────▼──────┐    ┌──────▼──────┐
│ Products │      │   Orders    │    │    Users    │
│   API    │      │    API      │    │    API      │
└──────────┘      └─────────────┘    └─────────────┘
```

## Key Features

- **Multi-tenancy**: Each tenant (`Tenant` model) has isolated data — compound indexes ensure SKUs, emails, and order numbers are unique *per tenant*, not globally
- **JWT Auth**: Short-lived access tokens (15m) with rotating refresh tokens (7d); refresh token stored in DB for revocation
- **RBAC**: Three roles — `admin`, `vendor`, `customer` — with fine-grained route-level enforcement
- **Tenant Isolation Middleware**: Every authenticated request carries `req.tenantId`; a dedicated middleware rejects any cross-tenant access attempts
- **Payment Integration**: Stripe PaymentIntent created at order time; client receives `clientSecret` to complete payment on the frontend
- **Query Optimization**: All tenant-scoped collections use compound indexes (`tenantId + <field>`) to avoid full collection scans; MongoDB text indexes on product name/description for search
- **Security**: `helmet`, CORS, rate limiting (100 req/15min), bcrypt password hashing (cost factor 12), input validation on all mutation endpoints

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 20 |
| Framework | Express 4 |
| Database | MongoDB + Mongoose |
| Auth | JWT (jsonwebtoken) |
| Validation | express-validator |
| Payments | Stripe |
| Security | helmet, express-rate-limit, bcryptjs |
| Testing | Jest + Supertest |

## Project Structure

```
src/
├── config/
│   └── db.js              # MongoDB connection
├── controllers/
│   ├── authController.js  # register, login, refresh, logout
│   ├── productController.js
│   └── orderController.js
├── middleware/
│   ├── auth.js            # JWT verification → populates req.user + req.tenantId
│   ├── rbac.js            # Role enforcement: authorize('admin', 'vendor')
│   ├── tenantIsolation.js # Blocks cross-tenant access
│   └── errorHandler.js    # Centralised error responses
├── models/
│   ├── Tenant.js
│   ├── User.js            # Compound index: { tenantId, email }
│   ├── Product.js         # Compound index: { tenantId, sku }
│   └── Order.js           # Auto-generated order number
├── routes/
│   ├── auth.js
│   ├── products.js
│   ├── orders.js
│   └── users.js
├── app.js                 # Express setup, middleware chain
└── index.js               # Entry point
tests/
└── integration/
    └── auth.test.js       # Register, login, tenant isolation tests
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB running locally or a MongoDB Atlas URI
- Stripe account (test keys work fine)

### Setup

```bash
# Clone and install
git clone https://github.com/yourusername/node-multitenant-ecommerce-api
cd node-multitenant-ecommerce-api
npm install

# Configure environment
cp .env.example .env
# Edit .env with your MONGO_URI, JWT_SECRET, STRIPE_SECRET_KEY

# Start development server
npm run dev
```

### API Endpoints

```
POST   /api/auth/register       Register user (requires tenantSlug)
POST   /api/auth/login          Login → returns access + refresh tokens
POST   /api/auth/refresh        Rotate tokens
POST   /api/auth/logout         Revoke refresh token

GET    /api/products            List products (paginated, searchable)
GET    /api/products/:id        Get product
POST   /api/products            Create product [admin, vendor]
PATCH  /api/products/:id        Update product [admin, vendor]
DELETE /api/products/:id        Soft delete [admin]

GET    /api/orders              List orders
GET    /api/orders/:id          Get order
POST   /api/orders              Create order + Stripe PaymentIntent [customer]
PATCH  /api/orders/:id/status   Update status [admin, vendor]

GET    /api/users               List users [admin]
GET    /api/users/me            Current user profile
PATCH  /api/users/me            Update profile
```

### Running Tests

```bash
npm test
```

## Design Decisions

**Why compound indexes instead of separate databases per tenant?**  
Separate databases would require dynamic Mongoose connections per request, complicating connection pooling and increasing resource usage. A single database with `tenantId` indexes on every collection achieves the same isolation guarantees at lower operational cost for a platform supporting 4-5 tenants.

**Why short-lived JWT access tokens with refresh rotation?**  
Access tokens expire in 15 minutes, limiting the window of exposure if intercepted. The refresh token is stored in MongoDB so it can be explicitly revoked on logout — something stateless JWTs alone cannot provide.

## License

MIT
