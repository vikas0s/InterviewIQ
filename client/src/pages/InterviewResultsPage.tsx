import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'motion/react';
import {
  Award,
  RotateCcw,
  LayoutDashboard,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  ArrowRight,
  ChevronDown,
  Clock,
  Sparkles,
  HelpCircle,
  Brain,
  MessageSquare,
  BookOpen,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';
import { CircularScore } from '@/components/common/CircularScore';
import { formatDuration, formatDate, getScoreBadgeColor } from '@/lib/utils';
import type { ApiResponse, InterviewSession, InterviewQuestion, AnswerEvaluation } from '@/types';

export const InterviewResultsPage: React.FC = () => {
  const { id: sessionId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['interview-results', sessionId],
    queryFn: async () => {
      const res = await api.get<
        ApiResponse<{
          session: InterviewSession;
          questions: InterviewQuestion[];
          evaluations: AnswerEvaluation[];
        }>
      >(`/interviews/${sessionId}`);
      return res.data.data!;
    },
  });

  const session = data?.session;
  const questions = data?.questions || [];
  const evaluations = data?.evaluations || [];

  const overallScore = session?.aggregateScores?.overall || 0;
  const scoreBadge = getScoreBadgeColor(overallScore);

  const handleRetry = async () => {
    try {
      setIsRetrying(true);
      const res = await api.post<ApiResponse<{ session: InterviewSession }>>(`/interviews/${sessionId}/retry`);
      if (res.data.success && res.data.data) {
        navigate(`/interview/${res.data.data.session._id}/session`);
      }
    } catch (err) {
      console.error('Failed to retry interview:', err);
    } finally {
      setIsRetrying(false);
    }
  };

  const getEvaluationForQuestion = (qId: string) => {
    return evaluations.find((e) => {
      const id = typeof e.questionId === 'object' ? (e.questionId as any)._id : e.questionId;
      return id === qId;
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto py-12">
        <Skeleton className="h-48 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="mx-auto max-w-md text-center py-20">
        <h3 className="font-display text-xl font-bold text-[#172033]">Evaluation Not Found</h3>
        <p className="mt-2 text-sm text-[#758097]">
          We could not load the evaluation results for this interview.
        </p>
        <Button onClick={() => navigate('/dashboard')} className="mt-6">
          Return to Dashboard
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-16">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-[#EDF3FF] px-3.5 py-1 text-xs font-bold text-[#2662F0] mb-2 border border-[#D1E2FF]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Evaluation Report</span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#1B254B]">
            {session.company && session.company !== 'General' ? `${session.company} · ` : ''}
            {session.role} Interview Results
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs font-semibold text-[#8B98B0]">
            <span className="capitalize">{session.interviewType} Mock</span>
            {session.interviewRound && session.interviewRound !== 'general' && (
              <>
                <span>&bull;</span>
                <span className="capitalize">{session.interviewRound.replace(/_/g, ' ')}</span>
              </>
            )}
            <span>&bull;</span>
            <span className="capitalize">{session.difficulty}</span>
            <span>&bull;</span>
            <span>{formatDate(session.completedAt || session.createdAt)}</span>
            {session.durationSeconds && (
              <>
                <span>&bull;</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDuration(session.durationSeconds)}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            onClick={handleRetry}
            isLoading={isRetrying}
            className="gap-2 text-xs font-bold rounded-2xl"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Practice Again</span>
          </Button>
          <Button
            onClick={() => navigate('/dashboard')}
            className="gap-2 text-xs font-bold rounded-2xl shadow-[0_6px_20px_rgba(38,98,240,0.28)]"
          >
            <LayoutDashboard className="h-3.5 w-3.5" />
            <span>Dashboard</span>
          </Button>
        </div>
      </div>

      {/* Main Score & Summary Card */}
      <Card className="overflow-hidden p-7 sm:p-9 shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)]">
        <div className="flex flex-col md:flex-row items-center gap-8 border-b border-[#EDF2F9] pb-8">
          <div className="flex flex-col items-center">
            <CircularScore score={overallScore} size={150} strokeWidth={12} label="Overall Rubric" />
            <span className={`mt-3 px-3 py-1 rounded-full text-xs font-bold border ${scoreBadge.bg} ${scoreBadge.border}`}>
              {scoreBadge.label}
            </span>
          </div>

          <div className="flex-1 space-y-4 text-center md:text-left">
            <h3 className="font-display text-xl font-bold text-[#172033]">
              Performance Assessment
            </h3>
            <p className="text-sm text-[#4B5565] leading-relaxed">
              {session.summary?.overallFeedback ||
                `You completed ${evaluations.length} of ${questions.length} questions. Review your question-by-question breakdowns below to identify concepts to reinforce.`}
            </p>

            {/* Competency Averages Pills */}
            {session.aggregateScores?.criterionAverages &&
              Object.keys(session.aggregateScores.criterionAverages).length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2 pt-2">
                  {Object.entries(session.aggregateScores.criterionAverages).map(([crit, val]) => (
                    <div
                      key={crit}
                      className="rounded-xl border border-[#E7EAF1] bg-[#F7F8FC] px-3 py-1.5 text-xs"
                    >
                      <span className="text-[#758097] capitalize">
                        {crit.replace(/([A-Z])/g, ' $1')}:{' '}
                      </span>
                      <strong className="text-[#172033] font-bold">{val}%</strong>
                    </div>
                  ))}
                </div>
              )}
          </div>
        </div>

        {/* Strengths & Weaknesses 2-Column Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-emerald-200/60 bg-[#EAF7F2]/40 p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#15966A] mb-3">
              <CheckCircle2 className="h-4 w-4" />
              <span>Key Strengths</span>
            </div>
            {session.summary?.strengths && session.summary.strengths.length > 0 ? (
              <ul className="space-y-2 text-xs text-[#172033]">
                {session.summary.strengths.map((str, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#15966A] font-bold">&bull;</span>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#758097]">
                Answer more questions thoroughly to highlight strengths.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-amber-200/60 bg-[#FEF6EB]/40 p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#B87114] mb-3">
              <Lightbulb className="h-4 w-4" />
              <span>Areas for Improvement</span>
            </div>
            {session.summary?.weaknesses && session.summary.weaknesses.length > 0 ? (
              <ul className="space-y-2 text-xs text-[#172033]">
                {session.summary.weaknesses.map((w, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#B87114] font-bold">&bull;</span>
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#758097]">
                Consistent answers across all criteria will help refine this feedback.
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Question-by-Question Deep Dive Section */}
      <div className="space-y-4">
        <h3 className="font-display text-xl font-bold text-[#172033]">
          Question-by-Question Evaluation
        </h3>

        {questions.map((q, idx) => {
          const evalItem = getEvaluationForQuestion(q._id);
          const isExpanded = expandedQuestion === q._id;
          const score = evalItem?.weightedScore;

          return (
            <Card
              key={q._id}
              className="overflow-hidden border border-[#E7EAF1] bg-white transition-all shadow-xs"
            >
              {/* Question Header Accordion Trigger */}
              <div
                className="flex items-center justify-between p-5 cursor-pointer hover:bg-[#F7F8FC] transition-colors"
                onClick={() => setExpandedQuestion(isExpanded ? null : q._id)}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FE] text-[#315EFB] text-xs font-bold">
                    Q{idx + 1}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#172033] leading-snug">
                      {q.questionText}
                    </h4>
                    <div className="mt-1 flex items-center gap-2 text-xs text-[#758097]">
                      <Badge variant="secondary" className="text-[10px]">
                        {q.category}
                      </Badge>
                      <span>&bull;</span>
                      <span className="capitalize">{q.difficulty}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  {score !== undefined ? (
                    <div className="text-right">
                      <span className="font-display text-lg font-bold text-[#172033]">
                        {score}%
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs font-semibold text-[#758097]">
                      {q.status === 'skipped' ? 'Skipped' : 'Unanswered'}
                    </span>
                  )}
                  <ChevronDown
                    className={`h-4 w-4 text-[#758097] transition-transform ${
                      isExpanded ? 'rotate-180 text-[#315EFB]' : ''
                    }`}
                  />
                </div>
              </div>

              {/* Accordion Content */}
              {isExpanded && evalItem && (
                <div className="border-t border-[#E7EAF1] bg-[#F7F8FC]/50 p-6 space-y-6 animate-in fade-in-50">
                  {/* Coding Submission: Submitted Code & Sandboxed Execution Results */}
                  {evalItem.submissionType === 'coding' ? (
                    <>
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-[#4B5565]">
                            Submitted Code ({evalItem.programmingLanguage})
                          </span>
                          {evalItem.executionResults && (
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                evalItem.executionResults.allPassed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              Judge0 Tests: {evalItem.executionResults.passedCount}/
                              {evalItem.executionResults.totalCount} Passed
                            </span>
                          )}
                        </div>
                        <pre className="rounded-xl bg-[#0F172A] text-slate-100 p-4 text-xs font-mono overflow-x-auto">
                          {evalItem.submittedCode}
                        </pre>
                      </div>

                      {evalItem.codeReview && (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="rounded-xl border border-[#E7EAF1] bg-white p-3 text-center">
                            <div className="text-[10px] text-[#758097]">Correctness</div>
                            <div className="text-sm font-bold text-[#172033]">
                              {evalItem.codeReview.correctnessScore}%
                            </div>
                          </div>
                          <div className="rounded-xl border border-[#E7EAF1] bg-white p-3 text-center">
                            <div className="text-[10px] text-[#758097]">Efficiency</div>
                            <div className="text-sm font-bold text-[#172033]">
                              {evalItem.codeReview.efficiencyScore}%
                            </div>
                          </div>
                          <div className="rounded-xl border border-[#E7EAF1] bg-white p-3 text-center">
                            <div className="text-[10px] text-[#758097]">Time Complexity</div>
                            <div className="text-xs font-mono font-bold text-[#2662F0]">
                              {evalItem.codeReview.timeComplexity}
                            </div>
                          </div>
                          <div className="rounded-xl border border-[#E7EAF1] bg-white p-3 text-center">
                            <div className="text-[10px] text-[#758097]">Space Complexity</div>
                            <div className="text-xs font-mono font-bold text-[#2662F0]">
                              {evalItem.codeReview.spaceComplexity}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    /* Candidate Answer */
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#4B5565]">
                        Your Answer
                      </span>
                      <p className="mt-2 rounded-xl border border-[#E7EAF1] bg-white p-4 text-xs text-[#4B5565] leading-relaxed font-mono whitespace-pre-wrap">
                        {evalItem.answerText}
                      </p>
                    </div>
                  )}

                  {/* AI Feedback */}
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI Evaluator Feedback
                    </span>
                    <p className="mt-2 text-xs text-[#172033] leading-relaxed">
                      {evalItem.feedback}
                    </p>
                  </div>

                  {/* Strengths & Missing Concepts Pills */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {evalItem.strengths && evalItem.strengths.length > 0 && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                        <span className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 mb-2">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Demonstrated Strengths
                        </span>
                        <ul className="space-y-1 text-xs text-emerald-950">
                          {evalItem.strengths.map((s, i) => (
                            <li key={i}>&bull; {s}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {evalItem.missingConcepts && evalItem.missingConcepts.length > 0 && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                        <span className="text-xs font-bold text-rose-800 flex items-center gap-1.5 mb-2">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Key Omissions / Gaps
                        </span>
                        <ul className="space-y-1 text-xs text-rose-950">
                          {evalItem.missingConcepts.map((m, i) => (
                            <li key={i}>&bull; {m}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Sample Stronger Outline */}
                  {evalItem.sampleAnswerOutline && (
                    <div className="rounded-xl border border-[#315EFB]/20 bg-[#EEF2FE]/40 p-4">
                      <span className="text-xs font-bold text-[#315EFB] flex items-center gap-1.5 mb-2">
                        <BookOpen className="h-3.5 w-3.5" />
                        Ideal Answer Outline
                      </span>
                      <p className="text-xs text-[#172033] leading-relaxed">
                        {evalItem.sampleAnswerOutline}
                      </p>
                    </div>
                  )}

                  {/* Follow-up question recommendation */}
                  {evalItem.followUpQuestion && (
                    <div className="rounded-xl border border-[#E7EAF1] bg-white p-4">
                      <span className="text-xs font-bold text-[#758097] flex items-center gap-1.5 mb-1">
                        <MessageSquare className="h-3.5 w-3.5 text-[#315EFB]" />
                        Suggested Follow-Up Question
                      </span>
                      <p className="text-xs font-semibold text-[#172033]">
                        "{evalItem.followUpQuestion}"
                      </p>
                    </div>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default InterviewResultsPage;
