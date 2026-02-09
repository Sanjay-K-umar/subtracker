const { google } = require('googleapis');
const googleAuth = require('./googleAuth');
const db = require('../utils/database');

class GmailService {
  /**
   * Get Gmail API client for user
   */
  async getGmailClient(user) {
    // Check if token is expired and refresh if needed
    const now = new Date();
    const tokenExpiry = new Date(user.token_expires_at);
    
    let accessToken = user.google_access_token;
    
    if (tokenExpiry <= now && user.google_refresh_token) {
      // Refresh the token
      const newTokens = await googleAuth.refreshAccessToken(user.google_refresh_token);
      accessToken = newTokens.access_token;
      
      // Update tokens in database
      await db.query(
        `UPDATE users SET 
         google_access_token = $1,
         google_refresh_token = COALESCE($2, google_refresh_token),
         token_expires_at = $3
         WHERE id = $4`,
        [
          newTokens.access_token,
          newTokens.refresh_token,
          newTokens.expiry_date ? new Date(newTokens.expiry_date) : null,
          user.id
        ]
      );
    }

    const authClient = googleAuth.getAuthenticatedClient({
      access_token: accessToken,
      refresh_token: user.google_refresh_token
    });

    return google.gmail({ version: 'v1', auth: authClient });
  }

  /**
   * Build search query for subscription-related emails
   */
  buildSearchQuery() {
    const subscriptionKeywords = [
      'subscription',
      'recurring payment',
      'billing',
      'invoice',
      'your plan',
      'renewal',
      'membership',
      'monthly charge',
      'annual charge',
      'payment received',
      'payment confirmation',
      'receipt',
      'trial ending',
      'trial expires',
      'upgrade',
      'cancel subscription',
      'unsubscribe'
    ];

    // Search for emails containing these keywords
    const keywordQuery = subscriptionKeywords
      .map(kw => `"${kw}"`)
      .join(' OR ');

    // Also look for common subscription senders
    const senderQuery = [
      'from:netflix',
      'from:spotify',
      'from:adobe',
      'from:microsoft',
      'from:apple',
      'from:amazon',
      'from:hulu',
      'from:disney',
      'from:hbo',
      'from:youtube',
      'from:dropbox',
      'from:slack',
      'from:notion',
      'from:figma',
      'from:github',
      'from:stripe',
      'from:paypal'
    ].join(' OR ');

    return `(${keywordQuery}) OR (${senderQuery})`;
  }

  /**
   * Fetch subscription-related emails for a user
   * Optimized: fetch messages in parallel batches, skip already-scanned, limit body size
   */
  async fetchSubscriptionEmails(user, maxResults = 200) {
    const gmail = await this.getGmailClient(user);
    
    const searchQuery = this.buildSearchQuery();
    
    try {
      // Get list of message IDs
      const listResponse = await gmail.users.messages.list({
        userId: 'me',
        q: searchQuery,
        maxResults: maxResults
      });

      const messages = listResponse.data.messages || [];
      console.log(`Found ${messages.length} potential subscription emails`);

      // Filter out already-scanned messages in bulk
      const messageIds = messages.map(m => m.id);
      const existingResult = await db.query(
        'SELECT email_id FROM email_scans WHERE user_id = $1 AND email_id = ANY($2)',
        [user.id, messageIds]
      );
      const existingIds = new Set(existingResult.rows.map(r => r.email_id));
      const newMessages = messages.filter(m => !existingIds.has(m.id));
      console.log(`${newMessages.length} new emails to process (${existingIds.size} already scanned)`);

      const emailData = [];
      const BATCH_SIZE = 10;

      // Fetch in parallel batches for speed
      for (let i = 0; i < newMessages.length; i += BATCH_SIZE) {
        const batch = newMessages.slice(i, i + BATCH_SIZE);
        const batchResults = await Promise.allSettled(
          batch.map(async (message) => {
            const msgResponse = await gmail.users.messages.get({
              userId: 'me',
              id: message.id,
              format: 'metadata',
              metadataHeaders: ['Subject', 'From', 'Date']
            });

            const headers = msgResponse.data.payload.headers;
            const subject = headers.find(h => h.name.toLowerCase() === 'subject')?.value || '';
            const from = headers.find(h => h.name.toLowerCase() === 'from')?.value || '';
            const date = headers.find(h => h.name.toLowerCase() === 'date')?.value || '';

            return {
              messageId: message.id,
              subject,
              from,
              date,
              snippet: msgResponse.data.snippet || '',
              body: msgResponse.data.snippet || '' // Use snippet for speed; full body only if needed
            };
          })
        );

        for (const result of batchResults) {
          if (result.status === 'fulfilled') {
            emailData.push(result.value);
            
            // Store in email_scans
            await db.query(
              `INSERT INTO email_scans (user_id, email_id, subject, sender, is_subscription, processed)
               VALUES ($1, $2, $3, $4, $5, $6)
               ON CONFLICT DO NOTHING`,
              [user.id, result.value.messageId, result.value.subject, result.value.from, false, false]
            );
          } else {
            console.error(`Error fetching message:`, result.reason?.message);
          }
        }
      }

      // Update last sync time
      await db.query(
        'UPDATE users SET last_sync_at = CURRENT_TIMESTAMP WHERE id = $1',
        [user.id]
      );

      return emailData;
    } catch (error) {
      console.error('Error fetching emails:', error);
      throw new Error('Failed to fetch emails from Gmail');
    }
  }

  /**
   * Extract text body from email payload
   */
  extractEmailBody(payload) {
    let body = '';

    if (payload.body && payload.body.data) {
      body = Buffer.from(payload.body.data, 'base64').toString('utf-8');
    }

    if (payload.parts) {
      for (const part of payload.parts) {
        if (part.mimeType === 'text/plain' && part.body && part.body.data) {
          body += Buffer.from(part.body.data, 'base64').toString('utf-8');
        } else if (part.parts) {
          body += this.extractEmailBody(part);
        }
      }
    }

    // Clean up HTML tags if present
    body = body.replace(/<[^>]*>/g, ' ');
    body = body.replace(/\s+/g, ' ').trim();

    return body;
  }

  /**
   * Get unprocessed emails for a user
   */
  async getUnprocessedEmails(userId, limit = 50) {
    const result = await db.query(
      `SELECT * FROM email_scans 
       WHERE user_id = $1 AND processed = false 
       ORDER BY scanned_at DESC 
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  }

  /**
   * Mark emails as processed
   */
  async markEmailsProcessed(emailIds) {
    if (emailIds.length === 0) return;
    
    await db.query(
      `UPDATE email_scans SET processed = true WHERE id = ANY($1)`,
      [emailIds]
    );
  }
}

module.exports = new GmailService();
