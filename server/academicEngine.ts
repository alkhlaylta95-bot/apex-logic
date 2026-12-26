import type {
  AcademicPolicy,
  CourseRecord,
  DayCode,
  Grade,
  StudentCourseRecordData,
  TimetableSectionRecord,
} from './dataStore.ts';

export interface StudentMetrics {
  gpa: number | null;
  gradedCredits: number;
  completedCredits: number;
  inProgressCredits: number;
  remainingCredits: number | null;
  totalRequiredCredits: number | null;
  progressPct: number | null;
  passedCount: number;
  failedCount: number;
  withdrawnCount: number;
  inProgressCount: number;
  isOnProbation: boolean;
}

export interface EligibilityDecisionData {
  course: CourseRecord;
  eligible: boolean;
  canRetake: boolean;
  previousGrade?: Grade;
  reasonsEn: string[];
  reasonsAr: string[];
  missingPrerequisites: string[];
  missingCorequisites: string[];
  ruleRefs: string[];
  hasOpenSeats: boolean | null;
}

export interface RequestConstraintData {
  id: string;
  labelEn: string;
  labelAr: string;
  type: 'condition' | 'preference';
  key: 'credits' | 'no_early' | 'free_day' | 'no_late' | 'max_hard' | 'include_course' | 'avoid_course' | 'compact';
  value?: string | number;
}

export interface ParsedScheduleRequestData {
  rawText: string;
  languageDetected: 'en' | 'ar';
  targetCredits: number;
  no8AM: boolean;
  freeDays: DayCode[];
  includeCourses: string[];
  avoidCourses: string[];
  noAfter4PM: boolean;
  constraints: RequestConstraintData[];
  safetyNoteEn: string;
  safetyNoteAr: string;
}

export interface ScheduledCourseItemData {
  course: CourseRecord;
  section: TimetableSectionRecord;
  reasonEn: string;
  reasonAr: string;
  prerequisiteStatusEn: string;
  prerequisiteStatusAr: string;
  ruleRefs: string[];
}

export interface GeneratedScheduleData {
  id: string;
  labelEn: string;
  labelAr: string;
  totalCredits: number;
  items: ScheduledCourseItemData[];
  daysUsed: DayCode[];
  earliestTime: string;
  latestTime: string;
  hardCourseCount: number;
  satisfiedPreferencesEn: string[];
  satisfiedPreferencesAr: string[];
  missedPreferencesEn: string[];
  missedPreferencesAr: string[];
  conflictFree: boolean;
  validationBadgeEn: string;
  validationBadgeAr: string;
  notesEn: string;
  notesAr: string;
}

const VALID_DAYS: DayCode[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
}

/**
 * Unified server course code normalization (matches client catalogImport.ts):
 * Always returns a string, handles string | number, converts Arabic-Indic/Persian digits,
 * strips BOM/zero-width/spaces/hyphens/underscores, avoids scientific notation for integers,
 * and preserves leading zeros for string inputs.
 */
export function normalizeCourseCode(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  let str: string;
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw)) return '';
    str = Number.isInteger(raw) ? BigInt(Math.trunc(raw)).toString() : String(raw);
  } else {
    str = String(raw);
  }
  return normalizeDigits(str)
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[\s_-]+/g, '')
    .toUpperCase();
}

export const COURSE_CODE_REGEX = /^(?:\d{3,20}|[A-Z]{1,8}\d{2,6}[A-Z]?)$/;

export function isValidCourseCode(code: string): boolean {
  return COURSE_CODE_REGEX.test(code);
}

/**
 * Convert study year (1-6 -> 100-600) or keep academic level (100-600).
 * Returns null for invalid values.
 */
export function normalizeCourseLevel(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = normalizeDigits(String(raw))
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200F]/g, '')
    .trim();
  if (!cleaned) return null;
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed) || !Number.isInteger(parsed)) return null;
  if (parsed >= 1 && parsed <= 6) return parsed * 100;
  if (parsed >= 100 && parsed <= 600) return parsed;
  return null;
}

export function extractLevelFromCode(code: string): number {
  const match = code.match(/^[A-Z]+(\d)\d{2}/);
  if (match) {
    const digit = Number(match[1]);
    if (digit >= 1 && digit <= 6) return digit * 100;
  }
  return 300;
}

