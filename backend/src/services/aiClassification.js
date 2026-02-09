const OpenAI = require('openai');
const db = require('../utils/database');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

class AIClassificationService {
  /**
   * Extract subscription information from email using AI
   */
  async classifyEmail(emailData) {
    const prompt = `Analyze this email and determine if it's related to a subscription, recurring payment, or bill.

Email Details:
From: ${emailData.from}
Subject: ${emailData.subject}
Body: ${emailData.body || emailData.snippet}

If this IS a subscription/recurring payment email, extract the following information. If it's NOT a subscription email, respond with is_subscription: false.

Respond in JSON format ONLY with these fields:
{
  "is_subscription": true/false,
  "confidence": 0.0-1.0 (how confident you are),
  "company": "company name",
  "amount": null or number (e.g., 9.99),
  "currency": "USD" or appropriate currency code,
  "cycle": "monthly" | "yearly" | "weekly" | "quarterly" | null,
  "next_billing_date": "YYYY-MM-DD" or null,
  "category": "streaming" | "software" | "fitness" | "news" | "gaming" | "productivity" | "storage" | "music" | "food" | "education" | "other",
  "is_trial": true/false,
  "trial_end_date": "YYYY-MM-DD" or null,
  "status": "active" | "cancelled" | "trial" | "renewal_notice"
}

Important:
- Only set is_subscription to true for actual subscription services, not one-time purchases
- Extract the company name cleanly (e.g., "Netflix" not "Netflix Inc.")
- If you can't determine a field, use null
- Be accurate with amounts - extract exact numbers`;

    try {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are a subscription detection assistant. Analyze emails and extract subscription information accurately. Always respond with valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1, // Low temperature for consistent extraction
        max_tokens: 500
      });

      const content = response.choices[0]?.message?.content || '{}';
      
