/**
 * Monthly Summary Job
 * Sends a monthly email: "You spent $X this month on Y subscriptions."
 * 
 * Runs on the 1st of every month at 9 AM
 */

require('dotenv').config();
const cron = require('node-cron');
const nodemailer = require('nodemailer');
const db = require('../utils/database');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

function formatAmount(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency
  }).format(amount || 0);
}

function generateSummaryEmail(user, data) {
  const subscriptionRows = data.subscriptions.map(s => `
    <tr>
      <td style="padding: 10px 16px; border-bottom: 1px solid #f3f4f6; font-weight: 500; color: #111827;">
        ${s.company}
      </td>
      <td style="padding: 10px 16px; border-bottom: 1px solid #f3f4f6; text-align: right; color: #374151;">
        ${formatAmount(s.amount, s.currency)}/${s.cycle === 'yearly' ? 'yr' : s.cycle === 'weekly' ? 'wk' : 'mo'}
      </td>
      <td style="padding: 10px 16px; border-bottom: 1px solid #f3f4f6; text-align: right; color: #6b7280; font-size: 13px;">
        ${s.next_billing_date ? new Date(s.next_billing_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
      </td>
    </tr>
  `).join('');

  const priceChangeRows = data.priceChanges.length > 0 ? data.priceChanges.map(s => `
    <tr>
      <td style="padding: 8px 16px; color: #111827;">${s.company}</td>
      <td style="padding: 8px 16px; text-align: right; color: #dc2626; text-decoration: line-through;">${formatAmount(s.previous_amount)}</td>
      <td style="padding: 8px 16px; text-align: right; color: #ea580c; font-weight: 600;">${formatAmount(s.amount)}</td>
    </tr>
  `).join('') : '';

  const unusedSection = data.unusedCount > 0 ? `
    <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; margin-top: 24px;">
      <p style="margin: 0; color: #92400e; font-weight: 600; font-size: 14px;">
        ⚠️ ${data.unusedCount} subscription${data.unusedCount > 1 ? 's' : ''} with no email activity in 60+ days
      </p>
      <p style="margin: 4px 0 0; color: #a16207; font-size: 13px;">
        Potential savings: ${formatAmount(data.unusedMonthlyCost)}/month
      </p>
    </div>
  ` : '';

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f9fafb;">
      <div style="max-width: 560px; margin: 0 auto; padding: 40px 20px;">
        
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 32px;">
          <h1 style="margin: 0; font-size: 24px; color: #111827;">💳 SubTracker</h1>
          <p style="margin: 4px 0 0; color: #6b7280; font-size: 14px;">Your Monthly Summary</p>
        </div>
        
        <!-- Big Number -->
        <div style="background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); border-radius: 16px; padding: 32px; text-align: center; margin-bottom: 24px;">
          <p style="margin: 0; color: rgba(255,255,255,0.8); font-size: 14px;">You're spending</p>
          <p style="margin: 8px 0; color: white; font-size: 42px; font-weight: 800; letter-spacing: -1px;">
            ${formatAmount(data.monthlyTotal)}
          </p>
          <p style="margin: 0; color: rgba(255,255,255,0.8); font-size: 14px;">
            per month on ${data.activeCount} active subscription${data.activeCount !== 1 ? 's' : ''}
          </p>
          <p style="margin: 8px 0 0; color: rgba(255,255,255,0.6); font-size: 12px;">
            That's ${formatAmount(data.yearlyTotal)}/year
          </p>
        </div>
        
        <!-- Subscriptions Table -->
        <div style="background: white; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
          <div style="padding: 16px; border-bottom: 1px solid #e5e7eb;">
            <h2 style="margin: 0; font-size: 16px; color: #111827;">Your Subscriptions</h2>
          </div>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr style="background: #f9fafb;">
                <th style="padding: 8px 16px; text-align: left; font-size: 12px; color: #6b7280; font-weight: 500;">Service</th>
                <th style="padding: 8px 16px; text-align: right; font-size: 12px; color: #6b7280; font-weight: 500;">Cost</th>
                <th style="padding: 8px 16px; text-align: right; font-size: 12px; color: #6b7280; font-weight: 500;">Next Charge</th>
              </tr>
            </thead>
            <tbody>
              ${subscriptionRows}
            </tbody>
          </table>
        </div>

        ${priceChangeRows ? `
        <!-- Price Changes -->
        <div style="background: #fff7ed; border: 1px solid #fed7aa; border-radius: 8px; padding: 16px; margin-top: 24px;">
          <p style="margin: 0 0 12px; color: #9a3412; font-weight: 600; font-size: 14px;">
            📈 Price Changes Detected
          </p>
          <table style="width: 100%; border-collapse: collapse;">
            <thead>
              <tr>
                <th style="text-align: left; font-size: 12px; color: #9a3412; padding: 4px 16px;">Service</th>
                <th style="text-align: right; font-size: 12px; color: #9a3412; padding: 4px 16px;">Old</th>
                <th style="text-align: right; font-size: 12px; color: #9a3412; padding: 4px 16px;">New</th>
              </tr>
            </thead>
            <tbody>${priceChangeRows}</tbody>
          </table>
        </div>
        ` : ''}

        ${unusedSection}
        
        <!-- Footer -->
        <div style="text-align: center; margin-top: 32px; color: #9ca3af; font-size: 12px;">
          <p>You're receiving this because you have email summaries enabled.</p>
          <p>Manage notifications in your <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}/settings" style="color: #6366f1;">SubTracker settings</a>.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

