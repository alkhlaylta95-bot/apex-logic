import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Search,
  BookOpen,
  GitBranch,
  X,
  RotateCcw,
} from 'lucide-react';
import { REGISTRATION_RULES } from '../../data/registrationGuide';
import { simulateCourseImpact } from '../../services/ruleEngine';
import type { Course, EligibilityDecision, Language, StudentCourseRecord } from '../../types';

interface EligibilityViewProps {
  lang: Language;
  decisions: EligibilityDecision[];
  catalog: Course[];
  records: StudentCourseRecord[];
  onOpenRule: (ruleId: string) => void;
  onJumpToSchedule: (courseCode: string) => void;
}

export const EligibilityView: React.FC<EligibilityViewProps> = ({
  lang,
  decisions,
  catalog,
  records,
  onOpenRule,
  onJumpToSchedule,
}) => {
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [whatIfCode, setWhatIfCode] = useState<string | null>(null);

  const departments = useMemo(
    () => ['ALL', ...Array.from(new Set(decisions.map((d) => d.course.department)))],
    [decisions]
  );

  const ruleArticleMap = useMemo(
    () => new Map(REGISTRATION_RULES.map((r) => [r.id, r.article])),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return decisions.filter((d) => {
      if (deptFilter !== 'ALL' && d.course.department !== deptFilter) return false;
      if (!q) return true;
      return (
        d.course.code.toLowerCase().includes(q) ||
        d.course.nameEn.toLowerCase().includes(q) ||
        d.course.nameAr.includes(q)
      );
    });
  }, [decisions, query, deptFilter]);

  const eligibleList = filtered.filter((d) => d.eligible);
  const ineligibleList = filtered.filter((d) => !d.eligible);

  const whatIfImpact = useMemo(() => {
    if (!whatIfCode) return null;
    const course = catalog.find((c) => c.code === whatIfCode);
    if (!course) return null;
    return {
      course,
      ...simulateCourseImpact(whatIfCode, catalog, records),
    };
  }, [whatIfCode, catalog, records]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
            {isAr ? 'ماذا يمكنني أن أسجل؟' : 'What Can I Take?'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAr
              ? 'فحص أهلية كل مادة في دليل الفصل المرفوع من الإدارة مع السبب الصريح ومرجع دليل التسجيل.'
              : 'Every eligibility decision is calculated on the server from the uploaded course catalog, timetable, and your confirmed records (Rules R1–R7).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
          <span className="font-semibold text-emerald-700">
            {eligibleList.length} {isAr ? 'مؤهلة' : 'Eligible'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-red-700">
            {ineligibleList.length} {isAr ? 'غير مؤهلة' : 'Ineligible'}
          </span>
        </div>
      </div>

      {/* Filter bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDeptFilter(dept)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                deptFilter === dept
                  ? 'bg-white text-[#0D152B] shadow-sm'
                  : 'text-slate-600 hover:text-[#0D152B]'
              }`}
            >
              {dept === 'ALL' ? (isAr ? 'كل الأقسام' : 'All Depts') : dept}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isAr ? 'ابحث برمز أو اسم المادة...' : 'Search course code or title...'}
            className="w-full rounded-lg border border-slate-200 bg-slate-50 ps-9 pe-3 py-2 text-xs text-[#0D152B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/25 focus:border-[#5B3FD3]"
          />
        </div>
      </div>

      {/* Eligible Courses */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          <h2 className="font-display text-lg font-bold text-[#0D152B]">
            {isAr ? 'المواد المؤهلة للتسجيل' : 'Eligible Courses'}
          </h2>
          <span className="text-xs font-medium text-emerald-700 tabular-nums">
            ({eligibleList.length})
          </span>
        </div>

        {eligibleList.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {catalog.length === 0
              ? isAr
                ? 'لا توجد بيانات بعد — لم يرفع المسؤول دليل المواد أو جدول الشعب لهذا الفصل.'
                : 'No data yet — the administrator has not uploaded the course catalog or timetable.'
              : isAr
              ? 'لا توجد مواد مؤهلة مطابقة للبحث.'
              : 'No eligible courses match your filter.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {eligibleList.map((d) => (
              <article
                key={d.course.code}
                className="rounded-xl border border-emerald-200/80 bg-white p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-bold text-[#0D152B]">{d.course.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{d.course.credits} {isAr ? 'ساعات' : 'credits'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{isAr ? `صعوبة ${d.course.difficulty}/5` : `Difficulty ${d.course.difficulty}/5`}</span>
                      </div>
                      <h3 className="mt-1 font-display text-[15px] font-bold text-[#0D152B]">
                        {isAr ? d.course.nameAr : d.course.nameEn}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {d.canRetake
                        ? isAr ? 'مسموح إعادتها' : 'Eligible (Retake)'
                        : isAr ? 'مؤهلة' : 'Eligible'}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    {(isAr ? d.reasonsAr : d.reasonsEn).map((r, i) => (
                      <p key={i}>{r}</p>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <BookOpen className="w-3.5 h-3.5" />
                      {isAr ? 'المرجع:' : 'Source:'}
                    </span>
                    {d.ruleRefs.map((ref) => (
                      <button
                        key={ref}
                        type="button"
                        onClick={() => onOpenRule(ref)}
                        className="font-mono font-semibold text-[#5B3FD3] hover:underline cursor-pointer"
                      >
                        {ref} ({ruleArticleMap.get(ref)})
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setWhatIfCode(d.course.code)}
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0D152B] font-medium cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5" />
                      {isAr ? 'ماذا لو؟' : 'What If'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onJumpToSchedule(d.course.code)}
                      className="inline-flex items-center gap-1 text-[#5B3FD3] hover:text-[#4A30B8] font-semibold cursor-pointer"
                    >
                      {d.canRetake && <RotateCcw className="w-3 h-3" />}
                      {isAr ? 'أضف للجدول' : 'Plan in Schedule'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Ineligible Courses */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center gap-2">
          <XCircle className="w-5 h-5 text-red-600" />
          <h2 className="font-display text-lg font-bold text-[#0D152B]">
            {isAr ? 'المواد غير المؤهلة حالياً' : 'Ineligible Courses'}
          </h2>
          <span className="text-xs font-medium text-red-700 tabular-nums">
            ({ineligibleList.length})
          </span>
        </div>

        {ineligibleList.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            {isAr ? 'لا توجد مواد غير مؤهلة مطابقة للبحث.' : 'No ineligible courses match your filter.'}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-red-50/40 text-xs font-semibold text-slate-700">
                    <th className="py-3 px-5 text-start">{isAr ? 'المادة' : 'Course'}</th>
                    <th className="py-3 px-4 text-end">{isAr ? 'الساعات' : 'Credits'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'سبب عدم الأهلية' : 'Reason Not Eligible'}</th>
                    <th className="py-3 px-5 text-start">{isAr ? 'القاعدة المرجعية' : 'Guide Article'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ineligibleList.map((d) => (
                    <tr key={d.course.code} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 align-top whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-red-700 font-semibold">
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span className="font-mono text-[#0D152B]">{d.course.code}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          {isAr ? d.course.nameAr : d.course.nameEn}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 align-top text-end font-mono tabular-nums text-slate-700">
                        {d.course.credits}
                      </td>
                      <td className="py-3.5 px-4 align-top text-xs text-slate-700 leading-relaxed max-w-md">
                        {(isAr ? d.reasonsAr : d.reasonsEn).map((r, i) => (
                          <div key={i} className={i > 0 ? 'mt-1' : ''}>
                            {r}
                          </div>
                        ))}
                      </td>
                      <td className="py-3.5 px-5 align-top whitespace-nowrap">
                        <div className="flex flex-wrap gap-2">
                          {d.ruleRefs.map((ref) => (
                            <button
                              key={ref}
                              type="button"
                              onClick={() => onOpenRule(ref)}
                              className="text-xs font-mono font-semibold text-red-700 hover:underline cursor-pointer"
                            >
                              {ref} · {ruleArticleMap.get(ref)}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* What-If Impact Modal */}
      {whatIfImpact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080E1E]/60">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#5B3FD3]">
                  {isAr ? 'محاكاة الأثر الأكاديمي (ماذا لو؟)' : 'What-If Academic Impact Simulator'}
                </div>
                <h3 className="font-display text-base font-bold text-[#0D152B]">
                  {whatIfImpact.course.code} — {isAr ? whatIfImpact.course.nameAr : whatIfImpact.course.nameEn}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWhatIfCode(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#0D152B] hover:bg-slate-100 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-700 leading-relaxed">
                {isAr
                  ? `إذا قمت بتأجيل أو الرسوب في مادة ${whatIfImpact.course.code}، فسيؤثر ذلك على إمكانية تسجيل المواد التالية في الفصول القادمة وفق القاعدة R1:`
                  : `If you postpone or fail ${whatIfImpact.course.code}, the following downstream courses in the catalog will be blocked under Rule R1 / R2:`}
              </p>

              {whatIfImpact.affectedCourses.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800 font-medium">
                  {isAr
                    ? 'تأثير محدود: لا تعتمد أي مادة أخرى في الدليل الحالي على هذه المادة كمتطلب سابق.'
                    : 'Low impact: No other course in the current catalog depends on this course as a prerequisite.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden">
                  {whatIfImpact.affectedCourses.map((ac) => (
                    <div key={ac.code} className="px-4 py-3 flex items-center justify-between gap-2 bg-white text-xs">
                      <div>
                        <span className="font-mono font-bold text-[#0D152B]">{ac.code}</span>
                        <span className="mx-2 text-slate-400">·</span>
                        <span className="text-slate-700">{isAr ? ac.nameAr : ac.nameEn}</span>
                      </div>
                      <span className="font-medium text-red-700 whitespace-nowrap">
                        {isAr ? 'ستتأخر' : 'Blocked'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setWhatIfCode(null)}
                className="rounded-xl bg-[#0D152B] hover:bg-[#162244] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
