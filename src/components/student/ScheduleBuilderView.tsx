import React, { useState, useEffect } from 'react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Columns2,
  Calendar,
  BookOpen,
  ShieldCheck,
  UserPlus,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  AuthApiError,
  generateSchedulesApi,
  submitAdvisorReviewApi,
} from '../../services/api';
import { normalizeCourseCode } from '../../services/catalogImport';
import type {
  AdvisorReviewSubmission,
  Course,
  GeneratedSchedule,
  Language,
  ParsedScheduleRequest,
  StudentCourseRecord,
  StudentProfile,
  TimetableSection,
} from '../../types';
import { dayLabel } from '../../utils/i18n';
import { WeeklyCalendarGrid } from './WeeklyCalendarGrid';

interface ScheduleBuilderViewProps {
  lang: Language;
  student: StudentProfile;
  catalog: Course[];
  records: StudentCourseRecord[];
  timetable: TimetableSection[];
  initialSubmissions?: AdvisorReviewSubmission[];
  prefillCourseCode?: string | null;
  onClearPrefill: () => void;
  onOpenRule: (ruleId: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const EXAMPLE_PROMPTS = {
  ar: 'بدي أسجل 15 ساعة هالفصل، وما بدي محاضرات الساعة 8، والخميس فاضي إذا بتقدر.',
  en: 'I want 15 credit hours this semester, no 8 AM lectures, and Thursday free if possible.',
};

export const ScheduleBuilderView: React.FC<ScheduleBuilderViewProps> = ({
  lang,
  student,
  catalog,
  records,
  timetable,
  initialSubmissions = [],
  prefillCourseCode,
  onClearPrefill,
  onOpenRule,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedScheduleRequest | null>(null);
  const [schedules, setSchedules] = useState<GeneratedSchedule[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'compare'>('calendar');
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewType, setReviewType] = useState<'overload_18_plus' | 'union_advisor'>('union_advisor');
  const [reviewNote, setReviewNote] = useState('');
  const [submissions, setSubmissions] = useState<AdvisorReviewSubmission[]>(initialSubmissions);
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSubmissions(initialSubmissions);
  }, [initialSubmissions]);

  const missingDataReason =
    catalog.length === 0
      ? isAr
        ? 'لم يتم رفع دليل المواد من قبل المسؤول بعد.'
        : 'The administrator has not uploaded the course catalog yet.'
      : timetable.length === 0
      ? isAr
        ? 'لم يتم رفع جدول الشعب لهذا الفصل بعد.'
        : 'The administrator has not uploaded the semester timetable yet.'
      : records.length === 0
      ? isAr
        ? 'يرجى رفع خطتك الدراسية وتأكيدها أولاً قبل بناء الجداول.'
        : 'Please upload and confirm your study plan first before generating schedules.'
      : null;

  const runGeneration = async (textToRun: string) => {
    if (!textToRun.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await generateSchedulesApi(textToRun);
      setParsed(res.parsed);
      setSchedules(res.schedules);
      if (res.schedules.length > 0) {
        setSelectedId(res.schedules[0].id);
      } else {
        setSelectedId(null);
      }
      setViewMode('calendar');
    } catch (err) {
      const msg =
        err instanceof AuthApiError
          ? err.message
          : isAr
          ? 'تعذر توليد الجداول حالياً.'
          : 'Unable to generate schedule suggestions right now.';
      setErrorMsg(msg);
      onToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (prefillCourseCode) {
      const next = isAr
        ? `بدي أسجل 15 ساعة مع إدراج ${prefillCourseCode}، وما بدي محاضرات الساعة 8، والخميس فاضي إذا بتقدر.`
        : `I want 15 credit hours including ${prefillCourseCode}, no 8 AM lectures, and Thursday free if possible.`;
      setPrompt(next);
      onClearPrefill();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillCourseCode]);

  const activeSchedule = schedules.find((s) => s.id === selectedId) || schedules[0] || null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runGeneration(prompt);
  };

  const handleAdvisorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNote = reviewNote.trim();
    if (!activeSchedule && !trimmedNote) {
      onToast(
        'error',
        isAr
          ? 'يرجى كتابة ملاحظة للمرشد أو توليد جدول مقترح أولاً.'
          : 'Please write a note for the advisor or generate a schedule first.'
      );
      return;
    }

    setSubmittingReview(true);
    try {
      const courses = activeSchedule
        ? activeSchedule.items.map((it) => ({
            code: normalizeCourseCode(it.course.code),
            nameEn: it.course.nameEn,
            nameAr: it.course.nameAr,
            sectionNumber: it.section.sectionNumber,
            credits: it.course.credits,
            days: it.section.days,
            startTime: it.section.startTime,
            endTime: it.section.endTime,
            room: it.section.room,
            instructor: it.section.instructor,
          }))
        : [];
      const created = await submitAdvisorReviewApi({
        type: reviewType,
        requestedCredits: activeSchedule ? activeSchedule.totalCredits : 0,
        scheduleLabel: activeSchedule
          ? isAr
            ? activeSchedule.labelAr
            : activeSchedule.labelEn
          : isAr
          ? 'طلب مراجعة بدون جدول مقترح'
          : 'General Advising Request',
        studentNote: trimmedNote,
        courses,
      });
      setSubmissions((prev) => [created, ...prev]);
      setReviewModalOpen(false);
      setReviewNote('');
      onToast(
        'success',
        isAr
          ? 'تم إرسال مسودة المراجعة إلى المرشد الأكاديمي وحفظها بنجاح.'
          : 'Your review request and proposed schedule have been sent to the advisor.'
      );
    } catch (err) {
      const msg =
        err instanceof AuthApiError
          ? err.message
          : isAr
          ? 'تعذر حفظ طلب المراجعة.'
          : 'Failed to save advisor review request.';
      onToast('error', msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
            {isAr ? 'ابنِ جدولي بالذكاء الاصطناعي' : 'Build My Schedule'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAr
              ? 'اكتب طلبك باللغة العربية أو الإنجليزية للحصول على حتى 3 جداول مقترحة خالية من التعارض مع تفسير كل اختيار.'
              : 'Describe your ideal semester in Arabic or English to receive up to 3 conflict-free preview schedules with full rule citations.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setReviewType(
              activeSchedule && activeSchedule.totalCredits > 18 ? 'overload_18_plus' : 'union_advisor'
            );
            setReviewModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-[#5B3FD3] px-4 py-2 text-xs font-semibold text-[#0D152B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4 text-[#5B3FD3]" />
          {isAr ? 'طلب مراجعة مرشد أكاديمي' : 'Request Advisor Review'}
        </button>
      </div>

      {/* A. Natural Language Chat-Style Input */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor="schedule-prompt" className="block text-xs font-semibold text-slate-700">
            {isAr ? 'اكتب طلبك بالعربية أو الإنجليزية' : 'Natural Language Request (Arabic or English)'}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <textarea
              id="schedule-prompt"
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={isAr ? EXAMPLE_PROMPTS.ar : EXAMPLE_PROMPTS.en}
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white px-4 py-3 text-sm text-[#0D152B] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 focus:border-[#5B3FD3] resize-none"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5B3FD3] hover:bg-[#4A30B8] disabled:opacity-60 px-6 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
              {loading
                ? isAr ? 'جارٍ التوليد...' : 'Generating...'
                : isAr ? 'اقترح الجداول' : 'Generate Schedules'}
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[11.5px] font-medium text-slate-500">
            {isAr ? 'أمثلة سريعة:' : 'Try example:'}
          </span>
          <button
            type="button"
            onClick={() => {
              setPrompt(EXAMPLE_PROMPTS.ar);
              runGeneration(EXAMPLE_PROMPTS.ar);
            }}
            className="text-xs rounded-lg bg-slate-100 hover:bg-[#EDE9FE] hover:text-[#3B268C] text-slate-700 px-3 py-1.5 transition-colors cursor-pointer"
          >
            العربية: 15 ساعة · لا 8 ص · الخميس فاضي
          </button>
          <button
            type="button"
            onClick={() => {
              setPrompt(EXAMPLE_PROMPTS.en);
              runGeneration(EXAMPLE_PROMPTS.en);
            }}
            className="text-xs rounded-lg bg-slate-100 hover:bg-[#EDE9FE] hover:text-[#3B268C] text-slate-700 px-3 py-1.5 transition-colors cursor-pointer"
          >
            EN: 15 cr · no 8 AM · Thu free
          </button>
          <button
            type="button"
            onClick={() => {
              const ex = 'I need 12 credit hours, include CS301, and finish before 4 PM.';
              setPrompt(ex);
              runGeneration(ex);
            }}
            className="text-xs rounded-lg bg-slate-100 hover:bg-[#EDE9FE] hover:text-[#3B268C] text-slate-700 px-3 py-1.5 transition-colors cursor-pointer"
          >
            EN: 12 cr · include CS301
          </button>
          <button
            type="button"
            onClick={() => {
              const ex = 'بدي 19 ساعة هذا الفصل بموافقة المرشد بدون محاضرات 8';
              setPrompt(ex);
              runGeneration(ex);
            }}
            className="text-xs rounded-lg bg-slate-100 hover:bg-[#EDE9FE] hover:text-[#3B268C] text-slate-700 px-3 py-1.5 transition-colors cursor-pointer"
          >
            Overload: 19 cr (R4 approval)
          </button>
        </div>

        {/* Error & Missing Prerequisite Data Notice */}
        {(missingDataReason || errorMsg) && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{errorMsg || missingDataReason}</span>
          </div>
        )}

        {/* Privacy note */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 text-[11.5px] text-slate-500">
          <ShieldCheck className="w-4 h-4 text-[#5B3FD3] shrink-0" />
          <span>
            {isAr
              ? 'الخصوصية والأمان: يُحلل طلبك كبيانات فقط ولا يُرسل اسمك أو بريدك أو رقمك الجامعي لأي نموذج ذكاء اصطناعي.'
              : 'Privacy & Safety: Prompts are parsed strictly as untrusted data. Student name, email, and university ID are stripped before any AI call.'}
          </span>
        </div>
      </section>

      {/* B. Understanding the Request */}
      {parsed && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="font-display text-base font-bold text-[#0D152B]">
              {isAr ? 'ما فهمه النظام من طلبك' : 'Understanding Your Request'}
            </h2>
            <span className="text-xs text-slate-500">
              {isAr ? 'اللغة المكتشفة:' : 'Detected language:'}{' '}
              <strong className="text-[#0D152B]">
                {parsed.languageDetected === 'ar' ? 'العربية' : 'English'}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {parsed.constraints.map((c) => {
              const isCondition = c.type === 'condition';
              return (
                <div
                  key={c.id}
                  className={`rounded-xl border px-4 py-3 flex items-start justify-between gap-3 ${
                    isCondition
                      ? 'border-[#DDD6FE] bg-[#F5F3FF]/70'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-[#0D152B]">
                      {isAr ? c.labelAr : c.labelEn}
                    </div>
                    <div
                      className={`mt-1 text-[11.5px] font-semibold ${
                        isCondition ? 'text-[#5B3FD3]' : 'text-slate-600'
                      }`}
                    >
                      {isCondition
                        ? isAr ? 'شرط إلزامي' : 'Condition (Mandatory)'
                        : isAr ? 'تفضيل اختياري' : 'Preference (Flexible)'}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 space-y-4 animate-pulse">
          <div className="h-5 w-48 bg-slate-200 rounded" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-24 bg-slate-100 rounded-xl" />
            <div className="h-24 bg-slate-100 rounded-xl" />
            <div className="h-24 bg-slate-100 rounded-xl" />
          </div>
          <div className="h-64 bg-slate-100 rounded-xl" />
        </div>
      )}

      {/* Empty result notice after AI run */}
      {!loading && parsed && schedules.length === 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          {isAr
            ? 'لم يتم العثور على جداول صالحة خالية من التعارض تطابق قيودك والمواد المتاحة حالياً.'
            : 'No valid conflict-free schedules matched your constraints and the currently offered sections.'}
        </div>
      )}

      {/* C. Suggested Schedules */}
      {!loading && schedules.length > 0 && (
        <div className="space-y-5">
          {/* Disclaimer Banner */}
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>
              {isAr
                ? 'تنبيه هام: هذه الجداول اقتراحات للمعاينة فقط وليست تسجيلاً رسمياً. يجب التحقق منها من الخادم واعتمادها عبر بوابة التسجيل الجامعية.'
                : 'Preview Notice: These schedules are advisory suggestions only—never officially registered. Final rule validation must be confirmed by the university backend.'}
            </span>
          </div>

          {/* Schedule Selector Cards + View Switch */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              {schedules.map((s) => {
                const active = activeSchedule?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(s.id);
                      setViewMode('calendar');
                    }}
                    className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#5B3FD3] bg-[#F5F3FF]/60 ring-1 ring-[#5B3FD3]/30'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-display text-sm font-bold text-[#0D152B] truncate">
                      {isAr ? s.labelAr : s.labelEn}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600 tabular-nums">
                      <span className="font-semibold text-[#5B3FD3]">
                        {s.totalCredits} {isAr ? 'ساعة' : 'cr'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {s.daysUsed.length} {isAr ? 'أيام' : 'days'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {s.hardCourseCount}/{student.isOnProbation ? 1 : 2}{' '}
                        {isAr ? 'صعبة' : 'hard'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl shrink-0 self-start lg:self-center">
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'calendar'
                    ? 'bg-white text-[#0D152B] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D152B]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                {isAr ? 'التقويم الأسبوعي' : 'Weekly View'}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('compare')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  viewMode === 'compare'
                    ? 'bg-white text-[#0D152B] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D152B]'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                {isAr ? 'مقارنة الجداول' : 'Compare Options'}
              </button>
            </div>
          </div>

          {/* D. Schedule Comparison Matrix */}
          {viewMode === 'compare' ? (
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100">
                <h3 className="font-display text-base font-bold text-[#0D152B]">
                  {isAr ? 'مقارنة الجداول المقترحة' : 'Side-by-Side Schedule Comparison'}
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-700">
                      <th className="py-3 px-5 text-start w-44">{isAr ? 'المعيار' : 'Metric'}</th>
                      {schedules.map((s) => (
                        <th key={s.id} className="py-3 px-4 text-start">
                          {isAr ? s.labelAr : s.labelEn}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    <tr>
                      <td className="py-3 px-5 font-semibold text-slate-600">
                        {isAr ? 'مجموع الساعات' : 'Credit Hours'}
                      </td>
                      {schedules.map((s) => (
                        <td key={s.id} className="py-3 px-4 font-mono font-bold text-[#0D152B] tabular-nums">
                          {s.totalCredits} cr
                          {s.totalCredits > 18 && (
                            <span className="ms-2 text-amber-700 font-sans font-semibold">
                              ({isAr ? 'يتطلب موافقة' : 'Advisor approval'})
                            </span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-5 font-semibold text-slate-600">
                        {isAr ? 'أيام الدوام' : 'Campus Days'}
                      </td>
                      {schedules.map((s) => (
                        <td key={s.id} className="py-3 px-4 text-slate-800">
                          {s.daysUsed.map((d) => dayLabel(d, lang)).join(' · ')}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-5 font-semibold text-slate-600">
                        {isAr ? 'أول / آخر محاضرة' : 'Lecture Time Window'}
                      </td>
                      {schedules.map((s) => (
                        <td key={s.id} className="py-3 px-4 font-mono tabular-nums text-slate-800">
                          {s.earliestTime} – {s.latestTime}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-5 font-semibold text-slate-600">
                        {isAr ? 'المواد الصعبة (R9)' : 'Hard Courses (R9)'}
                      </td>
                      {schedules.map((s) => (
                        <td key={s.id} className="py-3 px-4 tabular-nums text-slate-800">
                          {s.hardCourseCount} / {student.isOnProbation ? 1 : 2}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-5 font-semibold text-slate-600">
                        {isAr ? 'التفضيلات المتحققة' : 'Preferences Met'}
                      </td>
                      {schedules.map((s) => (
                        <td key={s.id} className="py-3 px-4 space-y-1">
                          {(isAr ? s.satisfiedPreferencesAr : s.satisfiedPreferencesEn).map((p, i) => (
                            <div key={i} className="text-emerald-700 font-medium">
                              ✓ {p}
                            </div>
                          ))}
                          {(isAr ? s.missedPreferencesAr : s.missedPreferencesEn).map((p, i) => (
                            <div key={i} className="text-amber-800">
                              ! {p}
                            </div>
                          ))}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-5 font-semibold text-slate-600 align-top">
                        {isAr ? 'المواد المختارة' : 'Selected Courses'}
                      </td>
                      {schedules.map((s) => (
                        <td key={s.id} className="py-3 px-4 align-top space-y-1.5">
                          {s.items.map((it) => (
                            <div key={it.section.id} className="text-slate-800">
                              <span className="font-mono font-semibold text-[#0D152B]">
                                {it.course.code}
                              </span>{' '}
                              <span className="text-slate-500">#{it.section.sectionNumber}</span> —{' '}
                              {isAr ? it.course.nameAr : it.course.nameEn}
                            </div>
                          ))}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 px-5" />
                      {schedules.map((s) => (
                        <td key={s.id} className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedId(s.id);
                              setViewMode('calendar');
                            }}
                            className="rounded-lg bg-[#0D152B] hover:bg-[#162244] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                          >
                            {isAr ? 'عرض التقويم' : 'Inspect Calendar'}
                          </button>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>
          ) : (
            activeSchedule && (
              <div className="space-y-5">
                {/* Active Schedule Summary Bar */}
                <section className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-700 mb-1">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isAr ? activeSchedule.validationBadgeAr : activeSchedule.validationBadgeEn}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0D152B]">
                      {isAr ? activeSchedule.labelAr : activeSchedule.labelEn}
                    </h3>
                    <p className="mt-1 text-xs text-slate-600">
                      {isAr ? activeSchedule.notesAr : activeSchedule.notesEn}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 text-xs shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0 border-slate-100">
                    <div>
                      <div className="text-slate-500">{isAr ? 'الساعات' : 'Credits'}</div>
                      <div className="font-display text-lg font-bold text-[#0D152B] tabular-nums">
                        {activeSchedule.totalCredits}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">{isAr ? 'الأيام' : 'Days'}</div>
                      <div className="font-display text-sm font-bold text-[#0D152B] mt-1">
                        {activeSchedule.daysUsed.map((d) => dayLabel(d, lang)).join(' · ')}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">{isAr ? 'الوقت' : 'Window'}</div>
                      <div className="font-mono text-sm font-bold text-[#0D152B] tabular-nums mt-1">
                        {activeSchedule.earliestTime}–{activeSchedule.latestTime}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Weekly Visual Calendar */}
                <WeeklyCalendarGrid schedule={activeSchedule} lang={lang} />

                {/* E. Selected Courses & Explainability Table */}
                <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#0D152B]">
                      {isAr
                        ? 'تفاصيل المواد المختارة وتفسير سبب الاختيار'
                        : 'Selected Courses & Explainability'}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {isAr
                        ? 'اضغط على أي مادة لعرض المصدر والقاعدة المرجعية'
                        : 'Click any course row to inspect prerequisite & rule details'}
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {activeSchedule.items.map((item) => {
                      const isOpen = expandedCourse === item.section.id;
                      return (
                        <div key={item.section.id} className="bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCourse(isOpen ? null : item.section.id)
                            }
                            className="w-full text-start px-6 py-4 hover:bg-slate-50/70 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                <span className="font-mono text-sm font-bold text-[#0D152B]">
                                  {item.course.code}
                                </span>
                                <span className="text-xs font-mono text-slate-500">
                                  Sec {item.section.sectionNumber}
                                </span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-sm font-semibold text-slate-800">
                                  {isAr ? item.course.nameAr : item.course.nameEn}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
                                <span>{item.section.days.map((d) => dayLabel(d, lang)).join('/')}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono">
                                  {item.section.startTime}–{item.section.endTime}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{item.section.room}</span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {item.section.seatsAvailable === null
                                    ? isAr ? 'المقاعد: غير متوفرة' : 'Seats: Unavailable'
                                    : isAr
                                    ? `${item.section.seatsAvailable}/${item.section.seatsTotal} مقعد متاح`
                                    : `${item.section.seatsAvailable}/${item.section.seatsTotal} seats open`}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 shrink-0">
                              <span className="text-xs font-mono font-semibold text-[#5B3FD3] tabular-nums">
                                {item.course.credits} {isAr ? 'س' : 'cr'}
                              </span>
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4 text-slate-400" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-400" />
                              )}
                            </div>
                          </button>

                          {isOpen && (
                            <div className="px-6 pb-5 pt-2 bg-slate-50/70 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                              <div>
                                <div className="font-semibold text-[#0D152B] mb-1">
                                  {isAr ? 'لماذا اختيرت هذه المادة؟' : 'Why it was selected'}
                                </div>
                                <p className="text-slate-600 leading-relaxed">
                                  {isAr ? item.reasonAr : item.reasonEn}
                                </p>
                              </div>
                              <div>
                                <div className="font-semibold text-[#0D152B] mb-1">
                                  {isAr ? 'حالة المتطلب السابق ومصدر الجدول' : 'Prerequisites & Source'}
                                </div>
                                <p className="text-slate-600">
                                  {isAr ? item.prerequisiteStatusAr : item.prerequisiteStatusEn}
                                </p>
                                <p className="mt-1 font-mono text-[11px] text-slate-500">
                                  {item.section.sourceFile} · {item.section.instructor}
                                </p>
                              </div>
                              <div>
                                <div className="font-semibold text-[#0D152B] mb-1 flex items-center gap-1.5">
                                  <BookOpen className="w-3.5 h-3.5 text-[#5B3FD3]" />
                                  {isAr ? 'مراجع دليل التسجيل' : 'Registration Guide Rules'}
                                </div>
                                <div className="flex flex-wrap gap-2 mt-1">
                                  {item.ruleRefs.map((ref) => (
                                    <button
                                      key={ref}
                                      type="button"
                                      onClick={() => onOpenRule(ref)}
                                      className="font-mono font-semibold text-[#5B3FD3] hover:underline cursor-pointer"
                                    >
                                      {ref}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>
            )
          )}
        </div>
      )}

      {/* Advisor Submissions Log */}
      {submissions.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-3.5 border-b border-slate-100 text-sm font-bold text-[#0D152B]">
            {isAr ? 'طلبات المراجعة المرسلة للمرشد' : 'Sent Advisor Review Requests'}
          </div>
          <div className="divide-y divide-slate-100">
            {submissions.map((sub) => {
              const st =
                sub.status === 'approved' || sub.status === 'rejected' ? sub.status : 'pending';
              const statusClass =
                st === 'approved'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : st === 'rejected'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200';
              const statusText =
                st === 'approved'
                  ? isAr ? 'مقبول' : 'Approved'
                  : st === 'rejected'
                  ? isAr ? 'مرفوض' : 'Rejected'
                  : isAr ? 'قيد الانتظار' : 'Pending';
              return (
                <div key={sub.id} className="px-6 py-3.5 space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#0D152B]">{sub.scheduleLabel}</span>
                      <span className="text-slate-400">·</span>
                      <span className="tabular-nums">{sub.requestedCredits} {isAr ? 'ساعة' : 'cr'}</span>
                      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusClass}`}>
                        {statusText}
                      </span>
                    </div>
                    <span className="text-slate-500 tabular-nums">
                      {new Date(sub.submittedAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                    </span>
                  </div>
                  {sub.studentNote && (
                    <p className="text-slate-600">{sub.studentNote}</p>
                  )}
                  {sub.advisorReply && (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-slate-700">
                      <span className="font-semibold text-[#0D152B]">
                        {isAr ? 'رد المرشد: ' : 'Advisor reply: '}
                      </span>
                      {sub.advisorReply}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Advisor Review Workflow Modal */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080E1E]/60">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0D152B]">
                {isAr ? 'طلب مراجعة مرشد أكاديمي' : 'Request Advisor Review'}
              </h3>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-[#0D152B] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdvisorSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isAr ? 'نوع المراجعة' : 'Review Type'}
                </label>
                <select
                  value={reviewType}
                  onChange={(e) => setReviewType(e.target.value as 'overload_18_plus' | 'union_advisor')}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0D152B]"
                >
                  <option value="union_advisor">
                    {isAr ? 'مراجعة اختيارية — مرشد اتحاد الطلبة' : 'Optional — Student Union Academic Advisor'}
                  </option>
                  <option value="overload_18_plus">
                    {isAr ? 'موافقة تجاوز 18 ساعة (R4 — معدل ≥ 3.0)' : 'Overload Approval (>18 cr · Rule R4)'}
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {isAr ? 'ملاحظة للمرشد' : 'Note for Advisor'}
                </label>
                <textarea
                  rows={3}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder={
                    isAr
                      ? 'اذكر سبب رغبتك في هذا الجدول أو أي ظروف دراسية...'
                      : 'Explain why you prefer this schedule option...'
                  }
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-[#0D152B]"
                />
              </div>
              <p className="text-[11.5px] text-slate-500 leading-relaxed">
                {isAr
                  ? 'ملاحظة: لا يرسل هذا الطلب تسجيلاً رسمياً؛ يحفظ مسودة للمراجعة البشرية فقط.'
                  : 'Note: Submitting this draft does not register courses. It prepares a review request for human advising.'}
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-lg bg-[#5B3FD3] hover:bg-[#4A30B8] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {submittingReview
                    ? isAr ? 'جارٍ الحفظ...' : 'Submitting...'
                    : isAr ? 'إرسال مسودة المراجعة' : 'Submit Draft Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
