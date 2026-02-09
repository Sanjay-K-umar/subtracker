'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { Mail, Shield, Bell, TrendingDown, CheckCircle, ArrowRight, Lock, Eye, EyeOff, XCircle, Smartphone, Globe, Download, UtensilsCrossed, Plane, Hotel, PartyPopper, Sparkles, Brain } from 'lucide-react';

export default function Home() {
  const { isAuthenticated, isLoading, login } = useAuth();
  const { canInstall, isInstalled, isAndroid, install } = useInstallPrompt();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  const features = [
    {
      icon: Mail,
      title: 'Automatic Detection',
      description: 'Connect your email and we automatically find all your subscriptions',
    },
    {
      icon: Bell,
      title: 'Smart Reminders',
      description: 'Get notified before renewals so you never miss a charge',
    },
    {
      icon: TrendingDown,
      title: 'Save Money',
      description: 'See your total spending and identify subscriptions to cancel',
    },
    {
      icon: Shield,
      title: 'Privacy First',
      description: 'Read-only access, encrypted data, and we never sell your information',
    },
  ];

  const plannerFeatures = [
    { icon: UtensilsCrossed, title: 'Dinner & Lunch', description: 'Get restaurant recommendations based on cuisine, budget & vibe', color: 'from-orange-500 to-red-500' },
    { icon: Plane, title: 'Trip Planning', description: 'Full itineraries with hotels, restaurants, activities & budget', color: 'from-blue-500 to-cyan-500' },
    { icon: Hotel, title: 'Hotel Finder', description: 'AI-curated accommodation picks for any budget and style', color: 'from-purple-500 to-indigo-500' },
    { icon: PartyPopper, title: 'Occasion Planner', description: 'Plan perfect parties, dates, birthdays & celebrations', color: 'from-pink-500 to-rose-500' },
  ];

  const steps = [
    { step: 1, title: 'Sign In Free', description: 'One-click Google sign-in' },
    { step: 2, title: 'Track Subscriptions', description: 'AI scans your email receipts' },
    { step: 3, title: 'Plan Anything', description: 'Dinner, trips, hotels & more' },
    { step: 4, title: 'Get Smarter', description: 'Reminders, alerts & recommendations' },
  ];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <header className="bg-gradient-to-br from-primary-500 via-primary-600 to-secondary-700">
        <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="text-white font-bold text-2xl">
            💳 SubTracker
          </div>
          <button
            onClick={login}
            className="bg-white text-primary-600 px-6 py-2 rounded-full font-medium hover:bg-opacity-90 transition-all"
          >
            Sign In
          </button>
        </nav>

        <div className="container mx-auto px-6 py-24 text-center">
          <div className="inline-block bg-green-500 bg-opacity-20 text-green-200 text-sm font-semibold px-4 py-1.5 rounded-full mb-6">
            100% Free — No Limits — No Credit Card
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
            Track Subscriptions.
            <br />
            <span className="text-primary-200">Plan Your Life.</span>
          </h1>
          <p className="text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
            AI-powered subscription tracking, dinner planning, trip itineraries, 
            hotel picks, and occasion planning — all in one free tool.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={login}
              className="bg-white text-primary-600 px-8 py-4 rounded-full font-bold text-lg hover:bg-opacity-90 transition-all shadow-lg hover:shadow-xl inline-flex items-center gap-2"
            >
              <Globe className="w-5 h-5" />
              Use on Web — Free
              <ArrowRight className="w-5 h-5" />
            </button>
            {canInstall && (
              <button
                onClick={install}
                className="bg-green-500 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-green-600 transition-all shadow-lg inline-flex items-center gap-2"
              >
                <Download className="w-5 h-5" />
                Install Android App
              </button>
            )}
          </div>
          <p className="text-primary-200 mt-4 text-sm">
            Free forever • AI-powered • Read-only email access • Disconnect anytime
          </p>
        </div>
      </header>

      {/* Trust Bar */}
      <section className="py-6 bg-gray-900">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap justify-center gap-8 text-sm">
            <div className="flex items-center gap-2 text-gray-300">
              <Lock className="w-4 h-4 text-green-400" />
              <span>256-bit encrypted</span>
            </div>
            <div className="flex items-center gap-2 text-gray-300">
              <Eye className="w-4 h-4 text-green-400" />
              <span>Read-only access — we never send emails</span>
            </div>
            <div className="flex items-center gap-2 text-gray-300">
              <EyeOff className="w-4 h-4 text-green-400" />
              <span>We never sell your data</span>
            </div>
            <div className="flex items-center gap-2 text-gray-300">
              <XCircle className="w-4 h-4 text-green-400" />
              <span>Disconnect anytime from Google settings</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">
            Stop Wasting Money on Forgotten Subscriptions
          </h2>
          <p className="text-gray-600 text-center mb-12 max-w-2xl mx-auto">
            The average person has 12 subscriptions and wastes $200/year on ones they forgot about.
          </p>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center p-6 rounded-xl card-hover bg-gray-50">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-primary-500 to-secondary-600 text-white mb-4">
                  <feature.icon className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Planner Section */}
      <section className="py-20 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
        <div className="container mx-auto px-6">
          <div className="text-center mb-4">
            <div className="inline-flex items-center gap-2 bg-purple-500 bg-opacity-20 text-purple-300 text-sm font-semibold px-4 py-1.5 rounded-full mb-6">
              <Sparkles className="w-4 h-4" />
              NEW — AI Life Planner
            </div>
          </div>
          <h2 className="text-3xl font-bold text-center text-white mb-4">
            Plan Anything with AI
          </h2>
          <p className="text-gray-400 text-center mb-12 max-w-2xl mx-auto">
            Tell us your preferences and let AI craft personalized recommendations — from tonight&apos;s dinner to your next vacation.
          </p>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {plannerFeatures.map((feature, index) => (
              <div key={index} className="relative group cursor-pointer">
                <div className="bg-gray-800 border border-gray-700 rounded-2xl p-6 hover:border-gray-500 transition-all duration-300 h-full">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} text-white mb-4`}>
                    <feature.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                  <p className="text-gray-400 text-sm">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-10">
            <button
              onClick={login}
              className="bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-8 py-3.5 rounded-full font-bold text-lg hover:from-purple-700 hover:to-indigo-700 transition-all shadow-lg inline-flex items-center gap-2"
            >
              <Brain className="w-5 h-5" />
              Try the AI Planner — Free
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-6">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
            How It Works
          </h2>
          
          <div className="grid md:grid-cols-4 gap-8">
            {steps.map((item, index) => (
              <div key={index} className="text-center relative">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-500 text-white font-bold text-xl mb-4">
                  {item.step}
                </div>
                {index < steps.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-[60%] w-[80%] border-t-2 border-dashed border-gray-300"></div>
                )}
                <h3 className="text-lg font-semibold text-gray-900 mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">
            Join Thousands Saving Money
          </h2>
          <div className="flex flex-wrap justify-center gap-8 mb-12">
            <div className="text-center">
              <div className="text-4xl font-bold gradient-text">$127</div>
              <div className="text-gray-600">Average Monthly Savings</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold gradient-text">12</div>
              <div className="text-gray-600">Subscriptions Found Per User</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold gradient-text">98%</div>
              <div className="text-gray-600">Accuracy Rate</div>
            </div>
          </div>
        </div>
      </section>

      {/* Privacy & Trust Deep Dive */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-6 max-w-3xl">
          <h2 className="text-3xl font-bold text-center text-gray-900 mb-4">
            Your Privacy Is Our Product
          </h2>
          <p className="text-gray-600 text-center mb-12">
            We built SubTracker with one rule: earn your trust, or don&apos;t exist.
          </p>
          <div className="space-y-6">
            <div className="bg-white rounded-xl p-6 shadow-sm flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <Eye className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">Read-only, always</h3>
                <p className="text-gray-600 text-sm">We request Gmail read-only scope (gmail.readonly). We can read receipts — that&apos;s it. We cannot send, delete, or modify any email. Ever.</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <Lock className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">We never store your emails</h3>
                <p className="text-gray-600 text-sm">We scan for subscription keywords, extract the company name and price, then discard the email content. Raw emails never touch our database.</p>
              </div>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
                <XCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">Disconnect in 10 seconds</h3>
                <p className="text-gray-600 text-sm">Go to your Google Account → Security → Third-party apps → Remove SubTracker. Done. We also delete your data on request.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-primary-500 to-secondary-700">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to Take Control?
          </h2>
          <p className="text-primary-100 mb-8 text-lg">
            100% free. Track subscriptions. Plan dinners, trips & more with AI.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <button
              onClick={login}
              className="bg-white text-primary-600 px-8 py-4 rounded-full font-bold text-lg hover:bg-opacity-90 transition-all shadow-lg inline-flex items-center gap-2"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              Sign in with Google
            </button>
            {canInstall && (
              <button
                onClick={install}
                className="bg-green-500 text-white px-8 py-4 rounded-full font-bold text-lg hover:bg-green-600 transition-all shadow-lg inline-flex items-center gap-2"
              >
                <Download className="w-5 h-5" />
                Install App
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Get the App Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6 max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Use It Anywhere
            </h2>
            <p className="text-gray-600 max-w-xl mx-auto">
              SubTracker works directly in your browser on any device. On Android, install it as a free app for a native experience.
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {/* Web */}
            <div className="bg-gray-50 rounded-2xl p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-100 mb-4">
                <Globe className="w-8 h-8 text-primary-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Web App</h3>
              <p className="text-gray-600 mb-6 text-sm">
                Use directly from your browser on any device &mdash; desktop, tablet, or phone. No download needed.
              </p>
              <button
                onClick={login}
                className="btn-primary inline-flex items-center gap-2"
              >
                Open Web App
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Android */}
            <div className="bg-gray-50 rounded-2xl p-8 text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
                <Smartphone className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Android App</h3>
              <p className="text-gray-600 mb-6 text-sm">
                Install as a free app on your Android phone. Works offline and sends push notifications for renewals.
              </p>
              {canInstall ? (
                <button
                  onClick={install}
                  className="bg-green-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-green-700 transition-colors inline-flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  Install Free App
                </button>
              ) : isInstalled ? (
                <span className="inline-flex items-center gap-2 text-green-600 font-medium">
                  <CheckCircle className="w-5 h-5" />
                  Already Installed
                </span>
              ) : (
                <div className="text-sm text-gray-500">
                  <p className="mb-2">Visit this page on your Android phone, then tap:</p>
                  <p className="font-medium text-gray-700">
                    Chrome menu (⋮) → &quot;Add to Home screen&quot;
                  </p>
                </div>
              )}
            </div>
          </div>
          
          <div className="mt-8 text-center">
            <p className="text-sm text-gray-400">
              iOS app coming soon. For now, use the web app on Safari.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-12">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap justify-between items-center">
            <div className="text-white font-bold text-xl">💳 SubTracker <span className="text-sm font-normal text-gray-400">by Nexera</span></div>
            <div className="flex gap-6 mt-4 md:mt-0">
              <a href="/privacy" className="hover:text-white">Privacy</a>
              <a href="/terms" className="hover:text-white">Terms</a>
              <a href="/contact" className="hover:text-white">Contact</a>
            </div>
          </div>
          <div className="mt-8 text-center text-sm">
            © {new Date().getFullYear()} SubTracker. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
