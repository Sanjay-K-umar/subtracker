const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../utils/database');

/**
 * GET /api/reminders
 * Get all reminders for current user
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { upcoming = 'true', sent = 'false' } = req.query;
    
    let query = `
      SELECT r.*, s.company, s.amount, s.cycle
      FROM reminders r
      JOIN subscriptions s ON r.subscription_id = s.id
      WHERE r.user_id = $1
    `;
    const params = [req.user.id];
    let paramIndex = 2;

    if (upcoming === 'true') {
      query += ` AND r.reminder_date >= CURRENT_DATE`;
    }

    if (sent === 'false') {
      query += ` AND r.sent = false`;
    } else if (sent === 'true') {
      query += ` AND r.sent = true`;
    }

    query += ` ORDER BY r.reminder_date ASC`;

    const result = await db.query(query, params);
    
    res.json({ reminders: result.rows });
  } catch (error) {
    console.error('Get reminders error:', error);
    res.status(500).json({ error: 'Failed to get reminders' });
  }
});

/**
 * GET /api/reminders/upcoming
 * Get upcoming reminders for next N days
 */
router.get('/upcoming', authMiddleware, async (req, res) => {
  try {
    const { days = 7 } = req.query;
    
    const result = await db.query(`
      SELECT r.*, s.company, s.amount, s.cycle, s.category
      FROM reminders r
      JOIN subscriptions s ON r.subscription_id = s.id
      WHERE r.user_id = $1 
        AND r.reminder_date BETWEEN CURRENT_DATE AND CURRENT_DATE + $2::interval
        AND r.sent = false
        AND s.status = 'active'
      ORDER BY r.reminder_date ASC
    `, [req.user.id, `${days} days`]);
    
    res.json({ reminders: result.rows });
  } catch (error) {
    console.error('Get upcoming reminders error:', error);
    res.status(500).json({ error: 'Failed to get upcoming reminders' });
  }
});

/**
 * POST /api/reminders
 * Create a custom reminder
 */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { subscription_id, reminder_date, days_before } = req.body;

    if (!subscription_id || !reminder_date) {
      return res.status(400).json({ error: 'subscription_id and reminder_date are required' });
    }

    // Verify subscription ownership
    const subCheck = await db.query(
      'SELECT id FROM subscriptions WHERE id = $1 AND user_id = $2',
      [subscription_id, req.user.id]
    );

    if (subCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    const result = await db.query(
      `INSERT INTO reminders (user_id, subscription_id, reminder_date, days_before)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, subscription_id, reminder_date, days_before || 3]
    );

    res.status(201).json({ reminder: result.rows[0] });
  } catch (error) {
    console.error('Create reminder error:', error);
    res.status(500).json({ error: 'Failed to create reminder' });
  }
});

/**
 * DELETE /api/reminders/:id
 * Delete a reminder
 */
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      'DELETE FROM reminders WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    res.json({ message: 'Reminder deleted' });
  } catch (error) {
    console.error('Delete reminder error:', error);
    res.status(500).json({ error: 'Failed to delete reminder' });
  }
});

/**
 * POST /api/reminders/:id/dismiss
 * Mark reminder as sent/dismissed
 */
router.post('/:id/dismiss', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `UPDATE reminders SET sent = true, sent_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reminder not found' });
    }

    res.json({ reminder: result.rows[0] });
  } catch (error) {
    console.error('Dismiss reminder error:', error);
    res.status(500).json({ error: 'Failed to dismiss reminder' });
  }
});

module.exports = router;
