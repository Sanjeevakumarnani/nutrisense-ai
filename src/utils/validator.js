/**
 * @fileoverview Input validation and sanitisation utilities.
 * Every public function returns { valid, sanitized?, error? }.
 * @module utils/validator
 */

/**
 * Strips HTML/script tags from a string.
 * @param {string} input - Raw string
 * @returns {string} Tag-free string
 */
function stripHtmlTags(input) {
  return input.replace(/<[^>]*>?/gm, '');
}

/**
 * Validates a generic text query (used by Food Analyzer & Health Check meal field).
 * @param {*} query - Value to validate
 * @param {string} [fieldName='Query'] - Field label for error messages
 * @param {number} [maxLen=2000] - Maximum allowed length
 * @returns {{ valid: boolean, sanitized?: string, error?: string }}
 */
function validateQuery(query, fieldName = 'Query', maxLen = 2000) {
  if (typeof query !== 'string') {
    return { valid: false, error: `${fieldName} must be a non-empty string` };
  }
  const cleaned = stripHtmlTags(query).trim();
  if (cleaned.length === 0) {
    return { valid: false, error: `${fieldName} must be a non-empty string` };
  }
  if (cleaned.length > maxLen) {
    return { valid: false, error: `${fieldName} exceeds maximum length of ${maxLen} characters` };
  }
  return { valid: true, sanitized: cleaned };
}

/**
 * Validates the Meal Suggester payload.
 * @param {Object} body - Request body
 * @returns {{ valid: boolean, data?: Object, error?: string }}
 */
function validateMealParams(body) {
  const { goal, budget, diet, location } = body || {};

  if (!goal || typeof goal !== 'string' || goal.trim().length === 0) {
    return { valid: false, error: 'Health goal is required' };
  }

  const budgetNum = Number(budget);
  if (!budget || isNaN(budgetNum) || budgetNum <= 0 || budgetNum > 100000) {
    return { valid: false, error: 'Budget must be a positive number (₹1 – ₹100,000)' };
  }

  const validDiets = ['veg', 'non-veg', 'vegan', 'eggetarian', 'any'];
  if (!diet || !validDiets.includes(diet)) {
    return { valid: false, error: `Diet must be one of: ${validDiets.join(', ')}` };
  }

  const validLocations = ['home', 'canteen', 'restaurant'];
  if (!location || !validLocations.includes(location)) {
    return { valid: false, error: `Location must be one of: ${validLocations.join(', ')}` };
  }

  return {
    valid: true,
    data: {
      goal: stripHtmlTags(goal.trim()),
      budget: budgetNum,
      diet,
      location,
    },
  };
}

/**
 * Validates the Quick Health Check payload.
 * @param {Object} body - Request body
 * @returns {{ valid: boolean, data?: Object, error?: string }}
 */
function validateHealthCheckParams(body) {
  const { age, activityLevel, currentMeal } = body || {};

  const ageNum = Number(age);
  if (!age || isNaN(ageNum) || ageNum < 5 || ageNum > 120) {
    return { valid: false, error: 'Age must be a number between 5 and 120' };
  }

  const validLevels = ['sedentary', 'moderate', 'active'];
  if (!activityLevel || !validLevels.includes(activityLevel)) {
    return { valid: false, error: `Activity level must be one of: ${validLevels.join(', ')}` };
  }

  const mealResult = validateQuery(currentMeal, 'Current meal', 500);
  if (!mealResult.valid) return mealResult;

  return {
    valid: true,
    data: { age: ageNum, activityLevel, currentMeal: mealResult.sanitized },
  };
}

/**
 * Validates the streak value for habit nudge.
 * @param {*} streak - Streak count
 * @returns {{ valid: boolean, data?: number, error?: string }}
 */
function validateStreak(streak) {
  const n = Number(streak);
  if (isNaN(n) || n < 0 || n > 7 || !Number.isInteger(n)) {
    return { valid: false, error: 'Streak must be an integer between 0 and 7' };
  }
  return { valid: true, data: n };
}

module.exports = {
  stripHtmlTags,
  validateQuery,
  validateMealParams,
  validateHealthCheckParams,
  validateStreak,
};
