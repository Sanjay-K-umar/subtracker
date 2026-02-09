const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../utils/database');

/**
 * GET /api/alerts
 * Get all active alerts for current user
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT a.*, s.company, s.amount, s.cycle
      FROM alerts a
      LEFT JOIN subscriptions s ON a.subscription_id = s.id
      WHERE a.user_id = $1 AND a.is_dismissed = false
      ORDER BY a.created_at DESC
    `, [req.user.id]);

    res.json({ alerts: result.rows });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Failed to get alerts' });
  }
});

/**
 * GET /api/alerts/count
 * Get unread alert count
 */
router.get('/count', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT COUNT(*) as count
      FROM alerts
      WHERE user_id = $1 AND is_dismissed = false AND is_read = false
    `, [req.user.id]);

    res.json({ count: parseInt(result.rows[0].count) });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get alert count' });
  }
});

/**
 * POST /api/alerts/:id/read
 * Mark alert as read
 */
router.post('/:id/read', authMiddleware, async (req, res) => {
  try {
    await db.query(
      `UPDATE alerts SET is_read = true WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Alert marked as read' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update alert' });
  }
});

/**
 * POST /api/alerts/:id/dismiss
 * Dismiss an alert
 */
router.post('/:id/dismiss', authMiddleware, async (req, res) => {
  try {
    await db.query(
      `UPDATE alerts SET is_dismissed = true WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.id]
    );
    res.json({ message: 'Alert dismissed' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to dismiss alert' });
  }
});

/**
 * POST /api/alerts/dismiss-all
 * Dismiss all alerts
 */
router.post('/dismiss-all', authMiddleware, async (req, res) => {
  try {
    await db.query(
      `UPDATE alerts SET is_dismissed = true WHERE user_id = $1`,
      [req.user.id]
    );
    res.json({ message: 'All alerts dismissed' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to dismiss alerts' });
  }
});

module.exports = router;
