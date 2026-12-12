import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  TrendingUp,
  Award,
  CheckCircle2,
  Brain,
  BarChart3,
  Calendar,
  Layers,
  Sparkles,
  Building2,
  Code2,
  Clock,
  Target,
} from 'lucide-react';
import api from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { formatDate, formatDuration } from '@/lib/utils';
import type {
  ApiResponse,
  TrendDataPoint,
  CompetencyDataPoint,
  RolePerformanceDataPoint,
  DetailedAnalytics,
} from '@/types';

export const AnalyticsPage: React.FC = () => {
  // 1. Trends
  const { data: trends, isLoading: loadingTrends } = useQuery({
    queryKey: ['analytics-trends'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<TrendDataPoint[]>>('/analytics/trends');
      return res.data.data || [];
    },
  });

  // 2. Competencies
  const { data: competencies, isLoading: loadingCompetencies } = useQuery({
    queryKey: ['analytics-competencies'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<CompetencyDataPoint[]>>('/analytics/competencies');
      return res.data.data || [];
    },
  });

  // 3. Roles
  const { data: roles, isLoading: loadingRoles } = useQuery({
    queryKey: ['analytics-roles'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<RolePerformanceDataPoint[]>>('/analytics/roles');
      return res.data.data || [];
    },
  });

  // 4. Detailed Company, Coding & Topic Analytics
  const { data: detailed } = useQuery({
    queryKey: ['analytics-detailed'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<DetailedAnalytics>>('/analytics/detailed');
      return res.data.data;
    },
  });

  const formattedTrends = (trends || []).map((t) => ({
    ...t,
    formattedDate: formatDate(t.date),
  }));

  const formattedCompetencies = (competencies || []).map((c) => ({
    ...c,
    name: c.criterion
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase()),
  }));

  const hasData = (trends && trends.length > 0) || (competencies && competencies.length > 0);

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EDF3FF] px-3.5 py-1 text-xs font-bold text-[#2662F0] mb-2 border border-[#D1E2FF]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Real Database Analytics</span>
        </div>
        <h2 className="font-display text-3xl font-extrabold text-[#1B254B]">
          Performance Analytics
        </h2>
        <p className="mt-1 text-sm text-[#8B98B0]">
          Analyze your historical score trends, competency benchmarks, and role proficiencies.
        </p>
      </div>

      {!hasData && !loadingTrends ? (
        <EmptyState
          icon={BarChart3}
          title="Not enough analytics data yet"
          description="Complete one or more AI mock interviews to generate rubric trend charts, skill breakdowns, and performance analytics."
          actionLabel="Start First Mock Interview"
          onAction={() => (window.location.href = '/interview/new')}
        />
      ) : (
        <>
          {/* Coding, Theory & Accuracy KPI Row */}
          {detailed && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card className="p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#758097]">
                  <span>Coding Accuracy</span>
                  <Code2 className="h-4 w-4 text-[#2662F0]" />
                </div>
                <div className="mt-2 font-display text-2xl font-extrabold text-[#1B254B]">
                  {detailed.codingAccuracy !== null ? `${detailed.codingAccuracy}%` : '—'}
                </div>
                <div className="mt-1 text-[11px] text-[#8B98B0]">
                  {detailed.totalTestsRun > 0
                    ? `${detailed.totalTestsPassed}/${detailed.totalTestsRun} test cases passed`
                    : 'No coding submissions yet'}
                </div>
              </Card>

              <Card className="p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#758097]">
                  <span>Avg Solving Time</span>
                  <Clock className="h-4 w-4 text-[#15966A]" />
                </div>
                <div className="mt-2 font-display text-2xl font-extrabold text-[#1B254B]">
                  {detailed.averageSolvingTimeSeconds
                    ? formatDuration(detailed.averageSolvingTimeSeconds)
                    : '—'}
                </div>
                <div className="mt-1 text-[11px] text-[#8B98B0]">Per question average</div>
              </Card>

              <Card className="p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#758097]">
                  <span>Theory Avg Score</span>
                  <Brain className="h-4 w-4 text-[#2662F0]" />
                </div>
                <div className="mt-2 font-display text-2xl font-extrabold text-[#1B254B]">
                  {detailed.theoryVsCoding.theoryCount > 0
                    ? `${detailed.theoryVsCoding.theoryAverage}%`
                    : '—'}
                </div>
                <div className="mt-1 text-[11px] text-[#8B98B0]">
                  {detailed.theoryVsCoding.theoryCount} theory answers
                </div>
              </Card>

              <Card className="p-5 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#758097]">
                  <span>Coding Avg Score</span>
                  <Target className="h-4 w-4 text-[#E8A23B]" />
                </div>
                <div className="mt-2 font-display text-2xl font-extrabold text-[#1B254B]">
                  {detailed.theoryVsCoding.codingCount > 0
                    ? `${detailed.theoryVsCoding.codingAverage}%`
                    : '—'}
                </div>
                <div className="mt-1 text-[11px] text-[#8B98B0]">
                  {detailed.theoryVsCoding.codingCount} coding reviews
                </div>
              </Card>
            </div>
          )}

          {/* Charts Row: Trend Line & Competency Bars */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Score Trend Over Time */}
            <Card className="p-6 sm:p-7 shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)]">
              <CardHeader className="p-0 pb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg font-bold text-[#1B254B]">
                      Score Trend Over Time
                    </CardTitle>
                    <CardDescription className="text-xs text-[#8B98B0]">
                      Historical overall scores from completed sessions
                    </CardDescription>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDF3FF] text-[#2662F0]">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {loadingTrends ? (
                  <Skeleton className="h-64 w-full rounded-xl" />
                ) : formattedTrends.length === 0 ? (
                  <div className="flex h-64 items-center justify-center text-xs text-[#758097]">
                    No completed sessions to graph yet.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={formattedTrends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F8" />
                        <XAxis dataKey="formattedDate" tick={{ fontSize: 11, fill: '#758097' }} />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#758097' }} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="rounded-xl border border-[#E7EAF1] bg-white p-3 shadow-lg text-xs">
                                  <p className="font-bold text-[#172033]">{data.role}</p>
                                  <p className="text-[#758097]">{data.formattedDate}</p>
                                  <p className="mt-1 font-extrabold text-[#315EFB]">Score: {data.score}%</p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#315EFB"
                          strokeWidth={3}
                          dot={{ r: 4, fill: '#315EFB' }}
                          activeDot={{ r: 6 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Competency Breakdown Bar Chart */}
            <Card className="p-6 shadow-xs">
              <CardHeader className="p-0 pb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-base font-bold text-[#172033]">
                      Competency Breakdown
                    </CardTitle>
                    <CardDescription className="text-xs text-[#758097]">
                      Average scores across individual rubric criteria
                    </CardDescription>
                  </div>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7F2] text-[#15966A]">
                    <Award className="h-4 w-4" />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {loadingCompetencies ? (
                  <Skeleton className="h-64 w-full rounded-xl" />
                ) : formattedCompetencies.length === 0 ? (
                  <div className="flex h-64 items-center justify-center text-xs text-[#758097]">
                    Complete evaluated answers to view criteria averages.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={formattedCompetencies} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F8" />
                        <XAxis
                          dataKey="name"
                          tick={{ fontSize: 10, fill: '#758097' }}
                          interval={0}
                          angle={-15}
                          textAnchor="end"
                        />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#758097' }} />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (active && payload && payload.length) {
                              const data = payload[0].payload;
                              return (
                                <div className="rounded-xl border border-[#E7EAF1] bg-white p-3 shadow-lg text-xs">
                                  <p className="font-bold text-[#172033]">{data.name}</p>
                                  <p className="text-[#758097]">{data.count} answers evaluated</p>
                                  <p className="mt-1 font-extrabold text-[#15966A]">Average: {data.average}%</p>
                                </div>
                              );
                            }
                            return null;
                          }}
                        />
                        <Bar dataKey="average" fill="#15966A" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Role-wise Performance Table */}
          <Card className="p-6 shadow-xs">
            <CardHeader className="p-0 pb-6">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-bold text-[#172033]">
                    Role-Wise Performance
                  </CardTitle>
                  <CardDescription className="text-xs text-[#758097]">
                    How you score across different job roles
                  </CardDescription>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF6EB] text-[#E8A23B]">
                  <Layers className="h-4 w-4" />
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {loadingRoles ? (
                <Skeleton className="h-32 w-full rounded-xl" />
              ) : !roles || roles.length === 0 ? (
                <div className="text-center py-8 text-xs text-[#758097]">
                  No role-wise data available yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E7EAF1] text-[#758097]">
                        <th className="pb-3 font-semibold">Target Role</th>
                        <th className="pb-3 font-semibold">Mock Sessions</th>
                        <th className="pb-3 font-semibold text-right">Average Rubric Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E7EAF1]">
                      {roles.map((r, i) => (
                        <tr key={i} className="hover:bg-[#F7F8FC]/60 transition-colors">
                          <td className="py-3 font-bold text-[#172033]">{r.role}</td>
                          <td className="py-3 text-[#4B5565]">{r.interviewCount} sessions</td>
                          <td className="py-3 text-right">
                            <span className="font-display font-bold text-[#315EFB] text-sm">
                              {r.averageScore}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Company-Wise Progress & Topic Performance Grid */}
          {detailed && (detailed.companyProgress.length > 0 || detailed.topicPerformance.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Company-wise Progress */}
              <Card className="p-6 shadow-xs">
                <CardHeader className="p-0 pb-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-bold text-[#172033]">
                        Company-Wise Preparation Progress
                      </CardTitle>
                      <CardDescription className="text-xs text-[#758097]">
                        Scores and session counts grouped by target company
                      </CardDescription>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EDF3FF] text-[#2662F0]">
                      <Building2 className="h-4 w-4" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0 space-y-3">
                  {detailed.companyProgress.map((cp, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-[#E7EAF1] bg-[#F8FAFC] px-4 py-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#172033]">{cp.company}</div>
                        <div className="text-[#758097]">{cp.interviewCount} completed interviews</div>
                      </div>
                      <div className="font-display text-base font-extrabold text-[#2662F0]">
                        {cp.averageScore}%
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Strongest & Weakest Topics */}
              <Card className="p-6 shadow-xs">
                <CardHeader className="p-0 pb-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-bold text-[#172033]">
                        Topic-Wise Strengths & Weaknesses
                      </CardTitle>
                      <CardDescription className="text-xs text-[#758097]">
                        Performance breakdown by technical & behavioral topic
                      </CardDescription>
                    </div>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7F2] text-[#15966A]">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                      <div className="text-[11px] font-bold uppercase text-emerald-800 mb-2">
                        Strongest Topics
                      </div>
                      {detailed.strongestTopics.map((t, i) => (
                        <div key={i} className="flex justify-between text-xs py-1">
                          <span className="font-semibold text-emerald-950 truncate pr-2">{t.topic}</span>
                          <strong className="text-emerald-700">{t.averageScore}%</strong>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5">
                      <div className="text-[11px] font-bold uppercase text-amber-800 mb-2">
                        Focus / Weakest Topics
                      </div>
                      {detailed.weakestTopics.map((t, i) => (
                        <div key={i} className="flex justify-between text-xs py-1">
                          <span className="font-semibold text-amber-950 truncate pr-2">{t.topic}</span>
                          <strong className="text-amber-700">{t.averageScore}%</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default AnalyticsPage;