export function isPassingGrade(grade: Grade, policy: AcademicPolicy): boolean {
  if (!grade) return false;
  return policy.passingGrades.includes(grade.toUpperCase());
}

export function isRepeatableGrade(grade: Grade, policy: AcademicPolicy): boolean {
  if (!grade) return false;
  return policy.repeatableGrades.includes(grade.toUpperCase());
}

export function gradeToStatus(grade: Grade, policy: AcademicPolicy): StudentCourseRecordData['status'] {
  if (!grade) return 'remaining';
  const g = grade.toUpperCase();
  if (g === 'IP') return 'in_progress';
  if (g === 'W') return 'withdrawn';
  if (g === 'I') return 'in_progress';
  if (g === 'F') return 'failed';
  if (policy.passingGrades.includes(g)) return 'passed';
  return 'remaining';
}

export function computeStudentMetrics(
  confirmedRecords: StudentCourseRecordData[],
  catalog: CourseRecord[],
  policy: AcademicPolicy
): StudentMetrics {
  const catalogMap = new Map(catalog.map((c) => [normalizeCourseCode(c.code), c]));
  const latestByCode = new Map<string, StudentCourseRecordData>();
  for (const rec of confirmedRecords) {
    latestByCode.set(normalizeCourseCode(rec.courseCode), rec);
  }

  let qualityPoints = 0;
  let gradedCredits = 0;
  let completedCredits = 0;
  let inProgressCredits = 0;
  let passedCount = 0;
  let failedCount = 0;
  let withdrawnCount = 0;
  let inProgressCount = 0;

  for (const [code, rec] of latestByCode.entries()) {
    const catCourse = catalogMap.get(code);
    const credits =
      typeof rec.credits === 'number' && Number.isFinite(rec.credits) && rec.credits > 0
        ? rec.credits
        : catCourse?.credits ?? 0;

    if (rec.status === 'passed') {
      passedCount += 1;
      completedCredits += credits;
    } else if (rec.status === 'failed') {
      failedCount += 1;
    } else if (rec.status === 'withdrawn') {
      withdrawnCount += 1;
    } else if (rec.status === 'in_progress') {
      inProgressCount += 1;
      inProgressCredits += credits;
    }

    const gradeKey = rec.grade ? rec.grade.toUpperCase() : '';
    if (
      gradeKey &&
      Object.prototype.hasOwnProperty.call(policy.gradePoints, gradeKey) &&
      credits > 0
    ) {
      qualityPoints += policy.gradePoints[gradeKey] * credits;
      gradedCredits += credits;
    }
  }

  const gpa = gradedCredits > 0 ? Number((qualityPoints / gradedCredits).toFixed(2)) : null;

  const catalogTotalCredits =
    catalog.length > 0 ? catalog.reduce((sum, c) => sum + c.credits, 0) : null;
  const totalRequiredCredits =
    typeof policy.totalRequiredCredits === 'number' && policy.totalRequiredCredits > 0
      ? policy.totalRequiredCredits
      : catalogTotalCredits;

  const remainingCredits =
    totalRequiredCredits !== null ? Math.max(0, totalRequiredCredits - completedCredits) : null;
  const progressPct =
    totalRequiredCredits !== null && totalRequiredCredits > 0
      ? Math.min(100, Math.round((completedCredits / totalRequiredCredits) * 100))
      : null;

  const isOnProbation = gpa !== null && gpa < policy.probationGpaThreshold;

  return {
    gpa,
    gradedCredits,
    completedCredits,
    inProgressCredits,
    remainingCredits,
    totalRequiredCredits,
    progressPct,
    passedCount,
    failedCount,
    withdrawnCount,
    inProgressCount,
    isOnProbation,
  };
}

export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

export function sectionsConflict(a: TimetableSectionRecord, b: TimetableSectionRecord): boolean {
  const shareDay = a.days.some((d) => b.days.includes(d));
  if (!shareDay) return false;
  const aStart = timeToMinutes(a.startTime);
  const aEnd = timeToMinutes(a.endTime);
  const bStart = timeToMinutes(b.startTime);
  const bEnd = timeToMinutes(b.endTime);
  if (aStart < 0 || aEnd < 0 || bStart < 0 || bEnd < 0) return true;
  return aStart < bEnd && bStart < aEnd;
}

