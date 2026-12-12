import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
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
  FileText,
  AlertCircle,
  Building2,
  Search,
  Code2,
  Target,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import type { ApiResponse, InterviewSession } from '@/types';

const setupSchema = z.object({
  company: z.string().min(1, 'Please select or enter a target company'),
  role: z.string().min(2, 'Please select or enter a target role'),
  experienceLevel: z.enum(['student', 'fresher', '0-1', '0-2', '1-3', '3-5', '5+']),
  interviewType: z.enum(['technical', 'behavioral', 'hr', 'mixed', 'coding']),
  interviewRound: z.enum([
    'general',
    'online_assessment',
    'coding_round',
    'technical_round',
    'dsa',
    'sql',
    'system_design',
    'hr',
  ]),
  preferredLanguage: z.enum(['java', 'python', 'cpp', 'javascript', 'c', '']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced', 'easy', 'medium', 'hard']),
  questionCount: z.number().int().min(3).max(10),
  durationMinutes: z.number().int().min(10).max(60),
  jobDescription: z.string().max(2000).optional(),
  focusSkillsInput: z.string().optional(),
  avoidTopicsInput: z.string().optional(),
});

type SetupFormData = z.infer<typeof setupSchema>;

const TARGET_COMPANIES = [
  'Google',
  'Amazon',
  'Microsoft',
  'Meta',
  'Apple',
  'Adobe',
  'JPMorgan Chase',
  'TCS',
  'Infosys',
  'Wipro',
  'Accenture',
  'Cognizant',
  'Capgemini',
  'Deloitte',
  'Flipkart',
  'Paytm',
  'Zomato',
];

const PRESET_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Java Developer',
  'Software Engineer',
  'Data Analyst',
  'Product Manager',
  'DevOps Engineer',
  'Custom Role',
];

const EXPERIENCE_LEVELS = [
  { id: 'fresher', title: 'Fresher', desc: 'Campus placement / graduate fundamentals & core CS concepts' },
  { id: '0-1', title: '0–1 Year', desc: 'Entry-level practical coding, debugging & foundational frameworks' },
  { id: '1-3', title: '1–3 Years', desc: 'Production coding, DSA optimization, APIs & ownership' },
  { id: '3-5', title: '3–5 Years', desc: 'Architecture, trade-offs, system scalability & leadership' },
];

const INTERVIEW_TYPES = [
  { id: 'technical', title: 'Technical', desc: 'Coding concepts, architectures, languages & technical problem solving' },
  { id: 'coding', title: 'Live Coding', desc: 'Interactive Monaco IDE coding problems with Judge0 test case execution' },
  { id: 'behavioral', title: 'Behavioral', desc: 'Teamwork, conflict resolution, project leadership & STAR stories' },
  { id: 'hr', title: 'HR & Culture', desc: 'Career aspirations, motivation, work style & communication' },
  { id: 'mixed', title: 'Mixed Mock', desc: 'A holistic blend: warm-up HR, technical depth, and coding/behavioral' },
];

const INTERVIEW_ROUNDS = [
  { id: 'online_assessment', title: 'Online Assessment' },
  { id: 'coding_round', title: 'Coding Round' },
  { id: 'technical_round', title: 'Technical Round' },
  { id: 'dsa', title: 'DSA' },
  { id: 'sql', title: 'SQL' },
  { id: 'system_design', title: 'System Design' },
  { id: 'hr', title: 'HR' },
];

const DIFFICULTIES = [
  { id: 'easy', title: 'Easy' },
  { id: 'medium', title: 'Medium' },
  { id: 'hard', title: 'Hard' },
];

const PROGRAMMING_LANGUAGES = [
  { id: 'javascript', title: 'JavaScript' },
  { id: 'python', title: 'Python' },
  { id: 'java', title: 'Java' },
  { id: 'cpp', title: 'C++' },
  { id: 'c', title: 'C' },
];

