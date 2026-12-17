'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Clock, Eye, EyeOff, Loader2, Lock, ShieldCheck, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { hospitalApi } from '@/lib/api';
import type { VerifyInvitationResult } from '@/types/hospital';

const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Administrator',
  DOCTOR: 'Doctor',
  RECEPTIONIST: 'Receptionist',
  PHARMACIST: 'Pharmacist',
  STAFF: 'Staff',
};

function AcceptInviteContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const [verifying, setVerifying] = useState(true);
  const [verifyResult, setVerifyResult] = useState<VerifyInvitationResult | null>(null);
  const [verifyError, setVerifyError] = useState('');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [activatedEmail, setActivatedEmail] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!token) {
      setVerifyResult({
        valid: false,
        status: 'INVALID',
        message: 'No invitation token was provided in this link.',
      });
      setVerifying(false);
      return;
    }

    setVerifying(true);
    setVerifyError('');

    hospitalApi
      .verifyInvitation(token)
      .then((res) => {
        if (active) setVerifyResult(res);
      })
      .catch((err) => {
        if (active) {
          setVerifyError(err instanceof Error ? err.message : 'Unable to verify invitation right now.');
        }
      })
      .finally(() => {
        if (active) setVerifying(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const isFormValid = hasMinLength && hasUpper && hasLower && hasNumber && passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!hasMinLength || !hasUpper || !hasLower || !hasNumber) {
      setSubmitError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
      return;
    }
    if (!passwordsMatch) {
      setSubmitError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await hospitalApi.acceptInvitation({
        token,
        password,
        confirmPassword,
      });
      setActivatedEmail(result.user.email);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to activate account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#2457A7] via-[#1E4A8E] to-[#16335F] flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex h-16 w-16 items-center justify-center border-2 border-white bg-white text-lg font-bold text-[#2457A7] rounded-xl shadow-lg">
            ERP
          </div>
          <h1 className="text-3xl font-extrabold text-white mt-3">HOPE ERP</h1>
          <p className="text-white/80 text-sm mt-1">Staff Account Activation</p>
        </div>

        <div className="bg-white rounded-xl shadow-2xl p-7 border border-[#E2E8F0]">
          {/* Loading State */}
          {verifying && (
            <div className="py-10 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-[#2457A7] mx-auto" />
              <p className="text-sm font-medium text-[#263548]">Verifying your invitation link...</p>
            </div>
          )}

          {/* Network / API Error */}
          {!verifying && verifyError && (
            <div className="space-y-4 text-center py-4">
              <AlertCircle className="h-10 w-10 text-red-500 mx-auto" />
              <h2 className="text-xl font-bold text-[#263548]">Verification Error</h2>
              <p className="text-sm text-gray-600">{verifyError}</p>
              <div className="pt-2">
                <Link href="/login">
                  <Button variant="outline" className="w-full">
                    Return to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Activation Success State */}
          {!verifying && activatedEmail && (
            <div className="space-y-4 text-center py-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 mx-auto">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="text-2xl font-bold text-[#263548]">Account Activated</h2>
              <p className="text-sm text-gray-600">
                Your HOPE ERP account for <strong>{activatedEmail}</strong> is now active. You can sign in using the password you just created.
              </p>
              <div className="pt-2">
                <Link href="/login">
                  <Button className="w-full bg-[#2457A7] hover:bg-[#1E4A8E] text-white">
                    Proceed to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Invalid / Expired / Revoked / Already Accepted State */}
          {!verifying && !verifyError && !activatedEmail && verifyResult && !verifyResult.valid && (
            <div className="space-y-4 text-center py-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 mx-auto">
                {verifyResult.status === 'EXPIRED' ? (
                  <Clock className="h-7 w-7 text-amber-600" />
                ) : verifyResult.status === 'ACCEPTED' ? (
                  <ShieldCheck className="h-7 w-7 text-emerald-600" />
                ) : (
                  <XCircle className="h-7 w-7 text-red-600" />
                )}
              </div>
              <h2 className="text-xl font-bold text-[#263548]">
                {verifyResult.status === 'EXPIRED'
                  ? 'Invitation Expired'
                  : verifyResult.status === 'REVOKED'
                  ? 'Invitation Revoked'
                  : verifyResult.status === 'ACCEPTED'
                  ? 'Invitation Already Accepted'
                  : 'Invalid Invitation Link'}
              </h2>
              <p className="text-sm text-gray-600">
                {verifyResult.message || 'This invitation link cannot be used.'}
              </p>
              {verifyResult.status === 'EXPIRED' && verifyResult.invitation && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 text-left">
                  <div><strong>Account:</strong> {verifyResult.invitation.email}</div>
                  <div><strong>Expired on:</strong> {new Date(verifyResult.invitation.expiresAt).toLocaleString()}</div>
                </div>
              )}
              <div className="pt-2">
                <Link href="/login">
                  <Button className="w-full bg-[#2457A7] hover:bg-[#1E4A8E] text-white">
                    Go to Sign In
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Valid Pending Invitation -> Password Setup Form */}
          {!verifying && !verifyError && !activatedEmail && verifyResult?.valid && verifyResult.invitation && (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
              <div>
                <h2 className="text-2xl font-bold text-[#263548]">Set Your Password</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Complete your onboarding to activate your HOPE ERP staff account.
                </p>
              </div>

              {/* Invitation Details Summary */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 space-y-1">
                <div>
                  <span className="font-semibold text-slate-900">Name:</span> {verifyResult.invitation.name}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Email:</span> {verifyResult.invitation.email}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Role:</span>{' '}
                  {ROLE_LABELS[verifyResult.invitation.role] ?? verifyResult.invitation.role}
                  {verifyResult.invitation.department ? ` — ${verifyResult.invitation.department}` : ''}
                </div>
                <div className="text-[11px] text-slate-500 pt-1">
                  Link expires: {new Date(verifyResult.invitation.expiresAt).toLocaleString()}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <Label htmlFor="new-password">New Password *</Label>
                  <div className="relative mt-1">
                    <Input
                      id="new-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter a strong password"
                      autoComplete="new-password"
                      disabled={submitting}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <Label htmlFor="confirm-password">Confirm Password *</Label>
                  <Input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    autoComplete="new-password"
                    disabled={submitting}
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Password Policy Checklist */}
              <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-xs space-y-1">
                <p className="font-semibold text-gray-700 mb-1">Password Requirements:</p>
                <div className={hasMinLength ? 'text-emerald-700' : 'text-gray-500'}>
                  {hasMinLength ? '✓' : '○'} At least 8 characters
                </div>
                <div className={hasUpper ? 'text-emerald-700' : 'text-gray-500'}>
                  {hasUpper ? '✓' : '○'} At least one uppercase letter (A-Z)
                </div>
                <div className={hasLower ? 'text-emerald-700' : 'text-gray-500'}>
                  {hasLower ? '✓' : '○'} At least one lowercase letter (a-z)
                </div>
                <div className={hasNumber ? 'text-emerald-700' : 'text-gray-500'}>
                  {hasNumber ? '✓' : '○'} At least one number (0-9)
                </div>
                <div className={passwordsMatch ? 'text-emerald-700' : 'text-gray-500'}>
                  {passwordsMatch ? '✓' : '○'} Passwords match
                </div>
              </div>

              {submitError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                  {submitError}
                </div>
              )}

              <Button
                type="submit"
                disabled={submitting || !isFormValid}
                className="w-full bg-[#2457A7] hover:bg-[#1E4A8E] text-white"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Activating Account...
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 mr-2" />
                    Activate Account
                  </>
                )}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-[#2457A7] via-[#1E4A8E] to-[#16335F] flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl p-8 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-[#2457A7] mx-auto mb-3" />
            <p className="text-sm text-gray-600">Loading invitation...</p>
          </div>
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
