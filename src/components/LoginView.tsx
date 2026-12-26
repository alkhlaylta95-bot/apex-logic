import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  ShieldCheck,
  UserCheck,
  AlertCircle,
  Check,
  X,
} from 'lucide-react';
import { LOGIN_BACKDROP } from '../data/assets';
import {
  AuthApiError,
  loginAdminApi,
  loginAdvisorApi,
  loginStudentApi,
  registerStudentApi,
} from '../services/api';
import { ACADEMIC_MAJORS, type AuthenticatedUser, type Language, type UserRole } from '../types';
import { COPY } from '../utils/i18n';
import { ApexLogo } from './ApexLogo';

type AuthMode = 'login' | 'register';

interface LoginViewProps {
  lang: Language;
  initialRole?: UserRole;
  initialMode?: AuthMode;
  noticeBanner?: { type: 'error' | 'info' | 'success'; message: string } | null;
  onClearNotice?: () => void;
  onNavigateAuth?: (role: UserRole, mode: AuthMode) => void;
  onToggleLang: () => void;
  onAuthSuccess: (user: AuthenticatedUser) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const PASSWORD_RULES = [
  { id: 'len', labelEn: 'At least 8 characters', labelAr: '8 أحرف على الأقل', test: (pw: string) => pw.length >= 8 },
  { id: 'upper', labelEn: 'One uppercase letter', labelAr: 'حرف كبير واحد', test: (pw: string) => /[A-Z]/.test(pw) },
  { id: 'lower', labelEn: 'One lowercase letter', labelAr: 'حرف صغير واحد', test: (pw: string) => /[a-z]/.test(pw) },
  { id: 'num', labelEn: 'One number', labelAr: 'رقم واحد', test: (pw: string) => /[0-9]/.test(pw) },
  { id: 'sym', labelEn: 'One special character', labelAr: 'رمز خاص واحد', test: (pw: string) => /[^A-Za-z0-9]/.test(pw) },
];

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export const LoginView: React.FC<LoginViewProps> = ({
  lang,
  initialRole = 'STUDENT',
  initialMode = 'login',
  noticeBanner = null,
  onClearNotice,
  onNavigateAuth,
  onToggleLang,
  onAuthSuccess,
  onToast,
}) => {
  const [role, setRole] = useState<UserRole>(initialRole);
  const [mode, setMode] = useState<AuthMode>(initialRole === 'STUDENT' ? initialMode : 'login');

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [signupSuccessBanner, setSignupSuccessBanner] = useState<string | null>(null);

  // Student registration form state
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [major, setMajor] = useState<string>(ACADEMIC_MAJORS[0].value);
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showRegPw, setShowRegPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regFormError, setRegFormError] = useState<string | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  const isAr = lang === 'ar';
  const t = COPY[lang];

  useEffect(() => {
    setRole(initialRole);
    setMode(initialRole === 'STUDENT' ? initialMode : 'login');
  }, [initialRole, initialMode]);

  const switchRole = (next: UserRole) => {
    setRole(next);
    setMode('login');
    setLoginError(null);
    setSignupSuccessBanner(null);
    setLoginPassword('');
    setRegFormError(null);
    setRegErrors({});
    onClearNotice?.();
    onNavigateAuth?.(next, 'login');
  };

  const openRegister = () => {
    setRole('STUDENT');
    setMode('register');
    setLoginError(null);
    setSignupSuccessBanner(null);
    setRegFormError(null);
    setRegErrors({});
    onClearNotice?.();
    onNavigateAuth?.('STUDENT', 'register');
  };

  const openSignIn = () => {
    setMode('login');
    setRegFormError(null);
    setRegErrors({});
    setLoginError(null);
    onNavigateAuth?.('STUDENT', 'login');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setSignupSuccessBanner(null);

    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !isValidEmailFormat(trimmedEmail)) {
      setLoginError(
        isAr ? 'يرجى إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.'
      );
      return;
    }
    if (!loginPassword) {
      setLoginError(isAr ? 'يرجى إدخال كلمة المرور.' : 'Please enter your password.');
      return;
    }

