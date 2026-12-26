import { useEffect, useMemo, useState, useCallback } from 'react';
import { STUDENT_AVATAR } from './data/assets';
import {
  decideAdvisorRequestApi,
  fetchAdvisorPortalRequestsApi,
  fetchCatalogApi,
  fetchStudentDashboardApi,
  logoutApi,
  markNotificationsReadApi,
  recordRejectedUploadApi,
  setSessionExpiredHandler,
  uploadCatalogApi,
  uploadTimetableApi,
  AuthApiError,
  type StudentDashboardPayload,
} from './services/api';
import {
  ACADEMIC_MAJORS,
  type AcademicPolicy,
  type ActivityItem,
  type AdminPage,
  type AdvisorPage,
  type AdvisorPortalRequest,
  type AdvisorReviewSubmission,
  type AppNotification,
  type AuthenticatedUser,
  type Course,
  type EligibilityDecision,
  type ExtractedCourseRow,
  type Language,
  type StudentCourseRecord,
  type StudentMetrics,
  type StudentPage,
  type StudentProfile,
  type TimetableSection,
  type UploadedPlanMeta,
  type UploadHistoryItem,
  type UserRole,
} from './types';
import { LoginView } from './components/LoginView';
import { AppShell } from './components/AppShell';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { DashboardView } from './components/student/DashboardView';
import { UploadStudyPlanView } from './components/student/UploadStudyPlanView';
import { AcademicProgressView } from './components/student/AcademicProgressView';
import { EligibilityView } from './components/student/EligibilityView';
import { ScheduleBuilderView } from './components/student/ScheduleBuilderView';
import { RegistrationGuideView } from './components/student/RegistrationGuideView';
import { AdminDashboardView } from './components/admin/AdminDashboardView';
import { AdvisorDashboardView } from './components/advisor/AdvisorDashboardView';

const STUDENT_PAGES: StudentPage[] = [
  'dashboard',
  'upload-plan',
  'progress',
  'eligible',
  'schedule',
  'guide',
];

const ADMIN_PAGES: AdminPage[] = [
  'overview',
  'students',
  'catalog',
  'timetable',
  'uploads',
  'profile',
];

