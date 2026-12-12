import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import {
  Play,
  Send,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Terminal,
  Sparkles,
  Lightbulb,
  ChevronDown,
  Clock,
  Cpu,
  MessageSquare,
  ExternalLink,
  AlertTriangle,
  ArrowRight,
  SkipForward,
  ShieldCheck,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type {
  ApiResponse,
  InterviewQuestion,
  InterviewSession,
  ProgrammingLanguage,
  AnswerEvaluation,
  CodeExecutionResults,
  FollowUpEntry,
} from '@/types';

interface CodingWorkspaceProps {
  session: InterviewSession;
  question: InterviewQuestion;
  onAdvanceNext: () => void;
  onSkipQuestion: () => void;
  isLastQuestion: boolean;
}

const LANGUAGES: Array<{ id: ProgrammingLanguage; label: string; monacoLang: string }> = [
  { id: 'javascript', label: 'JavaScript (Node 22)', monacoLang: 'javascript' },
  { id: 'python', label: 'Python (3.12)', monacoLang: 'python' },
  { id: 'java', label: 'Java (JDK 17)', monacoLang: 'java' },
  { id: 'cpp', label: 'C++ (GCC 14)', monacoLang: 'cpp' },
  { id: 'c', label: 'C (GCC 14)', monacoLang: 'c' },
];

const FALLBACK_STARTER: Record<ProgrammingLanguage, string> = {
  javascript: `const fs = require('fs');\n\nfunction solve(input) {\n  // Write your solution here\n}\n\nconst input = fs.readFileSync(0, 'utf8').trim();\nconst output = solve(input);\nif (output !== undefined) console.log(output);`,
  python: `import sys\n\ndef solve(data):\n    # Write your solution here\n    pass\n\nif __name__ == '__main__':\n    data = sys.stdin.read().strip()\n    result = solve(data)\n    if result is not None:\n        print(result)`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void solve(Scanner sc) {\n        // Write your solution here\n    }\n\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        solve(sc);\n    }\n}`,
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nvoid solve() {\n    // Write your solution here\n}\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    solve();\n    return 0;\n}`,
  c: `#include <stdio.h>\n\nvoid solve() {\n    // Write your solution here\n}\n\nint main() {\n    solve();\n    return 0;\n}`,
};

export const CodingWorkspace: React.FC<CodingWorkspaceProps> = ({
  session,
  question,
  onAdvanceNext,
  onSkipQuestion,
  isLastQuestion,
}) => {
  const initialLang: ProgrammingLanguage =
    (session.preferredLanguage as ProgrammingLanguage) || 'javascript';

  const [language, setLanguage] = useState<ProgrammingLanguage>(initialLang);
  const [code, setCode] = useState<string>('');
  const [useCustomInput, setUseCustomInput] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [showHints, setShowHints] = useState(false);

  const [activeTab, setActiveTab] = useState<'cases' | 'output' | 'review' | 'followup'>('cases');
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Run results
  const [customRunOutput, setCustomRunOutput] = useState<{
    status: string;
    stdout: string;
    stderr: string;
    compileOutput: string;
    timeMs: number;
    memoryKb: number;
    isCompilationError?: boolean;
    isRuntimeError?: boolean;
  } | null>(null);
  const [runExecutionResults, setRunExecutionResults] = useState<CodeExecutionResults | null>(null);

  // Submit & AI Review
  const [evaluation, setEvaluation] = useState<AnswerEvaluation | null>(null);
  const [questionStartTime, setQuestionStartTime] = useState<number>(Date.now());

  // Follow-up state
  const [followUpReply, setFollowUpReply] = useState('');
  const [isSendingFollowUp, setIsSendingFollowUp] = useState(false);
  const [followUpHistory, setFollowUpHistory] = useState<FollowUpEntry[]>([]);
  const [activeFollowUpQuestion, setActiveFollowUpQuestion] = useState('');

  // Load starter code whenever question or language changes
  useEffect(() => {
    const starter =
      question.codingDetails?.starterCode?.[language] || FALLBACK_STARTER[language];
    setCode(starter);
  }, [question._id, language]);

  // Reset state on question change
  useEffect(() => {
    setQuestionStartTime(Date.now());
    setEvaluation(null);
    setRunExecutionResults(null);
    setCustomRunOutput(null);
    setError(null);
    setActiveTab('cases');
    setFollowUpHistory([]);
    setActiveFollowUpQuestion('');
    setFollowUpReply('');
    setShowHints(false);
  }, [question._id]);

  const handleResetCode = () => {
    const starter =
      question.codingDetails?.starterCode?.[language] || FALLBACK_STARTER[language];
    setCode(starter);
  };

  const handleRunCode = async () => {
    if (!code.trim() || isRunning || isSubmitting) return;
    try {
      setIsRunning(true);
      setError(null);
      setCustomRunOutput(null);
      setRunExecutionResults(null);

      const res = await api.post<
        ApiResponse<{
          mode: 'custom' | 'samples';
          singleResult?: any;
          executionResults?: CodeExecutionResults;
        }>
      >(`/interviews/${session._id}/run-code`, {
        questionId: question._id,
        language,
        code,
        ...(useCustomInput ? { customInput } : {}),
      });

      const data = res.data.data;
      if (data?.mode === 'custom' && data.singleResult) {
        setCustomRunOutput(data.singleResult);
      } else if (data?.executionResults) {
        setRunExecutionResults(data.executionResults);
      }
      setActiveTab('output');
    } catch (err: any) {
      setError(err.message || 'Failed to execute code in sandbox.');
    } finally {
      setIsRunning(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!code.trim() || isSubmitting || isRunning) return;
    try {
      setIsSubmitting(true);
      setError(null);

      const timeSpentSeconds = Math.max(1, Math.round((Date.now() - questionStartTime) / 1000));

      const res = await api.post<ApiResponse<AnswerEvaluation>>(
        `/interviews/${session._id}/submit-code`,
        {
          questionId: question._id,
          language,
          code,
          timeSpentSeconds,
        }
      );

      const evalData = res.data.data!;
      setEvaluation(evalData);
      if (evalData.executionResults) {
        setRunExecutionResults(evalData.executionResults);
      }
      if (evalData.followUpQuestion) {
        setActiveFollowUpQuestion(evalData.followUpQuestion);
      }
      if (evalData.followUpHistory) {
        setFollowUpHistory(evalData.followUpHistory);
      }
      setActiveTab('review');
    } catch (err: any) {
      setError(err.message || 'Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFollowUpSubmit = async () => {
    if (!followUpReply.trim() || !activeFollowUpQuestion || isSendingFollowUp) return;
    try {
      setIsSendingFollowUp(true);
      setError(null);

      const res = await api.post<
        ApiResponse<{
          followUpResult: { aiResponse: string; nextFollowUp?: string };
          followUpHistory: FollowUpEntry[];
        }>
      >(`/interviews/${session._id}/follow-up`, {
        questionId: question._id,
        followUpQuestion: activeFollowUpQuestion,
        userReply: followUpReply.trim(),
      });

      const data = res.data.data;
      if (data?.followUpHistory) {
        setFollowUpHistory(data.followUpHistory);
      }
      if (data?.followUpResult?.nextFollowUp) {
        setActiveFollowUpQuestion(data.followUpResult.nextFollowUp);
      } else {
        setActiveFollowUpQuestion('');
      }
      setFollowUpReply('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit follow-up response.');
    } finally {
      setIsSendingFollowUp(false);
    }
  };

  const monacoLanguage =
    LANGUAGES.find((l) => l.id === language)?.monacoLang || 'javascript';
  const cd = question.codingDetails;
  const sampleTestCases = (cd?.testCases || []).filter((tc) => tc.isSample !== false);

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Split-Screen Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANEL: Problem Statement */}
        <Card className="lg:col-span-5 p-6 space-y-5 max-h-[820px] overflow-y-auto shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)]">
          {/* Header Badges */}
          <div className="flex flex-wrap items-center gap-2 border-b border-[#EDF2F9] pb-4">
            {session.company && session.company !== 'General' && (
              <Badge variant="default" className="text-[10px] font-bold">
                {session.company}
              </Badge>
            )}
            <Badge variant="secondary" className="text-[10px] capitalize font-bold">
              {question.category}
            </Badge>
            <Badge variant="secondary" className="text-[10px] capitalize font-bold">
              {question.difficulty}
            </Badge>
            {question.estimatedMinutes && (
              <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-[#758097]">
                <Clock className="h-3 w-3" /> ~{question.estimatedMinutes}m
              </span>
            )}
          </div>

          {/* Problem Title & Grounding Label */}
          <div>
            <h3 className="font-display text-xl font-extrabold text-[#1B254B] leading-snug">
              {question.title || `Coding Problem ${question.sequenceNumber + 1}`}
            </h3>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              {question.groundingType === 'public_report_grounded' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  Grounded in Public Interview Reports
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EDF3FF] border border-[#D1E2FF] px-2.5 py-0.5 text-[10px] font-bold text-[#2662F0]">
                  <Sparkles className="h-3 w-3" />
                  AI-Generated Likely Question
                </span>
              )}
            </div>

            {question.sourceLinks && question.sourceLinks.length > 0 && (
              <div className="mt-2 space-y-1">
                {question.sourceLinks.map((src, idx) => (
                  <a
                    key={idx}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-[11px] text-[#2662F0] hover:underline truncate"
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

          {/* Problem Description */}
          <div className="text-sm text-[#172033] leading-relaxed whitespace-pre-wrap">
            {question.questionText}
          </div>

          {/* Input & Output Format */}
          {cd?.inputFormat && (
            <div className="space-y-2 rounded-2xl bg-[#F4F7FE] p-4 border border-[#EDF2F9]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                  Input Format
                </span>
                <p className="mt-1 text-xs text-[#172033] whitespace-pre-wrap">{cd.inputFormat}</p>
              </div>
              {cd.outputFormat && (
                <div className="pt-2 border-t border-[#E2E8F0]">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                    Output Format
                  </span>
                  <p className="mt-1 text-xs text-[#172033] whitespace-pre-wrap">{cd.outputFormat}</p>
                </div>
              )}
            </div>
          )}

          {/* Examples */}
          {cd?.examples && cd.examples.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#4A5568]">
                Examples
              </h4>
              {cd.examples.map((ex, i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-[#E7EAF1] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5"
                >
                  <div className="font-bold text-[#172033]">Example {i + 1}</div>
                  <div>
                    <span className="font-semibold text-[#758097]">Input: </span>
                    <pre className="mt-0.5 rounded-lg bg-white p-2 font-mono text-[11px] border border-[#EDF2F9] overflow-x-auto">
                      {ex.input}
                    </pre>
                  </div>
                  <div>
                    <span className="font-semibold text-[#758097]">Output: </span>
                    <pre className="mt-0.5 rounded-lg bg-white p-2 font-mono text-[11px] border border-[#EDF2F9] overflow-x-auto">
                      {ex.output}
                    </pre>
                  </div>
                  {ex.explanation && (
                    <p className="text-[11px] text-[#4B5565] pt-1">
                      <strong>Explanation:</strong> {ex.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Constraints */}
          {cd?.constraints && cd.constraints.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-2">
                Constraints
              </h4>
              <ul className="space-y-1 text-xs font-mono text-[#4B5565]">
                {cd.constraints.map((c, idx) => (
                  <li key={idx}>&bull; {c}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Collapsible Hints */}
          {cd?.hints && cd.hints.length > 0 && (
            <div className="border-t border-[#EDF2F9] pt-3">
              <button
                type="button"
                onClick={() => setShowHints(!showHints)}
                className="flex items-center gap-1.5 text-xs font-bold text-[#2662F0] hover:underline cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{showHints ? 'Hide Hints' : `Show Hints (${cd.hints.length})`}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${showHints ? 'rotate-180' : ''}`}
                />
              </button>
              {showHints && (
                <ul className="mt-2 space-y-1.5 rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-xs text-amber-950">
                  {cd.hints.map((h, i) => (
                    <li key={i}>&bull; {h}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <p className="text-[10px] text-[#8B98B0] border-t border-[#EDF2F9] pt-3">
            Note: Questions are prepared from company patterns and AI analysis and are not guaranteed to be asked in an actual interview.
          </p>
        </Card>

        {/* RIGHT PANEL: Monaco Editor + Execution + AI Code Review */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="overflow-hidden shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)]">
            {/* Editor Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF2F9] bg-[#F8FAFC] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as ProgrammingLanguage)}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-bold text-[#1B254B] focus:border-[#2662F0] focus:outline-none"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={handleResetCode}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#4A5568] hover:bg-slate-50 cursor-pointer"
                  title="Reset to starter template"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleRunCode}
                  isLoading={isRunning}
                  disabled={isSubmitting}
                  className="gap-1.5 text-xs font-bold rounded-xl"
                >
                  <Play className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Run Code</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={handleSubmitCode}
                  isLoading={isSubmitting}
                  disabled={isRunning}
                  className="gap-1.5 text-xs font-bold rounded-xl shadow-[0_4px_14px_rgba(38,98,240,0.28)]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{isSubmitting ? 'Reviewing...' : 'Submit Solution'}</span>
                </Button>
              </div>
            </div>

            {/* Monaco Editor */}
            <div className="h-[390px] w-full border-b border-[#EDF2F9]">
              <Editor
                height="100%"
                language={monacoLanguage}
                value={code}
                onChange={(val) => setCode(val || '')}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 13.5,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 2,
                  wordWrap: 'on',
                }}
              />
            </div>

            {/* Bottom Console / Results / AI Review Tabs */}
            <div className="bg-white">
              <div className="flex flex-wrap items-center gap-1 border-b border-[#EDF2F9] px-4 pt-2 bg-[#F8FAFC]">
                {[
                  { id: 'cases', label: 'Sample Cases & Input' },
                  { id: 'output', label: 'Execution Output' },
                  { id: 'review', label: 'AI Code Review', badge: evaluation?.codeReview?.overallScore },
                  {
                    id: 'followup',
                    label: 'AI Follow-Up',
                    dot: Boolean(activeFollowUpQuestion),
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`relative px-3.5 py-2 text-xs font-bold transition-colors border-b-2 cursor-pointer flex items-center gap-1.5 ${
                      activeTab === tab.id
                        ? 'border-[#2662F0] text-[#2662F0] bg-white rounded-t-lg'
                        : 'border-transparent text-[#758097] hover:text-[#172033]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span className="rounded-full bg-[#EDF3FF] px-1.5 py-0.5 text-[10px] text-[#2662F0]">
                        {tab.badge}%
                      </span>
                    )}
                    {tab.dot && <span className="h-2 w-2 rounded-full bg-[#2662F0] animate-pulse" />}
                  </button>
                ))}
              </div>

              <div className="p-4 max-h-[340px] overflow-y-auto text-xs">
                {/* TAB 1: Sample Test Cases & Custom Stdin */}
                {activeTab === 'cases' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#172033]">
                        Visible Sample Test Cases ({sampleTestCases.length})
                      </span>
                      <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#2662F0]">
                        <input
                          type="checkbox"
                          checked={useCustomInput}
                          onChange={(e) => setUseCustomInput(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        <span>Use Custom Input (stdin)</span>
                      </label>
                    </div>

                    {useCustomInput ? (
                      <div>
                        <textarea
                          rows={4}
                          value={customInput}
                          onChange={(e) => setCustomInput(e.target.value)}
                          placeholder="Enter custom stdin input to pass when clicking Run Code..."
                          className="w-full rounded-xl border border-[#E2E8F0] p-3 font-mono text-xs text-[#172033] focus:border-[#2662F0] focus:outline-none"
                        />
                      </div>
                    ) : sampleTestCases.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {sampleTestCases.map((tc, i) => (
                          <div
                            key={i}
                            className="rounded-xl border border-[#E7EAF1] bg-[#F8FAFC] p-3 space-y-1.5"
                          >
                            <div className="font-bold text-[#172033]">Case {i + 1}</div>
                            <div>
                              <span className="text-[#758097]">stdin:</span>
                              <pre className="mt-0.5 rounded bg-white p-1.5 font-mono text-[11px] border border-[#EDF2F9] overflow-x-auto">
                                {tc.input || '(empty)'}
                              </pre>
                            </div>
                            <div>
                              <span className="text-[#758097]">expected:</span>
                              <pre className="mt-0.5 rounded bg-white p-1.5 font-mono text-[11px] border border-[#EDF2F9] overflow-x-auto">
                                {tc.expectedOutput}
                              </pre>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[#758097]">
                        No sample test cases defined. Use Custom Input or Submit Solution.
                      </p>
                    )}
                  </div>
                )}

                {/* TAB 2: Sandboxed Judge0 Execution Output */}
                {activeTab === 'output' && (
                  <div className="space-y-3">
                    {!customRunOutput && !runExecutionResults ? (
                      <div className="py-8 text-center text-[#758097]">
                        <Terminal className="h-6 w-6 mx-auto mb-2 opacity-60" />
                        Click <strong>Run Code</strong> or <strong>Submit Solution</strong> to see sandboxed Judge0 output.
                      </div>
                    ) : customRunOutput ? (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8FAFC] p-3 border border-[#E7EAF1]">
                          <span className="font-bold text-[#172033]">
                            Status: {customRunOutput.status}
                          </span>
                          <div className="flex items-center gap-3 text-[11px] text-[#758097]">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {customRunOutput.timeMs} ms
                            </span>
                            <span className="flex items-center gap-1">
                              <Cpu className="h-3 w-3" /> {customRunOutput.memoryKb} KB
                            </span>
                          </div>
                        </div>

                        {customRunOutput.compileOutput && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                            <div className="font-bold text-rose-800 mb-1">Compilation Error</div>
                            <pre className="font-mono text-[11px] text-rose-950 whitespace-pre-wrap">
                              {customRunOutput.compileOutput}
                            </pre>
                          </div>
                        )}

                        {customRunOutput.stderr && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                            <div className="font-bold text-rose-800 mb-1">Runtime Error (stderr)</div>
                            <pre className="font-mono text-[11px] text-rose-950 whitespace-pre-wrap">
                              {customRunOutput.stderr}
                            </pre>
                          </div>
                        )}

                        <div>
                          <div className="font-bold text-[#4A5568] mb-1">Standard Output (stdout)</div>
                          <pre className="rounded-xl border border-[#E7EAF1] bg-[#0F172A] text-slate-100 p-3 font-mono text-[11px] whitespace-pre-wrap">
                            {customRunOutput.stdout || '(no output)'}
                          </pre>
                        </div>
                      </div>
                    ) : runExecutionResults ? (
                      <div className="space-y-3">
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 border ${
                            runExecutionResults.allPassed
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-rose-50 border-rose-200 text-rose-800'
                          }`}
                        >
                          <div className="flex items-center gap-2 font-bold">
                            {runExecutionResults.allPassed ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-rose-600" />
                            )}
                            <span>
                              Sandboxed Execution: {runExecutionResults.passedCount} /{' '}
                              {runExecutionResults.totalCount} Test Cases Passed
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px]">
                            <span>Avg: {runExecutionResults.averageTimeMs} ms</span>
                            <span>Mem: {runExecutionResults.maxMemoryKb} KB</span>
                          </div>
                        </div>

                        {runExecutionResults.compilationError && (
                          <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
                            <div className="font-bold text-rose-800 mb-1">Compilation Error</div>
                            <pre className="font-mono text-[11px] text-rose-950 whitespace-pre-wrap">
                              {runExecutionResults.compilationError}
                            </pre>
                          </div>
                        )}

                        <div className="space-y-2">
                          {runExecutionResults.testCaseResults.map((tc) => (
                            <div
                              key={tc.index}
                              className="rounded-xl border border-[#E7EAF1] bg-[#F8FAFC] p-3 space-y-1.5"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-[#172033]">
                                  Test Case {tc.index + 1}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    tc.passed
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {tc.status} ({tc.timeMs} ms)
                                </span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                                <div>
                                  <span className="text-[#758097]">Input:</span>
                                  <pre className="bg-white p-1.5 rounded border border-[#EDF2F9] overflow-x-auto">
                                    {tc.input || '(empty)'}
                                  </pre>
                                </div>
                                <div>
                                  <span className="text-[#758097]">Expected:</span>
                                  <pre className="bg-white p-1.5 rounded border border-[#EDF2F9] overflow-x-auto">
                                    {tc.expectedOutput}
                                  </pre>
                                </div>
                                <div>
                                  <span className="text-[#758097]">Actual:</span>
                                  <pre className="bg-white p-1.5 rounded border border-[#EDF2F9] overflow-x-auto">
                                    {tc.actualOutput || '(empty)'}
                                  </pre>
                                </div>
                              </div>
                              {tc.stderr && (
                                <pre className="text-[11px] text-rose-700 font-mono whitespace-pre-wrap">
                                  stderr: {tc.stderr}
                                </pre>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}

                {/* TAB 3: Gemini AI Code Review */}
                {activeTab === 'review' && (
                  <div className="space-y-4">
                    {!evaluation?.codeReview ? (
                      <div className="py-8 text-center text-[#758097]">
                        <Sparkles className="h-6 w-6 mx-auto mb-2 opacity-60" />
                        Click <strong>Submit Solution</strong> to run all test cases and get a full Gemini AI Code Review.
                      </div>
                    ) : (
                      <>
                        {/* Score & Complexity Strip */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                          <div className="rounded-xl bg-[#EDF3FF] border border-[#D1E2FF] p-2.5 text-center">
                            <div className="text-[10px] font-bold text-[#2662F0]">Overall</div>
                            <div className="text-lg font-extrabold text-[#1B254B]">
                              {evaluation.codeReview.overallScore}%
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F8FAFC] border border-[#E7EAF1] p-2.5 text-center">
                            <div className="text-[10px] font-semibold text-[#758097]">Correctness</div>
                            <div className="text-sm font-bold text-[#172033]">
                              {evaluation.codeReview.correctnessScore}%
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F8FAFC] border border-[#E7EAF1] p-2.5 text-center">
                            <div className="text-[10px] font-semibold text-[#758097]">Efficiency</div>
                            <div className="text-sm font-bold text-[#172033]">
                              {evaluation.codeReview.efficiencyScore}%
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F8FAFC] border border-[#E7EAF1] p-2.5 text-center">
                            <div className="text-[10px] font-semibold text-[#758097]">Code Quality</div>
                            <div className="text-sm font-bold text-[#172033]">
                              {evaluation.codeReview.codeQualityScore}%
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F8FAFC] border border-[#E7EAF1] p-2.5 text-center">
                            <div className="text-[10px] font-semibold text-[#758097]">Problem Solving</div>
                            <div className="text-sm font-bold text-[#172033]">
                              {evaluation.codeReview.problemSolvingScore}%
                            </div>
                          </div>
                        </div>

                        {/* Time & Space Complexity + Execution Truth Distinction */}
                        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#F4F7FE] p-3 border border-[#EDF2F9]">
                          <span>
                            <strong>Time Complexity:</strong>{' '}
                            <code className="text-[#2662F0] font-bold">
                              {evaluation.codeReview.timeComplexity}
                            </code>
                          </span>
                          <span>&bull;</span>
                          <span>
                            <strong>Space Complexity:</strong>{' '}
                            <code className="text-[#2662F0] font-bold">
                              {evaluation.codeReview.spaceComplexity}
                            </code>
                          </span>
                          {evaluation.executionResults && (
                            <>
                              <span>&bull;</span>
                              <span
                                className={`font-bold ${
                                  evaluation.executionResults.allPassed
                                    ? 'text-emerald-700'
                                    : 'text-rose-700'
                                }`}
                              >
                                Judge0 Tests: {evaluation.executionResults.passedCount}/
                                {evaluation.executionResults.totalCount} Passed
                              </span>
                            </>
                          )}
                        </div>

                        {/* Interviewer Feedback */}
                        <div className="rounded-xl border border-[#E7EAF1] bg-white p-3.5">
                          <div className="font-bold text-[#172033] mb-1">Interviewer Feedback</div>
                          <p className="text-[#4B5565] leading-relaxed">
                            {evaluation.codeReview.interviewerFeedback}
                          </p>
                        </div>

                        {/* Strengths, Weaknesses, Bugs/Edge Cases */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {evaluation.codeReview.strengths.length > 0 && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                              <div className="font-bold text-emerald-800 mb-1">Strengths</div>
                              <ul className="space-y-1 text-emerald-950">
                                {evaluation.codeReview.strengths.map((s, i) => (
                                  <li key={i}>&bull; {s}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {evaluation.codeReview.bugsAndEdgeCases.length > 0 && (
                            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                              <div className="font-bold text-amber-800 mb-1">
                                Bugs & Edge Cases
                              </div>
                              <ul className="space-y-1 text-amber-950">
                                {evaluation.codeReview.bugsAndEdgeCases.map((b, i) => (
                                  <li key={i}>&bull; {b}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>

                        {/* Optimized Approach & Suggestions */}
                        {evaluation.codeReview.optimizedApproach && (
                          <div className="rounded-xl border border-[#315EFB]/20 bg-[#EEF2FE]/40 p-3">
                            <div className="font-bold text-[#2662F0] mb-1">Optimized Approach</div>
                            <p className="text-[#172033] leading-relaxed">
                              {evaluation.codeReview.optimizedApproach}
                            </p>
                          </div>
                        )}

                        {evaluation.codeReview.improvementSuggestions.length > 0 && (
                          <div className="rounded-xl border border-[#E7EAF1] bg-[#F8FAFC] p-3">
                            <div className="font-bold text-[#172033] mb-1">
                              Improvement Suggestions
                            </div>
                            <ul className="space-y-1 text-[#4B5565]">
                              {evaluation.codeReview.improvementSuggestions.map((imp, i) => (
                                <li key={i}>&bull; {imp}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {evaluation.codeReview.improvedCode && (
                          <div>
                            <div className="font-bold text-[#172033] mb-1">Suggested Improved Code</div>
                            <pre className="rounded-xl bg-[#0F172A] text-slate-100 p-3 font-mono text-[11px] overflow-x-auto">
                              {evaluation.codeReview.improvedCode}
                            </pre>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* TAB 4: AI Technical Interviewer Follow-Up */}
                {activeTab === 'followup' && (
                  <div className="space-y-4">
                    {!evaluation ? (
                      <div className="py-8 text-center text-[#758097]">
                        <MessageSquare className="h-6 w-6 mx-auto mb-2 opacity-60" />
                        Submit your solution first to begin interactive follow-up questions with the AI Interviewer.
                      </div>
                    ) : (
                      <>
                        {followUpHistory.map((item, idx) => (
                          <div
                            key={idx}
                            className="space-y-2 rounded-xl border border-[#E7EAF1] bg-[#F8FAFC] p-3"
                          >
                            <div className="font-bold text-[#2662F0]">
                              Interviewer: "{item.question}"
                            </div>
                            <div className="rounded-lg bg-white p-2.5 border border-[#EDF2F9] text-[#172033]">
                              <strong>You:</strong> {item.answer}
                            </div>
                            <div className="text-[#4B5565] leading-relaxed">
                              <strong>AI Feedback:</strong> {item.aiResponse}
                            </div>
                          </div>
                        ))}

                        {activeFollowUpQuestion ? (
                          <div className="space-y-2 rounded-xl border border-[#315EFB]/30 bg-[#EEF2FE]/40 p-3.5">
                            <div className="font-bold text-[#1B254B] flex items-center gap-1.5">
                              <MessageSquare className="h-3.5 w-3.5 text-[#2662F0]" />
                              <span>Follow-Up Question:</span>
                            </div>
                            <p className="text-[#172033] font-medium">
                              "{activeFollowUpQuestion}"
                            </p>
                            <textarea
                              rows={3}
                              value={followUpReply}
                              onChange={(e) => setFollowUpReply(e.target.value)}
                              placeholder="Explain your approach, complexity trade-offs, or edge-case handling..."
                              className="w-full rounded-xl border border-[#E2E8F0] bg-white p-2.5 text-xs text-[#172033] focus:border-[#2662F0] focus:outline-none"
                            />
                            <div className="flex justify-end">
                              <Button
                                type="button"
                                size="sm"
                                onClick={handleFollowUpSubmit}
                                isLoading={isSendingFollowUp}
                                disabled={!followUpReply.trim()}
                                className="text-xs rounded-xl"
                              >
                                Reply to Interviewer
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-emerald-800 font-semibold">
                            Follow-up discussion complete! You can proceed to the next question.
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Bottom Navigation Bar */}
          <div className="flex items-center justify-between pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onSkipQuestion}
              disabled={isSubmitting || isRunning}
              className="text-[#8B98B0] hover:text-[#1B254B] rounded-xl"
            >
              <SkipForward className="h-4 w-4 mr-1" />
              <span>Skip Question</span>
            </Button>

            {evaluation && (
              <Button
                type="button"
                onClick={onAdvanceNext}
                className="gap-2 px-6 py-3 text-xs font-bold rounded-2xl shadow-[0_6px_20px_rgba(38,98,240,0.28)]"
              >
                <span>{isLastQuestion ? 'Finish & View Results' : 'Next Question'}</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodingWorkspace;

