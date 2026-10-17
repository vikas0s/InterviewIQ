import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Brain,
  ShieldCheck,
  TrendingUp,
  MessageSquareCode,
  Mic,
  Award,
  ChevronDown,
  Layers,
  Terminal,
  Cpu,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Logo } from '@/components/common/Logo';
import { CircularScore } from '@/components/common/CircularScore';
import { useAuth } from '@/features/auth/AuthContext';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const roles = [
    { name: 'Frontend Developer', icon: '⚡', tags: ['React', 'TypeScript', 'CSS Architecture'] },
    { name: 'Backend Developer', icon: '🛠️', tags: ['Node.js', 'System Design', 'Databases'] },
    { name: 'Full Stack Engineer', icon: '🚀', tags: ['APIs', 'Architecture', 'DevOps'] },
    { name: 'Data Analyst', icon: '📊', tags: ['SQL', 'Python', 'Metrics & Insights'] },
    { name: 'Product Manager', icon: '🎯', tags: ['Product Sense', 'Execution', 'Metrics'] },
    { name: 'DevOps Engineer', icon: '☁️', tags: ['Kubernetes', 'CI/CD', 'Cloud Infra'] },
  ];

  const faqs = [
    {
      q: 'How does InterviewIQ AI evaluate my answers?',
      a: 'We use the Google Gemini 2.0 Flash engine with a rigorous multi-criterion evaluation rubric. Instead of simple keyword checking, the AI evaluates your technical depth, problem-solving reasoning, communication clarity, and answer structure with granular 0–100 scores.',
    },
    {
      q: 'Can I practice with voice instead of typing?',
      a: 'Yes! InterviewIQ AI supports native Web Speech Recognition in all modern browsers. You can speak your answers naturally and view real-time transcriptions before submitting.',
    },
    {
      q: 'Are the questions generic or personalized to my target role?',
      a: 'Every mock interview generates a fresh, customized set of questions based on your target role, experience level (from fresher to 5+ years), difficulty, and specific focus skills or job descriptions.',
    },
    {
      q: 'Is my data and answer history kept secure?',
      a: 'Your sessions and evaluations are strictly isolated to your authenticated account using HTTP-only cookies and database-level ownership verification. We never sell your interview responses.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FE] text-[#1B254B] selection:bg-[#2662F0]/15 selection:text-[#2662F0]">
      {/* Top Header / Navigation */}
      <header className="sticky top-0 z-40 w-full border-b border-[#EDF2F9] bg-[#F4F7FE]/85 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2">
            <Logo size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-bold text-[#4A5568]">
            <a href="#features" className="hover:text-[#2662F0] transition-colors">Features</a>
            <a href="#how-it-works" className="hover:text-[#2662F0] transition-colors">How It Works</a>
            <a href="#roles" className="hover:text-[#2662F0] transition-colors">Roles</a>
            <a href="#preview" className="hover:text-[#2662F0] transition-colors">AI Evaluation</a>
            <a href="#faq" className="hover:text-[#2662F0] transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Button onClick={() => navigate('/dashboard')} className="gap-2 shadow-[0_6px_20px_rgba(38,98,240,0.28)] rounded-2xl">
                <span>Go to Dashboard</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <Button
                  variant="ghost"
                  onClick={() => navigate('/login')}
                  className="font-bold text-[#4A5568] hover:text-[#2662F0] rounded-xl"
                >
                  Log In
                </Button>
                <Button
                  onClick={() => navigate('/register')}
                  className="gap-2 shadow-[0_6px_20px_rgba(38,98,240,0.28)] rounded-2xl"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-24 md:pt-24 md:pb-32">
        {/* Subtle decorative background gradient */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[450px] bg-gradient-to-tr from-[#2662F0]/10 via-emerald-100/20 to-transparent blur-3xl pointer-events-none -z-10" />

        <div className="mx-auto max-w-7xl px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-[#D1E2FF] bg-[#EDF3FF] px-4 py-1.5 text-xs font-bold text-[#2662F0] mb-6 shadow-xs"
          >
            <Sparkles className="h-3.5 w-3.5 fill-[#2662F0]" />
            <span>Powered by Google Gemini 2.0 AI</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="mx-auto max-w-4xl font-display text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-[#172033]"
          >
            Your Next Interview <br />
            <span className="bg-gradient-to-r from-[#315EFB] via-[#2448D6] to-[#15966A] bg-clip-text text-transparent">
              Starts Here.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="mx-auto mt-6 max-w-2xl text-lg sm:text-xl text-[#758097] leading-relaxed"
          >
            Practice real technical, behavioral, and HR job interviews with intelligent AI.
            Get instantaneous rubric-based scores, evidence-based feedback, and actionable improvement roadmaps.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Button
              size="lg"
              onClick={() => navigate(user ? '/interview/new' : '/register')}
              className="w-full sm:w-auto gap-2 px-8 py-6 text-base shadow-[0_6px_20px_rgba(49,94,251,0.3)] hover:shadow-[0_8px_25px_rgba(49,94,251,0.4)]"
            >
              <span>Start Mock Interview</span>
              <ArrowRight className="h-5 w-5" />
            </Button>
            <a href="#features">
              <Button
                variant="secondary"
                size="lg"
                className="w-full sm:w-auto px-8 py-6 text-base"
              >
                Explore Features
              </Button>
            </a>
          </motion.div>

          {/* Social Proof / Badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-8 text-xs font-semibold text-[#758097]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#15966A]" />
              <span>Real Gemini 2.0 AI Evaluation</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#15966A]" />
              <span>Speech-to-Text Voice Support</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#15966A]" />
              <span>No Credit Card Required</span>
            </div>
          </div>

          {/* Product UI Mockup */}
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="relative mx-auto mt-16 max-w-5xl rounded-3xl border border-[#E7EAF1] bg-white p-3 shadow-2xl"
          >
            <div className="rounded-2xl border border-[#E7EAF1] bg-[#F7F8FC] p-6 text-left overflow-hidden">
              {/* Mock Browser Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#E7EAF1]">
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full bg-rose-400" />
                  <div className="h-3 w-3 rounded-full bg-amber-400" />
                  <div className="h-3 w-3 rounded-full bg-emerald-400" />
                  <span className="ml-3 font-mono text-xs text-[#758097]">
                    interviewiq.ai/session/live-demo
                  </span>
                </div>
                <Badge variant="default" className="text-xs">
                  Question 2 of 5
                </Badge>
              </div>

              {/* Mockup workspace contents */}
              <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <div className="rounded-xl border border-[#E7EAF1] bg-white p-5 shadow-xs">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB]">
                      Technical &bull; React &bull; Intermediate
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-[#172033]">
                      How does React 18 Concurrent Mode work, and when should you use `useTransition`?
                    </h3>
                  </div>

                  <div className="rounded-xl border border-[#E7EAF1] bg-white p-5 shadow-xs">
                    <div className="flex items-center justify-between text-xs text-[#758097] mb-2 font-semibold">
                      <span>Candidate Response</span>
                      <span className="flex items-center gap-1 text-[#15966A]">
                        <Mic className="h-3.5 w-3.5" /> Voice Recorded
                      </span>
                    </div>
                    <p className="text-sm text-[#4B5565] leading-relaxed font-sans">
                      "Concurrent React allows rendering to be interruptible. `useTransition` lets us mark state updates as non-urgent transitions so urgent updates like clicks or keystrokes remain immediately responsive..."
                    </p>
                  </div>
                </div>

                {/* Floating Real-time Score preview */}
                <div className="rounded-xl border border-[#315EFB]/30 bg-gradient-to-br from-[#EEF2FE] to-white p-5 shadow-sm flex flex-col items-center justify-center text-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB] mb-2">
                    AI Rubric Score
                  </span>
                  <CircularScore score={88} size={110} />
                  <div className="mt-4 w-full space-y-2 text-left">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#4B5565]">Technical Depth</span>
                      <span className="font-bold text-[#15966A]">90/100</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-[#4B5565]">Clarity & Structure</span>
                      <span className="font-bold text-[#315EFB]">85/100</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-white border-y border-[#E7EAF1]">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <Badge variant="default" className="mb-3">
              Comprehensive AI Platform
            </Badge>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#172033]">
              Built for Candidate Growth, Not Just Test Questions
            </h2>
            <p className="mt-4 text-base sm:text-lg text-[#758097]">
              Every metric and recommendation comes directly from multi-dimensional AI evaluation of your actual responses.
            </p>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-2xl border border-[#E7EAF1] bg-[#F7F8FC] p-8 transition-all hover:border-[#315EFB]/40 hover:shadow-lg card-hover-glow">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2FE] text-[#315EFB]">
                <Brain className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-[#172033]">
                Role-Specific Question Engine
              </h3>
              <p className="mt-2 text-sm text-[#758097] leading-relaxed">
                Adaptive questions tailored to your target job, seniority level, and focus topics — from junior web development to senior architecture.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7EAF1] bg-[#F7F8FC] p-8 transition-all hover:border-[#315EFB]/40 hover:shadow-lg card-hover-glow">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EAF7F2] text-[#15966A]">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-[#172033]">
                Multi-Criterion Rubric Scoring
              </h3>
              <p className="mt-2 text-sm text-[#758097] leading-relaxed">
                Evaluates technical accuracy, reasoning depth, answer structure, communication clarity, and behavioral examples with weighted formulas.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E7EAF1] bg-[#F7F8FC] p-8 transition-all hover:border-[#315EFB]/40 hover:shadow-lg card-hover-glow">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FEF6EB] text-[#E8A23B]">
                <TrendingUp className="h-6 w-6" />
              </div>
              <h3 className="mt-6 text-xl font-bold text-[#172033]">
                Performance Trend Analytics
              </h3>
              <p className="mt-2 text-sm text-[#758097] leading-relaxed">
                Track your progress session by session with historical charts, competency breakdowns, and personalized weakness targeting.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-[#315EFB]">
              Streamlined Flow
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-extrabold text-[#172033]">
              From Setup to Feedback in Minutes
            </h2>
          </div>

          <div className="mt-16 grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Choose Role & Level', desc: 'Select your target job, experience range, interview type, and difficulty.' },
              { step: '02', title: 'Live AI Simulation', desc: 'Answer realistic questions using text or seamless browser voice recognition.' },
              { step: '03', title: 'Deep Rubric Evaluation', desc: 'Gemini evaluates each answer against strict technical and communication rubrics.' },
              { step: '04', title: 'Actionable Roadmap', desc: 'Review sample strong answers, omitted concepts, and practice weak areas.' },
            ].map((s, idx) => (
              <div key={idx} className="relative rounded-2xl border border-[#E7EAF1] bg-white p-6 shadow-xs">
                <span className="font-mono text-3xl font-extrabold text-[#315EFB]/20">
                  {s.step}
                </span>
                <h4 className="mt-3 text-lg font-bold text-[#172033]">{s.title}</h4>
                <p className="mt-2 text-sm text-[#758097] leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Supported Roles */}
      <section id="roles" className="py-20 bg-white border-y border-[#E7EAF1]">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl font-extrabold text-[#172033]">
              Supported Interview Roles
            </h2>
            <p className="mt-2 text-sm text-[#758097]">
              Pre-tuned prompts and rubrics ready for modern engineering, product, and data careers.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {roles.map((r, i) => (
              <div
                key={i}
                className="flex flex-col justify-between rounded-2xl border border-[#E7EAF1] bg-[#F7F8FC] p-6 hover:border-[#315EFB]/30 transition-all card-hover-glow"
              >
                <div>
                  <span className="text-3xl">{r.icon}</span>
                  <h3 className="mt-3 text-lg font-bold text-[#172033]">{r.name}</h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {r.tags.map((t, ti) => (
                      <span
                        key={ti}
                        className="rounded-lg bg-white border border-[#E7EAF1] px-2.5 py-1 text-xs font-semibold text-[#4B5565]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t border-[#E7EAF1]/70">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(user ? '/interview/new' : '/register')}
                    className="w-full justify-between text-[#315EFB] font-semibold hover:bg-[#EEF2FE]"
                  >
                    <span>Practice this role</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-24">
        <div className="mx-auto max-w-3xl px-6 lg:px-8">
          <div className="text-center mb-12">
            <Badge variant="secondary" className="mb-2">FAQ</Badge>
            <h2 className="font-display text-3xl font-extrabold text-[#172033]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <div
                key={i}
                className="rounded-2xl border border-[#E7EAF1] bg-white p-5 transition-colors cursor-pointer"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
              >
                <div className="flex items-center justify-between font-bold text-[#172033]">
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 text-[#758097] transition-transform duration-200 ${
                      openFaq === i ? 'rotate-180 text-[#315EFB]' : ''
                    }`}
                  />
                </div>
                {openFaq === i && (
                  <p className="mt-3 text-sm text-[#758097] leading-relaxed animate-in fade-in-50">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA Banner */}
      <section className="py-20 bg-gradient-to-r from-[#172033] to-[#1E293B] text-white">
        <div className="mx-auto max-w-5xl px-6 text-center">
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight">
            Ready to Ace Your Next Interview?
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-[#94A3B8] text-base sm:text-lg">
            Join candidates preparing with InterviewIQ AI. Build confidence, refine your technical answers, and land your dream job.
          </p>
          <div className="mt-8 flex justify-center">
            <Button
              size="lg"
              onClick={() => navigate(user ? '/interview/new' : '/register')}
              className="gap-2 px-8 py-6 text-base bg-[#315EFB] hover:bg-[#2448D6] shadow-[0_6px_20px_rgba(49,94,251,0.4)]"
            >
              <span>Get Started Now — It's Free</span>
              <ArrowRight className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E7EAF1] bg-white py-12">
        <div className="mx-auto max-w-7xl px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
          <Logo size="sm" />
          <p className="text-xs text-[#758097]">
            &copy; {new Date().getFullYear()} InterviewIQ AI. Built with MERN Stack and Google Gemini.
          </p>
          <div className="flex gap-6 text-xs font-semibold text-[#4B5565]">
            <a href="#features" className="hover:text-[#315EFB]">Features</a>
            <a href="#roles" className="hover:text-[#315EFB]">Roles</a>
            <a href="#faq" className="hover:text-[#315EFB]">FAQ</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