export function evaluateEligibilityServer(
  catalog: CourseRecord[],
  records: StudentCourseRecordData[],
  timetable: TimetableSectionRecord[],
  policy: AcademicPolicy
): EligibilityDecisionData[] {
  const recordMap = new Map(records.map((r) => [normalizeCourseCode(r.courseCode), r]));
  const catalogMap = new Map(catalog.map((c) => [normalizeCourseCode(c.code), c]));

  const hasPassed = (code: string) => {
    const r = recordMap.get(normalizeCourseCode(code));
    return Boolean(r && r.status === 'passed' && isPassingGrade(r.grade, policy));
  };

  return catalog.map((course) => {
    const code = normalizeCourseCode(course.code);
    const rec = recordMap.get(code);
    const reasonsEn: string[] = [];
    const reasonsAr: string[] = [];
    const ruleRefs: string[] = [];
    const missingPrerequisites: string[] = [];
    const missingCorequisites: string[] = [];
    let eligible = true;
    let canRetake = false;

    const courseSections = timetable.filter((s) => normalizeCourseCode(s.courseCode) === code);
    const anySeatInfo = courseSections.some((s) => s.seatsAvailable !== null);
    const hasOpenSeats =
      courseSections.length === 0
        ? null
        : !anySeatInfo
          ? null
          : courseSections.some((s) => s.seatsAvailable === null || s.seatsAvailable > 0);

    // R7: Passed courses cannot be repeated unless grade is below C
    if (rec && rec.status === 'passed' && isPassingGrade(rec.grade, policy)) {
      if (isRepeatableGrade(rec.grade, policy)) {
        canRetake = true;
        reasonsEn.push(
          `Previously passed with grade ${rec.grade} (below C). Eligible to repeat for GPA improvement.`
        );
        reasonsAr.push(
          `تم اجتيازها سابقاً بدرجة ${rec.grade} (أقل من C). يُسمح بإعادتها لتحسين المعدل.`
        );
        ruleRefs.push('R7');
      } else {
        eligible = false;
        reasonsEn.push(
          `Already passed with grade ${rec.grade}. Passed courses rated C or higher cannot be repeated.`
        );
        reasonsAr.push(
          `تم اجتياز المادة سابقاً بدرجة ${rec.grade}. لا يُسمح بإعادة المواد بدرجة C أو أعلى.`
        );
        ruleRefs.push('R7');
      }
    }

    // Currently in progress
    if (rec && rec.status === 'in_progress' && eligible) {
      eligible = false;
      reasonsEn.push('Currently in progress this term and cannot be re-selected.');
      reasonsAr.push('المادة قيد الدراسة حالياً ولا يمكن اختيارها مرة أخرى.');
      ruleRefs.push('R1');
    }

    // R6: Must be offered this semester
    if (!course.offeredThisSemester) {
      eligible = false;
      reasonsEn.push('Not offered this semester according to the uploaded course catalog.');
      reasonsAr.push('المادة غير مطروحة في هذا الفصل وفق دليل المواد المرفوع.');
      if (!ruleRefs.includes('R6')) ruleRefs.push('R6');
    }

    // R1: Prerequisites must be passed
    for (const prereq of course.prerequisites) {
      const pCode = normalizeCourseCode(prereq);
      if (!hasPassed(pCode)) {
        eligible = false;
        missingPrerequisites.push(pCode);
        const prereqCourse = catalogMap.get(pCode);
        const pRec = recordMap.get(pCode);
        const statusDescEn = pRec?.grade
          ? `current status: ${pRec.grade}`
          : 'not completed in confirmed record';
        const statusDescAr = pRec?.grade
          ? `الحالة الحالية: ${pRec.grade}`
          : 'غير مسجلة كمجتازة في السجل المؤكد';
        reasonsEn.push(
          `Missing prerequisite ${pCode}${prereqCourse ? ` (${prereqCourse.nameEn})` : ''} — ${statusDescEn}.`
        );
        reasonsAr.push(
          `ينقص المتطلب السابق ${pCode}${prereqCourse ? ` (${prereqCourse.nameAr})` : ''} — ${statusDescAr}.`
        );
        if (!ruleRefs.includes('R1')) ruleRefs.push('R1');
      }
    }

    // R2: Corequisites check
    for (const coreq of course.corequisites) {
      const cCode = normalizeCourseCode(coreq);
      if (!hasPassed(cCode)) {
        const coreqCat = catalogMap.get(cCode);
        const coreqSections = timetable.filter((s) => normalizeCourseCode(s.courseCode) === cCode);
        const coreqAvailable = coreqCat?.offeredThisSemester && coreqSections.length > 0;
        if (!coreqAvailable) {
          eligible = false;
          missingCorequisites.push(cCode);
          reasonsEn.push(`Corequisite ${cCode} is neither passed nor offered in the uploaded timetable.`);
          reasonsAr.push(`المتطلب المتزامن ${cCode} غير مجتاز وغير متوفر في جدول الشعب المرفوع.`);
        } else {
          reasonsEn.push(`Corequisite ${cCode} must be included in the same schedule.`);
          reasonsAr.push(`يجب إدراج المتطلب المتزامن ${cCode} في نفس الجدول.`);
        }
        if (!ruleRefs.includes('R2')) ruleRefs.push('R2');
      }
    }

    // R5: Section availability & seats
    if (course.offeredThisSemester && courseSections.length === 0) {
      eligible = false;
      reasonsEn.push('No timetable sections were uploaded for this course.');
      reasonsAr.push('لا توجد شعب مرفوعة لهذه المادة في جدول الفصل.');
      if (!ruleRefs.includes('R5')) ruleRefs.push('R5');
    } else if (eligible && hasOpenSeats === false) {
      eligible = false;
      reasonsEn.push('All available sections currently have 0 open seats.');
      reasonsAr.push('جميع الشعب المطروحة ممتلئة حالياً (0 مقاعد شاغرة).');
      if (!ruleRefs.includes('R5')) ruleRefs.push('R5');
    } else if (eligible && anySeatInfo && hasOpenSeats === true) {
      if (!ruleRefs.includes('R5')) ruleRefs.push('R5');
    }

    if (eligible && !canRetake && course.prerequisites.length === 0) {
      reasonsEn.push('No prerequisites required and offered in the uploaded timetable.');
      reasonsAr.push('لا توجد متطلبات سابقة وهي مطروحة في جدول الشعب المرفوع.');
      if (!ruleRefs.includes('R1')) ruleRefs.push('R1');
    } else if (eligible && !canRetake && course.prerequisites.length > 0) {
      reasonsEn.push(`Prerequisites satisfied: ${course.prerequisites.join(', ')}.`);
      reasonsAr.push(`تم استيفاء المتطلبات السابقة: ${course.prerequisites.join('، ')}.`);
    }

    if (eligible && rec?.status === 'failed') {
      reasonsEn.push('Priority retake recommended after previous failing grade (F).');
      reasonsAr.push('يُنصح بإعطاء أولوية للإعادة بعد الرسوب السابق (F).');
    } else if (eligible && rec?.status === 'withdrawn') {
      reasonsEn.push('Previously withdrawn (W); eligible to enroll again.');
      reasonsAr.push('تم الانسحاب منها سابقاً (W) وهي متاحة للتسجيل الآن.');
    }

    if (ruleRefs.length === 0) ruleRefs.push('R6');

    return {
      course,
      eligible,
      canRetake,
      previousGrade: rec?.grade ?? null,
      reasonsEn,
      reasonsAr,
      missingPrerequisites,
      missingCorequisites,
      ruleRefs,
      hasOpenSeats,
    };
  });
}

