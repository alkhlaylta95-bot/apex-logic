import React from 'react';
import {
  ArrowRight,
  CalendarRange,
  CheckSquare,
  FileUp,
  BookOpen,
  Clock,
  GraduationCap,
} from 'lucide-react';
import { normalizeCourseCode } from '../../services/catalogImport';
import type {
  ActivityItem,
  Course,
  Language,
  StudentCourseRecord,
  StudentMetrics,
  StudentPage,
  StudentProfile,
} from '../../types';

interface DashboardViewProps {
  lang: Language;
  student: StudentProfile;
  metrics: StudentMetrics | null;
  catalog: Course[];
  records: StudentCourseRecord[];
  eligibleCount: number;
  planConfirmed: boolean;
  activity: ActivityItem[];
  onNavigate: (page: StudentPage) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  student,
  metrics,
  catalog,
  records,
  eligibleCount,
  planConfirmed,
  activity,
  onNavigate,
}) => {
  const isAr = lang === 'ar';

  const catalogMap = new Map(catalog.map((c) => [normalizeCourseCode(c.code), c]));
  const passedRecords = records.filter((r) => r.status === 'passed');
  const inProgressRecords = records.filter((r) => r.status === 'in_progress');
  const failedOrWithdrawnCount = records.filter(
    (r) => r.status === 'failed' || r.status === 'withdrawn'
  ).length;
  const completedCredits =
    metrics?.completedCredits ??
    passedRecords.reduce(
      (sum, r) => sum + (r.credits ?? catalogMap.get(normalizeCourseCode(r.courseCode))?.credits ?? 0),
      0
    );
  const inProgressCredits =
    metrics?.inProgressCredits ??
    inProgressRecords.reduce(
      (sum, r) => sum + (r.credits ?? catalogMap.get(normalizeCourseCode(r.courseCode))?.credits ?? 0),
      0
    );
  const totalRequiredCredits = metrics?.totalRequiredCredits ?? student.totalRequiredCredits;
  const remainingCredits =
    metrics?.remainingCredits ??
    (totalRequiredCredits !== null ? Math.max(0, totalRequiredCredits - completedCredits) : null);
  const progressPct =
    metrics?.progressPct ??
    (totalRequiredCredits !== null && totalRequiredCredits > 0
      ? Math.min(100, Math.round((completedCredits / totalRequiredCredits) * 100))
      : 0);
  const hasConfirmedRecords = records.length > 0;
  const gpaValue = metrics?.gpa ?? student.gpa;

  const quickActions: {
    page: StudentPage;
    title: string;
    desc: string;
    icon: React.ElementType;
    cta: string;
  }[] = [
    {
      page: 'schedule',
      title: isAr ? 'ابنِ جدولي بالذكاء الاصطناعي' : 'Build My Schedule',
      desc: isAr
        ? 'اكتب طلبك بالعربية أو الإنجليزية واحصل على حتى 3 جداول مقترحة خالية من التعارض.'
        : 'Type your request in Arabic or English and compare up to 3 conflict-free preview schedules.',
      icon: CalendarRange,
      cta: isAr ? 'ابدأ التخطيط' : 'Open Builder',
    },
    {
      page: 'upload-plan',
      title: isAr ? 'رفع الخطة الدراسية' : 'Upload Study Plan',
      desc: isAr
        ? 'اسحب ملف PDF أو صورة لاستخراج المواد ومراجعتها قبل اعتمادها رسمياً.'
        : 'Drop a PDF or image to extract courses, resolve uncertain rows, and confirm before use.',
      icon: FileUp,
      cta: planConfirmed
        ? isAr ? 'تحديث الملف' : 'Update File'
        : isAr ? 'ارفع الآن' : 'Upload Plan',
    },
    {
      page: 'eligible',
      title: isAr ? 'ماذا يمكنني أن أسجل؟' : 'What Can I Take?',
      desc: isAr
        ? `استعرض ${eligibleCount} مادة مؤهلة حالياً مع أسباب الأهلية والمرجع من دليل التسجيل.`
        : `Review ${eligibleCount} currently eligible courses with clear explanations and rule citations.`,
      icon: CheckSquare,
      cta: isAr ? 'عرض الأهلية' : 'Check Eligibility',
    },
    {
      page: 'guide',
      title: isAr ? 'دليل التسجيل (R1–R9)' : 'Registration Guide',
      desc: isAr
        ? 'ابحث في القواعد التسع المعتمدة وافهم شروط المتطلبات والساعات والمواد الصعبة.'
        : 'Search all nine registration rules covering prerequisites, load caps, seats, and overlap.',
      icon: BookOpen,
      cta: isAr ? 'قراءة الدليل' : 'Browse Rules',
    },
  ];

  return (
    <div className="space-y-7">
      {/* Welcome Hero Banner */}
      <section className="rounded-2xl bg-[#0D152B] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-[#C4B5FD] mb-2">
            {isAr ? student.majorAr : student.majorEn}
            <span className="mx-2 text-slate-500">·</span>
            <span className="font-mono tabular-nums">{student.universityId}</span>
            {student.email && (
              <>
                <span className="mx-2 text-slate-500">·</span>
                <span className="break-all">{student.email}</span>
              </>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
            {isAr
              ? `أهلاً بك، ${student.nameAr}`
              : `Welcome back, ${student.nameEn}`}
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            {hasConfirmedRecords
              ? isAr
                ? 'هذا الملخص يعتمد على سجلك الأكاديمي المؤكد والبيانات الرسمية المرفوعة من الإدارة.'
                : 'This summary reflects your confirmed academic record and the course catalog uploaded by your administrator.'
              : isAr
              ? 'لا توجد بيانات أكاديمية مؤكدة بعد. ارفع خطتك الدراسية أو أدخل موادك وأكدها لبدء الحسابات.'
              : 'No confirmed academic records yet. Upload your study plan or add courses and confirm them to calculate GPA and eligibility.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#5B3FD3] hover:bg-[#6F53E8] px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <CalendarRange className="w-4 h-4" />
            {isAr ? 'ابنِ جدولي' : 'Build My Schedule'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('upload-plan')}
            className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/8 hover:bg-white/15 px-4 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
          >
            <FileUp className="w-4 h-4" />
            {isAr ? 'رفع الخطة' : 'Upload Study Plan'}
          </button>
        </div>
      </section>

      {/* Primary KPI Grid — single clean elevation */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Academic metrics">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            {isAr ? 'المعدل التراكمي' : 'Current GPA'}
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#0D152B] tabular-nums">
            {gpaValue !== null ? gpaValue.toFixed(2) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-slate-600">
            {gpaValue === null
              ? isAr ? 'لا توجد درجات مؤكدة بعد' : 'No data yet'
              : gpaValue >= 3.0
              ? isAr ? 'مؤهل حتى 21 ساعة بموافقة المرشد (R4)' : 'Overload up to 21 cr w/ approval (R4)'
              : isAr ? 'الحد القياسي 12–18 ساعة (R4)' : 'Standard 12–18 cr limit (R4)'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            {isAr ? 'الساعات المنجزة' : 'Completed Credits'}
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#0D152B] tabular-nums">
            {hasConfirmedRecords ? completedCredits : '—'}
            {totalRequiredCredits !== null && (
              <span className="text-base font-medium text-slate-400"> / {totalRequiredCredits}</span>
            )}
          </div>
          <div className="mt-1.5 text-xs text-emerald-700 font-medium tabular-nums">
            {hasConfirmedRecords && totalRequiredCredits !== null
              ? `${progressPct}% ${isAr ? 'من الخطة الدراسية' : 'of degree plan'}`
              : isAr ? 'لا توجد بيانات بعد' : 'No data yet'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            {isAr ? 'الساعات المتبقية' : 'Remaining Credits'}
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#0D152B] tabular-nums">
            {hasConfirmedRecords && remainingCredits !== null ? remainingCredits : '—'}
          </div>
          <div className="mt-1.5 text-xs text-slate-600 tabular-nums">
            {hasConfirmedRecords
              ? `${inProgressCredits} ${isAr ? 'ساعة قيد الدراسة حالياً' : 'cr currently in progress'}`
              : totalRequiredCredits === null
              ? isAr ? 'بانتظار رفع دليل المواد' : 'Awaiting catalog upload'
              : isAr ? 'أكد خطتك الدراسية للحساب' : 'Confirm plan to calculate'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">
            {isAr ? 'المواد المجتازة / قيد الدراسة' : 'Passed / In Progress'}
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#0D152B] tabular-nums">
            {hasConfirmedRecords ? passedRecords.length : '—'}
            <span className="text-base font-medium text-slate-400">
              {' '}
              / {hasConfirmedRecords ? inProgressRecords.length : '—'}
            </span>
          </div>
          <div className="mt-1.5 text-xs text-[#5B3FD3] font-medium tabular-nums">
            {catalog.length === 0
              ? isAr ? 'لم يتم رفع دليل المواد بعد' : 'No catalog uploaded yet'
              : `${eligibleCount} ${isAr ? 'مادة مؤهلة للفصل القادم' : 'courses eligible next term'}`}
          </div>
        </div>
      </section>

      {/* Progress Bar + Upcoming Semester Info */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-bold text-[#0D152B]">
                {isAr ? 'تقدمك نحو التخرج' : 'Degree Progress Overview'}
              </h2>
              <span className="text-sm font-semibold text-[#5B3FD3] tabular-nums">
                {hasConfirmedRecords && totalRequiredCredits !== null
                  ? `${completedCredits} / ${totalRequiredCredits} ${isAr ? 'ساعة' : 'credits'} (${progressPct}%)`
                  : isAr ? 'لا توجد بيانات بعد' : 'No data yet'}
              </span>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden" role="progressbar" aria-valuenow={hasConfirmedRecords && totalRequiredCredits !== null ? progressPct : 0} aria-valuemin={0} aria-valuemax={100}>
              <div
                className="h-full bg-gradient-to-r from-[#0D152B] via-[#4A30B8] to-[#6F53E8] rounded-full transition-all duration-300"
                style={{ width: `${hasConfirmedRecords && totalRequiredCredits !== null ? progressPct : 0}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                {isAr ? 'حالة تأكيد الخطة:' : 'Study plan status:'}{' '}
                <strong className={planConfirmed ? 'text-emerald-700' : 'text-amber-700'}>
                  {planConfirmed
                    ? isAr ? 'تم تأكيد البيانات وحفظها في قاعدة البيانات' : 'Confirmed and saved to database'
                    : isAr ? 'لم يتم تأكيد خطة دراسية بعد' : 'Not confirmed yet'}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => onNavigate('progress')}
                className="inline-flex items-center gap-1 text-[#5B3FD3] font-semibold hover:underline cursor-pointer"
              >
                {isAr ? 'عرض كامل السجل' : 'View full breakdown'}
                <ArrowRight className={`w-3.5 h-3.5 ${isAr ? 'rotate-180' : ''}`} />
              </button>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-3 gap-4 text-xs">
            <div>
              <div className="text-slate-500">{isAr ? 'مواد مجتازة' : 'Passed'}</div>
              <div className="mt-1 font-display text-lg font-bold text-emerald-700 tabular-nums">
                {hasConfirmedRecords ? passedRecords.length : '—'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{isAr ? 'رسوب / انسحاب' : 'Failed / W'}</div>
              <div className="mt-1 font-display text-lg font-bold text-red-700 tabular-nums">
                {hasConfirmedRecords ? failedOrWithdrawnCount : '—'}
              </div>
            </div>
            <div>
              <div className="text-slate-500">{isAr ? 'مؤهلة حالياً' : 'Eligible Now'}</div>
              <div className="mt-1 font-display text-lg font-bold text-[#5B3FD3] tabular-nums">
                {catalog.length > 0 ? eligibleCount : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Semester Info */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#5B3FD3] mb-2">
              <GraduationCap className="w-4 h-4" />
              {isAr ? 'الفصل القادم' : 'Upcoming Semester'}
            </div>
            <h3 className="font-display text-xl font-bold text-[#0D152B]">
              {isAr ? student.upcomingSemesterAr : student.upcomingSemesterEn}
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {isAr ? student.registrationWindowAr : student.registrationWindowEn}
            </p>
            <div className="mt-4 space-y-2.5 text-xs text-slate-600 border-t border-slate-100 pt-4">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'الحالة الأكاديمية' : 'Academic Standing'}</span>
                <span className={`font-semibold ${gpaValue === null ? 'text-slate-500' : student.isOnProbation ? 'text-red-700' : 'text-emerald-700'}`}>
                  {gpaValue === null
                    ? isAr ? 'لا توجد بيانات بعد' : 'No data yet'
                    : student.isOnProbation
                    ? isAr ? 'إنذار أكاديمي' : 'Probation'
                    : isAr ? 'وضع أكاديمي منتظم' : 'Good Standing'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'العبء القياسي (R4)' : 'Standard Load (R4)'}</span>
                <span className="font-mono font-semibold text-[#0D152B] tabular-nums">
                  {student.isOnProbation ? 'Max 12 cr' : '12–18 cr'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">{isAr ? 'الحد الأقصى للصعبة (R9)' : 'Hard Course Cap (R9)'}</span>
                <span className="font-mono font-semibold text-[#0D152B] tabular-nums">
                  {student.isOnProbation ? '1 course' : '2 courses'}
                </span>
              </div>
            </div>
          </div>

          <p className="mt-4 text-[11.5px] text-slate-500">
            {isAr
              ? 'تذكير: هذا النظام يقترح الجداول فقط ولا يقوم بتسجيلك رسمياً.'
              : 'Reminder: APEX LOGIC advises only and never registers students automatically.'}
          </p>
        </div>
      </section>

      {/* Quick Action Cards */}
      <section>
        <h2 className="font-display text-lg font-bold text-[#0D152B] mb-4">
          {isAr ? 'إجراءات سريعة' : 'Quick Actions'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.page}
                type="button"
                onClick={() => onNavigate(qa.page)}
                className="group text-start rounded-xl border border-slate-200 bg-white p-5 hover:border-[#5B3FD3]/60 transition-colors flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#F5F3FF] text-[#5B3FD3] flex items-center justify-center mb-4 group-hover:bg-[#5B3FD3] group-hover:text-white transition-colors">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-[15px] font-bold text-[#0D152B]">
                    {qa.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{qa.desc}</p>
                </div>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B3FD3]">
                  {qa.cta}
                  <ArrowRight className={`w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 ${isAr ? 'rotate-180' : ''}`} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Activity */}
      <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[#0D152B]">
            {isAr ? 'النشاط الأخير' : 'Recent Activity'}
          </h2>
          <span className="text-xs text-slate-500">
            {isAr ? 'سجل الحساب' : 'Account history'}
          </span>
        </div>
        <div className="divide-y divide-slate-100">
          {activity.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-500">
              {isAr
                ? 'لا يوجد نشاط مسجل بعد. ارفع خطتك الدراسية للبدء.'
                : 'No activity recorded yet. Upload your study plan to get started.'}
            </div>
          ) : (
            activity.map((item) => (
              <div key={item.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div className="text-sm font-medium text-[#0D152B]">
                  {isAr ? item.titleAr : item.titleEn}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
                  <span>{isAr ? item.metaAr : item.metaEn}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3 h-3" />
                    {isAr ? item.timeAr : item.timeEn}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