    setLoginLoading(true);
    try {
      if (role === 'STUDENT') {
        const res = await loginStudentApi(trimmedEmail, loginPassword);
        onAuthSuccess(res.user);
      } else if (role === 'ADVISOR') {
        const res = await loginAdvisorApi(trimmedEmail, loginPassword);
        onAuthSuccess(res.user);
      } else {
        const res = await loginAdminApi(trimmedEmail, loginPassword);
        onAuthSuccess(res.user);
      }
    } catch (err) {
      if (err instanceof AuthApiError) {
        setLoginError(err.message);
      } else {
        setLoginError(
          isAr ? 'تعذر الاتصال بالخادم. يرجى المحاولة مرة أخرى.' : 'Unable to reach authentication server.'
        );
      }
    } finally {
      setLoginLoading(false);
    }
  };

  const validateRegistrationClient = (): Record<string, string> => {
    const errors: Record<string, string> = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = regEmail.trim();
    const trimmedId = universityId.trim().toUpperCase();

    if (!trimmedName || trimmedName.length < 3) {
      errors.fullName = isAr
        ? 'يرجى إدخال الاسم الكامل (3 أحرف على الأقل).'
        : 'Please enter your full name (at least 3 characters).';
    }
    if (!trimmedEmail) {
      errors.email = isAr ? 'البريد الجامعي مطلوب.' : 'University email is required.';
    } else if (!isValidEmailFormat(trimmedEmail)) {
      errors.email = isAr
        ? 'يرجى إدخال صيغة بريد جامعي صحيحة.'
        : 'Please enter a valid university email address.';
    }
    if (!trimmedId) {
      errors.universityId = isAr ? 'الرقم الجامعي مطلوب.' : 'University ID is required.';
    } else if (!/^[A-Z0-9-]{5,24}$/.test(trimmedId)) {
      errors.universityId = isAr
        ? 'يجب أن يتكون الرقم الجامعي من 5 إلى 24 حرفاً أو رقماً.'
        : 'University ID must be 5–24 letters, numbers, or hyphens.';
    }
    const failedPwRule = PASSWORD_RULES.find((r) => !r.test(regPassword));
    if (!regPassword) {
      errors.password = isAr ? 'كلمة المرور مطلوبة.' : 'Password is required.';
    } else if (failedPwRule) {
      errors.password = isAr
        ? `يجب أن تحقق كلمة المرور الشرط: ${failedPwRule.labelAr}.`
        : `Password requirement missing: ${failedPwRule.labelEn}.`;
    }
    if (!confirmPassword) {
      errors.confirmPassword = isAr ? 'يرجى تأكيد كلمة المرور.' : 'Please confirm your password.';
    } else if (regPassword !== confirmPassword) {
      errors.confirmPassword = isAr ? 'كلمتا المرور غير متطابقتين.' : 'Passwords do not match.';
    }
    if (!major) {
      errors.major = isAr ? 'يرجى اختيار التخصص الأكاديمي.' : 'Please select your academic major.';
    }
    return errors;
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegFormError(null);

    const validationErrors = validateRegistrationClient();
    setRegErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setRegFormError(Object.values(validationErrors)[0]);
      return;
    }

    setRegLoading(true);
    try {
      const createdEmail = regEmail.trim().toLowerCase();
      await registerStudentApi({
        fullName: fullName.trim(),
        email: createdEmail,
        universityId: universityId.trim().toUpperCase(),
        password: regPassword,
        confirmPassword,
        major,
      });

      const msg = isAr
        ? 'تم إنشاء حساب الطالب بنجاح! يمكنك الآن تسجيل الدخول ببياناتك.'
        : 'Student account created successfully! Please sign in with your new credentials.';

      onToast('success', msg);
      setSignupSuccessBanner(msg);
      setLoginEmail(createdEmail);
      setLoginPassword('');
      setLoginError(null);
      setFullName('');
      setRegEmail('');
      setUniversityId('');
      setRegPassword('');
      setConfirmPassword('');
      setRegErrors({});
      setRegFormError(null);
      setRole('STUDENT');
      setMode('login');
      onNavigateAuth?.('STUDENT', 'login');
    } catch (err) {
      if (err instanceof AuthApiError) {
        if (err.fieldErrors) setRegErrors(err.fieldErrors);
        setRegFormError(err.message);
      } else {
        setRegFormError(
          isAr ? 'تعذر الاتصال بالخادم أثناء إنشاء الحساب.' : 'Unable to reach server during registration.'
        );
      }
    } finally {
      setRegLoading(false);
    }
  };

  const clearFieldError = (field: string) => {
    if (regErrors[field]) {
      setRegErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F7FB]">
      {/* Brand Architectural Side Panel */}
      <div className="relative lg:w-[46%] xl:w-[48%] bg-[#080E1E] text-white overflow-hidden flex flex-col justify-between p-8 sm:p-12 lg:p-14 min-h-[300px] lg:min-h-screen">
        <img
          src={LOGIN_BACKDROP}
          alt="Modern university architecture interior"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#080E1E] via-[#080E1E]/75 to-[#162244]/55"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <ApexLogo variant="light" showSubtitle subtitle={t.productName} />
          <button
            type="button"
            onClick={onToggleLang}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" />
            {isAr ? t.switchToEn : t.switchToAr}
          </button>
        </div>

        <div className="relative z-10 my-10 lg:my-0 max-w-lg">
          <p className="text-sm font-medium text-[#C4B5FD] mb-3">{t.tagline}</p>
          <h1 className="font-display text-3xl sm:text-4xl xl:text-[42px] font-bold tracking-tight leading-[1.15] text-white">
            {isAr
              ? 'إرشاد أكاديمي واضح ومبني على لوائح التسجيل الرسمية.'
              : 'Transparent course advising grounded in every registration rule.'}
          </h1>
          <p className="mt-4 text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-md">
            {isAr
              ? 'ارفع خطتك الدراسية، تحقق من أهليتك للمواد، واكتب طلبك بالعربية أو الإنجليزية للحصول على حتى 3 جداول مقترحة خالية من التعارض مع تفسير كل اختيار.'
              : 'Upload your study plan, verify course eligibility, and describe your preferences in Arabic or English to explore up to 3 conflict-free preview schedules with full explanations.'}
          </p>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-white/15 pt-6 text-xs text-slate-300">
            <div>
              <div className="font-display text-base font-semibold text-white tabular-nums">R1–R9</div>
              <div className="mt-0.5 text-slate-300">
                {isAr ? 'تغطية قواعد التسجيل التسع' : 'Registration rules enforced'}
              </div>
            </div>
            <div>
              <div className="font-display text-base font-semibold text-white tabular-nums">3</div>
              <div className="mt-0.5 text-slate-300">
                {isAr ? 'جداول مقترحة للمقارنة' : 'Preview schedule options'}
              </div>
            </div>
            <div>
              <div className="font-display text-base font-semibold text-white">
                {isAr ? 'عربي / EN' : 'AR / EN'}
              </div>
              <div className="mt-0.5 text-slate-300">
                {isAr ? 'فهم الطلب باللغتين' : 'Bilingual advisor chat'}
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#A78BFA]" />
            {isAr
              ? 'لا يتم إرسال اسم الطالب أو رقمه الجامعي لنماذج الذكاء الاصطناعي'
              : 'Student name & university ID are never sent to AI models'}
          </span>
        </div>
      </div>

      {/* Form Panel */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-10 lg:p-12 overflow-y-auto">
        <div className="hidden lg:flex justify-end text-xs text-slate-500">
          <span>{t.sampleBanner}</span>
        </div>

        <div className="w-full max-w-md mx-auto my-6 lg:my-4">
          {mode === 'login' ? (
            <>
              <div className="mb-6">
                <h2 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
                  {role === 'STUDENT'
                    ? isAr
                      ? 'بوابة الطالب — تسجيل الدخول'
                      : 'Student Portal Sign In'
                    : role === 'ADVISOR'
                    ? isAr
                      ? 'بوابة المرشدين — تسجيل الدخول'
                      : 'Advisor Portal Sign In'
                    : isAr
                    ? 'بوابة الإدارة — دخول المسؤول'
                    : 'Admin Portal Sign In'}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">
                  {role === 'STUDENT'
                    ? isAr
                      ? 'سجّل الدخول بحساب الطالب الجامعي للمتابعة.'
                      : 'Sign in with your university email and password.'
                    : role === 'ADVISOR'
                    ? isAr
                      ? 'بوابة دخول مستقلة ومخصصة للمرشدين الأكاديميين لمراجعة طلبات الطلاب.'
                      : 'Dedicated portal for academic advisors to review student requests.'
                    : isAr
                    ? 'بوابة دخول مستقلة ومخصصة للمسؤولين المعتمدين فقط.'
                    : 'Dedicated sign-in reserved strictly for authorized administrators.'}
                </p>
              </div>

              {/* Separate Portal Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-xl mb-5">
                <button
                  type="button"
                  onClick={() => switchRole('STUDENT')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2 text-xs sm:text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    role === 'STUDENT'
                      ? 'bg-white text-[#0D152B] shadow-sm'
                      : 'text-slate-600 hover:text-[#0D152B]'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0 text-[#5B3FD3]" />
                  <span className="truncate">{t.studentPortal}</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchRole('ADVISOR')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2 text-xs sm:text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    role === 'ADVISOR'
                      ? 'bg-white text-[#0D152B] shadow-sm'
                      : 'text-slate-600 hover:text-[#0D152B]'
                  }`}
                >
                  <ClipboardCheck className="w-3.5 h-3.5 shrink-0 text-[#5B3FD3]" />
                  <span className="truncate">{t.advisorPortal}</span>
                </button>
                <button
                  type="button"
                  onClick={() => switchRole('ADMIN')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2 text-xs sm:text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    role === 'ADMIN'
                      ? 'bg-white text-[#0D152B] shadow-sm'
                      : 'text-slate-600 hover:text-[#0D152B]'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0 text-[#0D152B]" />
                  <span className="truncate">{t.adminPortal}</span>
                </button>
              </div>

              {noticeBanner && (
                <div
                  role={noticeBanner.type === 'error' ? 'alert' : 'status'}
                  className={`mb-4 rounded-xl border px-4 py-3 text-xs flex items-start gap-2.5 ${
                    noticeBanner.type === 'error'
                      ? 'border-red-200 bg-red-50 text-red-900'
                      : noticeBanner.type === 'success'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      : 'border-[#DDD6FE] bg-[#F5F3FF] text-[#3B268C]'
                  }`}
                >
                  {noticeBanner.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#5B3FD3] shrink-0 mt-0.5" />
                  )}
                  <span>{noticeBanner.message}</span>
                </div>
              )}

              {signupSuccessBanner && role === 'STUDENT' && (
                <div
                  role="status"
                  className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{signupSuccessBanner}</span>
                </div>
              )}

              {loginError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {role === 'STUDENT'
                      ? isAr
                        ? 'البريد الجامعي'
                        : 'University Email'
                      : role === 'ADVISOR'
                      ? isAr
                        ? 'بريد المرشد الأكاديمي'
                        : 'Advisor Email'
                      : isAr
                      ? 'بريد المسؤول'
                      : 'Admin Email'}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder={
                      role === 'STUDENT'
                        ? 'student@university.edu'
                        : role === 'ADVISOR'
                        ? 'advisor@university.edu'
                        : 'admin@university.edu'
                    }
                    value={loginEmail}
                    onChange={(e) => {
                      setLoginEmail(e.target.value);
                      setLoginError(null);
                    }}
                    required
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 focus:border-[#5B3FD3]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    {role === 'STUDENT'
                      ? isAr
                        ? 'كلمة المرور'
                        : 'Password'
                      : role === 'ADVISOR'
                      ? isAr
                        ? 'كلمة مرور المرشد'
                        : 'Advisor Password'
                      : isAr
                      ? 'كلمة مرور المسؤول'
                      : 'Admin Password'}
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showLoginPw ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => {
                        setLoginPassword(e.target.value);
                        setLoginError(null);
                      }}
                      required
                      className="w-full rounded-xl border border-slate-300 bg-white ps-3.5 pe-10 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 focus:border-[#5B3FD3]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPw((v) => !v)}
                      aria-label={showLoginPw ? 'Hide password' : 'Show password'}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#0D152B] absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
                    >
                      {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className={`w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-sm font-semibold text-white transition-colors cursor-pointer ${
                    role === 'STUDENT'
                      ? 'bg-[#5B3FD3] hover:bg-[#4A30B8]'
                      : 'bg-[#0D152B] hover:bg-[#162244]'
                  } disabled:opacity-60`}
                >
                  {loginLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isAr ? 'جارٍ التحقق...' : 'Signing in...'}</span>
                    </>
                  ) : role === 'STUDENT' ? (
                    <>
                      <span>{isAr ? 'الدخول إلى بوابة الطالب' : 'Sign In to Student Portal'}</span>
                      <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                    </>
                  ) : (
                    <>
                      <span>{isAr ? 'تسجيل الدخول' : 'Login'}</span>
                      <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                    </>
                  )}
                </button>
              </form>

              {/* Student Create Account link (strictly hidden on Admin & Advisor Portals) */}
              {role === 'STUDENT' ? (
                <p className="mt-5 text-center text-sm text-slate-600">
                  {isAr ? 'ليس لديك حساب؟ ' : "Don't have an account? "}
                  <button
                    type="button"
                    onClick={openRegister}
                    className="font-semibold text-[#5B3FD3] hover:text-[#4A30B8] hover:underline cursor-pointer"
                  >
                    {isAr ? 'إنشاء حساب' : 'Create Account'}
                  </button>
                </p>
              ) : role === 'ADVISOR' ? (
                <p className="mt-5 text-center text-xs text-slate-500">
                  {isAr
                    ? 'دخول المرشدين الأكاديميين منفصل ومقيّد بالحسابات المعتمدة فقط.'
                    : 'Advisor access is separate and restricted to authorized academic advisors.'}
                </p>
              ) : (
                <p className="mt-5 text-center text-xs text-slate-500">
                  {isAr
                    ? 'دخول الإدارة منفصل تماماً. لا يمكن إنشاء حساب مسؤول عبر التسجيل العام.'
                    : 'Administrator access is separate. Admin accounts cannot be created through public registration.'}
                </p>
              )}
            </>
          ) : (
            /* STUDENT REGISTRATION PAGE */
            <>
              <div className="mb-5">
                <h2 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
                  {isAr ? 'إنشاء حساب طالب جديد' : 'Create Student Account'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {isAr
                    ? 'سجّل بياناتك الأكاديمية للوصول إلى مرشد التسجيل الذكي من APEX LOGIC.'
                    : 'Register your student profile to access APEX LOGIC Smart Registration Advisor.'}
                </p>
              </div>

              {regFormError && (
                <div
                  role="alert"
                  className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                  <span>{regFormError}</span>
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} noValidate className="space-y-3.5">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {isAr ? 'الاسم الكامل' : 'Full Name'}
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    autoComplete="name"
                    placeholder={isAr ? 'مثال: طارق الخطيب' : 'e.g., Tariq Al-Khatib'}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError('fullName');
                    }}
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 ${
                      regErrors.fullName ? 'border-red-400' : 'border-slate-300 focus:border-[#5B3FD3]'
                    }`}
                  />
                  {regErrors.fullName && (
                    <p className="mt-1 text-xs text-red-700">{regErrors.fullName}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="reg-email"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      {isAr ? 'البريد الجامعي' : 'University Email'}
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@university.edu"
                      value={regEmail}
                      onChange={(e) => {
                        setRegEmail(e.target.value);
                        clearFieldError('email');
                      }}
                      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 ${
                        regErrors.email ? 'border-red-400' : 'border-slate-300 focus:border-[#5B3FD3]'
                      }`}
                    />
                    {regErrors.email && (
                      <p className="mt-1 text-xs text-red-700">{regErrors.email}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="reg-id"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      {isAr ? 'الرقم الجامعي' : 'University ID'}
                    </label>
                    <input
                      id="reg-id"
                      type="text"
                      placeholder="202410592"
                      value={universityId}
                      onChange={(e) => {
                        setUniversityId(e.target.value);
                        clearFieldError('universityId');
                      }}
                      className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 ${
                        regErrors.universityId
                          ? 'border-red-400'
                          : 'border-slate-300 focus:border-[#5B3FD3]'
                      }`}
                    />
                    {regErrors.universityId && (
                      <p className="mt-1 text-xs text-red-700">{regErrors.universityId}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-major"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {isAr ? 'التخصص الأكاديمي' : 'Academic Major'}
                  </label>
                  <select
                    id="reg-major"
                    value={major}
                    onChange={(e) => {
                      setMajor(e.target.value);
                      clearFieldError('major');
                    }}
                    className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 ${
                      regErrors.major ? 'border-red-400' : 'border-slate-300 focus:border-[#5B3FD3]'
                    }`}
                  >
                    {ACADEMIC_MAJORS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {isAr ? m.labelAr : m.labelEn}
                      </option>
                    ))}
                  </select>
                  {regErrors.major && (
                    <p className="mt-1 text-xs text-red-700">{regErrors.major}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {isAr ? 'كلمة المرور' : 'Password'}
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showRegPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      value={regPassword}
                      onChange={(e) => {
                        setRegPassword(e.target.value);
                        clearFieldError('password');
                      }}
                      className={`w-full rounded-xl border bg-white ps-3.5 pe-10 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 ${
                        regErrors.password
                          ? 'border-red-400'
                          : 'border-slate-300 focus:border-[#5B3FD3]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPw((v) => !v)}
                      aria-label={showRegPw ? 'Hide password' : 'Show password'}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#0D152B] absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
                    >
                      {showRegPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {regErrors.password && (
                    <p className="mt-1 text-xs text-red-700">{regErrors.password}</p>
                  )}

                  {/* Password strength checklist */}
                  <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                    {PASSWORD_RULES.map((rule) => {
                      const met = rule.test(regPassword);
                      return (
                        <li
                          key={rule.id}
                          className={`inline-flex items-center gap-1.5 ${
                            met ? 'text-emerald-700 font-medium' : 'text-slate-500'
                          }`}
                        >
                          {met ? (
                            <Check className="w-3 h-3 shrink-0" />
                          ) : (
                            <X className="w-3 h-3 shrink-0 text-slate-400" />
                          )}
                          <span>{isAr ? rule.labelAr : rule.labelEn}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    {isAr ? 'تأكيد كلمة المرور' : 'Confirm Password'}
                  </label>
                  <div className="relative">
                    <input
                      id="reg-confirm-password"
                      type={showConfirmPw ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError('confirmPassword');
                      }}
                      className={`w-full rounded-xl border bg-white ps-3.5 pe-10 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 ${
                        regErrors.confirmPassword
                          ? 'border-red-400'
                          : 'border-slate-300 focus:border-[#5B3FD3]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#0D152B] absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
                    >
                      {showConfirmPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {regErrors.confirmPassword && (
                    <p className="mt-1 text-xs text-red-700">{regErrors.confirmPassword}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={regLoading}
                  className="w-full mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#5B3FD3] hover:bg-[#4A30B8] py-3 px-4 text-sm font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
                >
                  {regLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{isAr ? 'جارٍ إنشاء الحساب...' : 'Creating Account...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isAr ? 'إنشاء حساب طالب' : 'Create Student Account'}</span>
                      <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                    </>
                  )}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-slate-600">
                {isAr ? 'لديك حساب بالفعل؟ ' : 'Already have an account? '}
                <button
                  type="button"
                  onClick={openSignIn}
                  className="font-semibold text-[#5B3FD3] hover:text-[#4A30B8] hover:underline cursor-pointer"
                >
                  {isAr ? 'تسجيل الدخول' : 'Sign In'}
                </button>
              </p>
            </>
          )}

          <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600 leading-relaxed">
            <div className="font-semibold text-[#0D152B] mb-1">
              {isAr ? 'ملاحظة الخصوصية والأمان' : 'Advisory & Security Notice'}
            </div>
            <p>
              {isAr
                ? 'تُشفّر كلمات المرور بأمان على الخادم ولا يتم إرسال اسم الطالب أو رقمه الجامعي إلى أي نموذج ذكاء اصطناعي. يقوم النظام باقتراح الجداول فقط ولا يسجّل الطالب تلقائياً.'
                : 'Passwords are hashed securely on the server, and student names or university IDs are never sent to AI models. APEX LOGIC suggests schedules only and never registers students automatically.'}
            </p>
          </div>
        </div>

        <footer className="text-center lg:text-start text-xs text-slate-500 border-t border-slate-200 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <span>{t.footer.rights}</span>
          <span>{t.tagline}</span>
        </footer>
      </div>
    </div>
  );
};
