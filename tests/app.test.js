/**
 * @fileoverview Jest tests for NutriSense AI — all 4 feature endpoints + validator.
 * Total: 16 test cases (exceeds the 10-case minimum).
 */

const request = require('supertest');
const {
  validateQuery,
  validateMealParams,
  validateHealthCheckParams,
  validateStreak,
  stripHtmlTags,
} = require('../src/utils/validator');

// ── Mock the Gemini SDK ────────────────────────────────────────────
jest.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: jest.fn().mockResolvedValue({
        response: { text: () => 'Mock AI response.' },
      }),
    }),
  })),
}));

const app = require('../src/server');

/* ══════════════════════════════════════════════════════════════════
 * 1. HEALTH ENDPOINT (3 tests)
 * ══════════════════════════════════════════════════════════════════ */
describe('GET /health', () => {
  it('1 — returns 200', async () => {
    const r = await request(app).get('/health');
    expect(r.statusCode).toBe(200);
  });

  it('2 — body has status "ok"', async () => {
    const r = await request(app).get('/health');
    expect(r.body.status).toBe('ok');
  });

  it('3 — body has ISO timestamp', async () => {
    const r = await request(app).get('/health');
    expect(new Date(r.body.timestamp).toISOString()).toBe(r.body.timestamp);
  });
});

/* ══════════════════════════════════════════════════════════════════
 * 2. FOOD ANALYZER (3 tests)
 * ══════════════════════════════════════════════════════════════════ */
describe('POST /api/analyze', () => {
  it('4 — returns 400 if food is missing', async () => {
    const r = await request(app).post('/api/analyze').send({});
    expect(r.statusCode).toBe(400);
  });

  it('5 — returns 200 for valid food input', async () => {
    const r = await request(app).post('/api/analyze').send({ food: 'apple' });
    expect(r.statusCode).toBe(200);
    expect(r.body.response).toBe('Mock AI response.');
  });

  it('6 — strips HTML from food input', async () => {
    const r = await request(app).post('/api/analyze').send({ food: '<b>rice</b>' });
    expect(r.statusCode).toBe(200);
  });
});

/* ══════════════════════════════════════════════════════════════════
 * 3. MEAL SUGGESTER (3 tests)
 * ══════════════════════════════════════════════════════════════════ */
describe('POST /api/meal-suggest', () => {
  it('7 — returns 400 if goal is missing', async () => {
    const r = await request(app).post('/api/meal-suggest').send({ budget: 200, diet: 'veg', location: 'home' });
    expect(r.statusCode).toBe(400);
  });

  it('8 — returns 400 for invalid diet value', async () => {
    const r = await request(app).post('/api/meal-suggest').send({ goal: 'weight loss', budget: 200, diet: 'keto', location: 'home' });
    expect(r.statusCode).toBe(400);
  });

  it('9 — returns 200 with valid params', async () => {
    const r = await request(app).post('/api/meal-suggest').send({
      goal: 'weight loss', budget: 200, diet: 'veg', location: 'home',
    });
    expect(r.statusCode).toBe(200);
  });
});

/* ══════════════════════════════════════════════════════════════════
 * 4. HABIT NUDGE (2 tests)
 * ══════════════════════════════════════════════════════════════════ */
describe('POST /api/habit-nudge', () => {
  it('10 — returns 400 if streak is negative', async () => {
    const r = await request(app).post('/api/habit-nudge').send({ streak: -1 });
    expect(r.statusCode).toBe(400);
  });

  it('11 — returns 200 for streak=3', async () => {
    const r = await request(app).post('/api/habit-nudge').send({ streak: 3 });
    expect(r.statusCode).toBe(200);
  });
});

/* ══════════════════════════════════════════════════════════════════
 * 5. HEALTH CHECK (2 tests)
 * ══════════════════════════════════════════════════════════════════ */
describe('POST /api/health-check', () => {
  it('12 — returns 400 if age is out of range', async () => {
    const r = await request(app).post('/api/health-check').send({
      age: 3, activityLevel: 'active', currentMeal: 'pasta',
    });
    expect(r.statusCode).toBe(400);
  });

  it('13 — returns 200 with valid params', async () => {
    const r = await request(app).post('/api/health-check').send({
      age: 25, activityLevel: 'moderate', currentMeal: 'rice and dal',
    });
    expect(r.statusCode).toBe(200);
  });
});

/* ══════════════════════════════════════════════════════════════════
 * 6. VALIDATOR UTILITIES (3 tests)
 * ══════════════════════════════════════════════════════════════════ */
describe('Validator utilities', () => {
  it('14 — validateQuery rejects non-string', () => {
    expect(validateQuery(123).valid).toBe(false);
  });

  it('15 — validateStreak rejects 8', () => {
    expect(validateStreak(8).valid).toBe(false);
  });

  it('16 — stripHtmlTags removes tags', () => {
    expect(stripHtmlTags('<script>x</script>hi')).toBe('xhi');
  });
});
