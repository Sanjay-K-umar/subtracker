'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { planner } from '@/lib/api';
import {
  ArrowLeft,
  Star,
  StarOff,
  Share2,
  Printer,
  UtensilsCrossed,
  Plane,
  Hotel,
  PartyPopper,
  Sparkles,
  Coffee,
  DollarSign,
  MapPin,
  Clock,
  Users,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';
import { format } from 'date-fns';

interface Plan {
  id: string;
  type: string;
  title: string;
  input: any;
  result: any;
  is_favorite: boolean;
  created_at: string;
}

const TYPE_ICONS: Record<string, any> = {
  dinner: UtensilsCrossed,
  lunch: Coffee,
  trip: Plane,
  hotel: Hotel,
  occasion: PartyPopper,
  custom: Sparkles,
};

const TYPE_COLORS: Record<string, string> = {
  dinner: 'from-orange-500 to-red-500',
  lunch: 'from-amber-500 to-yellow-500',
  trip: 'from-blue-500 to-cyan-500',
  hotel: 'from-purple-500 to-indigo-500',
  occasion: 'from-pink-500 to-rose-500',
  custom: 'from-emerald-500 to-teal-500',
};

export default function PlanResultPage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const planId = params.id as string;

  const [plan, setPlan] = useState<Plan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated && planId) {
      loadPlan();
    }
  }, [isAuthenticated, planId]);

  const loadPlan = async () => {
    setIsLoading(true);
    try {
      const res = await planner.getPlan(planId);
      setPlan(res.data.plan);
    } catch {
      setError('Plan not found');
    }
    setIsLoading(false);
  };

  const toggleFavorite = async () => {
    if (!plan) return;
    try {
      await planner.toggleFavorite(plan.id);
      setPlan(prev => prev ? { ...prev, is_favorite: !prev.is_favorite } : null);
    } catch {}
  };

  const handlePrint = () => window.print();

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: plan?.title || 'My Plan',
        text: `Check out my ${plan?.type} plan from SubTracker!`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !plan) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">{error || 'Plan not found'}</p>
          <button onClick={() => router.push('/planner')} className="btn-primary">Back to Planner</button>
        </div>
      </div>
    );
  }

  const Icon = TYPE_ICONS[plan.type] || Sparkles;
  const color = TYPE_COLORS[plan.type] || 'from-gray-500 to-gray-600';
  const result = typeof plan.result === 'string' ? JSON.parse(plan.result) : plan.result;

  return (
    <div className="min-h-screen bg-gray-50 print:bg-white">
      <header className="bg-white shadow-sm sticky top-0 z-10 print:hidden">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => router.push('/planner')} className="p-2 hover:bg-gray-100 rounded-lg">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <span className="font-semibold text-gray-900 truncate">{plan.title}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleFavorite} className="p-2 hover:bg-gray-100 rounded-lg" title="Favorite">
              {plan.is_favorite
                ? <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                : <StarOff className="w-5 h-5 text-gray-400" />}
            </button>
            <button onClick={handleShare} className="p-2 hover:bg-gray-100 rounded-lg" title="Share">
              <Share2 className="w-5 h-5 text-gray-400" />
            </button>
            <button onClick={handlePrint} className="p-2 hover:bg-gray-100 rounded-lg" title="Print">
              <Printer className="w-5 h-5 text-gray-400" />
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-3xl">
        {/* Plan Header */}
        <div className={`bg-gradient-to-br ${color} rounded-2xl p-8 text-white text-center mb-8`}>
          <Icon className="w-12 h-12 mx-auto mb-3 opacity-90" />
          <h1 className="text-2xl font-bold mb-1">{plan.title}</h1>
          <p className="text-sm opacity-80">
            Generated {format(new Date(plan.created_at), 'MMM d, yyyy')}
          </p>
        </div>

        {/* Dynamic Result Rendering */}
        {plan.type === 'dinner' || plan.type === 'lunch' ? (
          <DinnerResult result={result} />
        ) : plan.type === 'trip' ? (
          <TripResult result={result} />
        ) : plan.type === 'hotel' ? (
          <HotelResult result={result} />
        ) : plan.type === 'occasion' ? (
          <OccasionResult result={result} />
        ) : (
          <GenericResult result={result} />
        )}

        {/* Back to planner */}
        <div className="text-center mt-8 print:hidden">
          <button
            onClick={() => router.push(`/planner/${plan.type}`)}
            className="btn-secondary inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Generate Another
          </button>
        </div>
      </main>
    </div>
  );
}

