import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mic,
  MicOff,
  Send,
  SkipForward,
  Flag,
  Clock,
  Sparkles,
  Bot,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Volume2,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Progress } from '@/components/ui/Progress';
import { Skeleton } from '@/components/ui/Skeleton';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { speechService } from '@/features/interviews/speechRecognition';
import type { ApiResponse, InterviewSession, InterviewQuestion, AnswerEvaluation } from '@/types';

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

  // Timer
  const [secondsElapsed, setSecondsElapsed] = useState(0);

  // Fetch session data & start interview if not started
  useEffect(() => {
    let mounted = true;

    const initInterview = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch interview details
        const res = await api.get<ApiResponse<{ session: InterviewSession; questions: InterviewQuestion[] }>>(
          `/interviews/${sessionId}`
        );

        if (!mounted) return;

        const sessionData = res.data.data?.session;
        const questionsData = res.data.data?.questions || [];

        if (!sessionData) {
          setError('Interview session could not be loaded.');
          return;
        }

        // If completed, go straight to results
        if (sessionData.status === 'completed') {
          navigate(`/interview/${sessionId}/results`, { replace: true });
          return;
        }

        // If not started, start it
        if (sessionData.status === 'created') {
          await api.post(`/interviews/${sessionId}/start`);
          sessionData.status = 'in_progress';
        }

        setSession(sessionData);
        setQuestions(questionsData);

        // Find the first unanswered question
        const firstUnanswered = questionsData.findIndex((q) => q.status === 'pending');
        setCurrentQuestionIndex(firstUnanswered !== -1 ? firstUnanswered : 0);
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
  const progressPercent = questions.length > 0 ? ((currentQuestionIndex) / questions.length) * 100 : 0;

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

  // Submit Answer
  const handleSubmitAnswer = async () => {
    if (!currentQuestion || !answerText.trim() || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setError(null);

      if (isListening) {
        speechService.stop();
        setIsListening(false);
      }

      // Send to backend for Gemini evaluation
      await api.post<ApiResponse<AnswerEvaluation>>(`/interviews/${sessionId}/answers`, {
        questionId: currentQuestion._id,
        answerText: answerText.trim(),
      });

      // Update question status locally
      const updatedQuestions = [...questions];
      updatedQuestions[currentQuestionIndex].status = 'answered';
      setQuestions(updatedQuestions);
      setAnswerText('');

      // Check if more questions exist
      if (currentQuestionIndex + 1 < questions.length) {
        setCurrentQuestionIndex((prev) => prev + 1);
      } else {
        // Complete interview
        await handleCompleteInterview();
      }
    } catch (err: any) {
      setError(err.message || 'Failed to evaluate answer. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Skip question
  const handleSkipQuestion = async () => {
    setShowSkipConfirm(false);
    if (!currentQuestion) return;

    const updated = [...questions];
    updated[currentQuestionIndex].status = 'skipped';
    setQuestions(updated);
    setAnswerText('');

    if (currentQuestionIndex + 1 < questions.length) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      await handleCompleteInterview();
    }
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

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16 select-none">
      {/* Top Header Bar: Progress & Timer */}
      <div className="flex items-center justify-between rounded-3xl border border-[#EDF2F9] bg-white p-5 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDF3FF] text-[#2662F0] font-display font-bold text-base">
            {currentQuestionIndex + 1}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-[#1B254B]">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
              <Badge variant="default" className="text-[10px] uppercase font-bold">
                {session?.interviewType}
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
              <Badge variant="secondary" className="text-[11px] capitalize font-bold">
                {currentQuestion?.difficulty || 'Intermediate'}
              </Badge>
            </div>

            {/* Question Text */}
            <div className="mt-6">
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#1B254B] leading-snug">
                {currentQuestion?.questionText}
              </h3>

              {currentQuestion?.expectedCompetency && (
                <div className="mt-4 flex items-center gap-1.5 text-xs text-[#8B98B0]">
                  <Sparkles className="h-3.5 w-3.5 text-[#2662F0]" />
                  <span>Testing: <strong className="text-[#4A5568]">{currentQuestion.expectedCompetency}</strong></span>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </AnimatePresence>

      {/* Answer Workspace Editor */}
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
                {isListening ? (
                  <>
                    <Mic className="h-3.5 w-3.5" />
                    <span>Listening...</span>
                  </>
                ) : (
                  <>
                    <Mic className="h-3.5 w-3.5 text-[#2662F0]" />
                    <span>Voice Input</span>
                  </>
                )}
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
                <span>Submit & Next</span>
                <Send className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </Card>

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
