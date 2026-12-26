import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  FileUp,
  TrendingUp,
  CheckSquare,
  CalendarRange,
  BookOpen,
  Bell,
  Globe,
  Menu,
  X,
  LogOut,
  Database,
  Table2,
  History,
  Shield,
  ArrowLeftRight,
  Users,
  UserCog,
  ClipboardCheck,
} from 'lucide-react';
import type {
  AdminPage,
  AdvisorPage,
  AppNotification,
  Language,
  StudentPage,
  StudentProfile,
  UserRole,
} from '../types';
import { ADMIN_AVATAR } from '../data/assets';
import { COPY } from '../utils/i18n';
import { ApexLogo } from './ApexLogo';

interface AppShellProps {
  lang: Language;
  onToggleLang: () => void;
  role: UserRole;
  onSwitchRole: (role: UserRole) => void;
  onSignOut: () => void;
  studentPage: StudentPage;
  onNavigateStudent: (page: StudentPage) => void;
  adminPage: AdminPage;
  onNavigateAdmin: (page: AdminPage) => void;
  advisorPage?: AdvisorPage;
  onNavigateAdvisor?: (page: AdvisorPage) => void;
  student: StudentProfile;
  adminEmail?: string;
  advisorEmail?: string;
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  lang,
  onToggleLang,
  role,
  onSwitchRole,
  onSignOut,
  studentPage,
  onNavigateStudent,
  adminPage,
  onNavigateAdmin,
  advisorPage = 'requests',
  onNavigateAdvisor,
  student,
  adminEmail,
  advisorEmail,
  notifications,
  onMarkAllRead,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  const t = COPY[lang];
  const isAr = lang === 'ar';
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const studentNav: { id: StudentPage; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
    { id: 'upload-plan', label: t.nav.uploadPlan, icon: FileUp },
    { id: 'progress', label: t.nav.progress, icon: TrendingUp },
    { id: 'eligible', label: t.nav.eligible, icon: CheckSquare },
    { id: 'schedule', label: t.nav.schedule, icon: CalendarRange },
    { id: 'guide', label: t.nav.guide, icon: BookOpen },
  ];

