import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  GraduationCap,
  Layers,
  Gauge,
  Sliders,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Clock,
  HelpCircle,
  FileText,
  AlertCircle,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import type { ApiResponse, InterviewSession } from '@/types';

const setupSchema = z.object({
  role: z.string().min(2, 'Please select or enter a target role'),
  experienceLevel: z.enum(['student', '0-2', '3-5', '5+']),
  interviewType: z.enum(['technical', 'behavioral', 'hr', 'mixed']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  questionCount: z.number().int().min(3).max(10),
  durationMinutes: z.number().int().min(10).max(60),
  jobDescription: z.string().max(2000).optional(),
  focusSkillsInput: z.string().optional(),
  avoidTopicsInput: z.string().optional(),
});

type SetupFormData = z.infer<typeof setupSchema>;

const PRESET_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Software Engineer',
  'Data Analyst',
  'Product Manager',
  'UI/UX Designer',
  'DevOps Engineer',
  'Custom Role',
];

const EXPERIENCE_LEVELS = [
  { id: 'student', title: 'Student / Fresher', desc: 'No full-time experience; focuses on fundamentals & projects' },
  { id: '0-2', title: 'Junior (0–2 years)', desc: 'Core frameworks, practical coding, bug fixing & collaboration' },
  { id: '3-5', title: 'Mid-Level (3–5 years)', desc: 'Architecture, trade-offs, optimization & system ownership' },
  { id: '5+', title: 'Senior (5+ years)', desc: 'Large-scale system design, mentoring, leadership & strategy' },
];

const INTERVIEW_TYPES = [
  { id: 'technical', title: 'Technical', desc: 'Coding concepts, architectures, languages & technical problem solving' },
  { id: 'behavioral', title: 'Behavioral', desc: 'Teamwork, conflict resolution, project leadership & STAR stories' },
  { id: 'hr', title: 'HR & Culture', desc: 'Career aspirations, motivation, work style & communication' },
  { id: 'mixed', title: 'Mixed Mock', desc: 'A holistic blend: warm-up HR, technical depth, and behavioral review' },
];

