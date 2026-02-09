'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { subscriptions, emails, reminders as remindersApi, alerts as alertsApi } from '@/lib/api';
import { 
  RefreshCw, 
  Bell, 
  Plus, 
  Settings, 
  LogOut,
  Calendar,
  AlertTriangle,
  Trash2,
  Edit,
  X,
  Check,
  XCircle,
  Clock,
  TrendingUp,
  EyeOff,
  Shield,
  Zap,
  Download,
  Tag,
  StickyNote,
  BellRing,
  Filter,
  BarChart3,
  Mail,
  ChevronDown,
  ChevronUp,
  Sparkles
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

interface Subscription {
  id: string;
  company: string;
  amount: number;
  previous_amount: number | null;
  currency: string;
  cycle: string;
  next_billing_date: string;
  category: string;
  notes: string;
  status: string;
  confidence_score: number;
  needs_confirmation: boolean;
  confirmed_by_user: boolean;
  last_email_activity: string | null;
  trial_ends_at: string | null;
}

interface Summary {
  monthly_cost: string;
  yearly_cost: string;
  by_status: { status: string; count: string }[];
  by_category: { category: string; total: string; count: string }[];
  upcoming_renewals: Subscription[];
  ending_trials: Subscription[];
}

interface Alert {
  id: string;
  type: string;
  title: string;
  message: string;
  metadata: any;
  company: string;
  is_read: boolean;
  created_at: string;
}

interface Reminder {
  id: string;
  subscription_id: string;
  type: string;
  remind_at: string;
  message: string;
  is_sent: boolean;
  company?: string;
}

type StatusFilter = 'all' | 'active' | 'trial' | 'cancelled';

const CATEGORIES = [
  'streaming', 'software', 'gaming', 'music', 'news', 'fitness',
  'cloud', 'productivity', 'education', 'finance', 'food', 'shopping', 'other'
];

const CATEGORY_COLORS: Record<string, string> = {
  streaming: 'bg-purple-100 text-purple-700',
  software: 'bg-blue-100 text-blue-700',
  gaming: 'bg-green-100 text-green-700',
  music: 'bg-pink-100 text-pink-700',
  news: 'bg-gray-100 text-gray-700',
  fitness: 'bg-orange-100 text-orange-700',
  cloud: 'bg-cyan-100 text-cyan-700',
  productivity: 'bg-indigo-100 text-indigo-700',
  education: 'bg-yellow-100 text-yellow-700',
  finance: 'bg-emerald-100 text-emerald-700',
  food: 'bg-red-100 text-red-700',
  shopping: 'bg-amber-100 text-amber-700',
  other: 'bg-slate-100 text-slate-700',
};

export default function Dashboard() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const { canInstall, install } = useInstallPrompt();
  const router = useRouter();
  
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pendingSubs, setPendingSubs] = useState<Subscription[]>([]);
  const [unusedSubs, setUnusedSubs] = useState<Subscription[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [upcomingReminders, setUpcomingReminders] = useState<Reminder[]>([]);
  const [alertCount, setAlertCount] = useState(0);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showCategories, setShowCategories] = useState(true);
  const [showReminders, setShowReminders] = useState(true);
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [reminderSubId, setReminderSubId] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated]);

  const loadData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const [subsRes, summaryRes, pendingRes, unusedRes, alertsRes, remindersRes, alertCountRes] = await Promise.all([
        subscriptions.getAll(),
        subscriptions.getSummary(),
        subscriptions.getPending(),
        subscriptions.getUnused(),
        alertsApi.getAll(),
        remindersApi.getUpcoming(14),
        alertsApi.getCount(),
      ]);
      setSubs(subsRes.data.subscriptions);
      setSummary(summaryRes.data);
      setPendingSubs(pendingRes.data.subscriptions);
      setUnusedSubs(unusedRes.data.subscriptions);
      setActiveAlerts(alertsRes.data.alerts);
      setUpcomingReminders(remindersRes.data.reminders || []);
      setAlertCount(alertCountRes.data.count || 0);

      if (subsRes.data.subscriptions.length === 0 && !user?.last_sync_at) {
        setIsFirstVisit(true);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setIsLoadingData(false);
  }, [user]);

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncProgress('Connecting to Gmail...');
    
    const progressSteps = [
      'Scanning your inbox...',
      'Finding subscription emails...',
      'AI is extracting details...',
      'Almost done...',
    ];
    
    let stepIndex = 0;
    const progressInterval = setInterval(() => {
      if (stepIndex < progressSteps.length) {
        setSyncProgress(progressSteps[stepIndex]);
        stepIndex++;
      }
    }, 3000);

    try {
      await emails.sync();
      setSyncProgress('Done! Loading your subscriptions...');
      await loadData();
      setIsFirstVisit(false);
    } catch (error: any) {
      setSyncProgress('');
      alert(error.response?.data?.error || 'Sync failed. Please try again.');
    }
    
    clearInterval(progressInterval);
    setSyncProgress('');
    setIsSyncing(false);
  };

  const handleConfirm = async (id: string, confirmed: boolean) => {
    try {
      await subscriptions.confirm(id, confirmed);
      setPendingSubs(prev => prev.filter(s => s.id !== id));
      if (confirmed) await loadData();
    } catch (error) {
      console.error('Confirm error:', error);
    }
  };

  const handleDismissAlert = async (id: string) => {
    try {
      await alertsApi.dismiss(id);
      setActiveAlerts(prev => prev.filter(a => a.id !== id));
    } catch (error) {
      console.error('Dismiss alert error:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this subscription?')) return;
    try {
      await subscriptions.delete(id);
      await loadData();
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const handleCancel = async (id: string) => {
    try {
      await subscriptions.cancel(id);
      await loadData();
    } catch (error) {
      console.error('Cancel error:', error);
    }
  };

  const handleDismissReminder = async (id: string) => {
    try {
      await remindersApi.dismiss(id);
      setUpcomingReminders(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error('Dismiss reminder error:', error);
    }
  };

  const handleDeleteReminder = async (id: string) => {
    try {
      await remindersApi.delete(id);
      setUpcomingReminders(prev => prev.filter(r => r.id !== id));
    } catch (error) {
      console.error('Delete reminder error:', error);
    }
  };

  const handleMarkAlertRead = async (id: string) => {
    try {
      await alertsApi.read(id);
      setActiveAlerts(prev => prev.map(a => a.id === id ? { ...a, is_read: true } : a));
      setAlertCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Read alert error:', error);
    }
  };

  const handleDismissAllAlerts = async () => {
    try {
      await alertsApi.dismissAll();
      setActiveAlerts([]);
      setAlertCount(0);
    } catch (error) {
      console.error('Dismiss all alerts error:', error);
    }
  };

  // Filter subscriptions by status
  const filteredSubs = subs.filter(sub => {
    if (statusFilter === 'all') return true;
    return sub.status === statusFilter;
  });

  // Status counts from summary
  const statusCounts = {
    all: subs.length,
    active: summary?.by_status?.find(s => s.status === 'active')?.count || '0',
    trial: summary?.by_status?.find(s => s.status === 'trial')?.count || '0',
    cancelled: summary?.by_status?.find(s => s.status === 'cancelled')?.count || '0',
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'price_change': return <TrendingUp className="w-4 h-4 text-orange-500" />;
      case 'trial_ending': return <Clock className="w-4 h-4 text-red-500" />;
      case 'unused': return <EyeOff className="w-4 h-4 text-gray-500" />;
      default: return <Bell className="w-4 h-4 text-blue-500" />;
    }
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'price_change': return 'bg-orange-50 border-orange-200';
      case 'trial_ending': return 'bg-red-50 border-red-200';
      case 'unused': return 'bg-gray-50 border-gray-200';
      default: return 'bg-blue-50 border-blue-200';
    }
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  // ===== FIRST-TIME ONBOARDING =====
  if (isFirstVisit && !isSyncing) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm">
          <div className="container mx-auto px-6 py-4 flex justify-between items-center">
            <span className="text-2xl font-bold gradient-text">💳 SubTracker</span>
            <button onClick={logout} className="p-2 hover:bg-gray-100 rounded-lg">
              <LogOut className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </header>

        <main className="container mx-auto px-6 py-12 max-w-lg">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              Welcome, {user?.name?.split(' ')[0]}!
            </h1>
            <p className="text-gray-600">
              Let&apos;s find your subscriptions. This takes about 20 seconds.
            </p>
          </div>

          {/* Trust signals */}
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Shield className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-gray-900">Read-only access</p>
                  <p className="text-sm text-gray-500">We only read receipts and billing emails. We never send, delete, or modify anything.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <EyeOff className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-gray-900">We never sell your data</p>
                  <p className="text-sm text-gray-500">Your information is encrypted and never shared with third parties.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <XCircle className="w-5 h-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-gray-900">Disconnect anytime</p>
                  <p className="text-sm text-gray-500">Revoke access from your Google settings whenever you want.</p>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={handleSync}
            className="w-full btn-primary text-lg py-4 flex items-center justify-center gap-2"
          >
            <Zap className="w-5 h-5" />
            Scan My Emails
          </button>

          <button
            onClick={() => { setIsFirstVisit(false); }}
            className="w-full mt-3 text-gray-500 text-sm hover:text-gray-700"
          >
            Skip — I&apos;ll add subscriptions manually
          </button>
        </main>
      </div>
    );
  }

  // ===== SYNCING PROGRESS VIEW =====
  if (isSyncing) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="relative mb-6">
            <div className="spinner mx-auto"></div>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Finding Your Subscriptions</h2>
          <p className="text-gray-500 mb-4">{syncProgress}</p>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div className="bg-primary-500 h-1.5 rounded-full animate-pulse" style={{ width: '60%' }}></div>
          </div>
          <p className="text-xs text-gray-400 mt-4">This usually takes 15–30 seconds</p>
        </div>
      </div>
    );
  }

  // ===== MAIN DASHBOARD =====
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <span className="text-2xl font-bold gradient-text">💳 SubTracker</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push('/planner')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="AI Planner"
            >
              <Sparkles className="w-5 h-5 text-gray-600" />
            </button>
            <button
              onClick={() => router.push('/history')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors relative"
              title="Email History"
            >
              <Mail className="w-5 h-5 text-gray-600" />
            </button>
            <button
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors relative"
              title={`${alertCount} unread alerts`}
              onClick={() => {
                const alertSection = document.getElementById('alerts-section');
                alertSection?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              <Bell className="w-5 h-5 text-gray-600" />
              {alertCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center font-medium">
                  {alertCount > 9 ? '9+' : alertCount}
                </span>
              )}
            </button>
            <button
              onClick={() => router.push('/settings')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Settings"
            >
              <Settings className="w-5 h-5 text-gray-600" />
            </button>
            <button
              onClick={logout}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              title="Sign out"
            >
              <LogOut className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-3xl">
        {/* THE NUMBER — instant wow */}
        <div className="bg-white rounded-2xl shadow-sm p-8 mb-6 text-center">
          <p className="text-gray-500 text-sm mb-1">You&apos;re spending</p>
          <div className="text-5xl font-bold gradient-text mb-1">
            ${summary?.monthly_cost || '0.00'}
          </div>
          <p className="text-gray-500">per month on subscriptions</p>
          <p className="text-xs text-gray-400 mt-2">
            That&apos;s ${summary?.yearly_cost || '0.00'}/year
          </p>
        </div>

        {/* ALERTS — price changes, trial endings, unused */}
        {activeAlerts.length > 0 && (
          <div id="alerts-section" className="space-y-3 mb-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-gray-700 flex items-center gap-1.5">
                <BellRing className="w-4 h-4" />
                Alerts ({activeAlerts.length})
              </h3>
              <button
                onClick={handleDismissAllAlerts}
                className="text-xs text-gray-400 hover:text-gray-600"
              >
                Dismiss all
              </button>
            </div>
            {activeAlerts.map((alert) => (
              <div key={alert.id} className={`rounded-xl border p-4 ${getAlertColor(alert.type)} ${!alert.is_read ? 'ring-1 ring-offset-1 ring-blue-300' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3" onClick={() => handleMarkAlertRead(alert.id)} role="button">
                    {getAlertIcon(alert.type)}
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{alert.title}</p>
                      <p className="text-gray-600 text-sm mt-0.5">{alert.message}</p>
                      <p className="text-gray-400 text-xs mt-1">{formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDismissAlert(alert.id)}
                    className="text-gray-400 hover:text-gray-600 flex-shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* UNUSED SUBSCRIPTION WARNING */}
        {unusedSubs.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <EyeOff className="w-4 h-4 text-amber-600" />
              <p className="font-medium text-amber-800 text-sm">Possibly unused</p>
            </div>
            {unusedSubs.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between text-sm py-1.5">
                <span className="text-amber-800">
                  No emails from <strong>{sub.company}</strong> in 60+ days
                </span>
                <span className="text-amber-600 font-medium">${sub.amount?.toFixed(2)}/{sub.cycle?.charAt(0) || 'mo'}</span>
              </div>
            ))}
          </div>
        )}

        {/* CONFIDENCE CHECKS — "Is this a subscription?" */}
        {pendingSubs.length > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
            <p className="font-medium text-blue-800 text-sm mb-3">
              We found {pendingSubs.length} possible subscription{pendingSubs.length > 1 ? 's' : ''}. Can you confirm?
            </p>
            <div className="space-y-2">
              {pendingSubs.map((sub) => (
                <div key={sub.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-3">
                  <div>
                    <p className="font-medium text-gray-900">{sub.company}</p>
                    <p className="text-xs text-gray-500">
                      {sub.amount ? `$${sub.amount.toFixed(2)}/${sub.cycle || 'month'}` : 'Amount unknown'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleConfirm(sub.id, true)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-sm font-medium hover:bg-green-200 transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Yes
                    </button>
                    <button
                      onClick={() => handleConfirm(sub.id, false)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-sm font-medium hover:bg-red-200 transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      No
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* UPCOMING RENEWALS */}
        {summary?.upcoming_renewals && summary.upcoming_renewals.length > 0 && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="w-4 h-4 text-yellow-600" />
              <p className="font-medium text-yellow-800 text-sm">Renewing soon</p>
            </div>
            {summary.upcoming_renewals.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between text-sm py-1.5">
                <span className="text-yellow-800">
                  <strong>{sub.company}</strong> — {format(new Date(sub.next_billing_date), 'MMM d')}
                </span>
                <span className="text-yellow-600 font-medium">${sub.amount?.toFixed(2)}</span>
              </div>
            ))}
          </div>
        )}

        {/* TRIAL ENDINGS */}
        {summary?.ending_trials && summary.ending_trials.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <p className="font-medium text-red-800 text-sm">Trials ending — cancel to avoid charges</p>
            </div>
            {summary.ending_trials.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between text-sm py-1.5">
                <span className="text-red-800">
                  <strong>{sub.company}</strong> trial ends {sub.trial_ends_at ? format(new Date(sub.trial_ends_at), 'MMM d') : 'soon'}
                </span>
                <span className="text-red-600 font-medium">
                  Will charge ${sub.amount?.toFixed(2)}/{sub.cycle || 'mo'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* INSTALL APP BANNER */}
        {canInstall && (
          <div className="bg-gradient-to-r from-primary-500 to-secondary-600 rounded-xl p-4 mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3 text-white">
              <Download className="w-5 h-5 flex-shrink-0" />
              <div>
                <p className="font-medium text-sm">Install SubTracker</p>
                <p className="text-xs text-primary-100">Get the free Android app for a better experience</p>
              </div>
            </div>
            <button
              onClick={install}
              className="bg-white text-primary-600 px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-opacity-90 transition-colors flex-shrink-0"
            >
              Install
            </button>
          </div>
        )}

        {/* CATEGORY BREAKDOWN */}
        {summary?.by_category && summary.by_category.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm mb-6 overflow-hidden">
            <button
              onClick={() => setShowCategories(!showCategories)}
              className="w-full px-5 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-gray-500" />
                <span className="font-medium text-gray-900 text-sm">Spending by Category</span>
              </div>
              {showCategories ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>
            {showCategories && (
              <div className="px-5 pb-4 space-y-2">
                {summary.by_category.map((cat) => {
                  const total = parseFloat(cat.total);
                  const maxTotal = Math.max(...summary.by_category.map(c => parseFloat(c.total)));
                  const pct = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
                  return (
                    <div key={cat.category} className="flex items-center gap-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${CATEGORY_COLORS[cat.category] || CATEGORY_COLORS.other}`}>
                        {cat.category || 'uncategorized'}
                      </span>
                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary-500 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium text-gray-700 min-w-[60px] text-right">
                        ${total.toFixed(2)}
                      </span>
                      <span className="text-xs text-gray-400">({cat.count})</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* UPCOMING REMINDERS */}
        {upcomingReminders.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm mb-6 overflow-hidden">
            <button
              onClick={() => setShowReminders(!showReminders)}
              className="w-full px-5 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <BellRing className="w-4 h-4 text-primary-500" />
                <span className="font-medium text-gray-900 text-sm">Upcoming Reminders ({upcomingReminders.length})</span>
              </div>
              {showReminders ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
            </button>
            {showReminders && (
              <div className="divide-y">
                {upcomingReminders.map((reminder) => (
                  <div key={reminder.id} className="px-5 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {reminder.company || 'Reminder'}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {reminder.message || reminder.type} — {(() => {
                           try {
                             return format(new Date(reminder.remind_at), 'MMM d, yyyy');
                           } catch (e) {
                             return 'Invalid date';
                           }
                        })()}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleDismissReminder(reminder.id)}
                        className="p-1.5 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600"
                        title="Dismiss"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteReminder(reminder.id)}
                        className="p-1.5 hover:bg-red-50 rounded text-gray-400 hover:text-red-500"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ACTIONS */}
        <div className="flex gap-3 mb-4">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
            Rescan
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>

        {/* STATUS FILTER TABS */}
        <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1">
          {(['all', 'active', 'trial', 'cancelled'] as StatusFilter[]).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`flex-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${
                statusFilter === status
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {status} {statusFilter === status && `(${statusCounts[status]})`}
            </button>
          ))}
        </div>

        {/* SUBSCRIPTION LIST — the core */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {isLoadingData ? (
            <div className="p-12 text-center">
              <div className="spinner mx-auto mb-4"></div>
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : filteredSubs.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-5xl mb-4">📭</div>
              <h3 className="font-medium text-gray-900 mb-2">
                {statusFilter !== 'all' ? `No ${statusFilter} subscriptions` : 'No subscriptions yet'}
              </h3>
              <p className="text-gray-500 mb-6 text-sm">
                {statusFilter !== 'all'
                  ? 'Try a different filter or scan your emails.'
                  : 'Scan your emails or add subscriptions manually.'}
              </p>
              {statusFilter === 'all' && (
                <button onClick={handleSync} className="btn-primary text-sm">
                  Scan My Emails
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y">
              {filteredSubs.map((sub) => (
                <div key={sub.id} className="px-5 py-4 hover:bg-gray-50 transition-colors group">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-medium text-gray-900 truncate">{sub.company}</h3>
                        {sub.status === 'trial' && (
                          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
                            trial
                          </span>
                        )}
                        {sub.status === 'cancelled' && (
                          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700">
                            cancelled
                          </span>
                        )}
                        {sub.category && (
                          <span className={`px-1.5 py-0.5 rounded text-xs font-medium capitalize ${CATEGORY_COLORS[sub.category] || CATEGORY_COLORS.other}`}>
                            {sub.category}
                          </span>
                        )}
                        {sub.previous_amount && sub.previous_amount !== sub.amount && (
                          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-700 flex items-center gap-0.5">
                            <TrendingUp className="w-3 h-3" />
                            was ${sub.previous_amount.toFixed(2)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {sub.next_billing_date ? (
                          <>Next charge {(() => {
                            try {
                              return format(new Date(sub.next_billing_date), 'MMM d, yyyy');
                            } catch (e) {
                              return 'Invalid date';
                            }
                          })()}</>
                        ) : (
                          <>{sub.cycle || 'recurring'}</>
                        )}
                      </p>
                      {sub.notes && (
                        <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                          <StickyNote className="w-3 h-3" />
                          {sub.notes}
                        </p>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="font-semibold text-gray-900">
                          ${sub.amount?.toFixed(2) || '—'}
                        </span>
                        <span className="text-gray-400 text-sm">
                          /{sub.cycle === 'yearly' ? 'yr' : sub.cycle === 'weekly' ? 'wk' : 'mo'}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setReminderSubId(sub.id); setShowAddReminder(true); }}
                          className="p-1.5 hover:bg-blue-50 rounded-lg"
                          title="Set reminder"
                        >
                          <BellRing className="w-3.5 h-3.5 text-blue-400" />
                        </button>
                        <button
                          onClick={() => setEditingSub(sub)}
                          className="p-1.5 hover:bg-gray-100 rounded-lg"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5 text-gray-400" />
                        </button>
                        {sub.status === 'active' && (
                          <button
                            onClick={() => handleCancel(sub.id)}
                            className="p-1.5 hover:bg-orange-50 rounded-lg"
                            title="Mark cancelled"
                          >
                            <XCircle className="w-3.5 h-3.5 text-orange-400" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(sub.id)}
                          className="p-1.5 hover:bg-red-50 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Last sync */}
        {user?.last_sync_at && (
          <p className="text-center text-xs text-gray-400 mt-4">
            Last scanned {formatDistanceToNow(new Date(user.last_sync_at), { addSuffix: true })}
          </p>
        )}
      </main>

      {/* Add/Edit Modal */}
      {(showAddModal || editingSub) && (
        <SubscriptionModal
          subscription={editingSub}
          onClose={() => {
            setShowAddModal(false);
            setEditingSub(null);
          }}
          onSave={async (data) => {
            if (editingSub) {
              await subscriptions.update(editingSub.id, data);
            } else {
              await subscriptions.create(data);
            }
            await loadData();
            setShowAddModal(false);
            setEditingSub(null);
          }}
        />
      )}

      {/* Add Reminder Modal */}
      {showAddReminder && (
        <AddReminderModal
          subscriptionId={reminderSubId}
          subscriptions={subs}
          onClose={() => { setShowAddReminder(false); setReminderSubId(''); }}
          onSave={async (data) => {
            await remindersApi.create(data);
            await loadData();
            setShowAddReminder(false);
            setReminderSubId('');
          }}
        />
      )}
    </div>
  );
}

// ========== SIMPLIFIED Add/Edit Modal ==========
function SubscriptionModal({
  subscription,
  onClose,
  onSave,
}: {
  subscription: Subscription | null;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}) {
  const [formData, setFormData] = useState({
    company: subscription?.company || '',
    amount: subscription?.amount || '',
    cycle: subscription?.cycle || 'monthly',
    next_billing_date: subscription?.next_billing_date?.split('T')[0] || '',
    status: subscription?.status || 'active',
    category: subscription?.category || '',
    notes: subscription?.notes || '',
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave({
        ...formData,
        amount: formData.amount ? parseFloat(String(formData.amount)) : null,
      });
    } catch (error) {
      console.error('Save error:', error);
    }
    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-sm w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b flex justify-between items-center">
          <h2 className="font-semibold">
            {subscription ? 'Edit' : 'Add Subscription'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Company *
            </label>
            <input
              type="text"
              required
              value={formData.company}
              onChange={(e) => setFormData({ ...formData, company: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="Netflix, Spotify..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Amount
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full pl-7 pr-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
                  placeholder="9.99"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Cycle
              </label>
              <select
                value={formData.cycle}
                onChange={(e) => setFormData({ ...formData, cycle: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Next Billing Date
            </label>
            <input
              type="date"
              value={formData.next_billing_date}
              onChange={(e) => setFormData({ ...formData, next_billing_date: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="">None</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="capitalize">{cat.charAt(0).toUpperCase() + cat.slice(1)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              >
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 resize-none"
              placeholder="Cancel before Dec 1st..."
              rows={2}
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="flex-1 btn-primary">
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========== Add Reminder Modal ==========
function AddReminderModal({
  subscriptionId,
  subscriptions: subsList,
  onClose,
  onSave,
}: {
  subscriptionId: string;
  subscriptions: Subscription[];
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}) {
  const [formData, setFormData] = useState({
    subscription_id: subscriptionId,
    type: 'cancellation',
    remind_at: '',
    message: '',
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await onSave(formData);
    } catch (error) {
      console.error('Save reminder error:', error);
    }
    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-sm w-full">
        <div className="px-6 py-4 border-b flex justify-between items-center">
          <h2 className="font-semibold">Set Reminder</h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subscription
            </label>
            <select
              value={formData.subscription_id}
              onChange={(e) => setFormData({ ...formData, subscription_id: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              required
            >
              <option value="">Select...</option>
              {subsList.map((sub) => (
                <option key={sub.id} value={sub.id}>{sub.company}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            >
              <option value="cancellation">Cancellation reminder</option>
              <option value="renewal">Renewal reminder</option>
              <option value="trial_end">Trial ending</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Remind Date *
            </label>
            <input
              type="date"
              required
              value={formData.remind_at}
              onChange={(e) => setFormData({ ...formData, remind_at: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Message (optional)
            </label>
            <input
              type="text"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500"
              placeholder="Remember to cancel Netflix..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={isSaving} className="flex-1 btn-primary">
              {isSaving ? 'Saving...' : 'Set Reminder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