export function buildConstraintsFromParsed(
  parsed: Omit<ParsedScheduleRequestData, 'constraints' | 'safetyNoteEn' | 'safetyNoteAr'>
): RequestConstraintData[] {
  const constraints: RequestConstraintData[] = [
    {
      id: 'c-credits',
      labelEn: `${parsed.targetCredits} credit hours target`,
      labelAr: `الهدف ${parsed.targetCredits} ساعة معتمدة`,
      type: 'condition',
      key: 'credits',
      value: parsed.targetCredits,
    },
  ];
  if (parsed.no8AM) {
    constraints.push({
      id: 'c-no8',
      labelEn: 'No 8:00 AM lectures',
      labelAr: 'بدون محاضرات الساعة 8:00 صباحاً',
      type: 'condition',
      key: 'no_early',
    });
  }
  if (parsed.noAfter4PM) {
    constraints.push({
      id: 'c-no4pm',
      labelEn: 'Finish lectures by 4:00 PM',
      labelAr: 'إنهاء المحاضرات قبل الساعة 4:00 عصراً',
      type: 'condition',
      key: 'no_late',
    });
  }
  const dayNamesAr: Record<DayCode, string> = {
    Sun: 'الأحد',
    Mon: 'الإثنين',
    Tue: 'الثلاثاء',
    Wed: 'الأربعاء',
    Thu: 'الخميس',
  };
  for (const d of parsed.freeDays) {
    constraints.push({
      id: `c-free-${d}`,
      labelEn: `Keep ${d} free (if possible)`,
      labelAr: `يوم ${dayNamesAr[d]} بدون محاضرات (إن أمكن)`,
      type: 'preference',
      key: 'free_day',
      value: d,
    });
  }
  for (const code of parsed.includeCourses) {
    constraints.push({
      id: `c-inc-${code}`,
      labelEn: `Include ${code}`,
      labelAr: `إدراج مادة ${code}`,
      type: 'condition',
      key: 'include_course',
      value: code,
    });
  }
  for (const code of parsed.avoidCourses) {
    constraints.push({
      id: `c-avd-${code}`,
      labelEn: `Avoid ${code}`,
      labelAr: `تجنب مادة ${code}`,
      type: 'preference',
      key: 'avoid_course',
      value: code,
    });
  }
  return constraints;
}

