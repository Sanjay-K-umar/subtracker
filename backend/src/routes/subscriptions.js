const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const db = require('../utils/database');

/**
 * GET /api/subscriptions
 * Get all subscriptions for current user
 */
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { status, category, sortBy = 'company', order = 'asc' } = req.query;
    
    let query = `
      SELECT * FROM subscriptions 
      WHERE user_id = $1
    `;
    const params = [req.user.id];
    let paramIndex = 2;

    if (status) {
      query += ` AND status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (category) {
      query += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    // Validate sort column to prevent SQL injection
    const allowedSorts = ['company', 'amount', 'next_billing_date', 'created_at', 'category'];
    const sortColumn = allowedSorts.includes(sortBy) ? sortBy : 'company';
    const sortOrder = order.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    
    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    const result = await db.query(query, params);
    
    res.json({ subscriptions: result.rows });
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ error: 'Failed to get subscriptions' });
  }
});

/**
 * GET /api/subscriptions/summary
 * Get subscription summary/stats
 */
router.get('/summary', authMiddleware, async (req, res) => {
  try {
    // Monthly cost
    const monthlyResult = await db.query(`
      SELECT COALESCE(SUM(
        CASE 
          WHEN cycle = 'monthly' THEN amount
          WHEN cycle = 'yearly' THEN amount / 12
          WHEN cycle = 'weekly' THEN amount * 4
          WHEN cycle = 'quarterly' THEN amount / 3
          ELSE amount
        END
      ), 0) as monthly_cost
      FROM subscriptions 
      WHERE user_id = $1 AND status = 'active'
    `, [req.user.id]);

    // Yearly cost
    const yearlyResult = await db.query(`
      SELECT COALESCE(SUM(
        CASE 
          WHEN cycle = 'yearly' THEN amount
          WHEN cycle = 'monthly' THEN amount * 12
          WHEN cycle = 'weekly' THEN amount * 52
          WHEN cycle = 'quarterly' THEN amount * 4
          ELSE amount * 12
        END
      ), 0) as yearly_cost
      FROM subscriptions 
      WHERE user_id = $1 AND status = 'active'
    `, [req.user.id]);

    // Count by status
    const statusResult = await db.query(`
      SELECT status, COUNT(*) as count
      FROM subscriptions
      WHERE user_id = $1
      GROUP BY status
    `, [req.user.id]);

    // Count by category
    const categoryResult = await db.query(`
      SELECT category, COUNT(*) as count, 
        SUM(CASE 
          WHEN cycle = 'monthly' THEN amount
          WHEN cycle = 'yearly' THEN amount / 12
          ELSE amount
        END) as monthly_cost
      FROM subscriptions
      WHERE user_id = $1 AND status = 'active'
      GROUP BY category
      ORDER BY monthly_cost DESC
    `, [req.user.id]);

    // Upcoming renewals (next 7 days)
    const upcomingResult = await db.query(`
      SELECT * FROM subscriptions
      WHERE user_id = $1 
        AND status = 'active'
        AND next_billing_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
      ORDER BY next_billing_date ASC
    `, [req.user.id]);

    // Trials ending soon
    const trialsResult = await db.query(`
      SELECT * FROM subscriptions
      WHERE user_id = $1 
        AND status = 'trial'
        AND trial_ends_at BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
      ORDER BY trial_ends_at ASC
    `, [req.user.id]);

    res.json({
      monthly_cost: parseFloat(monthlyResult.rows[0].monthly_cost).toFixed(2),
      yearly_cost: parseFloat(yearlyResult.rows[0].yearly_cost).toFixed(2),
      by_status: statusResult.rows,
      by_category: categoryResult.rows,
      upcoming_renewals: upcomingResult.rows,
      ending_trials: trialsResult.rows
    });
  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

/**
 * GET /api/subscriptions/:id
 * Get single subscription
 */
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM subscriptions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json({ subscription: result.rows[0] });
  } catch (error) {
    console.error('Get subscription error:', error);
    res.status(500).json({ error: 'Failed to get subscription' });
  }
});

/**
 * POST /api/subscriptions
 * Add subscription manually
 */
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { company, amount, currency, cycle, next_billing_date, category, status, notes } = req.body;

    if (!company) {
      return res.status(400).json({ error: 'Company name is required' });
    }

    const result = await db.query(
      `INSERT INTO subscriptions 
        (user_id, company, amount, currency, cycle, next_billing_date, category, status, notes, confidence_score)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 1.0)
       RETURNING *`,
      [
        req.user.id,
        company,
        amount,
        currency || 'USD',
        cycle,
        next_billing_date,
        category || 'other',
        status || 'active',
        notes
      ]
    );

    // Create reminder if billing date provided
    if (next_billing_date) {
      const reminderDate = new Date(next_billing_date);
      reminderDate.setDate(reminderDate.getDate() - 3);
      
      await db.query(
        `INSERT INTO reminders (user_id, subscription_id, reminder_date, days_before)
         VALUES ($1, $2, $3, $4)`,
        [req.user.id, result.rows[0].id, reminderDate, 3]
      );
    }

    res.status(201).json({ subscription: result.rows[0] });
  } catch (error) {
    console.error('Create subscription error:', error);
    res.status(500).json({ error: 'Failed to create subscription' });
  }
});

/**
 * PUT /api/subscriptions/:id
 * Update subscription
 */
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { company, amount, currency, cycle, next_billing_date, category, status, notes } = req.body;

    // Verify ownership
    const check = await db.query(
      'SELECT id FROM subscriptions WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.id]
    );

    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    const result = await db.query(
      `UPDATE subscriptions SET
        company = COALESCE($1, company),
        amount = COALESCE($2, amount),
        currency = COALESCE($3, currency),
        cycle = COALESCE($4, cycle),
        next_billing_date = COALESCE($5, next_billing_date),
        category = COALESCE($6, category),
        status = COALESCE($7, status),
        notes = COALESCE($8, notes)
       WHERE id = $9
       RETURNING *`,
      [company, amount, currency, cycle, next_billing_date, category, status, notes, req.params.id]
    );

    res.json({ subscription: result.rows[0] });
  } catch (error) {
    console.error('Update subscription error:', error);
    res.status(500).json({ error: 'Failed to update subscription' });
  }
});

/**
 * DELETE /api/subscriptions/:id
 * Delete subscription
 */
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      'DELETE FROM subscriptions WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    res.json({ message: 'Subscription deleted' });
  } catch (error) {
    console.error('Delete subscription error:', error);
    res.status(500).json({ error: 'Failed to delete subscription' });
  }
});

/**
 * POST /api/subscriptions/:id/cancel
 * Mark subscription as cancelled
 */
router.post('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `UPDATE subscriptions SET status = 'cancelled' 
       WHERE id = $1 AND user_id = $2 
       RETURNING *`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Subscription not found' });
    }

    // Delete future reminders for this subscription
    await db.query(
      `DELETE FROM reminders 
       WHERE subscription_id = $1 AND sent = false`,
      [req.params.id]
    );

    res.json({ 
      message: 'Subscription marked as cancelled',
      subscription: result.rows[0]
    });
  } catch (error) {
    console.error('Cancel subscription error:', error);
    res.status(500).json({ error: 'Failed to cancel subscription' });
  }
});

/**
 * GET /api/subscriptions/pending
 * Get subscriptions that need user confirmation (low-confidence AI detections)
 */
router.get('/pending/confirmation', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT * FROM subscriptions 
       WHERE user_id = $1 AND needs_confirmation = true AND confirmed_by_user = false
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json({ subscriptions: result.rows });
  } catch (error) {
    console.error('Get pending error:', error);
    res.status(500).json({ error: 'Failed to get pending subscriptions' });
  }
});

/**
 * POST /api/subscriptions/:id/confirm
 * User confirms or rejects an AI-detected subscription
 */
router.post('/:id/confirm', authMiddleware, async (req, res) => {
  try {
    const { confirmed } = req.body; // true = yes it's real, false = not a subscription

    if (confirmed) {
      await db.query(
        `UPDATE subscriptions SET needs_confirmation = false, confirmed_by_user = true
         WHERE id = $1 AND user_id = $2`,
        [req.params.id, req.user.id]
      );

      // Now create reminder if has billing date
      const sub = await db.query(
        'SELECT * FROM subscriptions WHERE id = $1',
        [req.params.id]
      );
      if (sub.rows[0]?.next_billing_date) {
        const reminderDate = new Date(sub.rows[0].next_billing_date);
        reminderDate.setDate(reminderDate.getDate() - 3);
        await db.query(
          `INSERT INTO reminders (user_id, subscription_id, reminder_date, days_before)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
          [req.user.id, req.params.id, reminderDate, 3]
        );
      }

      res.json({ message: 'Subscription confirmed' });
    } else {
      // User says it's not a subscription — delete it
      await db.query(
        'DELETE FROM subscriptions WHERE id = $1 AND user_id = $2',
        [req.params.id, req.user.id]
      );
      res.json({ message: 'Subscription removed' });
    }
  } catch (error) {
    console.error('Confirm subscription error:', error);
    res.status(500).json({ error: 'Failed to confirm subscription' });
  }
});

/**
 * GET /api/subscriptions/unused
 * Get subscriptions with no email activity in 60+ days (possibly unused)
 */
router.get('/unused/detect', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT * FROM subscriptions
      WHERE user_id = $1
        AND status = 'active'
        AND last_email_activity IS NOT NULL
        AND last_email_activity < CURRENT_TIMESTAMP - INTERVAL '60 days'
      ORDER BY last_email_activity ASC
    `, [req.user.id]);

    res.json({ subscriptions: result.rows });
  } catch (error) {
    console.error('Get unused error:', error);
    res.status(500).json({ error: 'Failed to detect unused subscriptions' });
  }
});

module.exports = router;
