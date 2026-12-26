import React, { useMemo, useState } from 'react';
import {
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  MinusCircle,
  Circle,
} from 'lucide-react';
import { normalizeCourseCode } from '../../services/catalogImport';
import type {
  Course,
  CourseStatus,
  Language,
  StudentCourseRecord,
  StudentMetrics,
  StudentProfile,
} from '../../types';

interface AcademicProgressViewProps {
  lang: Language;
  student: StudentProfile;
  metrics: StudentMetrics | null;
  catalog: Course[];
  records: StudentCourseRecord[];
}

export const AcademicProgressView: React.FC<AcademicProgressViewProps> = ({
  lang,
  student,
  metrics,
  catalog,
  records,
}) => {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<'all' | CourseStatus>('all');
  const [query, setQuery] = useState('');

  const combinedRows = useMemo(() => {
    const recMap = new Map(records.map((r) => [normalizeCourseCode(r.courseCode), r]));
    const seenCodes = new Set<string>();
    const rows = catalog.map((course) => {
      const code = normalizeCourseCode(course.code);
      seenCodes.add(code);
      const rec = recMap.get(code);
      const status: CourseStatus = rec ? rec.status : 'remaining';
      return {
        course,
        grade: rec?.grade ?? null,
        semester: rec?.semester ?? '—',
        status,
        credits: rec?.credits ?? course.credits,
      };
    });
    for (const rec of records) {
      const code = normalizeCourseCode(rec.courseCode);
      if (seenCodes.has(code)) continue;
      rows.push({
        course: {
          code,
          nameEn: rec.courseName || code,
          nameAr: rec.courseName || code,
          credits: rec.credits ?? 0,
          department: code.replace(/[^A-Z]/g, '').slice(0, 6) || 'GEN',
          level: 100,
          difficulty: 3,
          prerequisites: [],
          corequisites: [],
          offeredThisSemester: false,
          category: 'Core',
        },
        grade: rec.grade ?? null,
        semester: rec.semester ?? '—',
        status: rec.status,
        credits: rec.credits ?? 0,
      });
    }
    return rows;
  }, [catalog, records]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      all: combinedRows.length,
      passed: 0,
      in_progress: 0,
      failed: 0,
      withdrawn: 0,
      remaining: 0,
    };
    for (const row of combinedRows) {
      map[row.status] += 1;
    }
    return map;
  }, [combinedRows]);

  const completedCredits = useMemo(
    () =>
      metrics?.completedCredits ??
      combinedRows
        .filter((r) => r.status === 'passed')
        .reduce((sum, r) => sum + r.credits, 0),
    [metrics, combinedRows]
  );
  const gpaValue = metrics?.gpa ?? student.gpa;
  const totalRequiredCredits = metrics?.totalRequiredCredits ?? student.totalRequiredCredits;
  const hasRecords = records.length > 0;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return combinedRows.filter((row) => {
      if (filter !== 'all' && row.status !== filter) return false;
      if (!q) return true;
      return (
        row.course.code.toLowerCase().includes(q) ||
        row.course.nameEn.toLowerCase().includes(q) ||
        row.course.nameAr.includes(q) ||
        (row.grade || '').toLowerCase().includes(q)
      );
    });
  }, [combinedRows, filter, query]);

  const tabs: { id: 'all' | CourseStatus; label: string; count: number }[] = [
    { id: 'all', label: isAr ? 'الكل' : 'All', count: counts.all },
    { id: 'passed', label: isAr ? 'مجتازة' : 'Passed', count: counts.passed },
    { id: 'in_progress', label: isAr ? 'قيد الدراسة' : 'In Progress', count: counts.in_progress },
    { id: 'failed', label: isAr ? 'راسبة' : 'Failed', count: counts.failed },
    { id: 'withdrawn', label: isAr ? 'منسحبة' : 'Withdrawn', count: counts.withdrawn },
    { id: 'remaining', label: isAr ? 'متبقية' : 'Remaining', count: counts.remaining },
  ];

  const renderStatus = (status: CourseStatus) => {
    switch (status) {
      case 'passed':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {isAr ? 'مجتازة' : 'Passed'}
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
            <XCircle className="w-3.5 h-3.5" />
            {isAr ? 'راسبة' : 'Failed'}
          </span>
        );
      case 'withdrawn':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
            <MinusCircle className="w-3.5 h-3.5" />
            {isAr ? 'منسحبة' : 'Withdrawn'}
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B3FD3]">
            <Clock className="w-3.5 h-3.5" />
            {isAr ? 'قيد الدراسة' : 'In Progress'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Circle className="w-3.5 h-3.5" />
            {isAr ? 'متبقية' : 'Remaining'}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
          {isAr ? 'التقدم الأكاديمي' : 'My Academic Progress'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isAr
            ? 'سجل شامل يعتمد على موادك المؤكدة ودليل المواد المرفوع من الإدارة.'
            : 'Complete breakdown of your confirmed courses and remaining requirements from the uploaded catalog.'}
        </p>
      </div>

      {/* Summary Bar */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{isAr ? 'المعدل التراكمي' : 'GPA Summary'}</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#0D152B] tabular-nums">
            {gpaValue !== null ? gpaValue.toFixed(2) : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{isAr ? 'الساعات المنجزة' : 'Completed Credits'}</div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {hasRecords ? completedCredits : '—'}
            {totalRequiredCredits !== null && (
              <span className="text-sm font-medium text-slate-400"> / {totalRequiredCredits}</span>
            )}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{isAr ? 'المواد المجتازة' : 'Passed Courses'}</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#0D152B] tabular-nums">
            {hasRecords ? counts.passed : '—'}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">{isAr ? 'متبقية في الدليل' : 'Remaining in Catalog'}</div>
          <div className="mt-1 font-display text-2xl font-bold text-[#5B3FD3] tabular-nums">
            {catalog.length > 0 ? counts.remaining + counts.failed + counts.withdrawn : '—'}
          </div>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.id
                    ? 'bg-white text-[#0D152B] shadow-sm'
                    : 'text-slate-600 hover:text-[#0D152B]'
                }`}
              >
                {tab.label} <span className="opacity-60 tabular-nums">({tab.count})</span>
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'ابحث برمز أو اسم المادة...' : 'Search code, name, or grade...'}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 ps-9 pe-3 py-2 text-xs text-[#0D152B] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/25 focus:border-[#5B3FD3]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                <th className="py-3 px-5 text-start">{isAr ? 'رمز المادة' : 'Code'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'اسم المادة' : 'Course Name'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'التصنيف' : 'Category'}</th>
                <th className="py-3 px-4 text-end">{isAr ? 'الساعات' : 'Credits'}</th>
                <th className="py-3 px-4 text-center">{isAr ? 'الدرجة' : 'Grade'}</th>
                <th className="py-3 px-4 text-start">{isAr ? 'الفصل' : 'Semester'}</th>
                <th className="py-3 px-5 text-start">{isAr ? 'الحالة' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    {combinedRows.length === 0
                      ? isAr
                        ? 'لا توجد بيانات بعد. ارفع خطتك الدراسية وأكدها أو انتظر رفع دليل المواد من الإدارة.'
                        : 'No data yet. Upload and confirm your study plan, or wait for the administrator to upload the course catalog.'
                      : isAr
                      ? 'لا توجد مواد مطابقة لمعايير البحث.'
                      : 'No courses match your current search or filter.'}
                  </td>
                </tr>
              ) : (
                filtered.map(({ course, grade, semester, status, credits }) => (
                  <tr key={course.code} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-5 font-mono font-semibold text-[#0D152B] whitespace-nowrap">
                      {course.code}
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-medium">
                      {isAr ? course.nameAr : course.nameEn}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {course.category}
                    </td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums text-slate-700">
                      {credits || '—'}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-semibold text-[#0D152B]">
                      {grade ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap tabular-nums">
                      {semester}
                    </td>
                    <td className="py-3 px-5 whitespace-nowrap">{renderStatus(status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