export const InterviewSetupPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [isCustomRole, setIsCustomRole] = useState(false);
  const [isCustomCompany, setIsCustomCompany] = useState(false);
  const [companySearch, setCompanySearch] = useState('');
  const [companyDropdownOpen, setCompanyDropdownOpen] = useState(false);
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
      company: 'Amazon',
      role: 'Software Engineer',
      experienceLevel: '0-1',
      interviewType: 'technical',
      interviewRound: 'technical_round',
      preferredLanguage: 'javascript',
      difficulty: 'medium',
      questionCount: 5,
      durationMinutes: 30,
      jobDescription: '',
      focusSkillsInput: '',
      avoidTopicsInput: '',
    },
  });

  const selectedCompany = watch('company');
  const selectedRole = watch('role');
  const selectedExp = watch('experienceLevel');
  const selectedType = watch('interviewType');
  const selectedRound = watch('interviewRound');
  const selectedLanguage = watch('preferredLanguage');
  const selectedDifficulty = watch('difficulty');
  const selectedCount = watch('questionCount');
  const selectedDuration = watch('durationMinutes');

  const filteredCompanies = useMemo(() => {
    const q = companySearch.trim().toLowerCase();
    if (!q) return TARGET_COMPANIES;
    return TARGET_COMPANIES.filter((c) => c.toLowerCase().includes(q));
  }, [companySearch]);

  const handleCompanySelect = (companyName: string) => {
    setCompanyDropdownOpen(false);
    if (companyName === 'Other') {
      setIsCustomCompany(true);
      setValue('company', '');
    } else {
      setIsCustomCompany(false);
      setValue('company', companyName);
      setCompanySearch('');
    }
  };

  const handleRoleSelect = (roleName: string) => {
    if (roleName === 'Custom Role') {
      setIsCustomRole(true);
      setValue('role', '');
    } else {
      setIsCustomRole(false);
      setValue('role', roleName);
    }
  };

  const handleRoundSelect = (roundId: SetupFormData['interviewRound']) => {
    setValue('interviewRound', roundId);
    if (['online_assessment', 'coding_round', 'dsa'].includes(roundId)) {
      setValue('interviewType', 'coding');
    } else if (roundId === 'hr') {
      setValue('interviewType', 'hr');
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
        company: data.company || 'General',
        role: data.role,
        experienceLevel: data.experienceLevel,
        interviewType: data.interviewType,
        interviewRound: data.interviewRound,
        preferredLanguage: data.preferredLanguage,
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
          Customize company, role, round, and difficulty to match your upcoming real-world job interview.
        </p>
      </div>

      {/* Stepper Indicator */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { step: 1, label: 'Company, Role & Exp' },
          { step: 2, label: 'Round & Difficulty' },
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
        {/* Step 1: Company, Role & Experience */}
        {currentStep === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            {/* Target Company Searchable Card */}
            <Card className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                <h3 className="font-display text-base font-bold text-[#172033] flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-[#315EFB]" />
                  Select Your Target Company
                </h3>
                <span className="text-xs font-bold text-[#315EFB] bg-[#EEF2FE] px-2.5 py-1 rounded-lg">
                  Selected: {isCustomCompany ? selectedCompany || 'Custom' : selectedCompany}
                </span>
              </div>

              {/* Searchable Dropdown Input */}
              <div className="relative mb-4">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#758097]" />
                <input
                  type="text"
                  value={companySearch}
                  onFocus={() => setCompanyDropdownOpen(true)}
                  onChange={(e) => {
                    setCompanySearch(e.target.value);
                    setCompanyDropdownOpen(true);
                  }}
                  placeholder="Search companies (e.g. Amazon, JPMorgan Chase, Cognizant, Infosys)..."
                  className="w-full rounded-xl border border-[#E7EAF1] bg-white pl-10 pr-4 py-2.5 text-sm text-[#172033] placeholder:text-[#9AA4B2] focus:border-[#315EFB] focus:outline-none focus:ring-2 focus:ring-[#315EFB]/15"
                />
                {companyDropdownOpen && (
                  <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-[#E7EAF1] bg-white p-1.5 shadow-lg">
                    {filteredCompanies.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleCompanySelect(c)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                          selectedCompany === c && !isCustomCompany
                            ? 'bg-[#EEF2FE] text-[#315EFB]'
                            : 'text-[#172033] hover:bg-[#F7F8FC]'
                        }`}
                      >
                        <span>{c}</span>
                        {selectedCompany === c && !isCustomCompany && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleCompanySelect('Other')}
                      className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-bold text-[#315EFB] hover:bg-[#EEF2FE]/60 border-t border-[#E7EAF1] mt-1 pt-2"
                    >
                      <span>+ Other (Enter custom company)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Company Selection Pills */}
              <div className="flex flex-wrap gap-2">
                {TARGET_COMPANIES.slice(0, 12).map((c) => {
                  const active = !isCustomCompany && selectedCompany === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => handleCompanySelect(c)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'border-[#315EFB] bg-[#EEF2FE] text-[#315EFB] ring-1 ring-[#315EFB]'
                          : 'border-[#E7EAF1] bg-white text-[#172033] hover:border-[#CBD5E1]'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleCompanySelect('Other')}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    isCustomCompany
                      ? 'border-[#315EFB] bg-[#EEF2FE] text-[#315EFB] ring-1 ring-[#315EFB]'
                      : 'border-[#E7EAF1] bg-white text-[#758097] hover:border-[#CBD5E1]'
                  }`}
                >
                  Other (Custom)
                </button>
              </div>

              {isCustomCompany && (
                <div className="mt-4">
                  <Input
                    placeholder="Enter custom company name (e.g. Stripe, Atlassian, Goldman Sachs)"
                    {...register('company')}
                    error={errors.company?.message}
                    autoFocus
                  />
                </div>
              )}
            </Card>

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
                      className={`rounded-xl border p-3.5 text-left text-sm font-semibold transition-all cursor-pointer ${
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
                    className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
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

        {/* Step 2: Interview Round, Type & Difficulty */}
        {currentStep === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-6"
          >
            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-[#315EFB]" />
                Select Interview Round
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {INTERVIEW_ROUNDS.map((round) => (
                  <button
                    key={round.id}
                    type="button"
                    onClick={() => handleRoundSelect(round.id as SetupFormData['interviewRound'])}
                    className={`rounded-xl border p-3 text-center text-xs font-bold transition-all cursor-pointer ${
                      selectedRound === round.id
                        ? 'border-[#315EFB] bg-[#EEF2FE] text-[#315EFB] ring-1 ring-[#315EFB]'
                        : 'border-[#E7EAF1] bg-white text-[#172033] hover:border-[#CBD5E1]'
                    }`}
                  >
                    {round.title}
                  </button>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-display text-base font-bold text-[#172033] mb-4 flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#315EFB]" />
                Select Interview Mode
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {INTERVIEW_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setValue('interviewType', type.id as any)}
                    className={`rounded-xl border p-4 text-left transition-all cursor-pointer ${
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
                    className={`rounded-xl border p-4 text-center font-bold text-sm transition-all cursor-pointer ${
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

        {/* Step 3: Format, Language & Context */}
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
                Interview Format & Language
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
                        className={`flex-1 rounded-xl border py-2.5 text-center text-sm font-bold transition-all cursor-pointer ${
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
                        className={`flex-1 rounded-xl border py-2.5 text-center text-sm font-bold transition-all cursor-pointer ${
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

              {/* Preferred Programming Language */}
              <div className="mt-6">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#4B5565] uppercase tracking-wider mb-2">
                  <Code2 className="h-3.5 w-3.5 text-[#315EFB]" />
                  <span>Preferred Programming Language (for Coding Questions)</span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PROGRAMMING_LANGUAGES.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setValue('preferredLanguage', lang.id as any)}
                      className={`rounded-xl border py-2.5 text-center text-xs font-bold transition-all cursor-pointer ${
                        selectedLanguage === lang.id
                          ? 'border-[#315EFB] bg-[#EEF2FE] text-[#315EFB] ring-1 ring-[#315EFB]'
                          : 'border-[#E7EAF1] bg-white text-[#172033] hover:border-[#CBD5E1]'
                      }`}
                    >
                      {lang.title}
                    </button>
                  ))}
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
                    placeholder="e.g. React 18, System Design, Spring Boot"
                    {...register('focusSkillsInput')}
                  />
                  <Input
                    label="Topics to Avoid (Comma separated)"
                    placeholder="e.g. Dynamic Programming, Graph Theory"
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
                <span className="font-bold text-[#315EFB] px-2.5 py-1 bg-white rounded-lg border border-[#315EFB]/30">
                  Company: {selectedCompany || 'General'}
                </span>
                <span className="font-bold text-[#172033] px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1]">
                  Role: {selectedRole || 'Custom'}
                </span>
                <span className="capitalize px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  Round: {selectedRound.replace(/_/g, ' ')}
                </span>
                <span className="capitalize px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  Level: {selectedExp}
                </span>
                <span className="capitalize px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  Mode: {selectedType}
                </span>
                <span className="capitalize px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                  Difficulty: {selectedDifficulty}
                </span>
                {selectedLanguage && (
                  <span className="uppercase px-2.5 py-1 bg-white rounded-lg border border-[#E7EAF1] text-[#4B5565]">
                    Lang: {selectedLanguage}
                  </span>
                )}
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
