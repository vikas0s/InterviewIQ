import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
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
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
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

  const handleGoogleLogin = async () => {
    try {
      setAuthError(null);
      setIsGoogleLoading(true);
      await loginWithGoogle();
      navigate(from, { replace: true });
    } catch (err: any) {
      setAuthError(err.message || 'Google authentication failed. Only verified Gmail is allowed.');
    } finally {
      setIsGoogleLoading(false);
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
          {/* Google Sign-in Button */}
          <div>
            <button
              type="button"
              onClick={handleGoogleLogin}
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
              <span>{isGoogleLoading ? 'Connecting to Google...' : 'Continue with Google (Gmail)'}</span>
            </button>

            <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-[#8B98B0]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#38C172]" />
              <span>Verified Gmail authentication</span>
            </div>
          </div>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#EDF2F9]"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-3 text-[#8B98B0] font-semibold text-[10px] tracking-wider">
                Or sign in with email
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
                label="Email Address"
                type="email"
                placeholder="you@gmail.com"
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
