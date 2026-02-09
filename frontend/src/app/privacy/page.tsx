import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <Link href="/" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-3xl">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Privacy Policy</h1>
        
        <div className="prose prose-gray max-w-none">
          <p className="text-gray-600 mb-6">Last updated: {new Date().toLocaleDateString()}</p>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">1. What We Collect</h2>
            <p className="text-gray-600 mb-4">
              SubTracker collects the following information to provide our subscription tracking service:
            </p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li><strong>Account Information:</strong> Your email address and name from Google OAuth</li>
              <li><strong>Email Content:</strong> We scan emails for subscription-related keywords. We extract company names, amounts, and billing dates.</li>
              <li><strong>Subscription Data:</strong> Company names, payment amounts, billing cycles, and renewal dates</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">2. What We DO NOT Collect</h2>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li>Full email content or attachments</li>
              <li>Emails unrelated to subscriptions or bills</li>
              <li>Personal conversations</li>
              <li>Financial account numbers or passwords</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">3. How We Use Your Data</h2>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li>To detect and track your subscriptions</li>
              <li>To send renewal reminders (with your permission)</li>
              <li>To calculate your subscription spending</li>
              <li>To improve our AI detection accuracy</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">4. Data Security</h2>
            <p className="text-gray-600 mb-4">
              We take security seriously:
            </p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li>All data is encrypted in transit using HTTPS/TLS</li>
              <li>Database is encrypted at rest</li>
              <li>OAuth tokens are securely stored</li>
              <li>We use read-only Gmail access (cannot modify your emails)</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">5. Data Sharing</h2>
            <p className="text-gray-600 mb-4">
              We do NOT sell your data. We share data only with:
            </p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li><strong>OpenAI:</strong> Email snippets are sent for AI analysis (anonymized)</li>
              <li><strong>Infrastructure providers:</strong> Database hosting (Supabase), server hosting</li>
              <li><strong>Legal requirements:</strong> If required by law</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">6. Your Rights</h2>
            <p className="text-gray-600 mb-4">You have the right to:</p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li>Access all data we have about you</li>
              <li>Request deletion of your account and data</li>
              <li>Revoke Gmail access at any time via Google settings</li>
              <li>Opt out of email notifications</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">7. Contact Us</h2>
            <p className="text-gray-600">
              For privacy questions or data requests, email us at:{' '}
              <a href="mailto:privacy@subtracker.io" className="text-primary-600 hover:underline">
                privacy@subtracker.io
              </a>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