async function sendMonthlySummaries() {
  console.log('📊 Running monthly summary job...');
  
  try {
    // Get all users with email summary enabled
    const usersResult = await db.query(`
      SELECT u.id, u.name, u.email
      FROM users u
      JOIN user_preferences up ON u.id = up.user_id
      WHERE up.weekly_summary = true
    `);

    if (usersResult.rows.length === 0) {
      console.log('No users with email summary enabled.');
      return;
    }

    let sent = 0;
    let errors = 0;

    for (const user of usersResult.rows) {
      try {
        // Get active subscriptions
        const subsResult = await db.query(`
          SELECT company, amount, currency, cycle, next_billing_date, 
                 previous_amount, last_email_activity, status
          FROM subscriptions
          WHERE user_id = $1 AND status IN ('active', 'trial')
          ORDER BY amount DESC NULLS LAST
        `, [user.id]);

        if (subsResult.rows.length === 0) continue;

        const subs = subsResult.rows;
        
        // Calculate totals (normalize to monthly)
        let monthlyTotal = 0;
        for (const s of subs) {
          const amount = parseFloat(s.amount) || 0;
          switch (s.cycle) {
            case 'weekly': monthlyTotal += amount * 4.33; break;
            case 'quarterly': monthlyTotal += amount / 3; break;
            case 'yearly': monthlyTotal += amount / 12; break;
            default: monthlyTotal += amount;
          }
        }

        // Price changes
        const priceChanges = subs.filter(s => 
          s.previous_amount && parseFloat(s.previous_amount) !== parseFloat(s.amount)
        );

        // Unused subs (no email in 60+ days)
        const sixtyDaysAgo = new Date();
        sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);
        const unusedSubs = subs.filter(s => 
          s.last_email_activity && new Date(s.last_email_activity) < sixtyDaysAgo
        );
        const unusedMonthlyCost = unusedSubs.reduce((sum, s) => sum + (parseFloat(s.amount) || 0), 0);

        const data = {
          subscriptions: subs,
          monthlyTotal,
          yearlyTotal: monthlyTotal * 12,
          activeCount: subs.length,
          priceChanges,
          unusedCount: unusedSubs.length,
          unusedMonthlyCost
        };

        const html = generateSummaryEmail(user, data);

        await transporter.sendMail({
          from: process.env.SMTP_FROM || '"SubTracker" <noreply@subtracker.app>',
          to: user.email,
          subject: `💳 You're spending ${formatAmount(monthlyTotal)}/month on ${subs.length} subscriptions`,
          html
        });

        sent++;
        console.log(`  ✅ Sent summary to ${user.email}`);
      } catch (err) {
        errors++;
        console.error(`  ❌ Failed for ${user.email}:`, err.message);
      }
    }

    console.log(`📊 Summary job done. Sent: ${sent}, Errors: ${errors}`);
  } catch (error) {
    console.error('Summary job fatal error:', error);
  }
}

// Schedule: 1st of every month at 9 AM
cron.schedule('0 9 1 * *', () => {
  sendMonthlySummaries();
});

// Also export for manual trigger
module.exports = { sendMonthlySummaries };

console.log('📊 Monthly summary job scheduled (1st of month, 9 AM)');
