import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  User as UserIcon,
  Lock,
  Trash2,
  LogOut,
  Save,
  CheckCircle2,
  AlertCircle,
  Briefcase,
  GraduationCap,
  Sparkles,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useAuth } from '@/features/auth/AuthContext';
import type { ApiResponse } from '@/types';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  targetRole: z.string().optional(),
  experienceLevel: z.enum(['student', '0-2', '3-5', '5+', '']),
  skillsInput: z.string().optional(),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must include at least one uppercase letter')
    .regex(/[a-z]/, 'Must include at least one lowercase letter')
    .regex(/[0-9]/, 'Must include at least one number'),
});

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

export const ProfilePage: React.FC = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [profileSuccess, setProfileSuccess] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Profile Form
  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { errors: profileErrors, isSubmitting: isSubmittingProfile },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      targetRole: user?.targetRole || '',
      experienceLevel: (user?.experienceLevel as any) || '',
      skillsInput: user?.skills?.join(', ') || '',
    },
  });

  // Password Form
  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    formState: { errors: passwordErrors, isSubmitting: isSubmittingPassword },
  } = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
  });

  const onUpdateProfile = async (data: ProfileFormData) => {
    try {
      setProfileError(null);
      setProfileSuccess(false);

      const skills = data.skillsInput
        ? data.skillsInput.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      await updateUser({
        name: data.name,
        targetRole: data.targetRole,
        experienceLevel: data.experienceLevel as any,
        skills,
      });

      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 4000);
    } catch (err: any) {
      setProfileError(err.message || 'Failed to update profile.');
    }
  };

  const onChangePassword = async (data: PasswordFormData) => {
    try {
      setPasswordError(null);
      setPasswordSuccess(false);

      await api.patch('/auth/password', data);

      setPasswordSuccess(true);
      resetPasswordForm();
      setTimeout(() => setPasswordSuccess(false), 4000);
    } catch (err: any) {
      setPasswordError(err.message || 'Failed to change password.');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      setIsDeleting(true);
      await api.delete('/users/me');
      await logout();
      navigate('/login');
    } catch (err: any) {
      console.error('Delete account failed:', err);
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-16">
      {/* Header */}
      <div>
        <h2 className="font-display text-3xl font-extrabold text-[#1B254B]">
          Profile & Account Settings
        </h2>
        <p className="mt-1 text-sm text-[#8B98B0]">
          Manage your personal details, target role preferences, and security settings.
        </p>
      </div>

      {/* Profile Details Card */}
      <Card className="p-7 sm:p-9 shadow-[0_12px_35px_-8px_rgba(45,85,200,0.06)]">
        <CardHeader className="p-0 pb-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EDF3FF] text-[#2662F0] shadow-xs">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <CardTitle className="text-lg font-bold text-[#1B254B]">
                Candidate Information
              </CardTitle>
              <CardDescription className="text-xs text-[#8B98B0]">
                Used by Gemini AI to personalize interview questions and context
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {profileSuccess && (
            <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-700 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Profile updated successfully!</span>
            </div>
          )}

          {profileError && (
            <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs font-semibold text-red-700 flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                {...registerProfile('name')}
                error={profileErrors.name?.message}
              />
              <Input
                label="Email Address"
                value={user?.email || ''}
                disabled
                helperText="Email cannot be changed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Target Job Role"
                placeholder="e.g. Senior Full Stack Engineer"
                {...registerProfile('targetRole')}
              />

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#4A5568]">
                  Experience Level
                </label>
                <select
                  {...registerProfile('experienceLevel')}
                  className="h-12 w-full rounded-2xl border border-[#E2E8F0] bg-white px-4 text-sm font-medium text-[#1B254B] focus:border-[#2662F0] focus:outline-none shadow-2xs"
                >
                  <option value="">Select Level</option>
                  <option value="student">Student / Fresher</option>
                  <option value="0-2">Junior (0–2 years)</option>
                  <option value="3-5">Mid-Level (3–5 years)</option>
                  <option value="5+">Senior (5+ years)</option>
                </select>
              </div>
            </div>

            <Input
              label="Core Skills & Technologies (Comma-separated)"
              placeholder="e.g. React, TypeScript, Node.js, GraphQL, PostgreSQL"
              {...registerProfile('skillsInput')}
              helperText="These skills inform question generation for technical mock sessions"
            />

            <div className="flex justify-end pt-2">
              <Button type="submit" isLoading={isSubmittingProfile} className="gap-2">
                <Save className="h-4 w-4" />
                <span>Save Profile Changes</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Password Change Card */}
      <Card className="p-6 sm:p-8 shadow-xs">
        <CardHeader className="p-0 pb-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF6EB] text-[#E8A23B]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-[#172033]">
                Change Password
              </CardTitle>
              <CardDescription className="text-xs text-[#758097]">
                Keep your account secure with a strong password
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {passwordSuccess && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Password updated successfully!</span>
            </div>
          )}

          {passwordError && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{passwordError}</span>
            </div>
          )}

          <form onSubmit={handlePasswordSubmit(onChangePassword)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Current Password"
                type="password"
                placeholder="••••••••"
                {...registerPassword('currentPassword')}
                error={passwordErrors.currentPassword?.message}
              />

              <Input
                label="New Password"
                type="password"
                placeholder="••••••••"
                {...registerPassword('newPassword')}
                error={passwordErrors.newPassword?.message}
                helperText="Must be 8+ characters with uppercase, lowercase & number"
              />
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                variant="secondary"
                isLoading={isSubmittingPassword}
                className="gap-2"
              >
                <Lock className="h-4 w-4" />
                <span>Update Password</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border border-rose-200 p-6 sm:p-8 bg-rose-50/20 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-display text-base font-bold text-rose-800">
              Danger Zone
            </h4>
            <p className="mt-1 text-xs text-[#758097] max-w-lg">
              Permanently delete your account, saved mock interview sessions, questions, and evaluation records. This action cannot be reversed.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLogout}
              className="gap-1.5 text-xs font-semibold text-[#758097]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Log Out</span>
            </Button>

            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              className="gap-1.5 text-xs font-bold"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Account</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* Delete Account Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteAccount}
        title="Permanently Delete Your Account?"
        description="This will delete your user account and all your interview sessions, questions, evaluations, and analytics history. Are you absolutely sure?"
        confirmLabel="Yes, Delete Everything"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default ProfilePage;
