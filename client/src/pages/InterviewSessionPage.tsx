import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mic,
  Send,
  SkipForward,
  Flag,
  Clock,
  Sparkles,
  Bot,
  AlertCircle,
  Loader2,
  MessageSquare,
  ShieldCheck,
  ExternalLink,
  ArrowRight,
  Building2,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { CodingWorkspace } from '@/components/interview/CodingWorkspace';
import { speechService } from '@/features/interviews/speechRecognition';
import type {
  ApiResponse,
  InterviewSession,
  InterviewQuestion,
  AnswerEvaluation,
  FollowUpEntry,
} from '@/types';

export const InterviewSessionPage: React.FC = () => {
  const { id: sessionId } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answerText, setAnswerText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Voice recording state
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);

  // Confirmation dialogs
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  // Timer & per-question timer
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());

  // Follow-up state for theoretical answers
  const [submittedEval, setSubmittedEval] = useState<AnswerEvaluation | null>(null);
  const [activeFollowUp, setActiveFollowUp] = useState('');
  const [followUpReply, setFollowUpReply] = useState('');
  const [followUpHistory, setFollowUpHistory] = useState<FollowUpEntry[]>([]);
  const [isSendingFollowUp, setIsSendingFollowUp] = useState(false);

  // Fetch session data & start interview if not started
  useEffect(() => {
    let mounted = true;

    const initInterview = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const res = await api.get<
          ApiResponse<{ session: InterviewSession; questions: InterviewQuestion[] }>
        >(`/interviews/${sessionId}`);

        if (!mounted) return;

        const sessionData = res.data.data?.session;
        const questionsData = res.data.data?.questions || [];

        if (!sessionData) {
          setError('Interview session could not be loaded.');
          return;
        }

        if (sessionData.status === 'completed') {
          navigate(`/interview/${sessionId}/results`, { replace: true });
          return;
        }

        if (sessionData.status === 'created') {
          await api.post(`/interviews/${sessionId}/start`);
          sessionData.status = 'in_progress';
        }

        setSession(sessionData);
        setQuestions(questionsData);

        const firstUnanswered = questionsData.findIndex((q) => q.status === 'pending');
        setCurrentQuestionIndex(firstUnanswered !== -1 ? firstUnanswered : 0);
        setQuestionStartTime(Date.now());
      } catch (err: any) {
        if (mounted) setError(err.message || 'Failed to initialize session.');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    initInterview();
    setVoiceSupported(speechService.getSupported());

    return () => {
      mounted = false;
      speechService.stop();
    };
  }, [sessionId, navigate]);

  // Timer counter
  useEffect(() => {
    if (session?.status !== 'in_progress') return;

    const timer = setInterval(() => {
      setSecondsElapsed((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [session?.status]);

  const currentQuestion = questions[currentQuestionIndex];
  const progressPercent =
    questions.length > 0 ? (currentQuestionIndex / questions.length) * 100 : 0;

  // Voice toggle
  const toggleListening = () => {
    if (isListening) {
      speechService.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      speechService.start(
        (text, isFinal) => {
          if (isFinal) {
            setAnswerText((prev) => (prev ? `${prev} ${text}` : text));
          }
        },
        (err) => {
          console.warn('Speech error:', err);
          setIsListening(false);
        },
        () => {
          setIsListening(false);
        }
      );
    }
  };

  // Advance to next question or complete interview
  const handleAdvanceNext = async () => {
    setSubmittedEval(null);
    setActiveFollowUp('');
    setFollowUpReply('');
    setFollowUpHistory([]);
    setAnswerText('');
    setQuestionStartTime(Date.now());

    if (currentQuestionIndex + 1 < questions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      await handleCompleteInterview();
    }
  };

  // Submit Theoretical Answer
  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !answerText.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setError(null);

      if (isListening) {
        speechService.stop();
        setIsListening(false);
      }

      const timeSpentSeconds = Math.max(1, Math.round((Date.now() - questionStartTime) / 1000));

      const res = await api.post<ApiResponse<AnswerEvaluation>>(
        `/interviews/${sessionId}/answers`,
        {
          questionId: currentQuestion._id,
          answerText: answerText.trim(),
          timeSpentSeconds,
        }
      );

      const updatedQuestions = [...questions];
      updatedQuestions[currentQuestionIndex].status = 'answered';
      setQuestions(updatedQuestions);

      const evalData = res.data.data;
      if (evalData && evalData.followUpQuestion) {
        setSubmittedEval(evalData);
        setActiveFollowUp(evalData.followUpQuestion);
        setFollowUpHistory(evalData.followUpHistory || []);
      } else {
        await handleAdvanceNext();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to evaluate answer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reply to AI Interviewer Follow-up
  const handleFollowUpSubmit = async () => {
    if (!currentQuestion || !followUpReply.trim() || !activeFollowUp || isSendingFollowUp) return;

    try {
      setIsSendingFollowUp(true);
      setError(null);

      const res = await api.post<
        ApiResponse<{
          followUpResult: { aiResponse: string; nextFollowUp?: string };
          followUpHistory: FollowUpEntry[];
        }>
      >(`/interviews/${sessionId}/follow-up`, {
        questionId: currentQuestion._id,
        followUpQuestion: activeFollowUp,
        userReply: followUpReply.trim(),
      });

      const data = res.data.data;
      if (data?.followUpHistory) {
        setFollowUpHistory(data.followUpHistory);
      }
      if (data?.followUpResult?.nextFollowUp) {
        setActiveFollowUp(data.followUpResult.nextFollowUp);
      } else {
        setActiveFollowUp('');
      }
      setFollowUpReply('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit follow-up response.');
    } finally {
      setIsSendingFollowUp(false);
    }
  };

  // Skip question
  const handleSkipQuestion = async () => {
    setShowSkipConfirm(false);
    if (!currentQuestion) return;

    const updated = [...questions];
    updated[currentQuestionIndex].status = 'skipped';
    setQuestions(updated);
    await handleAdvanceNext();
  };

  // Complete interview
  const handleCompleteInterview = async () => {
    try {
      setIsSubmitting(true);
      await api.post(`/interviews/${sessionId}/complete`);
      navigate(`/interview/${sessionId}/results`, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Failed to finalize interview results.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center space-y-4">
        <Loader2 className="h-10 w-10 animate-spin text-[#315EFB]" />
        <p className="font-display text-base font-bold text-[#172033]">
          Loading Interview Session & Questions...
        </p>
      </div>
    );
  }

  if (error && !currentQuestion) {
    return (
      <div className="mx-auto max-w-md text-center py-16">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 mb-4">
          <AlertCircle className="h-7 w-7" />
        </div>
        <h3 className="font-display text-lg font-bold text-[#172033]">Interview Error</h3>
        <p className="mt-2 text-sm text-[#758097]">{error}</p>
        <Button onClick={() => navigate('/dashboard')} className="mt-6">
          Return to Dashboard
        </Button>
      </div>
    );
  }

  const isCodingQuestion = currentQuestion?.questionType === 'coding';

  return (
    <div
      className={`mx-auto ${
        isCodingQuestion ? 'max-w-7xl' : 'max-w-4xl'
      } space-y-6 pb-16 select-none`}
    >
      {/* Top Header Bar: Progress & Timer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#EDF2F9] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDF3FF] text-[#2662F0] font-display font-bold text-base">
            {currentQuestionIndex + 1}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-sm font-bold text-[#1B254B]">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
              {session?.company && session.company !== 'General' && (
                <Badge variant="default" className="text-[10px] font-bold inline-flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  {session.company}
                </Badge>
              )}
              <Badge variant="secondary" className="text-[10px] uppercase font-bold">
                {(session?.interviewRound && session.interviewRound !== 'general'
                  ? session.interviewRound.replace(/_/g, ' ')
                  : session?.interviewType) || 'Technical'}
              </Badge>
            </div>
            <div className="w-36 sm:w-48 mt-1.5">
              <Progress value={progressPercent} className="h-2 rounded-full" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 font-mono text-xs font-bold text-[#4A5568] bg-[#F4F7FE] px-3.5 py-1.5 rounded-xl border border-[#EDF2F9]">
            <Clock className="h-3.5 w-3.5 text-[#2662F0]" />
            <span>{formatTimer(secondsElapsed)}</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowEndConfirm(true)}
            className="text-xs font-bold text-[#E04F4F] hover:bg-[#FEECEE] hover:text-[#C93B3B] rounded-xl"
          >
            <Flag className="h-3.5 w-3.5 mr-1" />
            <span>End Mock</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Render Split-Screen Coding Workspace OR Theoretical Question Interface */}
      {isCodingQuestion && session && currentQuestion ? (
        <CodingWorkspace
          session={session}
          question={currentQuestion}
          onAdvanceNext={handleAdvanceNext}
          onSkipQuestion={() => setShowSkipConfirm(true)}
          isLastQuestion={currentQuestionIndex + 1 >= questions.length}
        />
      ) : (
        <>
          {/* AI Interviewer Question Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentQuestion?._id || currentQuestionIndex}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="p-7 sm:p-9 shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)]">
                {/* Meta Tags */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF2F9] pb-5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2662F0] text-white shadow-xs">
                      <Bot className="h-4 w-4" />
                    </div>
                    <span className="text-xs font-black uppercase tracking-wider text-[#2662F0]">
                      AI Interviewer &bull; {currentQuestion?.category || 'General'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {currentQuestion?.groundingType === 'public_report_grounded' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                        <ShieldCheck className="h-3 w-3" />
                        Public Report Grounded
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF3FF] border border-[#D1E2FF] px-2.5 py-0.5 text-[10px] font-bold text-[#2662F0]">
                        <Sparkles className="h-3 w-3" />
                        AI-Generated Likely
                      </span>
                    )}
                    <Badge variant="secondary" className="text-[11px] capitalize font-bold">
                      {currentQuestion?.difficulty || 'Intermediate'}
                    </Badge>
                  </div>
                </div>

                {/* Question Text */}
                <div className="mt-6">
                  {currentQuestion?.title && (
                    <div className="text-xs font-bold uppercase tracking-wider text-[#758097] mb-1.5">
                      {currentQuestion.title}
                    </div>
                  )}
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1B254B] leading-snug">
                    {currentQuestion?.questionText}
                  </h3>

                  {currentQuestion?.expectedCompetency && (
                    <div className="mt-4 flex items-center gap-1.5 text-xs text-[#8B98B0]">
                      <Sparkles className="h-3.5 w-3.5 text-[#2662F0]" />
                      <span>
                        Testing:{' '}
                        <strong className="text-[#4A5568]">
                          {currentQuestion.expectedCompetency}
                        </strong>
                      </span>
                    </div>
                  )}

                  {currentQuestion?.sourceLinks && currentQuestion.sourceLinks.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#EDF2F9] space-y-1">
                      {currentQuestion.sourceLinks.map((src, i) => (
                        <a
                          key={i}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-[11px] text-[#2662F0] hover:underline"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" />
                          <span className="truncate">{src.title}</span>
                          {src.publishedAt && (
                            <span className="text-[#8B98B0] shrink-0">({src.publishedAt})</span>
                          )}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          </AnimatePresence>

          {/* Answer Workspace Editor OR Interactive AI Follow-Up Panel */}
          {submittedEval ? (
            <Card className="p-7 shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)] space-y-5">
              <div className="flex items-center justify-between border-b border-[#EDF2F9] pb-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-[#2662F0]" />
                  <h4 className="font-display text-base font-bold text-[#1B254B]">
                    AI Interviewer Follow-Up
                  </h4>
                </div>
                <Badge variant="default" className="text-xs font-bold">
                  Answer Score: {submittedEval.weightedScore}%
                </Badge>
              </div>

              <p className="text-xs text-[#4A5568] leading-relaxed bg-[#F4F7FE] p-3.5 rounded-2xl border border-[#EDF2F9]">
                <strong>Quick Assessment:</strong> {submittedEval.feedback}
              </p>

              {followUpHistory.map((item, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-2xl border border-[#E7EAF1] bg-[#F8FAFC] p-4 text-xs"
                >
                  <div className="font-bold text-[#2662F0]">Interviewer: "{item.question}"</div>
                  <div className="rounded-xl bg-white p-3 border border-[#EDF2F9] text-[#172033]">
                    <strong>Your Reply:</strong> {item.answer}
                  </div>
                  <div className="text-[#4B5565] leading-relaxed">
                    <strong>Interviewer Feedback:</strong> {item.aiResponse}
                  </div>
                </div>
              ))}

              {activeFollowUp && (
                <div className="space-y-3 rounded-2xl border border-[#315EFB]/30 bg-[#EEF2FE]/40 p-4">
                  <div className="text-sm font-bold text-[#1B254B]">
                    "{activeFollowUp}"
                  </div>
                  <textarea
                    rows={3}
                    value={followUpReply}
                    onChange={(e) => setFollowUpReply(e.target.value)}
                    placeholder="Reply to the interviewer's follow-up question..."
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white p-3 text-sm text-[#172033] focus:border-[#2662F0] focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleFollowUpSubmit}
                      isLoading={isSendingFollowUp}
                      disabled={!followUpReply.trim()}
                      className="rounded-xl text-xs font-bold"
                    >
                      Submit Follow-Up Reply
                    </Button>
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button
                  type="button"
                  onClick={handleAdvanceNext}
                  className="gap-2 px-6 py-4 text-sm font-bold rounded-2xl shadow-[0_6px_20px_rgba(38,98,240,0.28)]"
                >
                  <span>
                    {currentQuestionIndex + 1 >= questions.length
                      ? 'Finish & View Results'
                      : 'Continue to Next Question'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-7 shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)]">
              <div className="flex items-center justify-between mb-3.5">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4A5568]">
                  Your Answer
                </span>
                <div className="flex items-center gap-3">
                  {voiceSupported && (
                    <button
                      type="button"
                      onClick={toggleListening}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${
                        isListening
                          ? 'bg-rose-500 text-white animate-pulse shadow-xs'
                          : 'bg-[#EDF3FF] text-[#2662F0] border border-[#D5E3FC] hover:bg-[#E0ECFE]'
                      }`}
                      title={isListening ? 'Stop recording voice' : 'Speak answer with voice input'}
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>{isListening ? 'Listening...' : 'Voice Input'}</span>
                    </button>
                  )}
                  <span className="text-xs text-[#8B98B0] font-mono">
                    {answerText.length} chars
                  </span>
                </div>
              </div>

              <textarea
                rows={7}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder="Type your response thoroughly, or use Voice Input to speak naturally. Explain your thought process, architecture, trade-offs, or real-world examples..."
                className="w-full resize-y rounded-2xl border border-[#E2E8F0] p-4 text-sm font-medium text-[#1B254B] placeholder:text-[#A0AEC0] leading-relaxed focus:border-[#2662F0] focus:outline-none focus:ring-3 focus:ring-[#2662F0]/15"
                disabled={isSubmitting}
              />

              {/* Action Controls */}
              <div className="mt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowSkipConfirm(true)}
                  disabled={isSubmitting}
                  className="text-[#8B98B0] hover:text-[#1B254B] rounded-xl"
                >
                  <SkipForward className="h-4 w-4 mr-1" />
                  <span>Skip Question</span>
                </Button>

                <Button
                  onClick={handleSubmitAnswer}
                  disabled={!answerText.trim() || isSubmitting}
                  isLoading={isSubmitting}
                  className="gap-2 px-7 py-5 text-sm font-bold rounded-2xl shadow-[0_6px_22px_rgba(38,98,240,0.3)]"
                >
                  {isSubmitting ? (
                    <span>Gemini is evaluating your answer...</span>
                  ) : (
                    <>
                      <span>Submit Answer</span>
                      <Send className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </Card>
          )}
        </>
      )}

      {/* Skip Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showSkipConfirm}
        onClose={() => setShowSkipConfirm(false)}
        onConfirm={handleSkipQuestion}
        title="Skip this question?"
        description="Skipping this question will mark it as skipped without an answer score. Are you sure you want to proceed?"
        confirmLabel="Skip Question"
        variant="default"
      />

      {/* End Interview Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showEndConfirm}
        onClose={() => setShowEndConfirm(false)}
        onConfirm={handleCompleteInterview}
        title="End Mock Interview?"
        description="This will finalize the mock interview early and generate your overall performance report based on the answers submitted so far."
        confirmLabel="End & View Results"
        variant="danger"
        isLoading={isSubmitting}
      />
    </div>
  );
};

export default InterviewSessionPage;
