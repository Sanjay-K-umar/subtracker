const express = require('express');
const router = express.Router();
const db = require('../utils/database');
const googleAuth = require('../services/googleAuth');
const { generateToken, authMiddleware } = require('../middleware/auth');

/**
 * GET /api/auth/google
 * Redirect to Google OAuth consent screen
 */
router.get('/google', (req, res) => {
  const authUrl = googleAuth.getAuthUrl();
  res.redirect(authUrl);
});

/**
 * GET /api/auth/google/url
 * Get Google OAuth URL (for frontend to handle redirect)
 */
router.get('/google/url', (req, res) => {
  const authUrl = googleAuth.getAuthUrl();
  res.json({ url: authUrl });
});

/**
 * GET /api/auth/google/callback
 * Handle OAuth callback from Google
 */
router.get('/google/callback', async (req, res) => {
  try {
    const { code, error } = req.query;

    if (error) {
      return res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=${error}`);
    }

    if (!code) {
      return res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=No authorization code`);
    }

    // Exchange code for tokens
    const tokens = await googleAuth.getTokensFromCode(code);
    
    // Get user info from Google
    const userInfo = await googleAuth.getUserInfo(tokens.access_token);

    // Check if user exists
    let result = await db.query(
      'SELECT * FROM users WHERE google_id = $1 OR email = $2',
      [userInfo.id, userInfo.email]
    );

    let user;

    if (result.rows.length === 0) {
      // Create new user
      result = await db.query(
        `INSERT INTO users (email, name, google_id, google_access_token, google_refresh_token, token_expires_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          userInfo.email,
          userInfo.name,
          userInfo.id,
          tokens.access_token,
          tokens.refresh_token,
          tokens.expiry_date ? new Date(tokens.expiry_date) : null
        ]
      );
      user = result.rows[0];

      // Create default preferences
      await db.query(
        'INSERT INTO user_preferences (user_id) VALUES ($1)',
        [user.id]
      );
    } else {
      // Update existing user tokens
      user = result.rows[0];
      await db.query(
        `UPDATE users 
         SET google_access_token = $1, 
             google_refresh_token = COALESCE($2, google_refresh_token),
             token_expires_at = $3,
             name = COALESCE($4, name)
         WHERE id = $5`,
        [
          tokens.access_token,
          tokens.refresh_token,
          tokens.expiry_date ? new Date(tokens.expiry_date) : null,
          userInfo.name,
          user.id
        ]
      );
    }

    // Generate JWT
    const jwtToken = generateToken(user.id);

    // Redirect to frontend with token
    res.redirect(`${process.env.FRONTEND_URL}/auth/callback?token=${jwtToken}`);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.redirect(`${process.env.FRONTEND_URL}/auth/error?message=Authentication failed`);
  }
});

/**
 * GET /api/auth/me
 * Get current user info
 */
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT u.id, u.email, u.name, u.is_pro, u.created_at, u.last_sync_at,
              p.reminder_days_before, p.email_notifications, p.weekly_summary
       FROM users u
       LEFT JOIN user_preferences p ON u.id = p.user_id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user info' });
  }
});

/**
 * PUT /api/auth/preferences
 * Update user preferences
 */
router.put('/preferences', authMiddleware, async (req, res) => {
  try {
    const { reminder_days_before, email_notifications, weekly_summary } = req.body;

    await db.query(
      `INSERT INTO user_preferences (user_id, reminder_days_before, email_notifications, weekly_summary)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) DO UPDATE SET
         reminder_days_before = COALESCE($2, user_preferences.reminder_days_before),
         email_notifications = COALESCE($3, user_preferences.email_notifications),
         weekly_summary = COALESCE($4, user_preferences.weekly_summary)`,
      [req.user.id, reminder_days_before, email_notifications, weekly_summary]
    );

    res.json({ message: 'Preferences updated' });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ error: 'Failed to update preferences' });
  }
});

/**
 * POST /api/auth/logout
 * Logout (client-side token removal)
 */
router.post('/logout', authMiddleware, async (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

/**
 * DELETE /api/auth/account
 * Permanently delete user account and all associated data
 */
router.delete('/account', authMiddleware, async (req, res) => {
  try {
    // CASCADE will handle subscriptions, email_scans, reminders, user_preferences, alerts
    await db.query('DELETE FROM users WHERE id = $1', [req.user.id]);
    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({ error: 'Failed to delete account' });
  }
});

module.exports = router;
