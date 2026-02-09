'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { subscriptions, emails, reminders, alerts as alertsApi } from '@/lib/api';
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
  Download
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

export default function Dashboard() {
  const { user, isLoading, isAuthenticated, logout } = useAuth();
  const { canInstall, install } = useInstallPrompt();
  const router = useRouter();
  
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pendingSubs, setPendingSubs] = useState<Subscription[]>([]);
  const [unusedSubs, setUnusedSubs] = useState<Subscription[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [isFirstVisit, setIsFirstVisit] = useState(false);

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
      const [subsRes, summaryRes, pendingRes, unusedRes, alertsRes] = await Promise.all([
        subscriptions.getAll({ status: 'active' }),
        subscriptions.getSummary(),
        subscriptions.getPending(),
        subscriptions.getUnused(),
        alertsApi.getAll()
      ]);
      setSubs(subsRes.data.subscriptions);
      setSummary(summaryRes.data);
      setPendingSubs(pendingRes.data.subscriptions);
      setUnusedSubs(unusedRes.data.subscriptions);
      setActiveAlerts(alertsRes.data.alerts);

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
          <div className="space-y-3 mb-6">
            {activeAlerts.map((alert) => (
              <div key={alert.id} className={`rounded-xl border p-4 ${getAlertColor(alert.type)}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {getAlertIcon(alert.type)}
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{alert.title}</p>
                      <p className="text-gray-600 text-sm mt-0.5">{alert.message}</p>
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

        {/* SUBSCRIPTION LIST — the core */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {isLoadingData ? (
            <div className="p-12 text-center">
              <div className="spinner mx-auto mb-4"></div>
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : subs.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-5xl mb-4">📭</div>
              <h3 className="font-medium text-gray-900 mb-2">No subscriptions yet</h3>
              <p className="text-gray-500 mb-6 text-sm">
                Scan your emails or add subscriptions manually.
              </p>
              <button onClick={handleSync} className="btn-primary text-sm">
                Scan My Emails
              </button>
            </div>
          ) : (
            <div className="divide-y">
              {subs.map((sub) => (
                <div key={sub.id} className="px-5 py-4 hover:bg-gray-50 transition-colors group">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-medium text-gray-900 truncate">{sub.company}</h3>
                        {sub.status === 'trial' && (
                          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
                            trial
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
                          <>Next charge {format(new Date(sub.next_billing_date), 'MMM d, yyyy')}</>
                        ) : (
                          <>{sub.cycle || 'recurring'}</>
                        )}
                      </p>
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
                          onClick={() => setEditingSub(sub)}
                          className="p-1.5 hover:bg-gray-100 rounded-lg"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5 text-gray-400" />
                        </button>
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
      <div className="bg-white rounded-xl max-w-sm w-full">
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