      // Parse JSON response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      
      return { is_subscription: false, confidence: 0 };
    } catch (error) {
      console.error('AI classification error:', error);
      return { is_subscription: false, confidence: 0, error: error.message };
    }
  }

  /**
   * Process batch of emails through AI
   * Uses two confidence tiers:
   *   >= 0.8  → auto-confirm
   *   0.5-0.79 → save but mark needs_confirmation (user decides)
   *   < 0.5   → discard
   */
  async processBatchEmails(emails, userId) {
    const results = [];
    
    for (const email of emails) {
      const classification = await this.classifyEmail(email);
      
      if (classification.is_subscription && classification.confidence >= 0.5) {
        const needsConfirmation = classification.confidence < 0.8;

        // Check if subscription already exists for this company
        const existing = await db.query(
          'SELECT * FROM subscriptions WHERE user_id = $1 AND LOWER(company) = LOWER($2)',
          [userId, classification.company]
        );

        if (existing.rows.length > 0) {
          const oldSub = existing.rows[0];

          // Detect price changes
          if (classification.amount && oldSub.amount && 
              parseFloat(classification.amount) !== parseFloat(oldSub.amount)) {
            await db.query(
              `INSERT INTO alerts (user_id, subscription_id, type, title, message, metadata)
               VALUES ($1, $2, 'price_change', $3, $4, $5)`,
              [
                userId,
                oldSub.id,
                `${classification.company} price changed`,
                `Your ${classification.company} subscription changed from $${parseFloat(oldSub.amount).toFixed(2)} to $${parseFloat(classification.amount).toFixed(2)}/${classification.cycle || oldSub.cycle || 'month'}`,
                JSON.stringify({ 
                  old_amount: parseFloat(oldSub.amount), 
                  new_amount: parseFloat(classification.amount) 
                })
              ]
            );
          }

          // Update existing subscription with new info
          await db.query(
            `UPDATE subscriptions SET
              previous_amount = CASE WHEN $1::decimal IS NOT NULL AND $1::decimal != amount THEN amount ELSE previous_amount END,
              amount = COALESCE($1, amount),
              currency = COALESCE($2, currency),
              cycle = COALESCE($3, cycle),
              next_billing_date = COALESCE($4, next_billing_date),
              category = COALESCE($5, category),
              status = COALESCE($6, status),
              last_detected_at = CURRENT_TIMESTAMP,
              last_email_activity = CURRENT_TIMESTAMP,
              confidence_score = GREATEST($7, confidence_score)
            WHERE id = $8`,
            [
              classification.amount,
              classification.currency,
              classification.cycle,
              classification.next_billing_date,
              classification.category,
              classification.is_trial ? 'trial' : (classification.status || 'active'),
              classification.confidence,
              oldSub.id
            ]
          );
          
          results.push({
            action: 'updated',
            company: classification.company,
            subscriptionId: oldSub.id
          });
        } else {
          // Create new subscription
          const insertResult = await db.query(
            `INSERT INTO subscriptions 
              (user_id, company, amount, currency, cycle, next_billing_date, category, status, trial_ends_at, detected_from_email, confidence_score, needs_confirmation, last_email_activity)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CURRENT_TIMESTAMP)
            RETURNING id`,
            [
              userId,
              classification.company,
              classification.amount,
              classification.currency || 'USD',
              classification.cycle,
              classification.next_billing_date,
              classification.category || 'other',
              classification.is_trial ? 'trial' : (classification.status || 'active'),
              classification.trial_end_date,
              email.from,
              classification.confidence,
              needsConfirmation
            ]
          );

          // Create reminder for this subscription if it has a billing date and is confirmed
          if (classification.next_billing_date && !needsConfirmation) {
            const reminderDate = new Date(classification.next_billing_date);
            reminderDate.setDate(reminderDate.getDate() - 3);
            
            await db.query(
              `INSERT INTO reminders (user_id, subscription_id, reminder_date, days_before)
               VALUES ($1, $2, $3, $4)`,
              [userId, insertResult.rows[0].id, reminderDate, 3]
            );
          }

          // Create trial-ending alert if it's a trial
          if (classification.is_trial && classification.trial_end_date) {
            await db.query(
              `INSERT INTO alerts (user_id, subscription_id, type, title, message, metadata)
               VALUES ($1, $2, 'trial_ending', $3, $4, $5)`,
              [
                userId,
                insertResult.rows[0].id,
                `${classification.company} trial ending soon`,
                `Your free trial for ${classification.company} ends on ${classification.trial_end_date}. Cancel before then to avoid being charged.`,
                JSON.stringify({ trial_end_date: classification.trial_end_date, amount: classification.amount })
              ]
            );
          }

          results.push({
            action: needsConfirmation ? 'needs_confirmation' : 'created',
            company: classification.company,
            subscriptionId: insertResult.rows[0].id,
            amount: classification.amount,
            cycle: classification.cycle,
            confidence: classification.confidence
          });
        }

        // Mark email as subscription
        await db.query(
          `UPDATE email_scans SET 
            is_subscription = true, 
            processed = true,
            extracted_data = $1
          WHERE user_id = $2 AND email_id = $3`,
          [JSON.stringify(classification), userId, email.messageId]
        );
      } else {
        // Mark as processed but not a subscription
        await db.query(
          `UPDATE email_scans SET processed = true WHERE user_id = $1 AND email_id = $2`,
          [userId, email.messageId]
        );
      }

      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    return results;
  }

  /**
   * Re-analyze subscriptions for more accurate data
   */
  async reanalyzeSubscription(subscriptionId, additionalContext) {
    // This can be used to improve accuracy with more email context
    const result = await db.query(
      'SELECT * FROM subscriptions WHERE id = $1',
      [subscriptionId]
    );

    if (result.rows.length === 0) {
      throw new Error('Subscription not found');
    }

    const subscription = result.rows[0];
    
    // Get related emails
    const emails = await db.query(
      `SELECT * FROM email_scans 
       WHERE user_id = $1 AND LOWER(sender) LIKE LOWER($2)
       ORDER BY scanned_at DESC LIMIT 5`,
      [subscription.user_id, `%${subscription.company}%`]
    );

    // Combine context for better analysis
    // ... additional AI processing if needed

    return subscription;
  }
}

module.exports = new AIClassificationService();
