'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { planner } from '@/lib/api';
import {
  UtensilsCrossed,
  Plane,
  Hotel,
  PartyPopper,
  Sparkles,
  ArrowRight,
  Star,
  StarOff,
  Trash2,
  Clock,
  ArrowLeft,
  Coffee,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Plan {
  id: string;
  type: string;
  title: string;
  input: any;
  result: any;
  is_favorite: boolean;
  status: string;
  created_at: string;
}

const PLAN_TYPES = [
  {
    type: 'dinner',
    label: 'Dinner',
    description: 'Restaurant & dinner recommendations based on your taste',
    icon: UtensilsCrossed,
    color: 'from-orange-500 to-red-500',
    bg: 'bg-orange-50',
    text: 'text-orange-600',
  },
  {
    type: 'lunch',
    label: 'Lunch',
    description: 'Quick & perfect lunch spots for any mood',
    icon: Coffee,
    color: 'from-amber-500 to-yellow-500',
    bg: 'bg-amber-50',
    text: 'text-amber-600',
  },
  {
    type: 'trip',
    label: 'Trip',
    description: 'Full itineraries with activities, food & budget',
    icon: Plane,
    color: 'from-blue-500 to-cyan-500',
    bg: 'bg-blue-50',
    text: 'text-blue-600',
  },
  {
    type: 'hotel',
    label: 'Hotel',
    description: 'Find the perfect stay for your budget & style',
    icon: Hotel,
    color: 'from-purple-500 to-indigo-500',
    bg: 'bg-purple-50',
    text: 'text-purple-600',
  },
  {
    type: 'occasion',
    label: 'Occasion',
    description: 'Plan birthdays, dates, parties & celebrations',
    icon: PartyPopper,
    color: 'from-pink-500 to-rose-500',
    bg: 'bg-pink-50',
    text: 'text-pink-600',
  },
  {
    type: 'custom',
    label: 'Custom',
    description: 'Ask AI to plan anything else you need',
    icon: Sparkles,
    color: 'from-emerald-500 to-teal-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-600',
  },
];

export default function PlannerHub() {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();
  const [recentPlans, setRecentPlans] = useState<Plan[]>([]);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      planner.getPlans({ limit: 6 }).then(res => {
        setRecentPlans(res.data.plans || []);
      }).catch(() => {});
    }
  }, [isAuthenticated]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this plan?')) return;
    try {
      await planner.deletePlan(id);
      setRecentPlans(prev => prev.filter(p => p.id !== id));
    } catch {}
  };

  const handleFavorite = async (id: string) => {
    try {
      await planner.toggleFavorite(id);
      setRecentPlans(prev => prev.map(p => p.id === id ? { ...p, is_favorite: !p.is_favorite } : p));
    } catch {}
  };

  if (isLoading || !isAuthenticated) {
    return <div className="min-h-screen flex items-center justify-center"><div className="spinner"></div></div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={() => router.push('/dashboard')} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <span className="text-2xl font-bold gradient-text">🧠 AI Planner</span>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-4xl">
        {/* Hero */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">What do you want to plan?</h1>
          <p className="text-gray-500">Pick a category and let AI build the perfect plan for you.</p>
        </div>

        {/* Plan Type Cards */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-12">
          {PLAN_TYPES.map((pt) => (
            <button
              key={pt.type}
              onClick={() => router.push(`/planner/${pt.type}`)}
              className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-all text-left group border hover:border-gray-200"
            >
              <div className={`w-12 h-12 rounded-lg ${pt.bg} ${pt.text} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                <pt.icon className="w-6 h-6" />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{pt.label}</h3>
              <p className="text-xs text-gray-500 leading-relaxed">{pt.description}</p>
              <div className="flex items-center gap-1 mt-3 text-xs font-medium text-primary-600 opacity-0 group-hover:opacity-100 transition-opacity">
                Start planning <ArrowRight className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>

        {/* Recent Plans */}
        {recentPlans.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-gray-400" />
              Recent Plans
            </h2>
            <div className="space-y-3">
              {recentPlans.map((plan) => {
                const pt = PLAN_TYPES.find(t => t.type === plan.type) || PLAN_TYPES[5];
                return (
                  <div
                    key={plan.id}
                    className="bg-white rounded-xl px-5 py-4 shadow-sm flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer group"
                    onClick={() => router.push(`/planner/result/${plan.id}`)}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`w-10 h-10 rounded-lg ${pt.bg} ${pt.text} flex items-center justify-center flex-shrink-0`}>
                        <pt.icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">{plan.title}</p>
                        <p className="text-xs text-gray-400">
                          {formatDistanceToNow(new Date(plan.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleFavorite(plan.id); }}
                        className="p-1.5 hover:bg-yellow-50 rounded"
                      >
                        {plan.is_favorite
                          ? <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          : <StarOff className="w-4 h-4 text-gray-300" />}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(plan.id); }}
                        className="p-1.5 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
