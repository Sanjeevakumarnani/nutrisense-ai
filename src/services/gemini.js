/**
 * @fileoverview Gemini API service layer with specialised prompts per feature.
 * Each function constrains the model to return structured, parseable responses.
 * @module services/gemini
 */

const { GoogleGenerativeAI } = require('@google/generative-ai');

/**
 * Creates the Gemini service with methods for each NutriSense AI feature.
 * Uses factory pattern so tests can inject a mock.
 *
 * @param {string} [apiKey=process.env.GEMINI_API_KEY] - Gemini API key
 * @returns {Object} Service object with feature-specific methods
 */
function createGeminiService(apiKey) {
  const key = apiKey || process.env.GEMINI_API_KEY;

  if (!key) {
    console.warn('GEMINI_API_KEY is not set — AI responses will fail at runtime.');
  }

  const genAI = new GoogleGenerativeAI(key || 'missing_key');

  /** Primary model */
  const primaryModel = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
  /** Fallback model (separate per-model quota) */
  const fallbackModel = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-lite' });

  /**
   * Sleeps for `ms` milliseconds.
   * @param {number} ms
   * @returns {Promise<void>}
   */
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Checks whether an error is a Gemini rate-limit (429) error.
   * @param {Error} err
   * @returns {boolean}
   */
  function isRateLimited(err) {
    const msg = (err.message || '').toLowerCase();
    return msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted');
  }

  /**
   * Calls Gemini with automatic retry and model fallback.
   *
   * Strategy:
   *   1. Try primary model (gemini-2.0-flash)
   *   2. If rate-limited → wait 5 s → retry primary model once
   *   3. If still rate-limited → try fallback model (gemini-2.0-flash-lite)
   *
   * @param {string} prompt - Full prompt string
   * @returns {Promise<string>} Raw text response
   */
  async function call(prompt) {
    // Attempt 1 — primary model
    try {
      const r = await primaryModel.generateContent(prompt);
      return r.response.text();
    } catch (err1) {
      if (!isRateLimited(err1)) throw err1;
      console.warn('[Gemini] Primary model rate-limited, retrying in 5 s…');
    }

    // Attempt 2 — wait then retry primary model
    await sleep(5000);
    try {
      const r = await primaryModel.generateContent(prompt);
      return r.response.text();
    } catch (err2) {
      if (!isRateLimited(err2)) throw err2;
      console.warn('[Gemini] Primary still rate-limited, falling back to lite model…');
    }

    // Attempt 3 — fallback model (has its own separate quota)
    const r = await fallbackModel.generateContent(prompt);
    return r.response.text();
  }

  /**
   * Returns the current time-of-day label (morning/afternoon/evening/night).
   * @returns {string}
   */
  function getTimeOfDay() {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    if (h < 21) return 'evening';
    return 'night';
  }

  return {
    /**
     * FEATURE 1 — Smart Food Analyzer
     * Analyses a food item and returns structured nutrition data.
     * @param {string} food - Food name or meal description
     * @returns {Promise<string>} JSON-like structured response
     */
    async analyzeFood(food) {
      const time = getTimeOfDay();
      return call(`You are NutriSense AI, an expert nutritionist.
Analyse this food/meal and respond in EXACTLY this format (use real estimates):

**Food:** [name]
**Calories:** [number] kcal
**Protein:** [number]g
**Carbs:** [number]g
**Fats:** [number]g
**Health Score:** [1-10]/10
**Healthier Alternative:** [suggestion with brief reason]
**Tip (${time}):** [one context-aware tip based on eating this in the ${time}]

Keep it concise. Be realistic with numbers. Add a brief disclaimer at the end.

Food to analyse: "${food}"`);
    },

    /**
     * FEATURE 2 — Personalised Meal Suggester
     * Returns 3 meal options based on user preferences.
     * @param {Object} params
     * @param {string} params.goal     - Health goal (weight loss, muscle gain, etc.)
     * @param {number} params.budget   - Budget in INR (₹)
     * @param {string} params.diet     - Dietary preference (veg, non-veg, vegan, etc.)
     * @param {string} params.location - Eating location (home, canteen, restaurant)
     * @returns {Promise<string>} Structured meal suggestions
     */
    async suggestMeals({ goal, budget, diet, location }) {
      return call(`You are NutriSense AI, a meal planning expert in India.

Given these preferences, suggest exactly 3 meal options:

- Health Goal: ${goal}
- Budget: ₹${budget}
- Dietary Preference: ${diet}
- Eating at: ${location}

For EACH meal respond in this format:

**Meal [1/2/3]: [Name]**
- Estimated Price: ₹[amount]
- Calories: [number] kcal
- Protein: [number]g | Carbs: [number]g | Fats: [number]g
- Why it suits your goal: [1 line]

After the 3 meals, add a brief "Pro Tip" about meal timing for the stated goal.
Add a disclaimer that these are estimates.`);
    },

    /**
     * FEATURE 3 — Daily Habit Nudge
     * Generates a motivational nudge based on streak length.
     * @param {number} streak - Current streak count (0-7)
     * @returns {Promise<string>} Short motivational message
     */
    async getDailyNudge(streak) {
      return call(`You are NutriSense AI, a positive health coach.
The user has a ${streak}-day healthy eating streak.

Generate a SHORT (2-3 sentences max) motivational nudge message.
If streak is 0, encourage them to start.
If streak is 1-3, celebrate the beginning.
If streak is 4-6, push them to complete the week.
If streak is 7, congratulate the full week achievement.

Be warm, specific, and use one relevant food/health emoji.
Do NOT use generic motivational quotes.`);
    },

    /**
     * FEATURE 4 — Quick Health Check
     * Gives personalised health insight from 3 quick inputs.
     * @param {Object} params
     * @param {number} params.age           - User's age
     * @param {string} params.activityLevel - sedentary/moderate/active
     * @param {string} params.currentMeal   - Description of recent meal
     * @returns {Promise<string>} Personalised health insight
     */
    async quickHealthCheck({ age, activityLevel, currentMeal }) {
      return call(`You are NutriSense AI, a personalised health advisor.

User profile:
- Age: ${age} years
- Activity Level: ${activityLevel}
- Recent Meal: "${currentMeal}"

Provide a brief personalised health insight in this format:

**Your Profile Summary**
- Daily Calorie Need (estimate): [number] kcal
- Meal Assessment: [1-2 sentences about their recent meal]

**Personalised Tips:**
1. [Nutrition tip specific to their age group]
2. [Tip based on activity level]
3. [Improvement suggestion for their meal]

**Key Nutrient to Focus On:** [one nutrient they likely need more of, with food sources]

Keep the total response under 200 words. Add a medical disclaimer.`);
    },
  };
}

module.exports = { createGeminiService };
