import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, Mail, ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/common/Logo';
import { useAuth } from '@/features/auth/AuthContext';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      setAuthError(null);
      await login(data);
      navigate(from, { replace: true });
    } catch (err: any) {
      setAuthError(err.message || 'Invalid email or password. Please try again.');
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
            Welcome Back
          </h2>
          <p className="mt-1.5 text-sm text-[#8B98B0]">
            Log in to continue your AI mock interview training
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
                label="Email Address"
                type="email"
                placeholder="you@company.com"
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
                  autoComplete="current-password"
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
            </div>

            <Button
              type="submit"
              className="mt-6 w-full py-6 text-sm font-bold rounded-2xl shadow-[0_6px_22px_rgba(38,98,240,0.3)] cursor-pointer"
              isLoading={isSubmitting}
            >
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </form>

          <div className="mt-6 text-center text-xs text-[#8B98B0]">
            Don't have an account?{' '}
            <Link to="/register" className="font-bold text-[#2662F0] hover:underline">
              Create an account
            </Link>
          </div>
        </div>

        {/* Guest helper notice */}
        <div className="mt-6 rounded-2xl border border-[#EDF2F9] bg-white/80 p-4 text-center text-xs font-medium text-[#8B98B0]">
          <span>Tip: Test credentials: <strong className="text-[#2662F0]">test@example.com</strong> / <strong className="text-[#2662F0]">Password123!</strong></span>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