  const adminNav: { id: AdminPage; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: t.nav.adminOverview, icon: Shield },
    { id: 'students', label: t.nav.adminStudents, icon: Users },
    { id: 'catalog', label: t.nav.adminCatalog, icon: Database },
    { id: 'timetable', label: t.nav.adminTimetable, icon: Table2 },
    { id: 'uploads', label: t.nav.adminUploads, icon: History },
    { id: 'profile', label: t.nav.adminProfile, icon: UserCog },
  ];

  const advisorNav: { id: AdvisorPage; label: string; icon: React.ElementType }[] = [
    { id: 'requests', label: t.nav.advisorRequests, icon: ClipboardCheck },
  ];

  const isStudent = role === 'STUDENT';
  const isAdvisor = role === 'ADVISOR';
  const isLightShell = isStudent || isAdvisor;

  const currentPageTitle = isStudent
    ? studentNav.find((n) => n.id === studentPage)?.label || t.nav.dashboard
    : isAdvisor
    ? advisorNav.find((n) => n.id === advisorPage)?.label || t.nav.advisorRequests
    : adminNav.find((n) => n.id === adminPage)?.label || t.nav.adminOverview;

  const sidebarBg = isLightShell ? 'bg-[#0D152B]' : 'bg-[#111827]';

  const renderSidebarContent = (onItemClick?: () => void) => (
    <div className={`flex flex-col h-full ${sidebarBg} text-slate-200`}>
      <div className="px-5 pt-6 pb-5 border-b border-white/10">
        <ApexLogo variant="light" showSubtitle subtitle={t.productName} />
        <div className="mt-3 text-[11px] font-medium text-slate-400">
          {isStudent ? t.studentPortal : isAdvisor ? t.advisorPortal : t.adminConsole}
        </div>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Main navigation">
        {isStudent
          ? studentNav.map((item) => {
              const Icon = item.icon;
              const active = studentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigateStudent(item.id);
                    onItemClick?.();
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors text-start cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#5B3FD3] text-white'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })
          : isAdvisor
          ? advisorNav.map((item) => {
              const Icon = item.icon;
              const active = advisorPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigateAdvisor?.(item.id);
                    onItemClick?.();
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors text-start cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#5B3FD3] text-white'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })
          : adminNav.map((item) => {
              const Icon = item.icon;
              const active = adminPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigateAdmin(item.id);
                    onItemClick?.();
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors text-start cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
      </nav>

      {/* Bottom Profile & Role Switch */}
      <div className="px-3 pb-4 pt-3 border-t border-white/10 space-y-2.5">
        <div className="flex items-center gap-3 px-2.5 py-2">
          <img
            src={isStudent ? student.avatarUrl : ADMIN_AVATAR}
            alt={isStudent ? student.nameEn : isAdvisor ? 'Academic Advisor' : 'Registrar Admin'}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover shrink-0 ring-1 ring-white/20"
          />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-white truncate">
              {isStudent
                ? isAr ? student.nameAr : student.nameEn
                : isAdvisor
                ? isAr ? 'المرشد الأكاديمي' : 'Academic Advisor'
                : isAr ? 'مسؤول التسجيل' : 'Registrar Admin'}
            </div>
            <div className="text-[11px] text-slate-400 truncate tabular-nums">
              {isStudent
                ? student.universityId
                : isAdvisor
                ? advisorEmail || 'ADVISOR'
                : adminEmail || (isAr ? 'لوحة إدارة البيانات' : 'ADMIN')}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onSwitchRole(isStudent ? 'ADVISOR' : 'STUDENT');
            onItemClick?.();
          }}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 hover:bg-white/12 px-3 py-2 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          {isStudent
            ? isAr
              ? 'بوابة المرشدين'
              : 'Advisor Portal'
            : isAr
            ? 'تسجيل دخول الطالب'
            : 'Student Sign In'}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="w-full flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          {t.signOut}
        </button>
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen flex ${isLightShell ? 'bg-[#F5F7FB]' : 'bg-[#EEF1F5]'}`}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#080E1E]/60 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-[272px] max-w-[82vw] h-full z-10 flex flex-col">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 end-4 z-20 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header
          className={`sticky top-0 z-30 border-b px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 ${
            isLightShell
              ? 'bg-white/95 backdrop-blur border-slate-200'
              : 'bg-[#1F2937] text-white border-slate-700'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className={`lg:hidden p-2 -ms-2 rounded-lg transition-colors ${
                isLightShell ? 'text-slate-600 hover:bg-slate-100' : 'text-slate-200 hover:bg-white/10'
              }`}
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div
                className={`text-[15px] font-display font-bold truncate ${
                  isLightShell ? 'text-[#0D152B]' : 'text-white'
                }`}
              >
                {currentPageTitle}
              </div>
              <div
                className={`text-[11.5px] hidden sm:block truncate ${
                  isLightShell ? 'text-slate-500' : 'text-slate-300'
                }`}
              >
                {t.brand} · {t.tagline}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleLang}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLightShell
                  ? 'border-slate-200 bg-slate-50 text-[#0D152B] hover:bg-slate-100'
                  : 'border-slate-600 bg-slate-800 text-white hover:bg-slate-700'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              {isAr ? t.switchToEn : t.switchToAr}
            </button>

            {/* Notifications Menu */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className={`relative p-2 rounded-lg border transition-colors cursor-pointer ${
                  isLightShell
                    ? 'border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[#0D152B]'
                    : 'border-slate-600 text-slate-200 hover:bg-slate-700'
                }`}
                aria-label={t.notifications}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -end-1 min-w-[16px] h-4 px-1 rounded-full bg-[#5B3FD3] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute end-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white text-[#0D152B] shadow-lg overflow-hidden z-40">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="text-xs font-bold text-[#0D152B]">{t.notifications}</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={onMarkAllRead}
                        className="text-xs font-medium text-[#5B3FD3] hover:underline cursor-pointer"
                      >
                        {t.markAllRead}
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-500">
                        {isAr ? 'لا توجد إشعارات بعد.' : 'No notifications yet.'}
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`px-4 py-3 ${n.read ? 'bg-white' : 'bg-[#F5F3FF]/60'}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-xs font-semibold text-[#0D152B]">
                              {isAr ? n.titleAr : n.titleEn}
                            </div>
                            <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0">
                              {isAr ? n.timeAr : n.timeEn}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                            {isAr ? n.detailAr : n.detailEn}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Quiet Sample Data Disclosure Strip */}
        <div
          className={`px-4 sm:px-6 lg:px-8 py-2 text-[11.5px] border-b flex flex-wrap items-center justify-between gap-2 ${
            isLightShell
              ? 'bg-[#F5F3FF] text-[#3B268C] border-[#DDD6FE]'
              : 'bg-amber-50 text-amber-900 border-amber-200'
          }`}
        >
          <span className="font-medium">{t.sampleBanner}</span>
          <span className="text-[11px] opacity-80">
            {isAr ? 'متصل بقاعدة البيانات الخلفية' : 'Connected to persistent backend'}
          </span>
        </div>

        {/* Main View */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 sm:px-6 lg:px-8 py-4 mt-auto">
          <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <div className="font-medium text-slate-700">{t.footer.rights}</div>
            <div>{t.footer.note}</div>
          </div>
        </footer>
      </div>
    </div>
  );
};
