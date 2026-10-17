import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Check, X, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/common/Logo';
import { useAuth } from '@/features/auth/AuthContext';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email address').toLowerCase(),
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
  const { register: registerAuth } = useAuth();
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
      await registerAuth(data);
      navigate('/dashboard');
    } catch (err: any) {
      setAuthError(err.message || 'Registration failed. Please try again.');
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
            Start practicing AI job interviews in seconds
          </p>
        </div>

        {/* Card Form */}
        <div className="rounded-3xl border border-[#EDF2F9] bg-white p-8 sm:p-9 shadow-[0_15px_40px_-10px_rgba(45,85,200,0.08)]">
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
                label="Email Address"
                type="email"
                placeholder="alex@example.com"
                {...register('email')}
                error={errors.email?.message}
                autoComplete="email"
              />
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
