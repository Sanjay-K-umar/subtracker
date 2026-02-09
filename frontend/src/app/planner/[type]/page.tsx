'use client';

import { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { planner } from '@/lib/api';
import {
  ArrowLeft,
  Sparkles,
  UtensilsCrossed,
  Plane,
  Hotel,
  PartyPopper,
  Coffee,
  Loader2,
} from 'lucide-react';

const TYPE_CONFIG: Record<string, { label: string; icon: any; color: string; description: string }> = {
  dinner: { label: 'Dinner Planner', icon: UtensilsCrossed, color: 'from-orange-500 to-red-500', description: 'Get personalized restaurant and dinner recommendations' },
  lunch: { label: 'Lunch Planner', icon: Coffee, color: 'from-amber-500 to-yellow-500', description: 'Find the perfect lunch spot for your mood' },
  trip: { label: 'Trip Planner', icon: Plane, color: 'from-blue-500 to-cyan-500', description: 'Get a complete travel itinerary with AI' },
  hotel: { label: 'Hotel Finder', icon: Hotel, color: 'from-purple-500 to-indigo-500', description: 'Find ideal accommodations for your stay' },
  occasion: { label: 'Occasion Planner', icon: PartyPopper, color: 'from-pink-500 to-rose-500', description: 'Plan the perfect event or celebration' },
  custom: { label: 'Custom Planner', icon: Sparkles, color: 'from-emerald-500 to-teal-500', description: 'Ask AI to plan anything you need' },
};

const CUISINE_OPTIONS = ['Any', 'Italian', 'Mexican', 'Japanese', 'Chinese', 'Indian', 'Thai', 'Korean', 'Mediterranean', 'American', 'French', 'Vietnamese', 'Middle Eastern', 'Ethiopian', 'Caribbean'];
const BUDGET_OPTIONS = ['Budget-friendly', 'Moderate', 'Upscale', 'Luxury'];
const VIBE_OPTIONS = ['Casual', 'Romantic', 'Family-friendly', 'Trendy', 'Quiet', 'Lively', 'Outdoor'];
const DIETARY_OPTIONS = ['None', 'Vegetarian', 'Vegan', 'Gluten-free', 'Halal', 'Kosher', 'Keto', 'Dairy-free', 'Nut-free'];
const TRAVEL_STYLE = ['Relaxed', 'Adventurous', 'Cultural', 'Luxury', 'Budget backpacker', 'Family-friendly'];
const ACCOMMODATION_TYPES = ['Hotel', 'Boutique Hotel', 'Resort', 'Airbnb', 'Hostel', 'Villa'];
const OCCASION_TYPES = ['Birthday', 'Anniversary', 'Date night', 'Wedding', 'Baby shower', 'Graduation', 'Holiday party', 'Reunion', 'Corporate event', 'Other'];
const SETTING_OPTIONS = ['Indoor', 'Outdoor', 'Either'];

export default function PlannerTypePage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated } = useAuth();
  const type = params.type as string;
  const config = TYPE_CONFIG[type];

  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  if (!config) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">Unknown planner type</p>
          <button onClick={() => router.push('/planner')} className="btn-primary">Back to Planner</button>
        </div>
      </div>
    );
  }

  const set = (key: string, value: string) => setFormData(prev => ({ ...prev, [key]: value }));

  const handleGenerate = async () => {
    setIsGenerating(true);
    setError('');
    try {
      const res = await planner.generate(type, formData);
      const plan = res.data.plan;
      router.push(`/planner/result/${plan.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Something went wrong. Please try again.');
      setIsGenerating(false);
    }
  };

  if (!isAuthenticated) {
    router.push('/');
    return null;
  }

  // Generate loading screen
  if (isGenerating) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="relative mb-6">
            <div className={`w-20 h-20 rounded-full bg-gradient-to-br ${config.color} mx-auto flex items-center justify-center animate-pulse`}>
              <config.icon className="w-10 h-10 text-white" />
            </div>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">AI is planning...</h2>
          <p className="text-gray-500 mb-4">Creating your personalized {config.label.toLowerCase()}</p>
          <Loader2 className="w-6 h-6 text-primary-500 animate-spin mx-auto" />
          <p className="text-xs text-gray-400 mt-4">This usually takes 5–15 seconds</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={() => router.push('/planner')} className="p-2 hover:bg-gray-100 rounded-lg">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <span className="text-lg font-semibold text-gray-900">{config.label}</span>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-lg">
        {/* Header */}
        <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${config.color} flex items-center justify-center mx-auto mb-4`}>
          <config.icon className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 text-center mb-1">{config.label}</h1>
        <p className="text-gray-500 text-center mb-8 text-sm">{config.description}</p>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-xl shadow-sm p-6 space-y-5">
          {/* DINNER / LUNCH FORM */}
          {(type === 'dinner' || type === 'lunch') && (
            <>
              <Field label="City / Location *" placeholder="e.g. Toronto, New York..." value={formData.location} onChange={(v) => set('location', v)} />
              <SelectField label="Cuisine" options={CUISINE_OPTIONS} value={formData.cuisine} onChange={(v) => set('cuisine', v)} />
              <SelectField label="Budget" options={BUDGET_OPTIONS} value={formData.budget} onChange={(v) => set('budget', v)} />
              <Field label="Number of people" placeholder="2" value={formData.people} onChange={(v) => set('people', v)} type="number" />
              <SelectField label="Dietary restrictions" options={DIETARY_OPTIONS} value={formData.dietary} onChange={(v) => set('dietary', v)} />
              <SelectField label="Vibe / Atmosphere" options={VIBE_OPTIONS} value={formData.vibe} onChange={(v) => set('vibe', v)} />
              <Field label="Occasion (optional)" placeholder="Birthday, date night, business..." value={formData.occasion} onChange={(v) => set('occasion', v)} />
              <TextArea label="Any other preferences?" placeholder="I love spicy food, window seats, live music..." value={formData.notes} onChange={(v) => set('notes', v)} />
            </>
          )}

          {/* TRIP FORM */}
          {type === 'trip' && (
            <>
              <Field label="Destination *" placeholder="e.g. Paris, Bali, Japan..." value={formData.destination} onChange={(v) => set('destination', v)} />
              <Field label="Starting from" placeholder="e.g. Toronto, NYC..." value={formData.origin} onChange={(v) => set('origin', v)} />
              <Field label="Duration" placeholder="e.g. 5 days, 1 week..." value={formData.duration} onChange={(v) => set('duration', v)} />
              <SelectField label="Budget" options={BUDGET_OPTIONS} value={formData.budget} onChange={(v) => set('budget', v)} />
              <Field label="Number of travelers" placeholder="2" value={formData.people} onChange={(v) => set('people', v)} type="number" />
              <SelectField label="Travel style" options={TRAVEL_STYLE} value={formData.style} onChange={(v) => set('style', v)} />
              <SelectField label="Accommodation preference" options={ACCOMMODATION_TYPES} value={formData.accommodation} onChange={(v) => set('accommodation', v)} />
              <Field label="Interests" placeholder="Food, history, beaches, nightlife..." value={formData.interests} onChange={(v) => set('interests', v)} />
              <TextArea label="Additional notes" placeholder="Traveling with kids, accessibility needs, must-see places..." value={formData.notes} onChange={(v) => set('notes', v)} />
            </>
          )}

          {/* HOTEL FORM */}
          {type === 'hotel' && (
            <>
              <Field label="City / Location *" placeholder="e.g. Miami Beach, London..." value={formData.location} onChange={(v) => set('location', v)} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Check-in" value={formData.checkin} onChange={(v) => set('checkin', v)} type="date" />
                <Field label="Check-out" value={formData.checkout} onChange={(v) => set('checkout', v)} type="date" />
              </div>
              <SelectField label="Budget per night" options={BUDGET_OPTIONS} value={formData.budget} onChange={(v) => set('budget', v)} />
              <Field label="Number of guests" placeholder="2" value={formData.people} onChange={(v) => set('people', v)} type="number" />
              <SelectField label="Accommodation type" options={ACCOMMODATION_TYPES} value={formData.type} onChange={(v) => set('type', v)} />
              <Field label="Purpose" placeholder="Vacation, business, honeymoon..." value={formData.purpose} onChange={(v) => set('purpose', v)} />
              <Field label="Must-have amenities" placeholder="Pool, gym, free breakfast..." value={formData.amenities} onChange={(v) => set('amenities', v)} />
              <TextArea label="Additional notes" placeholder="Pet-friendly, near downtown, quiet area..." value={formData.notes} onChange={(v) => set('notes', v)} />
            </>
          )}

          {/* OCCASION FORM */}
          {type === 'occasion' && (
            <>
              <SelectField label="Type of occasion *" options={OCCASION_TYPES} value={formData.occasion_type} onChange={(v) => set('occasion_type', v)} />
              <Field label="City / Location" placeholder="e.g. Mississauga, GTA..." value={formData.location} onChange={(v) => set('location', v)} />
              <Field label="Number of guests" placeholder="10" value={formData.people} onChange={(v) => set('people', v)} type="number" />
              <SelectField label="Budget" options={BUDGET_OPTIONS} value={formData.budget} onChange={(v) => set('budget', v)} />
              <Field label="Date / Time" value={formData.date} onChange={(v) => set('date', v)} type="datetime-local" />
              <Field label="Age group" placeholder="Adults, teens, kids, mixed..." value={formData.age_group} onChange={(v) => set('age_group', v)} />
              <SelectField label="Indoor / Outdoor" options={SETTING_OPTIONS} value={formData.setting} onChange={(v) => set('setting', v)} />
              <TextArea label="Special requirements" placeholder="Wheelchair accessible, vegan food, specific theme..." value={formData.notes} onChange={(v) => set('notes', v)} />
            </>
          )}

          {/* CUSTOM FORM */}
          {type === 'custom' && (
            <>
              <Field label="What do you want to plan?" placeholder="e.g. A surprise proposal, moving to a new city..." value={formData.title} onChange={(v) => set('title', v)} />
              <TextArea label="Describe what you need *" placeholder="Give as much detail as possible — budget, location, preferences, constraints, number of people..." value={formData.prompt} onChange={(v) => set('prompt', v)} rows={6} />
            </>
          )}

          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="w-full btn-primary text-base py-3 flex items-center justify-center gap-2"
          >
            <Sparkles className="w-5 h-5" />
            Generate Plan
          </button>
        </div>
      </main>
    </div>
  );
}

// ===== REUSABLE FORM COMPONENTS =====
function Field({ label, placeholder, value, onChange, type = 'text' }: {
  label: string; placeholder?: string; value?: string; onChange: (v: string) => void; type?: string;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        placeholder={placeholder}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
      />
    </div>
  );
}

function SelectField({ label, options, value, onChange }: {
  label: string; options: string[]; value?: string; onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <select
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
      >
        <option value="">Select...</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

function TextArea({ label, placeholder, value, onChange, rows = 3 }: {
  label: string; placeholder?: string; value?: string; onChange: (v: string) => void; rows?: number;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <textarea
        placeholder={placeholder}
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 resize-none"
      />
    </div>
  );
}
