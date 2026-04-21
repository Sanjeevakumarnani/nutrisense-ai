/**
 * @fileoverview Health-check route for Google Cloud Run.
 * Cloud Run pings this endpoint to determine if the container is healthy.
 * @module routes/health
 */

const express = require('express');
const router = express.Router();

/**
 * GET /health
 * Returns 200 with a JSON body containing status and server uptime.
 * @route GET /health
 * @returns {{ status: string, uptime: number, timestamp: string }}
 */
router.get('/', (req, res) => {
  res.status(200).json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
