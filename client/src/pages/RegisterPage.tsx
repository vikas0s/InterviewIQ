import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  Check,
  X,
  ArrowRight,
  Mail,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/common/Logo';
import { useAuth } from '@/features/auth/AuthContext';

const gmailRegex = /^[a-zA-Z0-9._%+-]+@(gmail\.com|googlemail\.com)$/i;

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z
    .string()
    .email('Please enter a valid email address')
    .toLowerCase()
    .refine((val) => gmailRegex.test(val), {
      message: 'Only Gmail accounts (@gmail.com) are allowed to create an account',
    }),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must include at least one uppercase letter')
    .regex(/[a-z]/, 'Must include at least one lowercase letter')
    .regex(/[0-9]/, 'Must include at least one number'),
});

type RegisterFormData = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [registeredName, setRegisteredName] = useState<string>('');
  const [isCheckingVerification, setIsCheckingVerification] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const {
    register: registerAuth,
    loginWithGoogle,
    registerWithFirebase,
    completeFirebaseRegistration,
    resendVerification,
    isFirebaseReady,
  } = useAuth();

  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  const passwordValue = watch('password', '');

  // Password requirements checklist
  const hasMinLen = passwordValue.length >= 8;
  const hasUpper = /[A-Z]/.test(passwordValue);
  const hasLower = /[a-z]/.test(passwordValue);
  const hasNumber = /[0-9]/.test(passwordValue);

  const onSubmit = async (data: RegisterFormData) => {
    try {
      setAuthError(null);
      setResendSuccess(false);

      if (isFirebaseReady) {
        // Sign up with Firebase Auth & send verification link to Gmail
        await registerWithFirebase(data);
        setPendingVerificationEmail(data.email);
        setRegisteredName(data.name);
      } else {
        // Fallback standard register
        await registerAuth(data);
        navigate('/dashboard');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed. Please try again.');
    }
  };

  const handleGoogleSignUp = async () => {
    try {
      setAuthError(null);
      setIsGoogleLoading(true);
      await loginWithGoogle();
      navigate('/dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Google sign up failed. Only verified Gmail is allowed.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    try {
      setAuthError(null);
      setIsCheckingVerification(true);
      await completeFirebaseRegistration(registeredName);
      navigate('/dashboard');
    } catch (err: any) {
      setAuthError(
        err.message ||
          'Your Gmail has not been verified yet. Please click the link sent to your inbox and retry.'
      );
    } finally {
      setIsCheckingVerification(false);
    }
  };

  const handleResendVerification = async () => {
    try {
      setAuthError(null);
      setIsResending(true);
      await resendVerification();
      setResendSuccess(true);
      setTimeout(() => setResendSuccess(false), 5000);
    } catch (err: any) {
      setAuthError(err.message || 'Failed to resend verification email.');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F7FE] px-4 py-12 selection:bg-[#2662F0]/15 selection:text-[#2662F0]">
      <div className="w-full max-w-md">
        {/* Brand Header */}
        <div className="mb-8 text-center">
          <Link to="/" className="inline-block">
            <Logo size="lg" />
          </Link>
          <h2 className="mt-6 font-display text-3xl font-extrabold tracking-tight text-[#1B254B]">
            Create Your Account
          </h2>
          <p className="mt-1.5 text-sm text-[#8B98B0]">
            AI mock interview training — Verified Gmail required
          </p>
        </div>

        {/* Card Form */}
        <div className="rounded-3xl border border-[#EDF2F9] bg-white p-8 sm:p-9 shadow-[0_15px_40px_-10px_rgba(45,85,200,0.08)]">
          {/* Email Verification Pending State */}
          {pendingVerificationEmail ? (
            <div className="text-center py-2 animate-in fade-in">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-[#2662F0] mb-4 ring-8 ring-blue-50/50">
                <Mail className="h-8 w-8 animate-pulse" />
              </div>

              <h3 className="text-xl font-bold text-[#1B254B]">Verify Your Gmail Address</h3>
              <p className="mt-2 text-xs text-[#8B98B0] leading-relaxed">
                We sent a verification link to{' '}
                <strong className="text-[#1B254B] font-semibold">{pendingVerificationEmail}</strong>.
                Only verified Gmail accounts can create an account on InterviewIQ AI.
              </p>

              {authError && (
                <div className="mt-4 flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-3 text-left text-xs font-medium text-amber-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              {resendSuccess && (
                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  Verification email resent! Check your inbox or spam folder.
                </div>
              )}

              <div className="mt-6 space-y-3">
                <Button
                  type="button"
                  onClick={handleCheckEmailVerified}
                  isLoading={isCheckingVerification}
                  className="w-full py-5 text-sm font-bold rounded-2xl shadow-[0_6px_22px_rgba(38,98,240,0.3)] cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 mr-1.5" />
                  <span>I've Verified My Email</span>
                </Button>

                <div className="flex items-center justify-between gap-2 pt-2 text-xs">
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={isResending}
                    className="flex items-center gap-1 font-semibold text-[#2662F0] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isResending ? 'animate-spin' : ''}`} />
                    <span>Resend Email</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPendingVerificationEmail(null);
                      setAuthError(null);
                    }}
                    className="font-medium text-[#8B98B0] hover:text-[#1B254B] cursor-pointer"
                  >
                    Use different email
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Google Verified Gmail Sign Up */}
              <div>
                <button
                  type="button"
                  onClick={handleGoogleSignUp}
                  disabled={isGoogleLoading || isSubmitting}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-2xl border border-[#EDF2F9] bg-[#F8FAFC] hover:bg-slate-100 text-[#1B254B] text-sm font-bold transition shadow-sm hover:shadow cursor-pointer disabled:opacity-60"
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>{isGoogleLoading ? 'Connecting to Google...' : 'Sign up with Google (Gmail)'}</span>
                </button>

                <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[11px] text-[#8B98B0]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#38C172]" />
                  <span>Instant verified Gmail authentication</span>
                </div>
              </div>

              {/* Divider */}
              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#EDF2F9]"></div>
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-3 text-[#8B98B0] font-semibold text-[10px] tracking-wider">
                    Or register with Gmail address
                  </span>
                </div>
              </div>

              {authError && (
                <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 animate-in fade-in">
                  {authError}
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Input
                    label="Full Name"
                    placeholder="Alex Morgan"
                    {...register('name')}
                    error={errors.name?.message}
                    autoComplete="name"
                  />
                </div>

                <div>
                  <Input
                    label="Gmail Address"
                    type="email"
                    placeholder="yourname@gmail.com"
                    {...register('email')}
                    error={errors.email?.message}
                    autoComplete="email"
                  />
                  <p className="mt-1 text-[11px] text-[#8B98B0] flex items-center gap-1">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#2662F0]" />
                    Must be a valid <strong>@gmail.com</strong> address
                  </p>
                </div>

                <div>
                  <div className="relative">
                    <Input
                      label="Password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="••••••••"
                      {...register('password')}
                      error={errors.password?.message}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-9 text-[#8B98B0] hover:text-[#1B254B] cursor-pointer"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>

                  {/* Password Strength Checklist */}
                  <div className="mt-3 grid grid-cols-2 gap-2 rounded-2xl bg-[#F4F7FE] p-3 text-[11px] font-bold text-[#4A5568] border border-[#EDF2F9]">
                    <div className="flex items-center gap-1.5">
                      {hasMinLen ? (
                        <Check className="h-3.5 w-3.5 text-[#38C172]" />
                      ) : (
                        <X className="h-3.5 w-3.5 text-[#CBD5E1]" />
                      )}
                      <span className={hasMinLen ? 'text-[#38C172] font-bold' : ''}>
                        8+ characters
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {hasUpper ? (
                        <Check className="h-3.5 w-3.5 text-[#38C172]" />
                      ) : (
                        <X className="h-3.5 w-3.5 text-[#CBD5E1]" />
                      )}
                      <span className={hasUpper ? 'text-[#38C172] font-bold' : ''}>
                        1 uppercase letter
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {hasLower ? (
                        <Check className="h-3.5 w-3.5 text-[#38C172]" />
                      ) : (
                        <X className="h-3.5 w-3.5 text-[#CBD5E1]" />
                      )}
                      <span className={hasLower ? 'text-[#38C172] font-bold' : ''}>
                        1 lowercase letter
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {hasNumber ? (
                        <Check className="h-3.5 w-3.5 text-[#38C172]" />
                      ) : (
                        <X className="h-3.5 w-3.5 text-[#CBD5E1]" />
                      )}
                      <span className={hasNumber ? 'text-[#38C172] font-bold' : ''}>
                        1 number
                      </span>
                    </div>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="mt-6 w-full py-6 text-sm font-bold rounded-2xl shadow-[0_6px_22px_rgba(38,98,240,0.3)] cursor-pointer"
                  isLoading={isSubmitting}
                >
                  <span>Create Account</span>
                  <ArrowRight className="h-4 w-4 ml-1" />
                </Button>
              </form>
            </>
          )}

          <div className="mt-6 text-center text-xs text-[#8B98B0]">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-[#2662F0] hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