export function generateValidSchedulesServer(
  parsed: ParsedScheduleRequestData,
  catalog: CourseRecord[],
  records: StudentCourseRecordData[],
  timetable: TimetableSectionRecord[],
  metrics: StudentMetrics,
  policy: AcademicPolicy
): GeneratedScheduleData[] {
  const decisions = evaluateEligibilityServer(catalog, records, timetable, policy);
  const eligibleDecisions = decisions.filter((d) => d.eligible);
  const catalogMap = new Map(catalog.map((c) => [normalizeCourseCode(c.code), c]));
  const includeNorm = new Set(parsed.includeCourses.map(normalizeCourseCode));
  const avoidNorm = new Set(parsed.avoidCourses.map(normalizeCourseCode));

  const maxAllowedCredits = metrics.isOnProbation
    ? policy.probationMaxCredits
    : metrics.gpa !== null && metrics.gpa >= policy.overloadMinGpa
      ? policy.overloadMaxCredits
      : policy.standardMaxCredits;
  const maxHardCourses = metrics.isOnProbation
    ? policy.maxHardCoursesProbation
    : policy.maxHardCoursesStandard;

  const targetCredits = Math.min(Math.max(parsed.targetCredits, 3), maxAllowedCredits);

  const openSectionsByCourse = new Map<string, TimetableSectionRecord[]>();
  for (const d of eligibleDecisions) {
    const code = normalizeCourseCode(d.course.code);
    if (avoidNorm.has(code)) continue;
    const secs = timetable.filter(
      (s) =>
        normalizeCourseCode(s.courseCode) === code &&
        (s.seatsAvailable === null || s.seatsAvailable > 0)
    );
    if (secs.length > 0) openSectionsByCourse.set(code, secs);
  }

  const recordMap = new Map(records.map((r) => [normalizeCourseCode(r.courseCode), r]));
  const eligiblePool = eligibleDecisions
    .map((d) => d.course)
    .filter((c) => openSectionsByCourse.has(normalizeCourseCode(c.code)))
    .sort((a, b) => {
      const aCode = normalizeCourseCode(a.code);
      const bCode = normalizeCourseCode(b.code);
      const aInc = includeNorm.has(aCode) ? 10 : 0;
      const bInc = includeNorm.has(bCode) ? 10 : 0;
      const aFailed = recordMap.get(aCode)?.status === 'failed' ? 6 : 0;
      const bFailed = recordMap.get(bCode)?.status === 'failed' ? 6 : 0;
      const aCore = a.category === 'Core' ? 3 : 0;
      const bCore = b.category === 'Core' ? 3 : 0;
      const aWith = recordMap.get(aCode)?.status === 'withdrawn' ? 2 : 0;
      const bWith = recordMap.get(bCode)?.status === 'withdrawn' ? 2 : 0;
      return bInc + bFailed + bCore + bWith - (aInc + aFailed + aCore + aWith);
    });

  const candidates: Array<{
    picks: Array<{ course: CourseRecord; section: TimetableSectionRecord }>;
    score: number;
    totalCredits: number;
    daysUsed: DayCode[];
    hardCount: number;
    earliest: number;
    latest: number;
    has8AM: boolean;
    after4PM: boolean;
    freeDaysViolated: DayCode[];
  }> = [];

  const seenSignatures = new Set<string>();
  let iterations = 0;

  function scoreSection(sec: TimetableSectionRecord): number {
    let s = 0;
    const startMin = timeToMinutes(sec.startTime);
    const endMin = timeToMinutes(sec.endTime);
    if (parsed.no8AM && startMin >= 8 * 60 && startMin < 9 * 60) s -= 15;
    if (parsed.noAfter4PM && endMin > 16 * 60) s -= 12;
    for (const fd of parsed.freeDays) {
      if (sec.days.includes(fd)) s -= 10;
    }
    if (sec.seatsAvailable !== null && sec.seatsAvailable > 0) s += 2;
    return s;
  }

  function backtrack(
    idx: number,
    picks: Array<{ course: CourseRecord; section: TimetableSectionRecord }>,
    credits: number,
    hardCount: number,
    usedCodes: Set<string>
  ) {
    iterations += 1;
    if (iterations > 3500 || candidates.length >= 40) return;

    const allRequiredIncluded = Array.from(includeNorm).every(
      (code) => !openSectionsByCourse.has(code) || usedCodes.has(code)
    );
    const coreqsSatisfied = picks.every(({ course }) =>
      course.corequisites.every((co) => {
        const cCode = normalizeCourseCode(co);
        const r = recordMap.get(cCode);
        return (r && r.status === 'passed' && isPassingGrade(r.grade, policy)) || usedCodes.has(cCode);
      })
    );

    if (
      coreqsSatisfied &&
      allRequiredIncluded &&
      credits >= Math.max(3, Math.min(targetCredits, credits)) &&
      Math.abs(credits - targetCredits) <= 1 &&
      picks.length > 0
    ) {
      const sig = picks
        .map((p) => p.section.id)
        .sort()
        .join('|');
      if (!seenSignatures.has(sig)) {
        seenSignatures.add(sig);
        const daysSet = new Set<DayCode>();
        let earliest = 24 * 60;
        let latest = 0;
        let has8AM = false;
        let after4PM = false;
        for (const p of picks) {
          p.section.days.forEach((d) => daysSet.add(d));
          const st = timeToMinutes(p.section.startTime);
          const en = timeToMinutes(p.section.endTime);
          if (st >= 0 && st < earliest) earliest = st;
          if (en > latest) latest = en;
          if (st >= 8 * 60 && st < 9 * 60) has8AM = true;
          if (en > 16 * 60) after4PM = true;
        }
        const daysUsed = VALID_DAYS.filter((d) => daysSet.has(d));
        const freeDaysViolated = parsed.freeDays.filter((d) => daysSet.has(d));

        let score = 100;
        score -= Math.abs(credits - targetCredits) * 18;
        if (parsed.no8AM && has8AM) score -= 25;
        if (parsed.noAfter4PM && after4PM) score -= 20;
        score -= freeDaysViolated.length * 16;
        score -= daysUsed.length * 2;
        if (picks.some((p) => recordMap.get(normalizeCourseCode(p.course.code))?.status === 'failed')) {
          score += 12;
        }
        candidates.push({
          picks: [...picks],
          score,
          totalCredits: credits,
          daysUsed,
          hardCount,
          earliest,
          latest,
          has8AM,
          after4PM,
          freeDaysViolated,
        });
      }
      if (credits >= targetCredits) return;
    }

    if (idx >= eligiblePool.length || credits >= targetCredits + 1) return;

    const course = eligiblePool[idx];
    const cCode = normalizeCourseCode(course.code);
    const isHard = course.difficulty >= policy.hardCourseDifficultyThreshold;

    if (
      !usedCodes.has(cCode) &&
      credits + course.credits <= maxAllowedCredits &&
      (!isHard || hardCount + 1 <= maxHardCourses)
    ) {
      const sections = (openSectionsByCourse.get(cCode) || [])
        .slice()
        .sort((a, b) => scoreSection(b) - scoreSection(a));
      for (const sec of sections) {
        if (picks.some((p) => sectionsConflict(p.section, sec))) continue;
        usedCodes.add(cCode);
        picks.push({ course, section: sec });
        backtrack(idx + 1, picks, credits + course.credits, hardCount + (isHard ? 1 : 0), usedCodes);
        picks.pop();
        usedCodes.delete(cCode);
      }
    }

    if (!includeNorm.has(cCode) || !openSectionsByCourse.has(cCode)) {
      backtrack(idx + 1, picks, credits, hardCount, usedCodes);
    }
  }

  backtrack(0, [], 0, 0, new Set());
  candidates.sort((a, b) => b.score - a.score);

  const selected: typeof candidates = [];
  for (const c of candidates) {
    if (selected.length >= 3) break;
    const dupSet = selected.some((existing) => {
      const aIds = existing.picks.map((p) => p.section.id).sort().join(',');
      const bIds = c.picks.map((p) => p.section.id).sort().join(',');
      return aIds === bIds;
    });
    if (!dupSet) selected.push(c);
  }

  const formatMin = (m: number) =>
    `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  const labels = [
    { en: 'Option 1 — Best Overall Match', ar: 'الخيار 1 — الأنسب لطلبك' },
    { en: 'Option 2 — Balanced Alternative', ar: 'الخيار 2 — بديل متوازن' },
    { en: 'Option 3 — Flexible Timing Option', ar: 'الخيار 3 — بديل مرن بالأوقات' },
  ];

  return selected.map((cand, i) => {
    const satisfiedEn: string[] = [];
    const satisfiedAr: string[] = [];
    const missedEn: string[] = [];
    const missedAr: string[] = [];

    if (cand.totalCredits === targetCredits) {
      satisfiedEn.push(`Exact ${targetCredits} credit hours`);
      satisfiedAr.push(`تحقيق ${targetCredits} ساعة معتمدة بالضبط`);
    } else {
      missedEn.push(`${cand.totalCredits} cr (closest to requested ${targetCredits} cr)`);
      missedAr.push(`${cand.totalCredits} ساعة (الأقرب للطلب ${targetCredits} ساعة)`);
    }

    if (parsed.no8AM) {
      if (!cand.has8AM) {
        satisfiedEn.push('No 8:00 AM lectures');
        satisfiedAr.push('بدون محاضرات الساعة 8 صباحاً');
      } else {
        missedEn.push('Contains an 8:00 AM lecture due to limited conflict-free sections');
        missedAr.push('يتضمن محاضرة 8 صباحاً لعدم توفر شعب أخرى بدون تعارض');
      }
    }

    if (parsed.noAfter4PM) {
      if (!cand.after4PM) {
        satisfiedEn.push('All lectures end by 4:00 PM');
        satisfiedAr.push('جميع المحاضرات تنتهي قبل 4:00 عصراً');
      } else {
        missedEn.push('One section finishes after 4:00 PM');
        missedAr.push('إحدى الشعب تنتهي بعد الساعة 4:00 عصراً');
      }
    }

    const dayNamesAr: Record<DayCode, string> = {
      Sun: 'الأحد',
      Mon: 'الإثنين',
      Tue: 'الثلاثاء',
      Wed: 'الأربعاء',
      Thu: 'الخميس',
    };
    for (const fd of parsed.freeDays) {
      if (!cand.freeDaysViolated.includes(fd)) {
        satisfiedEn.push(`${fd} completely free`);
        satisfiedAr.push(`يوم ${dayNamesAr[fd]} فارغ تماماً`);
      } else {
        missedEn.push(`${fd} could not be kept completely free`);
        missedAr.push(`تعذر تفريغ يوم ${dayNamesAr[fd]} بالكامل`);
      }
    }

    const needsOverloadApproval = cand.totalCredits > policy.standardMaxCredits;
    const validationBadgeEn = needsOverloadApproval
      ? 'Zero conflicts · Overload approval required (R4)'
      : 'Rule-checked (R1–R9) · Conflict-free';
    const validationBadgeAr = needsOverloadApproval
      ? 'بدون تعارض · يتطلب موافقة المرشد (R4)'
      : 'تم التحقق (R1–R9) · بدون تعارض';

    const items: ScheduledCourseItemData[] = cand.picks.map(({ course, section }) => {
      const courseCodeNorm = normalizeCourseCode(course.code);
      const rec = recordMap.get(courseCodeNorm);
      const isRetake = rec?.status === 'failed' || (rec?.status === 'passed' && isRepeatableGrade(rec.grade, policy));
      const prereqNames = course.prerequisites.map((p) => {
        const pc = catalogMap.get(normalizeCourseCode(p));
        return pc ? `${p} (${pc.nameEn})` : p;
      });
      const prereqStatusEn =
        course.prerequisites.length === 0
          ? 'No prerequisites required'
          : `Passed: ${prereqNames.join(', ')}`;
      const prereqStatusAr =
        course.prerequisites.length === 0
          ? 'لا توجد متطلبات سابقة'
          : `مجتازة: ${course.prerequisites.join('، ')}`;
      const ruleRefs = ['R1', 'R3', 'R4', 'R5', 'R6', 'R8'];
      if (course.corequisites.length > 0) ruleRefs.push('R2');
      if (isRetake) ruleRefs.push('R7');
      if (course.difficulty >= policy.hardCourseDifficultyThreshold) ruleRefs.push('R9');

      return {
        course,
        section,
        reasonEn: isRetake
          ? `Included as an eligible retake${rec?.grade ? ` (previous: ${rec.grade})` : ''} from uploaded timetable.`
          : includeNorm.has(courseCodeNorm)
            ? 'Requested explicitly and verified against prerequisites, open seats, and conflicts.'
            : 'Selected from eligible offered courses to meet credit target without conflicts.',
        reasonAr: isRetake
          ? `أُدرجت كمادة متاحة للإعادة${rec?.grade ? ` (الدرجة السابقة: ${rec.grade})` : ''} من جدول الشعب المرفوع.`
          : includeNorm.has(courseCodeNorm)
            ? 'مطلوبة صراحةً وتم التحقق من المتطلبات والمقاعد وعدم التعارض.'
            : 'اختيرت من المواد المؤهلة والمطروحة لتحقيق عدد الساعات دون تعارض.',
        prerequisiteStatusEn: prereqStatusEn,
        prerequisiteStatusAr: prereqStatusAr,
        ruleRefs,
      };
    });

    return {
      id: `sched-${i + 1}-${cand.picks.map((p) => p.section.id).join('_')}`,
      labelEn: labels[i]?.en || `Option ${i + 1}`,
      labelAr: labels[i]?.ar || `الخيار ${i + 1}`,
      totalCredits: cand.totalCredits,
      items,
      daysUsed: cand.daysUsed,
      earliestTime: formatMin(cand.earliest),
      latestTime: formatMin(cand.latest),
      hardCourseCount: cand.hardCount,
      satisfiedPreferencesEn: satisfiedEn,
      satisfiedPreferencesAr: satisfiedAr,
      missedPreferencesEn: missedEn,
      missedPreferencesAr: missedAr,
      conflictFree: true,
      validationBadgeEn,
      validationBadgeAr,
      notesEn: needsOverloadApproval
        ? `Exceeds ${policy.standardMaxCredits} credits. Advisor approval required (R4).`
        : `${cand.hardCount}/${maxHardCourses} hard courses (R9). All sections verified against uploaded timetable.`,
      notesAr: needsOverloadApproval
        ? `يتجاوز ${policy.standardMaxCredits} ساعة. يتطلب موافقة المرشد الأكاديمي (R4).`
        : `${cand.hardCount}/${maxHardCourses} مواد صعبة (R9). تم التحقق من جميع الشعب في الجدول المرفوع.`,
    };
  });
}
