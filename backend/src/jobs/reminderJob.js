/**
 * Reminder Job
 * Runs daily to check for upcoming renewals and send email notifications
 * 
 * Run manually: node src/jobs/reminderJob.js
 * Or schedule with cron: node-cron in production
 */

require('dotenv').config();
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const db = require('../utils/database');

// Email transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * Format currency amount
 */
function formatAmount(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount || 0);
}

/**
 * Generate reminder email HTML
 */
function generateReminderEmail(user, reminders) {
  const reminderItems = reminders.map(r => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #eee;">
        <strong>${r.company}</strong>
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #eee;">
        ${formatAmount(r.amount, r.currency)}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #eee;">
        ${r.cycle || 'N/A'}
      </td>
      <td style="padding: 12px; border-bottom: 1px solid #eee;">
        ${new Date(r.next_billing_date).toLocaleDateString()}
      </td>
    </tr>
  `).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center;">
        <h1 style="margin: 0; font-size: 24px;">💳 Subscription Reminder</h1>
        <p style="margin: 10px 0 0; opacity: 0.9;">Upcoming renewals you should know about</p>
      </div>
      
      <div style="background: white; padding: 30px; border: 1px solid #eee; border-top: none; border-radius: 0 0 12px 12px;">
        <p>Hi ${user.name || 'there'},</p>
        
        <p>You have <strong>${reminders.length} subscription${reminders.length > 1 ? 's' : ''}</strong> renewing soon:</p>
        
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background: #f8f9fa;">
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Service</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Amount</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Cycle</th>
              <th style="padding: 12px; text-align: left; border-bottom: 2px solid #dee2e6;">Renewal Date</th>
            </tr>
          </thead>
          <tbody>
            ${reminderItems}
          </tbody>
        </table>
        
        <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <strong>💡 Tip:</strong> Review your subscriptions regularly to avoid paying for services you no longer use.
        </div>
        
        <p style="text-align: center; margin-top: 30px;">
          <a href="${process.env.FRONTEND_URL}/dashboard" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold;">View Dashboard</a>
        </p>
        
        <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
        
        <p style="color: #666; font-size: 12px; text-align: center;">
          You're receiving this because you enabled email notifications.<br>
          <a href="${process.env.FRONTEND_URL}/settings" style="color: #667eea;">Manage notification preferences</a>
        </p>
      </div>
    </body>
    </html>
  `;
}

/**
 * Send reminder email
 */
async function sendReminderEmail(user, reminders) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('SMTP not configured, skipping email');
    return false;
  }

  try {
    await transporter.sendMail({
      from: `"Subscription Tracker" <${process.env.SMTP_USER}>`,
      to: user.email,
      subject: `🔔 ${reminders.length} Subscription${reminders.length > 1 ? 's' : ''} Renewing Soon`,
      html: generateReminderEmail(user, reminders)
    });
    console.log(`✅ Sent reminder email to ${user.email}`);
    return true;
  } catch (error) {
    console.error(`❌ Failed to send email to ${user.email}:`, error.message);
    return false;
  }
}

/**
 * Process all due reminders
 */
async function processReminders() {
  console.log('\n🔔 Starting reminder job...');
  console.log(`Time: ${new Date().toISOString()}`);

  try {
    // Get all due reminders grouped by user
    const result = await db.query(`
      SELECT 
        u.id as user_id,
        u.email,
        u.name,
        r.id as reminder_id,
        s.company,
        s.amount,
        s.currency,
        s.cycle,
        s.next_billing_date,
        s.category
      FROM reminders r
      JOIN users u ON r.user_id = u.id
      JOIN subscriptions s ON r.subscription_id = s.id
      JOIN user_preferences p ON u.id = p.user_id
      WHERE r.reminder_date <= CURRENT_DATE
        AND r.sent = false
        AND s.status = 'active'
        AND p.email_notifications = true
      ORDER BY u.id, s.next_billing_date
    `);

    if (result.rows.length === 0) {
      console.log('No reminders to process');
      return;
    }

    // Group by user
    const userReminders = {};
    const reminderIds = [];

    for (const row of result.rows) {
      if (!userReminders[row.user_id]) {
        userReminders[row.user_id] = {
          user: { id: row.user_id, email: row.email, name: row.name },
          reminders: []
        };
      }
      userReminders[row.user_id].reminders.push(row);
      reminderIds.push(row.reminder_id);
    }

    console.log(`Processing ${reminderIds.length} reminders for ${Object.keys(userReminders).length} users`);

    // Send emails
    for (const userId in userReminders) {
      const { user, reminders } = userReminders[userId];
      await sendReminderEmail(user, reminders);
    }

    // Mark reminders as sent
    if (reminderIds.length > 0) {
      await db.query(
        `UPDATE reminders SET sent = true, sent_at = CURRENT_TIMESTAMP WHERE id = ANY($1)`,
        [reminderIds]
      );
      console.log(`Marked ${reminderIds.length} reminders as sent`);
    }

    // Auto-create next reminders for recurring subscriptions
    await createNextReminders();

    console.log('✅ Reminder job completed\n');
  } catch (error) {
    console.error('❌ Reminder job error:', error);
  }
}

/**
 * Create reminders for next billing cycle
 */
async function createNextReminders() {
  try {
    // Find subscriptions with billing dates that passed but no future reminder
    const result = await db.query(`
      SELECT DISTINCT s.id, s.user_id, s.next_billing_date, s.cycle, p.reminder_days_before
      FROM subscriptions s
      JOIN user_preferences p ON s.user_id = p.user_id
      LEFT JOIN reminders r ON s.id = r.subscription_id AND r.sent = false
      WHERE s.status = 'active'
        AND s.next_billing_date IS NOT NULL
        AND r.id IS NULL
    `);

    for (const sub of result.rows) {
      // Calculate next billing date based on cycle
      let nextDate = new Date(sub.next_billing_date);
      const now = new Date();
      
      while (nextDate <= now) {
        switch (sub.cycle) {
          case 'weekly':
            nextDate.setDate(nextDate.getDate() + 7);
            break;
          case 'monthly':
            nextDate.setMonth(nextDate.getMonth() + 1);
            break;
          case 'quarterly':
            nextDate.setMonth(nextDate.getMonth() + 3);
            break;
          case 'yearly':
            nextDate.setFullYear(nextDate.getFullYear() + 1);
            break;
          default:
            nextDate.setMonth(nextDate.getMonth() + 1);
        }
      }

      // Update subscription with new billing date
      await db.query(
        'UPDATE subscriptions SET next_billing_date = $1 WHERE id = $2',
        [nextDate, sub.id]
      );

      // Create reminder
      const reminderDate = new Date(nextDate);
      reminderDate.setDate(reminderDate.getDate() - (sub.reminder_days_before || 3));

      await db.query(
        `INSERT INTO reminders (user_id, subscription_id, reminder_date, days_before)
         VALUES ($1, $2, $3, $4)`,
        [sub.user_id, sub.id, reminderDate, sub.reminder_days_before || 3]
      );
    }

    if (result.rows.length > 0) {
      console.log(`Created ${result.rows.length} new reminders for next billing cycle`);
    }
  } catch (error) {
    console.error('Error creating next reminders:', error);
  }
}

// If run directly, execute once
if (require.main === module) {
  processReminders().then(() => {
    console.log('Job finished, exiting...');
    process.exit(0);
  });
}

// Schedule to run daily at 8 AM
cron.schedule('0 8 * * *', () => {
  console.log('Running scheduled reminder job...');
  processReminders();
});

module.exports = { processReminders, sendReminderEmail };