// ===== DINNER / LUNCH RESULT =====
function DinnerResult({ result }: { result: any }) {
  const recommendations = result.recommendations || result.options || result.restaurants || [];
  return (
    <div className="space-y-6">
      {/* Quick Pick */}
      {result.quick_pick && (
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 border border-orange-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Sparkles className="w-5 h-5 text-orange-500" />
            <span className="font-semibold text-orange-800">Top Pick</span>
          </div>
          <p className="text-gray-800 font-medium">{typeof result.quick_pick === 'string' ? result.quick_pick : result.quick_pick.name || JSON.stringify(result.quick_pick)}</p>
          {result.quick_pick.why && <p className="text-sm text-gray-600 mt-1">{result.quick_pick.why}</p>}
        </div>
      )}

      {result.budget_estimate && (
        <div className="flex items-center gap-2 text-sm text-gray-600 bg-white rounded-lg px-4 py-3 shadow-sm">
          <DollarSign className="w-4 h-4 text-green-500" />
          <span>Estimated total: <strong>{typeof result.budget_estimate === 'string' ? result.budget_estimate : `$${result.budget_estimate}`}</strong></span>
        </div>
      )}

      {/* Recommendations */}
      {recommendations.map((rec: any, i: number) => (
        <div key={i} className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="font-semibold text-gray-900 text-lg">{rec.name}</h3>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                {rec.cuisine && <span>{rec.cuisine}</span>}
                {rec.price_range && <span className="text-green-600 font-medium">{rec.price_range}</span>}
                {rec.vibe && <span>{rec.vibe}</span>}
                {rec.speed && <span>{rec.speed}</span>}
              </div>
            </div>
          </div>
          {rec.why && <p className="text-gray-600 text-sm mt-2">{rec.why}</p>}
          {(rec.dishes_to_try || rec.must_try) && (
            <div className="mt-3">
              <p className="text-xs font-medium text-gray-500 uppercase mb-1">Must try</p>
              <div className="flex flex-wrap gap-2">
                {(rec.dishes_to_try || rec.must_try || []).map((dish: string, j: number) => (
                  <span key={j} className="px-2 py-1 bg-orange-50 text-orange-700 rounded-md text-xs font-medium">{dish}</span>
                ))}
              </div>
            </div>
          )}
          {rec.tip && (
            <div className="mt-3 flex items-start gap-2 text-xs text-gray-500">
              <Lightbulb className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <span>{rec.tip}</span>
            </div>
          )}
          {rec.best_for && (
            <p className="text-xs text-gray-400 mt-2">Best for: {rec.best_for}</p>
          )}
        </div>
      ))}
    </div>
  );
}

