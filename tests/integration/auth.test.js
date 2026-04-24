const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Tenant = require('../../src/models/Tenant');

let tenantA;
let tenantB;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/ecommerce_test');
  tenantA = await Tenant.create({ name: 'Store A', slug: 'store-a' });
  tenantB = await Tenant.create({ name: 'Store B', slug: 'store-b' });
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe('Auth — register & login', () => {
  test('registers a new user under a tenant', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alice',
      email: 'alice@store-a.com',
      password: 'password123',
      tenantSlug: 'store-a'
    });

    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.role).toBe('customer');
  });

  test('returns 401 for wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'alice@store-a.com',
      password: 'wrongpassword',
      tenantSlug: 'store-a'
    });

    expect(res.status).toBe(401);
  });
});

describe('Multi-tenant isolation', () => {
  test('user from tenant A cannot access tenant B data', async () => {
    // Register in tenant A
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@store-a.com',
      password: 'password123',
      tenantSlug: 'store-a'
    });

    const token = loginRes.body.accessToken;

    // Request products (should only see tenant A products)
    const res = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    // All returned products must belong to tenant A
    res.body.data.forEach((product) => {
      expect(product.tenantId).toBe(tenantA._id.toString());
    });
  });
});