function navigatePath(nextPath: string, replace = false) {
  if (typeof window === 'undefined') return;
  if (window.location.pathname === nextPath) return;
  if (replace) {
    window.history.replaceState({}, '', nextPath);
  } else {
    window.history.pushState({}, '', nextPath);
  }
}

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const [loginPreferredRole, setLoginPreferredRole] = useState<UserRole>('STUDENT');
  const [loginMode, setLoginMode] = useState<'login' | 'register'>('login');
  const [authNotice, setAuthNotice] = useState<{
    type: 'error' | 'info' | 'success';
    message: string;
  } | null>(null);
  const [studentPage, setStudentPage] = useState<StudentPage>('dashboard');
  const [adminPage, setAdminPage] = useState<AdminPage>('overview');
  const [advisorPage, setAdvisorPage] = useState<AdvisorPage>('requests');

  // Real persistent backend state (zero mock/seed data)
  const [catalog, setCatalog] = useState<Course[]>([]);
  const [timetable, setTimetable] = useState<TimetableSection[]>([]);
  const [policy, setPolicy] = useState<AcademicPolicy | null>(null);
  const [records, setRecords] = useState<StudentCourseRecord[]>([]);
  const [metrics, setMetrics] = useState<StudentMetrics | null>(null);
  const [eligibilityDecisions, setEligibilityDecisions] = useState<EligibilityDecision[]>([]);
  const [extractedRows, setExtractedRows] = useState<ExtractedCourseRow[]>([]);
  const [uploadedPlan, setUploadedPlan] = useState<UploadedPlanMeta | null>(null);
  const [planConfirmed, setPlanConfirmed] = useState(false);
  const [uploadHistory, setUploadHistory] = useState<UploadHistoryItem[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [advisorReviews, setAdvisorReviews] = useState<AdvisorReviewSubmission[]>([]);
  const [advisorRequests, setAdvisorRequests] = useState<AdvisorPortalRequest[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Cross-view navigation helpers
  const [focusRuleId, setFocusRuleId] = useState<string | null>(null);
  const [schedulePrefillCode, setSchedulePrefillCode] = useState<string | null>(null);

  const role: UserRole = currentUser?.role ?? 'STUDENT';

  const activeStudentProfile = useMemo<StudentProfile>(() => {
    const majorEntry = ACADEMIC_MAJORS.find((m) => m.value === currentUser?.major);
    return {
      nameEn: currentUser?.fullName || '',
      nameAr: currentUser?.fullName || '',
      email: currentUser?.email || '',
      universityId: currentUser?.universityId || '',
      majorEn: majorEntry?.labelEn || currentUser?.major || '',
      majorAr: majorEntry?.labelAr || currentUser?.major || '',
      levelEn: '',
      levelAr: '',
      gpa: metrics?.gpa ?? null,
      totalRequiredCredits: metrics?.totalRequiredCredits ?? policy?.totalRequiredCredits ?? null,
      isOnProbation: metrics?.isOnProbation ?? false,
      avatarUrl: STUDENT_AVATAR,
      upcomingSemesterEn: policy?.termLabelEn || 'Current Term',
      upcomingSemesterAr: policy?.termLabelAr || 'الفصل الحالي',
      registrationWindowEn:
        policy?.registrationWindowEn || 'Advisor review required prior to official registration.',
      registrationWindowAr:
        policy?.registrationWindowAr || 'يتطلب مراجعة المرشد قبل التسجيل الرسمي.',
    };
  }, [currentUser, metrics, policy]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const pushToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearWorkspaceData = useCallback(() => {
    setCatalog([]);
    setTimetable([]);
    setPolicy(null);
    setRecords([]);
    setMetrics(null);
    setEligibilityDecisions([]);
    setExtractedRows([]);
    setUploadedPlan(null);
    setPlanConfirmed(false);
    setUploadHistory([]);
    setNotifications([]);
    setActivity([]);
    setAdvisorReviews([]);
    setAdvisorRequests([]);
  }, []);

  const applyStudentDashboardPayload = useCallback((data: StudentDashboardPayload) => {
    setCurrentUser(data.user);
    setMetrics(data.metrics);
    setRecords(data.confirmedRecords);
    setExtractedRows(data.extractedRows);
    setUploadedPlan(data.uploadedPlan);
    setPlanConfirmed(data.planConfirmed);
    setNotifications(data.notifications);
    setActivity(data.activity);
    setAdvisorReviews(data.advisorReviews);
    setEligibilityDecisions(data.eligibility);
    setCatalog(data.catalog);
    setTimetable(data.timetable);
    setPolicy(data.policy);
  }, []);

  const loadStudentWorkspace = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const payload = await fetchStudentDashboardApi();
      applyStudentDashboardPayload(payload);
    } catch (err) {
      const msg =
        err instanceof AuthApiError
          ? err.message
          : lang === 'ar'
          ? 'تعذر تحميل بيانات الطالب من الخادم.'
          : 'Unable to load student academic data from server.';
      pushToast('error', msg);
    } finally {
      setLoadingWorkspace(false);
    }
  }, [applyStudentDashboardPayload, lang, pushToast]);

  const loadAdminWorkspace = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const data = await fetchCatalogApi();
      setCatalog(data.catalog);
      setTimetable(data.timetable);
      setPolicy(data.policy);
      setUploadHistory(data.uploadHistory);
    } catch (err) {
      const msg =
        err instanceof AuthApiError
          ? err.message
          : lang === 'ar'
          ? 'تعذر تحميل بيانات النظام من الخادم.'
          : 'Unable to load system data from server.';
      pushToast('error', msg);
    } finally {
      setLoadingWorkspace(false);
    }
  }, [lang, pushToast]);

  const loadAdvisorWorkspace = useCallback(async () => {
    setLoadingWorkspace(true);
    try {
      const data = await fetchAdvisorPortalRequestsApi();
      setAdvisorRequests(data.requests);
    } catch (err) {
      const msg =
        err instanceof AuthApiError
          ? err.message
          : lang === 'ar'
          ? 'تعذر تحميل طلبات الطلاب من الخادم.'
          : 'Unable to load student review requests from server.';
      pushToast('error', msg);
    } finally {
      setLoadingWorkspace(false);
    }
  }, [lang, pushToast]);

  // Enforce role-based URL route guard for direct URL entry & browser back/forward
  const applyRouteGuard = useCallback(
    (pathname: string, user: AuthenticatedUser | null) => {
      const p = pathname.toLowerCase();

      if (!user) {
        if (p === '/register') {
          setLoginPreferredRole('STUDENT');
          setLoginMode('register');
          return;
        }
        if (p === '/admin/login') {
          setLoginPreferredRole('ADMIN');
          setLoginMode('login');
          return;
        }
        if (p === '/advisor/login') {
          setLoginPreferredRole('ADVISOR');
          setLoginMode('login');
          return;
        }
        if (p.startsWith('/advisor')) {
          setLoginPreferredRole('ADVISOR');
          setLoginMode('login');
          setAuthNotice({
            type: 'error',
            message:
              lang === 'ar'
                ? 'الحساب غير مصرح له. يرجى تسجيل الدخول عبر بوابة المرشدين.'
                : 'Account not authorized. Please sign in through the Advisor Portal.',
          });
          navigatePath('/advisor/login', true);
          return;
        }
        if (p.startsWith('/admin')) {
          setLoginPreferredRole('ADMIN');
          setLoginMode('login');
          setAuthNotice({
            type: 'error',
            message:
              lang === 'ar'
                ? 'الحساب غير مصرح له. يرجى تسجيل الدخول عبر بوابة الإدارة.'
                : 'Account not authorized. Please sign in through the Admin Portal.',
          });
          navigatePath('/admin/login', true);
          return;
        }
        if (p.startsWith('/student')) {
          setLoginPreferredRole('STUDENT');
          setLoginMode('login');
          setAuthNotice({
            type: 'info',
            message:
              lang === 'ar'
                ? 'يرجى تسجيل الدخول للمتابعة إلى بوابة الطالب.'
                : 'Please sign in to access the Student Portal.',
          });
          navigatePath('/login', true);
          return;
        }
        setLoginPreferredRole('STUDENT');
        setLoginMode('login');
        return;
      }

      if (user.role === 'STUDENT') {
        if (p.startsWith('/admin') || p.startsWith('/advisor')) {
          setStudentPage('dashboard');
          navigatePath('/student/dashboard', true);
          pushToast(
            'error',
            lang === 'ar'
              ? 'الحساب غير مصرح له بدخول هذه البوابة.'
              : 'Account not authorized. Students cannot access admin or advisor pages.'
          );
          return;
        }
        const matched = STUDENT_PAGES.find((sp) => p === `/student/${sp}`);
        if (matched) {
          setStudentPage(matched);
        } else {
          setStudentPage('dashboard');
          navigatePath('/student/dashboard', true);
        }
        return;
      }

      if (user.role === 'ADVISOR') {
        if (p.startsWith('/student') || p.startsWith('/admin') || p === '/register' || p === '/login') {
          setAdvisorPage('requests');
          navigatePath('/advisor/requests', true);
          pushToast(
            'error',
            lang === 'ar'
              ? 'الحساب غير مصرح له بدخول هذه البوابة.'
              : 'Account not authorized. Advisors must use the Advisor Portal.'
          );
          return;
        }
        setAdvisorPage('requests');
        if (p !== '/advisor/requests') {
          navigatePath('/advisor/requests', true);
        }
        return;
      }

      // ADMIN role guard
      if (p.startsWith('/student') || p.startsWith('/advisor') || p === '/register' || p === '/login') {
        setAdminPage('overview');
        navigatePath('/admin/overview', true);
        pushToast(
          'error',
          lang === 'ar'
            ? 'الحساب غير مصرح له بدخول هذه البوابة.'
            : 'Account not authorized. Administrators must use the Admin Portal.'
        );
        return;
      }
      const matchedAdmin = ADMIN_PAGES.find((ap) => p === `/admin/${ap}`);
      if (matchedAdmin) {
        setAdminPage(matchedAdmin);
      } else {
        setAdminPage('overview');
        navigatePath('/admin/overview', true);
      }
    },
    [lang, pushToast]
  );

  // Check initial URL on mount and handle browser popstate navigation
  useEffect(() => {
    applyRouteGuard(window.location.pathname, currentUser);
    const onPopState = () => {
      applyRouteGuard(window.location.pathname, currentUser);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser, applyRouteGuard]);

  // Global session-expired callback from API client
  useEffect(() => {
    setSessionExpiredHandler((message) => {
      const prevRole = currentUser?.role ?? 'STUDENT';
      setCurrentUser(null);
      clearWorkspaceData();
      setLoginPreferredRole(prevRole);
      setLoginMode('login');
      setAuthNotice({
        type: 'error',
        message:
          lang === 'ar'
            ? 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.'
            : message || 'Session expired. Please sign in again.',
      });
      navigatePath(
        prevRole === 'ADMIN'
          ? '/admin/login'
          : prevRole === 'ADVISOR'
          ? '/advisor/login'
          : '/login',
        true
      );
    });
    return () => setSessionExpiredHandler(null);
  }, [currentUser, lang, clearWorkspaceData]);

  const eligibleCount = useMemo(
    () => eligibilityDecisions.filter((d) => d.eligible).length,
    [eligibilityDecisions]
  );

  const handleToggleLang = () => setLang((prev) => (prev === 'en' ? 'ar' : 'en'));

  const handleAuthSuccess = (user: AuthenticatedUser) => {
    setAuthNotice(null);
    clearWorkspaceData();
    setCurrentUser(user);
    if (user.role === 'ADMIN') {
      setAdminPage('overview');
      navigatePath('/admin/overview', true);
      void loadAdminWorkspace();
      pushToast(
        'success',
        lang === 'ar'
          ? 'تم تسجيل الدخول بنجاح إلى بوابة الإدارة.'
          : 'Login successful. Welcome to the Admin Portal.'
      );
    } else if (user.role === 'ADVISOR') {
      setAdvisorPage('requests');
      navigatePath('/advisor/requests', true);
      void loadAdvisorWorkspace();
      pushToast(
        'success',
        lang === 'ar'
          ? 'تم تسجيل الدخول بنجاح إلى بوابة المرشدين.'
          : 'Login successful. Welcome to the Advisor Portal.'
      );
    } else {
      setStudentPage('dashboard');
      navigatePath('/student/dashboard', true);
      void loadStudentWorkspace();
      pushToast(
        'success',
        lang === 'ar'
          ? `تم تسجيل الدخول بنجاح. مرحباً ${user.fullName}!`
          : `Login successful. Welcome back, ${user.fullName}!`
      );
    }
  };

  const handleSignOut = async (nextRole: UserRole = 'STUDENT') => {
    await logoutApi();
    setCurrentUser(null);
    clearWorkspaceData();
    setLoginPreferredRole(nextRole);
    setLoginMode('login');
    setAuthNotice(null);
    navigatePath(
      nextRole === 'ADMIN'
        ? '/admin/login'
        : nextRole === 'ADVISOR'
        ? '/advisor/login'
        : '/login',
      true
    );
  };

  const handleNavigateStudent = (page: StudentPage) => {
    setStudentPage(page);
    navigatePath(`/student/${page}`);
  };

  const handleNavigateAdmin = (page: AdminPage) => {
    setAdminPage(page);
    navigatePath(`/admin/${page}`);
  };

  const handleConfirmPlanSuccess = (payload: StudentDashboardPayload) => {
    applyStudentDashboardPayload(payload);
    pushToast(
      'success',
      lang === 'ar'
        ? 'تم تأكيد الخطة الدراسية وحفظها في قاعدة البيانات.'
        : 'Study plan confirmed and saved. Progress and eligibility updated.'
    );
  };

  const handleAddCatalogCourses = async (newCourses: Course[], fileName: string) => {
    try {
      const res = await uploadCatalogApi(newCourses, fileName);
      setCatalog(res.catalog);
      setUploadHistory(res.uploadHistory);
    } catch (err) {
      pushToast(
        'error',
        err instanceof AuthApiError
          ? err.message
          : lang === 'ar'
          ? 'تعذر حفظ دليل المواد على الخادم.'
          : 'Failed to persist uploaded catalog.'
      );
    }
  };

  const handleAddTimetableSections = async (newSections: TimetableSection[], fileName: string) => {
    try {
      const res = await uploadTimetableApi(newSections, fileName);
      setTimetable(res.timetable);
      setUploadHistory(res.uploadHistory);
    } catch (err) {
      pushToast(
        'error',
        err instanceof AuthApiError
          ? err.message
          : lang === 'ar'
          ? 'تعذر حفظ جدول الشعب على الخادم.'
          : 'Failed to persist uploaded timetable.'
      );
    }
  };

  const handleRecordRejectedUpload = async (
    type: 'catalog' | 'timetable',
    fileName: string,
    note: string
  ) => {
    try {
      const res = await recordRejectedUploadApi(type, fileName, note);
      setUploadHistory(res.uploadHistory);
    } catch {
      // Ignore history logging error
    }
  };

  const handleMarkAllRead = async () => {
    if (role === 'STUDENT') {
      try {
        await markNotificationsReadApi();
      } catch {
        // Leave optimistic update or ignore
      }
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleOpenRule = (ruleId: string) => {
    setFocusRuleId(ruleId);
    handleNavigateStudent('guide');
  };

  const handleJumpToSchedule = (courseCode: string) => {
    setSchedulePrefillCode(courseCode);
    handleNavigateStudent('schedule');
  };

  if (!currentUser) {
    return (
      <>
        <LoginView
          lang={lang}
          initialRole={loginPreferredRole}
          initialMode={loginMode}
          noticeBanner={authNotice}
          onClearNotice={() => setAuthNotice(null)}
          onNavigateAuth={(nextRole, nextMode) => {
            setLoginPreferredRole(nextRole);
            setLoginMode(nextMode);
            if (nextRole === 'ADMIN') {
              navigatePath('/admin/login');
            } else if (nextRole === 'ADVISOR') {
              navigatePath('/advisor/login');
            } else if (nextMode === 'register') {
              navigatePath('/register');
            } else {
              navigatePath('/login');
            }
          }}
          onToggleLang={handleToggleLang}
          onAuthSuccess={handleAuthSuccess}
          onToast={pushToast}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <AppShell
        lang={lang}
        onToggleLang={handleToggleLang}
        role={role}
        onSwitchRole={(next) => {
          void handleSignOut(next);
          pushToast(
            'info',
            next === 'ADMIN'
              ? lang === 'ar'
                ? 'يرجى تسجيل الدخول بحساب المسؤول للمتابعة.'
                : 'Please sign in with administrator credentials.'
              : next === 'ADVISOR'
              ? lang === 'ar'
                ? 'يرجى تسجيل الدخول بحساب المرشد الأكاديمي.'
                : 'Please sign in with academic advisor credentials.'
              : lang === 'ar'
              ? 'يرجى تسجيل الدخول بحساب الطالب.'
              : 'Please sign in with student credentials.'
          );
        }}
        onSignOut={() => void handleSignOut(role)}
        studentPage={studentPage}
        onNavigateStudent={handleNavigateStudent}
        adminPage={adminPage}
        onNavigateAdmin={handleNavigateAdmin}
        advisorPage={advisorPage}
        onNavigateAdvisor={(p) => {
          setAdvisorPage(p);
          navigatePath('/advisor/requests');
        }}
        student={activeStudentProfile}
        adminEmail={currentUser.role === 'ADMIN' ? currentUser.email : undefined}
        advisorEmail={currentUser.role === 'ADVISOR' ? currentUser.email : undefined}
        notifications={notifications}
        onMarkAllRead={() => void handleMarkAllRead()}
      >
        {loadingWorkspace ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            {lang === 'ar' ? 'جارٍ تحميل البيانات من الخادم...' : 'Loading your data from the server...'}
          </div>
        ) : role === 'STUDENT' ? (
          <>
            {studentPage === 'dashboard' && (
              <DashboardView
                lang={lang}
                student={activeStudentProfile}
                metrics={metrics}
                catalog={catalog}
                records={records}
                eligibleCount={eligibleCount}
                planConfirmed={planConfirmed}
                activity={activity}
                onNavigate={handleNavigateStudent}
              />
            )}
            {studentPage === 'upload-plan' && (
              <UploadStudyPlanView
                lang={lang}
                catalog={catalog}
                extractedRows={extractedRows}
                uploadedPlan={uploadedPlan}
                onSetExtractedRows={setExtractedRows}
                onSetUploadedPlan={setUploadedPlan}
                planConfirmed={planConfirmed}
                onConfirmPlanSuccess={handleConfirmPlanSuccess}
                onToast={pushToast}
              />
            )}
            {studentPage === 'progress' && (
              <AcademicProgressView
                lang={lang}
                student={activeStudentProfile}
                metrics={metrics}
                catalog={catalog}
                records={records}
              />
            )}
            {studentPage === 'eligible' && (
              <EligibilityView
                lang={lang}
                decisions={eligibilityDecisions}
                catalog={catalog}
                records={records}
                onOpenRule={handleOpenRule}
                onJumpToSchedule={handleJumpToSchedule}
              />
            )}
            {studentPage === 'schedule' && (
              <ScheduleBuilderView
                lang={lang}
                student={activeStudentProfile}
                catalog={catalog}
                records={records}
                timetable={timetable}
                initialSubmissions={advisorReviews}
                prefillCourseCode={schedulePrefillCode}
                onClearPrefill={() => setSchedulePrefillCode(null)}
                onOpenRule={handleOpenRule}
                onToast={pushToast}
              />
            )}
            {studentPage === 'guide' && (
              <RegistrationGuideView
                lang={lang}
                focusRuleId={focusRuleId}
                onClearFocus={() => setFocusRuleId(null)}
              />
            )}
          </>
        ) : role === 'ADVISOR' ? (
          <AdvisorDashboardView
            lang={lang}
            requests={advisorRequests}
            loading={loadingWorkspace}
            onRefresh={loadAdvisorWorkspace}
            onDecide={async (anonymousCode, requestId, decision, reply) => {
              try {
                const res = await decideAdvisorRequestApi(anonymousCode, requestId, decision, reply);
                setAdvisorRequests((prev) =>
                  prev.map((r) =>
                    r.anonymousCode === anonymousCode && r.id === requestId ? res.request : r
                  )
                );
                pushToast(
                  'success',
                  decision === 'approved'
                    ? lang === 'ar'
                      ? 'تم قبول الطلب وإرسال إشعار للطالب.'
                      : 'Request approved and student notified.'
                    : lang === 'ar'
                    ? 'تم رفض الطلب وإرسال إشعار للطالب.'
                    : 'Request rejected and student notified.'
                );
              } catch (err) {
                pushToast(
                  'error',
                  err instanceof AuthApiError
                    ? err.message
                    : lang === 'ar'
                    ? 'تعذر حفظ قرار المراجعة.'
                    : 'Failed to save advisor decision.'
                );
              }
            }}
          />
        ) : (
          <AdminDashboardView
            lang={lang}
            page={adminPage}
            adminUser={currentUser}
            onNavigate={handleNavigateAdmin}
            onSignOut={() => void handleSignOut('ADMIN')}
            catalog={catalog}
            timetable={timetable}
            uploadHistory={uploadHistory}
            onAddCatalogCourses={(courses, fileName) => void handleAddCatalogCourses(courses, fileName)}
            onAddTimetableSections={(sections, fileName) => void handleAddTimetableSections(sections, fileName)}
            onRecordRejectedUpload={(type, fileName, note) => void handleRecordRejectedUpload(type, fileName, note)}
            onToast={pushToast}
          />
        )}
      </AppShell>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