// ===== TRIP RESULT =====
function TripResult({ result }: { result: any }) {
  const [expandedDay, setExpandedDay] = useState<number | null>(0);
  const itinerary = result.itinerary || [];

  return (
    <div className="space-y-6">
      {result.destination_overview && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">
          <p className="text-blue-900">{result.destination_overview}</p>
        </div>
      )}

      {result.best_time_to_visit && (
        <div className="flex items-center gap-2 text-sm bg-white rounded-lg px-4 py-3 shadow-sm">
          <Clock className="w-4 h-4 text-blue-500" />
          <span className="text-gray-700">Best time to visit: <strong>{result.best_time_to_visit}</strong></span>
        </div>
      )}

      {/* Itinerary */}
      {itinerary.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 text-lg">Itinerary</h2>
          <div className="space-y-3">
            {itinerary.map((day: any, i: number) => (
              <div key={i} className="bg-white rounded-xl shadow-sm overflow-hidden">
                <button
                  className="w-full px-5 py-4 flex items-center justify-between hover:bg-gray-50"
                  onClick={() => setExpandedDay(expandedDay === i ? null : i)}
                >
                  <span className="font-medium text-gray-900">
                    Day {day.day || i + 1}
                    {day.estimated_cost && <span className="text-sm text-gray-400 ml-2">(~${day.estimated_cost})</span>}
                  </span>
                  {expandedDay === i ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
                </button>
                {expandedDay === i && (
                  <div className="px-5 pb-4 space-y-3 border-t">
                    {day.morning && <TimeBlock label="Morning" text={day.morning} />}
                    {day.afternoon && <TimeBlock label="Afternoon" text={day.afternoon} />}
                    {day.evening && <TimeBlock label="Evening" text={day.evening} />}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Accommodations */}
      {result.accommodations && result.accommodations.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 text-lg">Where to Stay</h2>
          <div className="space-y-3">
            {result.accommodations.map((acc: any, i: number) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-4">
                <h3 className="font-medium text-gray-900">{acc.name}</h3>
                <div className="flex gap-3 mt-1 text-sm text-gray-500">
                  {acc.type && <span>{acc.type}</span>}
                  {acc.price_per_night && <span className="text-green-600">${acc.price_per_night}/night</span>}
                </div>
                {acc.why && <p className="text-sm text-gray-600 mt-2">{acc.why}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Restaurants */}
      {result.restaurants && result.restaurants.length > 0 && (
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 text-lg">Must-Try Restaurants</h2>
          <div className="grid gap-3">
            {result.restaurants.map((r: any, i: number) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex justify-between">
                  <h3 className="font-medium text-gray-900">{r.name}</h3>
                  {r.price_range && <span className="text-green-600 text-sm font-medium">{r.price_range}</span>}
                </div>
                {r.cuisine && <p className="text-sm text-gray-500">{r.cuisine}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Budget Breakdown */}
      {result.budget_breakdown && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Budget Breakdown</h2>
          <div className="space-y-2">
            {Object.entries(result.budget_breakdown).map(([key, val]) => (
              <div key={key} className="flex justify-between text-sm">
                <span className="text-gray-600 capitalize">{key.replace(/_/g, ' ')}</span>
                <span className={`font-medium ${key.includes('total') ? 'text-gray-900 text-base' : 'text-gray-700'}`}>
                  {typeof val === 'number' ? `$${val}` : String(val)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Packing Tips */}
      {result.packing_tips && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-2">Packing Tips</h2>
          <ul className="space-y-1">
            {result.packing_tips.map((tip: string, i: number) => (
              <li key={i} className="text-sm text-gray-600 flex items-start gap-2">
                <span className="text-primary-500 mt-1">•</span> {tip}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Insider Tips */}
      {result.insider_tips && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-5 h-5 text-yellow-600" />
            <span className="font-semibold text-yellow-800">Insider Tips</span>
          </div>
          <ul className="space-y-2">
            {result.insider_tips.map((tip: string, i: number) => (
              <li key={i} className="text-sm text-yellow-900">{tip}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function TimeBlock({ label, text }: { label: string; text: string }) {
  return (
    <div className="pt-3">
      <span className="text-xs font-medium text-primary-600 uppercase">{label}</span>
      <p className="text-sm text-gray-700 mt-0.5">{text}</p>
    </div>
  );
}

// ===== HOTEL RESULT =====
function HotelResult({ result }: { result: any }) {
  const hotels = result.recommendations || result.hotels || [];
  return (
    <div className="space-y-6">
      {result.top_pick && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Star className="w-5 h-5 text-purple-500" />
            <span className="font-semibold text-purple-800">Top Pick</span>
          </div>
          <p className="text-gray-800 font-medium">{typeof result.top_pick === 'string' ? result.top_pick : result.top_pick.name}</p>
          {result.top_pick.why && <p className="text-sm text-gray-600 mt-1">{result.top_pick.why}</p>}
        </div>
      )}

      {hotels.map((hotel: any, i: number) => (
        <div key={i} className="bg-white rounded-xl shadow-sm p-5">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="font-semibold text-gray-900 text-lg">{hotel.name}</h3>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                {hotel.type && <span>{hotel.type}</span>}
                {hotel.rating && <span className="text-yellow-600">{'★'.repeat(Math.round(hotel.rating))}</span>}
                {hotel.price_per_night && <span className="text-green-600 font-medium">${hotel.price_per_night}/night</span>}
              </div>
            </div>
          </div>
          {hotel.location_description && <p className="text-sm text-gray-500 mt-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{hotel.location_description}</p>}
          {hotel.why && <p className="text-gray-600 text-sm mt-2">{hotel.why}</p>}
          {hotel.amenities && (
            <div className="flex flex-wrap gap-2 mt-3">
              {(Array.isArray(hotel.amenities) ? hotel.amenities : [hotel.amenities]).map((a: string, j: number) => (
                <span key={j} className="px-2 py-1 bg-purple-50 text-purple-700 rounded-md text-xs">{a}</span>
              ))}
            </div>
          )}
          {hotel.best_for && <p className="text-xs text-gray-400 mt-2">Best for: {hotel.best_for}</p>}
          {hotel.booking_tip && (
            <div className="mt-3 flex items-start gap-2 text-xs text-gray-500">
              <Lightbulb className="w-3.5 h-3.5 text-yellow-500 flex-shrink-0 mt-0.5" />
              <span>{hotel.booking_tip}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ===== OCCASION RESULT =====
function OccasionResult({ result }: { result: any }) {
  return (
    <div className="space-y-6">
      {/* Themes */}
      {result.theme_suggestions && (
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 text-lg">Theme Ideas</h2>
          <div className="grid gap-3">
            {result.theme_suggestions.map((theme: any, i: number) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-4">
                <h3 className="font-medium text-gray-900">{theme.name}</h3>
                <p className="text-sm text-gray-600 mt-1">{theme.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Venues */}
      {result.venue_ideas && (
        <div>
          <h2 className="font-semibold text-gray-900 mb-3 text-lg">Venue Ideas</h2>
          <div className="grid gap-3">
            {result.venue_ideas.map((v: any, i: number) => (
              <div key={i} className="bg-white rounded-xl shadow-sm p-4">
                <h3 className="font-medium text-gray-900">{v.name}</h3>
                <div className="flex gap-3 text-sm text-gray-500 mt-1">
                  {v.type && <span>{v.type}</span>}
                  {v.capacity && <span><Users className="w-3 h-3 inline" /> {v.capacity}</span>}
                  {v.price_range && <span className="text-green-600">{v.price_range}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Food & Drinks */}
      {result.food_and_drinks && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Menu Suggestions</h2>
          {Object.entries(result.food_and_drinks).map(([category, items]) => (
            <div key={category} className="mb-3">
              <h3 className="text-sm font-medium text-gray-700 capitalize mb-1">{category.replace(/_/g, ' ')}</h3>
              <div className="flex flex-wrap gap-2">
                {(Array.isArray(items) ? items : [items]).map((item: any, j: number) => (
                  <span key={j} className="px-2 py-1 bg-pink-50 text-pink-700 rounded-md text-xs">{typeof item === 'string' ? item : item.name || JSON.stringify(item)}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Activities */}
      {result.activities && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-2">Activities & Entertainment</h2>
          <ul className="space-y-2">
            {result.activities.map((act: any, i: number) => (
              <li key={i} className="text-sm text-gray-700 flex items-start gap-2">
                <span className="text-pink-500">•</span>
                {typeof act === 'string' ? act : act.name || JSON.stringify(act)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Timeline */}
      {result.timeline && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-2">Suggested Timeline</h2>
          {Array.isArray(result.timeline) ? (
            <div className="space-y-2">
              {result.timeline.map((item: any, i: number) => (
                <div key={i} className="flex gap-3 text-sm">
                  <span className="text-gray-500 font-medium min-w-[60px]">{item.time || item.slot || ''}</span>
                  <span className="text-gray-700">{item.activity || item.description || (typeof item === 'string' ? item : JSON.stringify(item))}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-700">{typeof result.timeline === 'string' ? result.timeline : JSON.stringify(result.timeline)}</p>
          )}
        </div>
      )}

      {/* Budget */}
      {result.budget_breakdown && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Budget Breakdown</h2>
          <div className="space-y-2">
            {Object.entries(result.budget_breakdown).map(([key, val]) => (
              <div key={key} className="flex justify-between text-sm">
                <span className="text-gray-600 capitalize">{key.replace(/_/g, ' ')}</span>
                <span className={`font-medium ${key.includes('total') ? 'text-gray-900 text-base' : 'text-gray-700'}`}>
                  {typeof val === 'number' ? `$${val}` : String(val)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pro Tips */}
      {result.pro_tips && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-5 h-5 text-yellow-600" />
            <span className="font-semibold text-yellow-800">Pro Tips</span>
          </div>
          <ul className="space-y-2">
            {result.pro_tips.map((tip: string, i: number) => (
              <li key={i} className="text-sm text-yellow-900">{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Decorations */}
      {result.decoration_ideas && (
        <div className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold text-gray-900 mb-2">Decoration Ideas</h2>
          <div className="flex flex-wrap gap-2">
            {result.decoration_ideas.map((dec: any, i: number) => (
              <span key={i} className="px-3 py-1.5 bg-pink-50 text-pink-700 rounded-lg text-sm">
                {typeof dec === 'string' ? dec : dec.name || JSON.stringify(dec)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ===== GENERIC / CUSTOM RESULT =====
function GenericResult({ result }: { result: any }) {
  if (result.raw) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <pre className="text-sm text-gray-700 whitespace-pre-wrap">{result.raw}</pre>
      </div>
    );
  }

  const recommendations = result.recommendations || [];
  return (
    <div className="space-y-6">
      {result.summary && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
          <p className="text-emerald-900">{result.summary}</p>
        </div>
      )}

      {result.top_pick && (
        <div className="bg-white rounded-xl shadow-sm p-5 border-l-4 border-emerald-500">
          <p className="text-xs font-medium text-emerald-600 uppercase mb-1">Top Pick</p>
          <p className="font-medium text-gray-900">{typeof result.top_pick === 'string' ? result.top_pick : result.top_pick.name}</p>
          {result.top_pick.description && <p className="text-sm text-gray-600 mt-1">{result.top_pick.description}</p>}
        </div>
      )}

      {recommendations.map((rec: any, i: number) => (
        <div key={i} className="bg-white rounded-xl shadow-sm p-5">
          <h3 className="font-semibold text-gray-900">{rec.name}</h3>
          {rec.description && <p className="text-sm text-gray-600 mt-1">{rec.description}</p>}
          {rec.why && <p className="text-sm text-gray-500 mt-1 italic">{rec.why}</p>}
          {rec.price_range && <p className="text-sm text-green-600 mt-1">{rec.price_range}</p>}
        </div>
      ))}

      {result.tips && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5">
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb className="w-5 h-5 text-yellow-600" />
            <span className="font-semibold text-yellow-800">Tips</span>
          </div>
          <ul className="space-y-2">
            {result.tips.map((tip: string, i: number) => (
              <li key={i} className="text-sm text-yellow-900">{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {result.budget_estimate && (
        <div className="flex items-center gap-2 text-sm bg-white rounded-lg px-4 py-3 shadow-sm">
          <DollarSign className="w-4 h-4 text-green-500" />
          <span>Budget estimate: <strong>{typeof result.budget_estimate === 'string' ? result.budget_estimate : `$${result.budget_estimate}`}</strong></span>
        </div>
      )}

      {/* Fallback: render any other keys as sections */}
      {Object.entries(result)
        .filter(([key]) => !['summary', 'top_pick', 'recommendations', 'tips', 'budget_estimate', 'raw'].includes(key))
        .map(([key, val]) => (
          <div key={key} className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold text-gray-900 mb-2 capitalize">{key.replace(/_/g, ' ')}</h2>
            {Array.isArray(val) ? (
              <ul className="space-y-1">
                {(val as any[]).map((item, i) => (
                  <li key={i} className="text-sm text-gray-700">
                    {typeof item === 'string' ? item : JSON.stringify(item, null, 2)}
                  </li>
                ))}
              </ul>
            ) : typeof val === 'object' ? (
              <pre className="text-sm text-gray-700 whitespace-pre-wrap">{JSON.stringify(val, null, 2)}</pre>
            ) : (
              <p className="text-sm text-gray-700">{String(val)}</p>
            )}
          </div>
        ))}
    </div>
  );
}
