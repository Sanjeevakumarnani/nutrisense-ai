/**
 * @fileoverview API routes for all 4 NutriSense AI features.
 * Uses dependency injection for the Gemini service (testable).
 * @module routes/api
 */

const express = require('express');
const {
  validateQuery,
  validateMealParams,
  validateHealthCheckParams,
  validateStreak,
} = require('../utils/validator');

/**
 * Creates the API router with all feature endpoints.
 * @param {{ analyzeFood: Function, suggestMeals: Function, getDailyNudge: Function, quickHealthCheck: Function }} gemini
 * @returns {express.Router}
 */
function createApiRouter(gemini) {
  const router = express.Router();

  /**
   * POST /api/analyze — Smart Food Analyzer
   * @body {{ food: string }}
   */
  router.post('/analyze', async (req, res) => {
    const result = validateQuery(req.body.food, 'Food description');
    if (!result.valid) return res.status(400).json({ error: result.error });

    try {
      const analysis = await gemini.analyzeFood(result.sanitized);
      return res.status(200).json({ response: analysis });
    } catch (err) {
      console.error('[API /analyze]', err.message);
      return res.status(500).json({ error: err.message || 'Failed to analyse food. Please try again.' });
    }
  });

  /**
   * POST /api/meal-suggest — Personalised Meal Suggester
   * @body {{ goal: string, budget: number, diet: string, location: string }}
   */
  router.post('/meal-suggest', async (req, res) => {
    const result = validateMealParams(req.body);
    if (!result.valid) return res.status(400).json({ error: result.error });

    try {
      const meals = await gemini.suggestMeals(result.data);
      return res.status(200).json({ response: meals });
    } catch (err) {
      console.error('[API /meal-suggest]', err.message);
      return res.status(500).json({ error: err.message || 'Failed to suggest meals. Please try again.' });
    }
  });

  /**
   * POST /api/habit-nudge — Daily Habit Nudge
   * @body {{ streak: number }}
   */
  router.post('/habit-nudge', async (req, res) => {
    const result = validateStreak(req.body.streak);
    if (!result.valid) return res.status(400).json({ error: result.error });

    try {
      const nudge = await gemini.getDailyNudge(result.data);
      return res.status(200).json({ response: nudge });
    } catch (err) {
      console.error('[API /habit-nudge]', err.message);
      return res.status(500).json({ error: err.message || 'Failed to generate nudge. Please try again.' });
    }
  });

  /**
   * POST /api/health-check — Quick Health Check
   * @body {{ age: number, activityLevel: string, currentMeal: string }}
   */
  router.post('/health-check', async (req, res) => {
    const result = validateHealthCheckParams(req.body);
    if (!result.valid) return res.status(400).json({ error: result.error });

    try {
      const insight = await gemini.quickHealthCheck(result.data);
      return res.status(200).json({ response: insight });
    } catch (err) {
      console.error('[API /health-check]', err.message);
      return res.status(500).json({ error: err.message || 'Failed to generate health insight. Please try again.' });
    }
  });

  return router;
}

module.exports = { createApiRouter };
