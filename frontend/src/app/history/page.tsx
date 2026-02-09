'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { emails } from '@/lib/api';
import {
  ArrowLeft,
  Mail,
  Search,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Tag,
  DollarSign,
  Calendar,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';

interface EmailRecord {
  id: string;
  gmail_message_id: string;
  from_address: string;
  subject: string;
  received_at: string;
  extracted_data: {
    company?: string;
    amount?: number;
    currency?: string;
    cycle?: string;
    category?: string;
    is_subscription?: boolean;
  } | null;
  processed: boolean;
  created_at: string;
}

export default function HistoryPage() {
  const { isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  const [emailList, setEmailList] = useState<EmailRecord[]>([]);
  const [isLoadingEmails, setIsLoadingEmails] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterType, setFilterType] = useState<'all' | 'subscription' | 'non-subscription'>('all');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isLoading, isAuthenticated, router]);

  useEffect(() => {
    if (isAuthenticated) {
      loadEmails();
    }
  }, [isAuthenticated, page]);

  const loadEmails = useCallback(async () => {
    setIsLoadingEmails(true);
    try {
      const res = await emails.getHistory({ page, limit: 25 });
      setEmailList(res.data.emails || []);
      setTotalPages(res.data.totalPages || 1);
    } catch (error) {
      console.error('Error loading email history:', error);
    }
    setIsLoadingEmails(false);
  }, [page]);

  const filteredEmails = emailList.filter((email) => {
    const matchesSearch =
      !searchQuery ||
      email.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.from_address?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      email.extracted_data?.company?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesFilter =
      filterType === 'all' ||
      (filterType === 'subscription' && email.extracted_data?.is_subscription) ||
      (filterType === 'non-subscription' && !email.extracted_data?.is_subscription);

    return matchesSearch && matchesFilter;
  });

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => router.push('/dashboard')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h1 className="text-lg font-semibold text-gray-900">Email Scan History</h1>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-3xl">
        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by subject, sender, or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 bg-white"
            />
          </div>
          <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
            {(['all', 'subscription', 'non-subscription'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                  filterType === type
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {type === 'all' ? 'All' : type === 'subscription' ? 'Subscriptions' : 'Other'}
              </button>
            ))}
          </div>
        </div>

        {/* Email List */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          {isLoadingEmails ? (
            <div className="p-12 text-center">
              <div className="spinner mx-auto mb-4"></div>
              <p className="text-gray-500">Loading email history...</p>
            </div>
          ) : filteredEmails.length === 0 ? (
            <div className="p-12 text-center">
              <Mail className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="font-medium text-gray-900 mb-2">No emails found</h3>
              <p className="text-gray-500 text-sm">
                {searchQuery
                  ? 'Try a different search term.'
                  : 'Scan your emails from the dashboard first.'}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredEmails.map((email) => (
                <div key={email.id} className="px-5 py-4 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-medium text-gray-900 text-sm truncate">
                          {email.subject || '(No subject)'}
                        </h3>
                        {email.extracted_data?.is_subscription && (
                          <span className="px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700 flex-shrink-0">
                            subscription
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 mt-1 truncate">
                        From: {email.from_address}
                      </p>
                      {email.extracted_data && email.extracted_data.is_subscription && (
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          {email.extracted_data.company && (
                            <span className="flex items-center gap-1 text-xs text-gray-600">
                              <Tag className="w-3 h-3" />
                              {email.extracted_data.company}
                            </span>
                          )}
                          {email.extracted_data.amount && (
                            <span className="flex items-center gap-1 text-xs text-gray-600">
                              <DollarSign className="w-3 h-3" />
                              {email.extracted_data.currency || '$'}{email.extracted_data.amount}/{email.extracted_data.cycle || 'mo'}
                            </span>
                          )}
                          {email.extracted_data.category && (
                            <span className="flex items-center gap-1 text-xs text-gray-600">
                              <Calendar className="w-3 h-3" />
                              {email.extracted_data.category}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs text-gray-400">
                        {email.received_at
                          ? formatDistanceToNow(new Date(email.received_at), { addSuffix: true })
                          : format(new Date(email.created_at), 'MMM d')}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-4 mt-6">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-2 hover:bg-gray-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-2 hover:bg-gray-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
