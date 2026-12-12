import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Filter,
  Trash2,
  RotateCcw,
  ExternalLink,
  Calendar,
  Clock,
  History,
  PlayCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { formatDate, formatDuration, getScoreBadgeColor } from '@/lib/utils';
import type { ApiResponse, InterviewSession } from '@/types';

export const InterviewHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [searchRole, setSearchRole] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [sessionToDelete, setSessionToDelete] = useState<string | null>(null);

  // Fetch interview history
  const { data, isLoading } = useQuery({
    queryKey: ['interview-history', page, filterType, filterStatus, searchRole],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', '8');
      if (searchRole) params.append('role', searchRole);
      if (filterType !== 'all') params.append('interviewType', filterType);
      if (filterStatus !== 'all') params.append('status', filterStatus);

      const res = await api.get<
        ApiResponse<{
          sessions: InterviewSession[];
          pagination: { page: number; limit: number; total: number; totalPages: number };
        }>
      >(`/interviews?${params.toString()}`);
      return res.data.data!;
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/interviews/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interview-history'] });
      queryClient.invalidateQueries({ queryKey: ['analytics-overview'] });
      setSessionToDelete(null);
    },
  });

  const sessions = data?.sessions || [];
  const pagination = data?.pagination;

  const handleRetry = async (sessionId: string) => {
    try {
      const res = await api.post<ApiResponse<{ session: InterviewSession }>>(`/interviews/${sessionId}/retry`);
      if (res.data.success && res.data.data) {
        navigate(`/interview/${res.data.data.session._id}/session`);
      }
    } catch (err) {
      console.error('Failed to retry session:', err);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div>
        <h2 className="font-display text-3xl font-extrabold text-[#1B254B]">
          Interview History
        </h2>
        <p className="mt-1 text-sm text-[#8B98B0]">
          Review past mock interviews, inspect question transcripts, and retry sessions.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4 shadow-xs">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-[#8B98B0]" />
            <Input
              placeholder="Search by role name (e.g. Frontend, Product)..."
              value={searchRole}
              onChange={(e) => {
                setSearchRole(e.target.value);
                setPage(1);
              }}
              className="pl-10 h-11 rounded-xl"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-bold text-[#1B254B] focus:border-[#2662F0] focus:outline-none shadow-2xs"
            >
              <option value="all">All Types</option>
              <option value="technical">Technical</option>
              <option value="coding">Live Coding</option>
              <option value="behavioral">Behavioral</option>
              <option value="hr">HR & Culture</option>
              <option value="mixed">Mixed</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-bold text-[#1B254B] focus:border-[#2662F0] focus:outline-none shadow-2xs"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="in_progress">In Progress</option>
              <option value="created">Created</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Sessions List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-2xl" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={History}
          title="No interview sessions found"
          description={
            searchRole || filterType !== 'all' || filterStatus !== 'all'
              ? 'Try adjusting your search criteria or filters to see past sessions.'
              : 'You have not taken any mock interviews yet. Launch your first one now!'
          }
          actionLabel="Start Mock Interview"
          onAction={() => navigate('/interview/new')}
          actionIcon={PlayCircle}
        />
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const score = session.aggregateScores?.overall || 0;
            const badge = getScoreBadgeColor(score);
            const isCompleted = session.status === 'completed';

            return (
              <Card
                key={session._id}
                className="p-5 transition-all hover:border-[#315EFB]/30 hover:shadow-xs card-hover-glow"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {session.company && session.company !== 'General' && (
                        <Badge variant="default" className="text-[10px] font-bold">
                          {session.company}
                        </Badge>
                      )}
                      <h4 className="font-bold text-[#172033] text-base">{session.role}</h4>
                      <Badge variant="secondary" className="capitalize text-[10px]">
                        {session.interviewType}
                      </Badge>
                      {session.interviewRound && session.interviewRound !== 'general' && (
                        <Badge variant="secondary" className="capitalize text-[10px]">
                          {session.interviewRound.replace(/_/g, ' ')}
                        </Badge>
                      )}
                      <Badge variant="secondary" className="capitalize text-[10px]">
                        {session.difficulty}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#758097]">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(session.completedAt || session.createdAt)}
                      </span>
                      {session.durationSeconds && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(session.durationSeconds)}
                        </span>
                      )}
                      <span>
                        Status:{' '}
                        <strong className="capitalize text-[#4B5565]">
                          {session.status.replace('_', ' ')}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:self-center">
                    {isCompleted && score > 0 ? (
                      <div className="text-right mr-2">
                        <span className="font-display text-xl font-extrabold text-[#172033]">
                          {score}%
                        </span>
                        <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.bg} ${badge.border}`}>
                          {badge.label}
                        </div>
                      </div>
                    ) : null}

                    <div className="flex items-center gap-2">
                      {isCompleted ? (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => navigate(`/interview/${session._id}/results`)}
                          className="gap-1.5 text-xs font-semibold"
                        >
                          <span>Review</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => navigate(`/interview/${session._id}/session`)}
                          className="gap-1.5 text-xs font-semibold"
                        >
                          <span>Resume</span>
                          <PlayCircle className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      <button
                        onClick={() => handleRetry(session._id)}
                        className="p-2 text-[#758097] hover:text-[#315EFB] hover:bg-[#EEF2FE] rounded-lg transition-colors"
                        title="Retry same interview configuration"
                      >
                        <RotateCcw className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => setSessionToDelete(session._id)}
                        className="p-2 text-[#758097] hover:text-[#E53E3E] hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete session"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination controls */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[#E7EAF1] pt-4">
          <span className="text-xs text-[#758097]">
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total sessions)
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="gap-1 text-xs"
            >
              <ChevronLeft className="h-4 w-4" />
              <span>Previous</span>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="gap-1 text-xs"
            >
              <span>Next</span>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmDialog
        isOpen={Boolean(sessionToDelete)}
        onClose={() => setSessionToDelete(null)}
        onConfirm={() => sessionToDelete && deleteMutation.mutate(sessionToDelete)}
        title="Delete Interview Session?"
        description="Are you sure you want to permanently delete this interview session, all its questions, and evaluated answers? This action cannot be undone."
        confirmLabel="Delete Session"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
};

export default InterviewHistoryPage;
