import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Provide dummy env vars before importing app
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'mysql://root:password@localhost:3306/nexora_erp';
process.env.JWT_ACCESS_SECRET = 'test_access_secret_key_min_32_chars';
process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_min_32_chars';

const { default: app } = await import('../src/app.js');
const { hasPermission, PERMISSIONS } = await import('../src/config/permissions.js');
const { roundMoney, TAX_RATE } = await import('../src/utils/numbers.js');

describe('NEXORA ERP Backend Smoke Tests', () => {
  it('GET /api/v1/health returns 200 and standard envelope', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('healthy');
  });

  it('GET unknown route returns 404 standard error envelope in Indonesian', async () => {
    const res = await request(app)
      .get('/api/v1/does-not-exist')
      .set('Accept-Language', 'id');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('Data tidak ditemukan');
  });

  it('GET protected route without token returns 401', async () => {
    const res = await request(app)
      .get('/api/v1/products')
      .set('Accept-Language', 'en');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Authentication required');
  });

  it('POST /api/v1/auth/login with invalid body returns 400 validation errors', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.email).toBeDefined();
  });

  it('hasPermission handles SUPER_ADMIN, wildcard, and explicit permissions', () => {
    expect(hasPermission({ role: 'SUPER_ADMIN', permissions: [] }, PERMISSIONS.FINANCE_POST)).toBe(true);
    expect(hasPermission({ role: 'STAFF', permissions: ['*'] }, PERMISSIONS.SETTINGS_WRITE)).toBe(true);
    expect(hasPermission({ role: 'STAFF', permissions: [PERMISSIONS.SALES_READ] }, PERMISSIONS.SALES_READ)).toBe(true);
    expect(hasPermission({ role: 'STAFF', permissions: [PERMISSIONS.SALES_READ] }, PERMISSIONS.SALES_APPROVE)).toBe(false);
  });

  it('handles X-Forwarded-For header without express-rate-limit ValidationError', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const res = await request(app)
        .get('/api/v1/health')
        .set('X-Forwarded-For', '203.0.113.10');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(errSpy).not.toHaveBeenCalled();
    } finally {
      errSpy.mockRestore();
    }
  });

  it('roundMoney and PPN 11% calculation are accurate', () => {
    expect(TAX_RATE).toBe(0.11);
    const subtotal = 1000000;
    const tax = roundMoney(subtotal * TAX_RATE);
    expect(tax).toBe(110000);
    expect(roundMoney(subtotal + tax)).toBe(1110000);
  });
});