const DIFFICULTIES = [
  { id: 'beginner', title: 'Beginner', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'intermediate', title: 'Intermediate', badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  { id: 'advanced', title: 'Advanced', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
];

export const InterviewSetupPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isCustomRole, setIsCustomRole] = useState(false);
  const [creationError, setCreationError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SetupFormData>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      role: 'Frontend Developer',
      experienceLevel: '0-2',
      interviewType: 'technical',
      difficulty: 'intermediate',
      questionCount: 5,
      durationMinutes: 30,
      jobDescription: '',
      focusSkillsInput: '',
      avoidTopicsInput: '',
    },
  });

  const selectedRole = watch('role');
  const selectedExp = watch('experienceLevel');
  const selectedType = watch('interviewType');
  const selectedDifficulty = watch('difficulty');
  const selectedCount = watch('questionCount');
  const selectedDuration = watch('durationMinutes');

  const handleRoleSelect = (roleName: string) => {
    if (roleName === 'Custom Role') {
      setIsCustomRole(true);
      setValue('role', '');
    } else {
      setIsCustomRole(false);
      setValue('role', roleName);
    }
  };

  const onSubmit = async (data: SetupFormData) => {
    try {
      setCreationError(null);

      const focusSkills = data.focusSkillsInput
        ? data.focusSkillsInput.split(',').map((s) => s.trim()).filter(Boolean)
        : [];
      const avoidTopics = data.avoidTopicsInput
        ? data.avoidTopicsInput.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      const payload = {
        role: data.role,
        experienceLevel: data.experienceLevel,
        interviewType: data.interviewType,
        difficulty: data.difficulty,
        questionCount: data.questionCount,
        durationMinutes: data.durationMinutes,
        jobDescription: data.jobDescription || '',
        focusSkills,
        avoidTopics,
      };

      const res = await api.post<ApiResponse<{ session: InterviewSession }>>('/interviews', payload);
      if (res.data.success && res.data.data) {
        navigate(`/interview/${res.data.data.session._id}/session`);
      }
    } catch (err: any) {
      setCreationError(err.message || 'Failed to initialize interview session.');
    }
  };

  const nextStep = () => setCurrentStep((prev) => Math.min(prev + 1, 3));
  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-16">
      {/* Page Header */}
      <div>
        <div className="inline-flex items-center gap-2 rounded-full bg-[#EEF2FE] px-3 py-1 text-xs font-bold text-[#315EFB] mb-2">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Interactive Setup Wizard</span>
        </div>
        <h2 className="font-display text-3xl font-extrabold text-[#172033]">
          Configure Your Mock Interview
        </h2>
        <p className="mt-1 text-sm text-[#758097]">
          Customize every parameter to match your upcoming real-world job interview.
        </p>
      </div>

      {/* Stepper Indicator */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { step: 1, label: 'Role & Experience' },
          { step: 2, label: 'Type & Difficulty' },
          { step: 3, label: 'Format & Context' },
        ].map((item) => (
          <div
            key={item.step}
            className={`rounded-xl border p-3 transition-colors ${
              currentStep === item.step
                ? 'border-[#315EFB] bg-[#EEF2FE]/50 text-[#315EFB]'
                : currentStep > item.step
                ? 'border-[#15966A]/30 bg-[#EAF7F2]/50 text-[#15966A]'
                : 'border-[#E7EAF1] bg-white text-[#758097]'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                  currentStep === item.step
                    ? 'bg-[#315EFB] text-white'
                    : currentStep > item.step
                    ? 'bg-[#15966A] text-white'
                    : 'bg-[#CBD5E1] text-white'
                }`}
              >
                {currentStep > item.step ? <Check className="h-3 w-3" /> : item.step}
              </span>
              <span className="hidden sm:inline">{item.label}</span>
            </div>
          </div>
        ))}
      </div>

      {creationError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{creationError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)}>
        {/* Step 1: Role & Experience */}
        {currentStep === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-[#315EFB]" />
                Select Target Job Role
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {PRESET_ROLES.map((r) => {
                  const isSelected = isCustomRole ? r === 'Custom Role' : selectedRole === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleSelect(r)}
                      className={`rounded-xl border p-3.5 text-left text-sm font-semibold transition-all ${
                        isSelected
                          ? 'border-[#315EFB] bg-[#EEF2FE] text-[#315EFB] shadow-xs ring-1 ring-[#315EFB]'
                          : 'border-[#E7EAF1] bg-white text-[#172033] hover:border-[#CBD5E1]'
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>

              {isCustomRole && (
                <div className="mt-4">
                  <Input
                    placeholder="e.g. Site Reliability Engineer, iOS Developer"
                    {...register('role')}
                    error={errors.role?.message}
                    autoFocus
                  />
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-[#315EFB]" />
                Select Experience Level
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {EXPERIENCE_LEVELS.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => setValue('experienceLevel', exp.id as any)}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      selectedExp === exp.id
                        ? 'border-[#315EFB] bg-[#EEF2FE] shadow-xs ring-1 ring-[#315EFB]'
                        : 'border-[#E7EAF1] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="font-bold text-sm text-[#172033]">{exp.title}</div>
                    <div className="mt-1 text-xs text-[#758097] leading-relaxed">{exp.desc}</div>
                  </button>
                ))}
              </div>
            </Card>

            <div className="flex justify-end">
              <Button type="button" onClick={nextStep} className="gap-2 px-6">
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 2: Type & Difficulty */}
        {currentStep === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#315EFB]" />
                Select Interview Type
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {INTERVIEW_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setValue('interviewType', type.id as any)}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      selectedType === type.id
                        ? 'border-[#315EFB] bg-[#EEF2FE] shadow-xs ring-1 ring-[#315EFB]'
                        : 'border-[#E7EAF1] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="font-bold text-sm text-[#172033]">{type.title}</div>
                    <div className="mt-1 text-xs text-[#758097] leading-relaxed">{type.desc}</div>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <Gauge className="h-5 w-5 text-[#315EFB]" />
                Select Difficulty
              </h3>

              <div className="grid grid-cols-3 gap-3">
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff.id}
                    type="button"
                    onClick={() => setValue('difficulty', diff.id as any)}
                    className={`rounded-xl border p-4 text-center font-bold text-sm transition-all ${
                      selectedDifficulty === diff.id
                        ? 'border-[#315EFB] bg-[#EEF2FE] text-[#315EFB] shadow-xs ring-1 ring-[#315EFB]'
                        : 'border-[#E7EAF1] bg-white text-[#172033] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {diff.title}
                  </button>
                ))}
              </div>
            </Card>

            <div className="flex justify-between">
              <Button type="button" variant="secondary" onClick={prevStep} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </Button>
              <Button type="button" onClick={nextStep} className="gap-2 px-6">
                <span>Continue</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {/* Step 3: Format & Context & Launch */}
        {currentStep === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <Sliders className="h-5 w-5 text-[#315EFB]" />
                Interview Format & Length
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-[#4B5565] uppercase tracking-wider mb-2">
                    Number of Questions ({selectedCount})
                  </label>
                  <div className="flex items-center gap-2">
                    {[3, 5, 7, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setValue('questionCount', num)}
                        className={`flex-1 rounded-xl border py-2.5 text-center text-sm font-bold transition-all ${
                          selectedCount === num
                            ? 'border-[#315EFB] bg-[#315EFB] text-white shadow-xs'
                            : 'border-[#E7EAF1] bg-white text-[#172033] hover:border-[#CBD5E1]'
                        }`}
                      >
                        {num}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#4B5565] uppercase tracking-wider mb-2">
                    Target Duration ({selectedDuration} mins)
                  </label>
                  <div className="flex items-center gap-2">
                    {[15, 30, 45, 60].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setValue('durationMinutes', mins)}
                        className={`flex-1 rounded-xl border py-2.5 text-center text-sm font-bold transition-all ${
                          selectedDuration === mins
                            ? 'border-[#315EFB] bg-[#315EFB] text-white shadow-xs'
                            : 'border-[#E7EAF1] bg-white text-[#172033] hover:border-[#CBD5E1]'
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#315EFB]" />
                Job Context & Customization (Optional)
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#4B5565] uppercase tracking-wider mb-1.5">
                    Job Description Snippet
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Paste key requirements or job description excerpt here..."
                    className="w-full rounded-xl border border-[#E7EAF1] p-3 text-sm text-[#172033] placeholder:text-[#9AA4B2] focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/15"
                    {...register('jobDescription')}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    label="Focus Skills (Comma separated)"
                    placeholder="e.g. React 18, Zustand, Docker"
                    {...register('focusSkillsInput')}
                  />
                  <Input
                    label="Topics to Avoid (Comma separated)"
                    placeholder="e.g. Algorithms, LeetCode Hard"
                    {...register('avoidTopicsInput')}
                  />
                </div>
              </div>
            </Card>

            {/* Final Summary Card before Generation */}
            <div className="rounded-2xl border border-[#315EFB]/30 bg-[#EEF2FE]/40 p-5">
              <h4 className="font-display text-sm font-bold text-[#172033] flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#315EFB]" />
                Interview Summary
              </h4>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="font-bold text-[#172033] px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1]">
                  Role: {selectedRole || 'Custom'}
                </span>
                <span className="capitalize px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  Level: {selectedExp}
                </span>
                <span className="capitalize px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  Type: {selectedType}
                </span>
                <span className="capitalize px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  Difficulty: {selectedDifficulty}
                </span>
                <span className="px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  {selectedCount} Questions (~{selectedDuration} mins)
                </span>
              </div>
            </div>

            <div className="flex justify-between">
              <Button type="button" variant="secondary" onClick={prevStep} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </Button>
              <Button
                type="submit"
                className="gap-2 px-8 py-6 text-sm font-bold shadow-[0_4px_16px_rgba(49,94,251,0.3)]"
                isLoading={isSubmitting}
              >
                <Sparkles className="h-4 w-4" />
                <span>Generate Questions & Start</span>
              </Button>
            </div>
          </motion.div>
        )}
      </form>
    </div>
  );
};

export default InterviewSetupPage;
