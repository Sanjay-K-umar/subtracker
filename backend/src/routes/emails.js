const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const gmailService = require('../services/gmailService');
const aiClassification = require('../services/aiClassification');
const db = require('../utils/database');

/**
 * POST /api/emails/sync
 * Fetch and process subscription emails from Gmail
 */
router.post('/sync', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    
    // Check if user has Gmail connected
    if (!user.google_access_token) {
      return res.status(400).json({ 
        error: 'Gmail not connected. Please reconnect your Google account.' 
      });
    }

    // Fetch emails from Gmail
    console.log(`Starting email sync for user ${user.email}`);
    const emails = await gmailService.fetchSubscriptionEmails(user, 200);
    
    console.log(`Fetched ${emails.length} emails, processing with AI...`);
    
    // Process with AI classification
    const results = await aiClassification.processBatchEmails(emails, user.id);
    
    // Count results
    const created = results.filter(r => r.action === 'created').length;
    const updated = results.filter(r => r.action === 'updated').length;

    res.json({
      message: 'Email sync completed',
      emailsScanned: emails.length,
      subscriptionsFound: created,
      subscriptionsUpdated: updated,
      details: results
    });
  } catch (error) {
    console.error('Email sync error:', error);
    res.status(500).json({ error: 'Failed to sync emails' });
  }
});

/**
 * GET /api/emails/status
 * Get email sync status
 */
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT 
        COUNT(*) as total_emails,
        COUNT(*) FILTER (WHERE processed = true) as processed_emails,
        COUNT(*) FILTER (WHERE is_subscription = true) as subscription_emails,
        MAX(scanned_at) as last_scan
       FROM email_scans WHERE user_id = $1`,
      [req.user.id]
    );

    const lastSync = await db.query(
      'SELECT last_sync_at FROM users WHERE id = $1',
      [req.user.id]
    );

    res.json({
      ...result.rows[0],
      last_sync_at: lastSync.rows[0]?.last_sync_at
    });
  } catch (error) {
    console.error('Get status error:', error);
    res.status(500).json({ error: 'Failed to get sync status' });
  }
});

/**
 * GET /api/emails/history
 * Get scanned email history
 */
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const { limit = 50, offset = 0, subscriptionsOnly } = req.query;
    
    let query = 'SELECT * FROM email_scans WHERE user_id = $1';
    const params = [req.user.id];
    
    if (subscriptionsOnly === 'true') {
      query += ' AND is_subscription = true';
    }
    
    query += ' ORDER BY scanned_at DESC LIMIT $2 OFFSET $3';
    params.push(parseInt(limit), parseInt(offset));

    const result = await db.query(query, params);
    
    res.json({ emails: result.rows });
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ error: 'Failed to get email history' });
  }
});

module.exports = router;
