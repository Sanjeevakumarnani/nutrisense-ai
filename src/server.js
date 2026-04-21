/**
 * @fileoverview Express server bootstrap for NutriSense AI.
 * Wires security, static assets, and all route modules.
 * Exported without listening so supertest can import it in tests.
 * @module server
 */

const express = require('express');
const helmet = require('helmet');
const path = require('path');
require('dotenv').config();

const healthRouter = require('./routes/health');
const { createApiRouter } = require('./routes/api');
const { createGeminiService } = require('./services/gemini');

const app = express();
const PORT = process.env.PORT || 8080;

// ─── Security: Helmet + Content Security Policy ────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          'https://www.googletagmanager.com',
          'https://cdnjs.cloudflare.com',
          "'unsafe-inline'",
        ],
        styleSrc: ["'self'", 'https://fonts.googleapis.com', "'unsafe-inline'"],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        connectSrc: ["'self'", 'https://www.google-analytics.com'],
        imgSrc: ["'self'", 'data:', 'https://www.google-analytics.com'],
      },
    },
  })
);

// ─── Body parsing (10 KB limit to prevent abuse) ───────────────────
app.use(express.json({ limit: '10kb' }));

// ─── Static assets ─────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '..', 'public')));

// ─── Routes ────────────────────────────────────────────────────────
app.use('/health', healthRouter);

const geminiService = createGeminiService();
app.use('/api', createApiRouter(geminiService));

// ─── Start (only when run directly) ────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`NutriSense AI running → http://localhost:${PORT}`);
  });
}

module.exports = app;
