import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function TermsOfService() {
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
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Terms of Service</h1>
        
        <div className="prose prose-gray max-w-none">
          <p className="text-gray-600 mb-6">Last updated: {new Date().toLocaleDateString()}</p>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">1. Acceptance of Terms</h2>
            <p className="text-gray-600">
              By accessing or using SubTracker, you agree to be bound by these Terms of Service. 
              If you disagree with any part of the terms, you do not have permission to access the service.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">2. Description of Service</h2>
            <p className="text-gray-600">
              SubTracker is a subscription tracking service that:
            </p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2 mt-4">
              <li>Connects to your email to detect subscription-related messages</li>
              <li>Uses AI to extract subscription information</li>
              <li>Displays your subscriptions in a dashboard</li>
              <li>Sends optional renewal reminders</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">3. User Accounts</h2>
            <p className="text-gray-600 mb-4">
              To use SubTracker, you must:
            </p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li>Have a Google account</li>
              <li>Grant read-only access to your Gmail</li>
              <li>Provide accurate account information</li>
              <li>Be at least 18 years old</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">4. Acceptable Use</h2>
            <p className="text-gray-600 mb-4">You agree NOT to:</p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li>Use the service for any illegal purpose</li>
              <li>Attempt to access other users' accounts</li>
              <li>Reverse engineer or copy the service</li>
              <li>Overload or interfere with the service</li>
              <li>Use automated systems to access the service (except as permitted)</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">5. Limitation of Liability</h2>
            <p className="text-gray-600 mb-4">
              SubTracker is provided "as is" without warranties. We are not responsible for:
            </p>
            <ul className="list-disc pl-6 text-gray-600 space-y-2">
              <li>Accuracy of detected subscription information</li>
              <li>Missed renewals or reminders</li>
              <li>Financial losses from using the service</li>
              <li>Service interruptions or data loss</li>
            </ul>
            <p className="text-gray-600 mt-4">
              Always verify subscription information directly with the service provider.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">6. Service Plans</h2>
            <p className="text-gray-600 mb-4">
              SubTracker is completely free to use with no limits on the number of subscriptions you can track. 
              All features including AI detection, reminders, and alerts are included at no cost.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">7. Termination</h2>
            <p className="text-gray-600">
              We may terminate your account if you violate these terms. You may delete your account 
              at any time from the Settings page. Upon termination, your data will be deleted.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">8. Changes to Terms</h2>
            <p className="text-gray-600">
              We may update these terms at any time. Continued use of the service after changes 
              constitutes acceptance of the new terms.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">9. Contact</h2>
            <p className="text-gray-600">
              For questions about these terms, contact:{' '}
              <a href="mailto:legal@subtracker.io" className="text-primary-600 hover:underline">
                legal@subtracker.io
              </a>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
