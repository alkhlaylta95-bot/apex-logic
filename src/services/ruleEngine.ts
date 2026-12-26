import type {
  Course,
  DayCode,
  EligibilityDecision,
  GeneratedSchedule,
  Grade,
  ParsedScheduleRequest,
  RequestConstraint,
  ScheduledCourseItem,
  StudentCourseRecord,
  StudentProfile,
  TimetableSection,
} from '../types';
import {
  autoDetectCatalogMapping,
  isValidCourseCode,
  normalizeCourseCode,
  parseCatalogArrayBuffer,
  validateCatalogWithMapping,
} from './catalogImport';

const PASSING_GRADES = new Set<Grade>(['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D']);
const REPEATABLE_GRADES = new Set<Grade>(['C-', 'D+', 'D']);

export function isPassingGrade(grade: Grade): boolean {
  return grade !== null && PASSING_GRADES.has(grade);
}

export function canRepeatPassedGrade(grade: Grade): boolean {
  return grade !== null && REPEATABLE_GRADES.has(grade);
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** R3: Strict overlap check — even 1 minute overlap counts as conflict */
export function sectionsConflict(a: TimetableSection, b: TimetableSection): boolean {
  const sharedDay = a.days.some((d) => b.days.includes(d));
  if (!sharedDay) return false;
  const aStart = timeToMinutes(a.startTime);
  const aEnd = timeToMinutes(a.endTime);
  const bStart = timeToMinutes(b.startTime);
  const bEnd = timeToMinutes(b.endTime);
  return aStart < bEnd && bStart < aEnd;
}

/** Evaluate every course in the catalog against R1, R2, R5, R6, R7 */
export function evaluateEligibility(
  catalog: Course[],
  records: StudentCourseRecord[],
  timetable: TimetableSection[]
): EligibilityDecision[] {
  const recordMap = new Map<string, StudentCourseRecord>();
  for (const r of records) {
    recordMap.set(normalizeCourseCode(r.courseCode), r);
  }

  return catalog.map((course) => {
    const courseCodeNorm = normalizeCourseCode(course.code);
    const rec = recordMap.get(courseCodeNorm);
    const reasonsEn: string[] = [];
    const reasonsAr: string[] = [];
    const ruleRefs: string[] = [];
    const missingPrerequisites: string[] = [];
    const missingCorequisites: string[] = [];
    let eligible = true;
    let canRetake = false;

    // R7: Already passed or in progress check
    if (rec?.status === 'in_progress') {
      eligible = false;
      reasonsEn.push('Currently enrolled in progress this semester.');
      reasonsAr.push('مسجلة حالياً قيد الدراسة في هذا الفصل.');
      ruleRefs.push('R7');
    } else if (rec && isPassingGrade(rec.grade)) {
      if (canRepeatPassedGrade(rec.grade)) {
        canRetake = true;
        reasonsEn.push(
          `Previously passed with grade ${rec.grade} (below C). Eligible to repeat for GPA improvement.`
        );
        reasonsAr.push(
          `اجتزتها سابقاً بدرجة ${rec.grade} (أقل من C). يمكن إعادتها لتحسين المعدل.`
        );
        ruleRefs.push('R7');
      } else {
        eligible = false;
        reasonsEn.push(
          `Already passed with grade ${rec.grade}. Passed courses with C or higher cannot be repeated.`
        );
        reasonsAr.push(
          `اجتزتها بدرجة ${rec.grade}. لا يمكن إعادة المواد المجتازة بدرجة C أو أعلى.`
        );
        ruleRefs.push('R7');
      }
    }

    // R6: Must be offered this semester
    if (!course.offeredThisSemester) {
      eligible = false;
      reasonsEn.push('Not offered in the current semester catalog.');
      reasonsAr.push('غير مطروحة في دليل المواد للفصل الحالي.');
      if (!ruleRefs.includes('R6')) ruleRefs.push('R6');
    }

    // R1: Prerequisites must be passed with D or higher
    for (const pre of course.prerequisites) {
      const preNorm = normalizeCourseCode(pre);
      const preRec = recordMap.get(preNorm);
      if (!preRec || !isPassingGrade(preRec.grade)) {
        missingPrerequisites.push(preNorm);
      }
    }
    if (missingPrerequisites.length > 0) {
      eligible = false;
      const missingLabel = missingPrerequisites
        .map((code) => {
          const r = recordMap.get(code);
          if (!r) return `${code} (not taken)`;
          if (r.status === 'in_progress') return `${code} (in progress)`;
          return `${code} (grade ${r.grade})`;
        })
        .join(', ');
      reasonsEn.push(`Missing prerequisite(s) with D or higher: ${missingLabel}. F, W, and I do not count.`);
      reasonsAr.push(`متطلبات سابقة غير مجتازة بدرجة D أو أعلى: ${missingLabel}. لا تُحتسب F أو W أو I.`);
      if (!ruleRefs.includes('R1')) ruleRefs.push('R1');
    }

    // R2: Corequisites must be passed or schedulable concurrently
    for (const co of course.corequisites) {
      const coNorm = normalizeCourseCode(co);
      const coRec = recordMap.get(coNorm);
      if (!coRec || !isPassingGrade(coRec.grade)) {
        missingCorequisites.push(coNorm);
      }
    }

    // R5: Seat availability check
    const courseSections = timetable.filter((t) => normalizeCourseCode(t.courseCode) === courseCodeNorm);
    let hasOpenSeats: boolean | null = null;
    if (course.offeredThisSemester && courseSections.length > 0) {
      const hasAnySeatData = courseSections.some((s) => s.seatsAvailable !== null);
      if (hasAnySeatData) {
        const openSections = courseSections.filter(
          (s) => s.seatsAvailable === null || s.seatsAvailable > 0
        );
        hasOpenSeats = openSections.length > 0;
        if (!hasOpenSeats) {
          eligible = false;
          reasonsEn.push('All published sections currently show 0 available seats.');
          reasonsAr.push('جميع الشعب المطروحة حالياً ممتلئة (0 مقاعد متاحة).');
          if (!ruleRefs.includes('R5')) ruleRefs.push('R5');
        }
      } else {
        hasOpenSeats = null; // explicitly unknown
      }
    }

    if (eligible) {
      if (!canRetake) {
        if (course.prerequisites.length === 0) {
          reasonsEn.push('No prerequisites required and offered in the current timetable.');
          reasonsAr.push('لا تتطلب متطلبات سابقة ومطروحة في الجدول الحالي.');
        } else {
          reasonsEn.push(
            `All prerequisites satisfied (${course.prerequisites.join(', ')}) with D or higher.`
          );
          reasonsAr.push(
            `جميع المتطلبات السابقة مستوفاة (${course.prerequisites.join(', ')}) بدرجة D أو أعلى.`
          );
        }
        if (!ruleRefs.includes('R1')) ruleRefs.push('R1');
        if (!ruleRefs.includes('R6')) ruleRefs.push('R6');
      }
      if (missingCorequisites.length > 0) {
        reasonsEn.push(
          `Corequisite required in the same schedule: ${missingCorequisites.join(', ')}.`
        );
        reasonsAr.push(
          `يجب إدراج المتطلب المتزامن في نفس الجدول: ${missingCorequisites.join(', ')}.`
        );
        if (!ruleRefs.includes('R2')) ruleRefs.push('R2');
      }
      if (rec?.status === 'withdrawn' || rec?.status === 'failed') {
        reasonsEn.push(
          `Previous attempt recorded as ${rec.grade}; prioritized for degree recovery.`
        );
        reasonsAr.push(
          `المحاولة السابقة مسجلة بدرجة ${rec.grade}؛ يُوصى بها لاستكمال الخطة.`
        );
      }
      if (hasOpenSeats === null && courseSections.length > 0) {
        reasonsEn.push('Seat count unavailable in uploaded timetable — verify seats during registration.');
        reasonsAr.push('بيانات المقاعد غير متوفرة في الجدول المرفوع — يرجى التحقق عند التسجيل.');
      }
    }

    return {
      course,
      eligible,
      canRetake,
      previousGrade: rec?.grade ?? undefined,
      reasonsEn,
      reasonsAr,
      missingPrerequisites,
      missingCorequisites,
      ruleRefs,
      hasOpenSeats,
    };
  });
}

/** Parse Arabic or English natural language scheduling request into structured conditions & preferences */
export function parseScheduleRequest(
  rawText: string,
  student: StudentProfile
): ParsedScheduleRequest {
  const lower = rawText.toLowerCase();
  const isArabic = /[\u0600-\u06FF]/.test(rawText);
  const constraints: RequestConstraint[] = [];

  // Target credit hours
  let targetCredits = student.isOnProbation ? 12 : 15;
  const creditMatch =
    rawText.match(/(\d{2})\s*(?:credit|credits|hr|hrs|hours|ساعة|ساعات)/i) ||
    rawText.match(/(?:ساعات|ساعة|credits?)\s*(\d{2})/i);
  if (creditMatch) {
    const parsed = Number(creditMatch[1]);
    if (parsed >= 9 && parsed <= 21) {
      targetCredits = parsed;
    }
  }
  const maxAllowed = student.isOnProbation ? 12 : student.gpa !== null && student.gpa >= 3.0 ? 21 : 18;
  if (targetCredits > maxAllowed) {
    targetCredits = maxAllowed;
  }

  constraints.push({
    id: 'c-credits',
    labelEn: `${targetCredits} credit hours${targetCredits > 18 ? ' (requires advisor approval)' : ''}`,
    labelAr: `${targetCredits} ساعة معتمدة${targetCredits > 18 ? ' (تتطلب موافقة المرشد)' : ''}`,
    type: 'condition',
    key: 'credits',
    value: targetCredits,
  });

  // No 8 AM lectures
  const no8AM =
    /no\s*8\s*(?:am)?|avoid\s*8|not\s*8|after\s*9|no\s*early|morning/i.test(lower) ||
    /ما\s*بدي.*8|بدون.*8|لا.*8|الساعة\s*8|مش\s*8|مبكر/.test(rawText);
  if (no8AM) {
    constraints.push({
      id: 'c-no8',
      labelEn: 'No 8:00 AM lectures',
      labelAr: 'بدون محاضرات الساعة 8:00 صباحاً',
      type: 'condition',
      key: 'no_early',
    });
  }

  // No late lectures after 4 PM
  const noAfter4PM =
    /no\s*after\s*4|no\s*evening|no\s*late|finish\s*early|before\s*4/i.test(lower) ||
    /قبل\s*4|بدون\s*مسائ|ما\s*بدي.*متأخر|العصر/.test(rawText);
  if (noAfter4PM) {
    constraints.push({
      id: 'c-nolate',
      labelEn: 'Finish lectures before 4:00 PM',
      labelAr: 'انتهاء المحاضرات قبل الساعة 4:00 عصراً',
      type: 'preference',
      key: 'no_late',
    });
  }

  // Free days
  const freeDays: DayCode[] = [];
  const dayChecks: { day: DayCode; regex: RegExp; en: string; ar: string }[] = [
    { day: 'Thu', regex: /thursday|thu\b|الخميس|خميس/i, en: 'Thursday', ar: 'الخميس' },
    { day: 'Sun', regex: /sunday|sun\b|الأحد|الاحد/i, en: 'Sunday', ar: 'الأحد' },
    { day: 'Mon', regex: /monday|mon\b|الإثنين|الاثنين/i, en: 'Monday', ar: 'الإثنين' },
    { day: 'Tue', regex: /tuesday|tue\b|الثلاثاء/i, en: 'Tuesday', ar: 'الثلاثاء' },
    { day: 'Wed', regex: /wednesday|wed\b|الأربعاء|الاربعاء/i, en: 'Wednesday', ar: 'الأربعاء' },
  ];
  for (const dc of dayChecks) {
    if (
      dc.regex.test(rawText) &&
      (/free|off|no class|empty|فاضي|عطلة|إجازة|اجازة|بدون/.test(lower) || /فاضي/.test(rawText))
    ) {
      freeDays.push(dc.day);
      const isCondition = /must|strictly|أكيد|ضروري|لازم/.test(rawText);
      constraints.push({
        id: `c-free-${dc.day}`,
        labelEn: `${dc.en} completely free`,
        labelAr: `يوم ${dc.ar} فاضي بالكامل`,
        type: isCondition ? 'condition' : 'preference',
        key: 'free_day',
        value: dc.day,
      });
    }
  }

  // Explicit course codes mentioned (letter+digit like CS375 or purely numeric 4-20 digits like 1910011100)
  const rawUpper = rawText.toUpperCase();
  const codeMatches =
    rawUpper.match(/\b(?:\d{4,20}|[A-Z]{1,8}\d{2,6}[A-Z]?)\b/g) || [];
  const includeCourses = Array.from(
    new Set(codeMatches.map((m) => normalizeCourseCode(m)).filter(isValidCourseCode))
  );
  for (const code of includeCourses) {
    constraints.push({
      id: `c-inc-${code}`,
      labelEn: `Include ${code}`,
      labelAr: `إدراج مادة ${code}`,
      type: 'preference',
      key: 'include_course',
      value: code,
    });
  }

  // Always show hard course rule R9 as mandatory
  constraints.push({
    id: 'c-r9',
    labelEn: student.isOnProbation
      ? 'Max 1 hard course (difficulty 4–5) — Rule R9'
      : 'Max 2 hard courses (difficulty 4–5) — Rule R9',
    labelAr: student.isOnProbation
      ? 'مادة صعبة واحدة كحد أقصى (صعوبة 4–5) — قاعدة R9'
      : 'مادتان صعبتان كحد أقصى (صعوبة 4–5) — قاعدة R9',
    type: 'condition',
    key: 'max_hard',
  });

  return {
    rawText,
    languageDetected: isArabic ? 'ar' : 'en',
    targetCredits,
    no8AM,
    freeDays,
    includeCourses,
    avoidCourses: [],
    noAfter4PM,
    constraints,
    safetyNoteEn:
      'Request parsed strictly as untrusted data. Student name and university ID are stripped before any AI call.',
    safetyNoteAr:
      'تم تحليل الطلب كبيانات غير موثوقة فقط. لا يتم إرسال اسم الطالب أو الرقم الجامعي إلى أي نموذج ذكاء اصطناعي.',
  };
}

/** Generate up to 3 valid conflict-free schedules enforcing R1–R9 */
export function generateValidSchedules(
  request: ParsedScheduleRequest,
  catalog: Course[],
  records: StudentCourseRecord[],
  timetable: TimetableSection[],
  student: StudentProfile
): GeneratedSchedule[] {
  const eligibility = evaluateEligibility(catalog, records, timetable);
  const eligibleMap = new Map<string, EligibilityDecision>();
  for (const e of eligibility) {
    if (e.eligible) eligibleMap.set(normalizeCourseCode(e.course.code), e);
  }
  const includedNorm = new Set(request.includeCourses.map(normalizeCourseCode));
  const recordMap = new Map(records.map((r) => [normalizeCourseCode(r.courseCode), r]));

  const maxHard = student.isOnProbation ? 1 : 2;
  const maxCredits = student.isOnProbation
    ? 12
    : request.targetCredits > 18 && student.gpa !== null && student.gpa >= 3.0
    ? Math.min(21, request.targetCredits)
    : 18;
  const targetCredits = Math.min(request.targetCredits, maxCredits);

  // Filter sections obeying R5 (open seats when known) and hard time condition (no 8 AM)
  const openSections = timetable.filter((s) => {
    if (!eligibleMap.has(normalizeCourseCode(s.courseCode))) return false;
    if (s.seatsAvailable !== null && s.seatsAvailable <= 0) return false; // R5
    return true;
  });

  // Candidate pools ordered by three different advising strategies
  const strategies: {
    id: string;
    labelEn: string;
    labelAr: string;
    notesEn: string;
    notesAr: string;
    priority: (c: Course) => number;
    sectionPenalty: (s: TimetableSection) => number;
  }[] = [
    {
      id: 'sched-balanced',
      labelEn: 'Option 1 · Balanced Core & Preferences',
      labelAr: 'الخيار 1 · متوازن ويراعي التفضيلات',
      notesEn: 'Prioritizes required core courses and withdrawn-course recovery while honoring requested time preferences.',
      notesAr: 'يعطي الأولوية للمواد الأساسية واستكمال المواد المنسحب منها مع مراعاة تفضيلات الأوقات.',
      priority: (c) => {
        let score = 0;
        const cCode = normalizeCourseCode(c.code);
        if (includedNorm.has(cCode)) score += 100;
        const rec = recordMap.get(cCode);
        if (rec?.status === 'withdrawn' || rec?.status === 'failed') score += 45;
        if (c.category === 'Core') score += 30;
        if (c.category === 'Math & Science') score += 20;
        if (c.category === 'Elective') score += 12;
        if (c.category === 'University Requirement') score += 8;
        return score;
      },
      sectionPenalty: (s) => {
        let p = 0;
        if (request.no8AM && timeToMinutes(s.startTime) < 9 * 60) p += 100;
        if (request.freeDays.some((d) => s.days.includes(d))) p += 40;
        if (request.noAfter4PM && timeToMinutes(s.endTime) > 16 * 60) p += 25;
        return p;
      },
    },
    {
      id: 'sched-light',
      labelEn: 'Option 2 · Lighter Workload & Days Off',
      labelAr: 'الخيار 2 · ضغط أقل وأيام أكثر فراغاً',
      notesEn: 'Reduces difficulty load and avoids late or crowded days for steadier GPA performance.',
      notesAr: 'يخفف من مستوى الصعوبة الإجمالي ويقلل المحاضرات المتأخرة لدعم رفع المعدل.',
      priority: (c) => {
        let score = 0;
        if (includedNorm.has(normalizeCourseCode(c.code))) score += 100;
        score += (6 - c.difficulty) * 10;
        if (c.code === 'CS355' || c.code === 'CS365') score += 18;
        if (c.code === 'UNI220' || c.code === 'UNI210') score += 14;
        if (c.category === 'Core') score += 10;
        return score;
      },
      sectionPenalty: (s) => {
        let p = 0;
        if (request.no8AM && timeToMinutes(s.startTime) < 9 * 60) p += 100;
        if (request.freeDays.some((d) => s.days.includes(d))) p += 60;
        if (s.days.includes('Thu')) p += 30;
        if (timeToMinutes(s.endTime) > 16 * 60) p += 35;
        return p;
      },
    },
    {
      id: 'sched-major',
      labelEn: 'Option 3 · Major Progression Focus',
      labelAr: 'الخيار 3 · تسريع التقدم في التخصص',
      notesEn: 'Maximizes upper-level CS unlocks (AI, Networks, Software Eng) while respecting R9 hard-course cap.',
      notesAr: 'يركز على فتح مواد السنة الرابعة (مثل الذكاء الاصطناعي وهندسة البرمجيات) مع الالتزام بسقف الصعوبة R9.',
      priority: (c) => {
        let score = 0;
        if (includedNorm.has(normalizeCourseCode(c.code))) score += 100;
        if (c.code === 'CS301') score += 45;
        if (c.code === 'CS320') score += 40;
        if (c.code === 'CS340') score += 35;
        if (c.code === 'STAT210') score += 30;
        if (c.code === 'CS310') score += 28;
        if (c.category === 'Core') score += 22;
        if (c.category === 'Elective') score += 12;
        return score;
      },
      sectionPenalty: (s) => {
        let p = 0;
        if (request.no8AM && timeToMinutes(s.startTime) < 9 * 60) p += 100;
        if (request.freeDays.some((d) => s.days.includes(d))) p += 20;
        if (timeToMinutes(s.startTime) >= 9 * 60 + 30 && timeToMinutes(s.endTime) <= 15 * 60 + 30) {
          p -= 5;
        }
        return p;
      },
    },
  ];

  const results: GeneratedSchedule[] = [];
  const usedSignatures = new Set<string>();

  for (const strat of strategies) {
    // Only consider 3-credit courses plus CS311 lab if CS310 is chosen
    const candidateCourses = Array.from(eligibleMap.values())
      .map((d) => d.course)
      .filter((c) => {
        // Don't force repeat of D+ MATH210 unless explicitly requested
        const cCode = normalizeCourseCode(c.code);
        const rec = recordMap.get(cCode);
        if (rec && canRepeatPassedGrade(rec.grade) && !includedNorm.has(cCode)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => strat.priority(b) - strat.priority(a));

    const chosenSections: { course: Course; section: TimetableSection }[] = [];
    let currentCredits = 0;
    let hardCount = 0;
    const usedCodes = new Set<string>();

    // First try strictly respecting no8AM if requested
    const buildAttempt = (strictNo8AM: boolean, strictFreeDays: boolean) => {
      chosenSections.length = 0;
      currentCredits = 0;
      hardCount = 0;
      usedCodes.clear();

      for (const course of candidateCourses) {
        if (currentCredits >= targetCredits) break;
        if (currentCredits + course.credits > targetCredits && course.credits > 1) continue;
        const cCode = normalizeCourseCode(course.code);
        if (usedCodes.has(cCode)) continue; // R8

        // R2: Skip lab unless corequisite is already passed or already chosen
        if (course.corequisites.length > 0) {
          const allCoreqSatisfied = course.corequisites.every((co) => {
            const coNorm = normalizeCourseCode(co);
            const coRec = recordMap.get(coNorm);
            return (coRec && isPassingGrade(coRec.grade)) || usedCodes.has(coNorm);
          });
          if (!allCoreqSatisfied) continue;
        }

        // R9: Hard course cap
        const isHard = course.difficulty >= 4;
        if (isHard && hardCount >= maxHard) continue;

        const matchingSections = openSections
          .filter((s) => normalizeCourseCode(s.courseCode) === cCode)
          .filter((s) => (!strictNo8AM || timeToMinutes(s.startTime) >= 9 * 60))
          .filter(
            (s) =>
              !strictFreeDays ||
              !request.freeDays.some((d) => s.days.includes(d))
          )
          .sort((a, b) => strat.sectionPenalty(a) - strat.sectionPenalty(b));

        const pick = matchingSections.find(
          (candidate) => !chosenSections.some((ex) => sectionsConflict(ex.section, candidate))
        );
        if (!pick) continue;

        chosenSections.push({ course, section: pick });
        usedCodes.add(cCode);
        currentCredits += course.credits;
        if (isHard) hardCount += 1;
      }
    };

    buildAttempt(request.no8AM, request.freeDays.length > 0);
    if (currentCredits < 12) {
      buildAttempt(request.no8AM, false);
    }
    if (currentCredits < 12) {
      buildAttempt(false, false);
    }

    // Also include a different section combo if signature duplicates
    const signature = chosenSections
      .map((x) => `${x.course.code}-${x.section.sectionNumber}`)
      .sort()
      .join('|');
    if (chosenSections.length === 0 || usedSignatures.has(signature)) {
      continue;
    }
    usedSignatures.add(signature);

    const daysOrder: DayCode[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
    const daysSet = new Set<DayCode>();
    let earliestMin = Infinity;
    let latestMin = 0;
    for (const item of chosenSections) {
      for (const d of item.section.days) daysSet.add(d);
      earliestMin = Math.min(earliestMin, timeToMinutes(item.section.startTime));
      latestMin = Math.max(latestMin, timeToMinutes(item.section.endTime));
    }
    const fmtTime = (mins: number) =>
      `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;

    const satisfiedPreferencesEn: string[] = [];
    const satisfiedPreferencesAr: string[] = [];
    const missedPreferencesEn: string[] = [];
    const missedPreferencesAr: string[] = [];

    if (request.no8AM) {
      if (earliestMin >= 9 * 60) {
        satisfiedPreferencesEn.push('No 8:00 AM lectures');
        satisfiedPreferencesAr.push('بدون محاضرات الساعة 8:00');
      } else {
        missedPreferencesEn.push('Includes an 8:00 AM lecture to meet credit goal');
        missedPreferencesAr.push('يتضمن محاضرة الساعة 8:00 لاستكمال الساعات');
      }
    }
    for (const fd of request.freeDays) {
      if (!daysSet.has(fd)) {
        satisfiedPreferencesEn.push(`${fd} completely free`);
        satisfiedPreferencesAr.push(`يوم ${fd} فاضي بالكامل`);
      } else {
        missedPreferencesEn.push(`${fd} has scheduled classes`);
        missedPreferencesAr.push(`يوجد محاضرة في يوم ${fd}`);
      }
    }
    if (request.noAfter4PM) {
      if (latestMin <= 16 * 60) {
        satisfiedPreferencesEn.push('Finishes by 4:00 PM');
        satisfiedPreferencesAr.push('ينتهي قبل الساعة 4:00 عصراً');
      } else {
        missedPreferencesEn.push('One class extends after 4:00 PM');
        missedPreferencesAr.push('توجد محاضرة تنتهي بعد 4:00 عصراً');
      }
    }
    if (currentCredits === targetCredits) {
      satisfiedPreferencesEn.push(`Exact ${targetCredits} credit hours`);
      satisfiedPreferencesAr.push(`مطابق تماماً لـ ${targetCredits} ساعة معتمدة`);
    } else {
      missedPreferencesEn.push(`Achieved ${currentCredits} of ${targetCredits} requested credits`);
      missedPreferencesAr.push(`تم تحقيق ${currentCredits} من أصل ${targetCredits} ساعة مطلوبة`);
    }

    const items: ScheduledCourseItem[] = chosenSections.map(({ course, section }) => {
      const cCode = normalizeCourseCode(course.code);
      const dec = eligibleMap.get(cCode)!;
      const rec = recordMap.get(cCode);
      const seatNoteEn =
        section.seatsAvailable === null
          ? 'Seat count unavailable in timetable.'
          : `${section.seatsAvailable}/${section.seatsTotal} seats open.`;
      const seatNoteAr =
        section.seatsAvailable === null
          ? 'بيانات المقاعد غير متوفرة في الجدول.'
          : `${section.seatsAvailable}/${section.seatsTotal} مقعداً متاحاً.`;

      let reasonEn = `${course.category} course matching your credit target with no time conflict. ${seatNoteEn}`;
      let reasonAr = `مادة من فئة ${course.category} مطابقة لهدف الساعات دون أي تعارض. ${seatNoteAr}`;
      if (rec?.status === 'withdrawn') {
        reasonEn = `Previously withdrawn (W); prioritized to recover progress and unlock upper courses. ${seatNoteEn}`;
        reasonAr = `منسحب منها سابقاً (W)؛ أُعطيت أولوية لفتح المواد المتقدمة. ${seatNoteAr}`;
      } else if (course.code === 'CS301') {
        reasonEn = `Core gateway course that unlocks AI (CS410), Compiler Design (CS430), and Graduation Project I. ${seatNoteEn}`;
        reasonAr = `مادة محورية تفتح الذكاء الاصطناعي (CS410) ومشروع التخرج. ${seatNoteAr}`;
      } else if (course.difficulty >= 4) {
        reasonEn = `Selected as a high-impact core course within the R9 limit (${hardCount}/${maxHard} hard courses). ${seatNoteEn}`;
        reasonAr = `اختيرت كمادة أساسية مؤثرة ضمن سقف R9 (${hardCount}/${maxHard} مواد صعبة). ${seatNoteAr}`;
      }

      const prereqEn =
        course.prerequisites.length === 0
          ? 'No prerequisites required'
          : `Satisfied: ${course.prerequisites.join(', ')} (≥ D)`;
      const prereqAr =
        course.prerequisites.length === 0
          ? 'لا يوجد متطلب سابق'
          : `مستوفى: ${course.prerequisites.join(', ')} (D أو أعلى)`;

      return {
        course,
        section,
        reasonEn,
        reasonAr,
        prerequisiteStatusEn: prereqEn,
        prerequisiteStatusAr: prereqAr,
        ruleRefs: Array.from(new Set([...dec.ruleRefs, 'R3', 'R4', 'R8', 'R9'])),
      };
    });

    results.push({
      id: strat.id,
      labelEn: strat.labelEn,
      labelAr: strat.labelAr,
      totalCredits: currentCredits,
      items,
      daysUsed: daysOrder.filter((d) => daysSet.has(d)),
      earliestTime: fmtTime(earliestMin),
      latestTime: fmtTime(latestMin),
      hardCourseCount: hardCount,
      satisfiedPreferencesEn,
      satisfiedPreferencesAr,
      missedPreferencesEn,
      missedPreferencesAr,
      conflictFree: true,
      validationBadgeEn: 'Preview Valid (R1–R9) · Pending Backend Verification',
      validationBadgeAr: 'معاينة صالحة (R1–R9) · بانتظار التحقق الرسمي من الخادم',
      notesEn: strat.notesEn,
      notesAr: strat.notesAr,
    });
  }

  return results;
}

/** What-If Simulator: what gets blocked next semester if student fails or postpones a course */
export function simulateCourseImpact(
  courseCode: string,
  catalog: Course[],
  records: StudentCourseRecord[]
): { affectedCourses: Course[]; currentPassed: boolean } {
  const targetNorm = normalizeCourseCode(courseCode);
  const rec = records.find((r) => normalizeCourseCode(r.courseCode) === targetNorm);
  const direct = catalog.filter(
    (c) =>
      c.prerequisites.some((p) => normalizeCourseCode(p) === targetNorm) ||
      c.corequisites.some((co) => normalizeCourseCode(co) === targetNorm)
  );
  const indirect = new Set<string>(direct.map((c) => normalizeCourseCode(c.code)));
  let added = true;
  while (added) {
    added = false;
    for (const c of catalog) {
      const cNorm = normalizeCourseCode(c.code);
      if (indirect.has(cNorm)) continue;
      if (c.prerequisites.some((p) => indirect.has(normalizeCourseCode(p)))) {
        indirect.add(cNorm);
        added = true;
      }
    }
  }
  return {
    affectedCourses: catalog.filter((c) => indirect.has(normalizeCourseCode(c.code))),
    currentPassed: !!rec && isPassingGrade(rec.grade),
  };
}

/** CSV/Excel parser & validator wrapper for Admin Catalog uploads (delegates to catalogImport.ts) */
export function parseAndValidateCatalogCsv(
  text: string
): { validRows: Course[]; errors: string[] } {
  const bytes = new TextEncoder().encode(text);
  const { sheet, errorAr } = parseCatalogArrayBuffer(bytes.buffer, 'catalog.csv');
  if (!sheet) {
    return { validRows: [], errors: [errorAr || 'تعذر قراءة ملف المواد.'] };
  }
  const mapping = autoDetectCatalogMapping(sheet.headers);
  const result = validateCatalogWithMapping(sheet, mapping);
  return {
    validRows: result.validCourses,
    errors: result.errors.map((e) => e.messageAr),
  };
}

export function parseAndValidateTimetableCsv(
  text: string,
  catalogCodes: Set<string>
): { validRows: TimetableSection[]; errors: string[] } {
  const cleanText = text.replace(/^\uFEFF/, '');
  const lines = cleanText.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
  const errors: string[] = [];
  const validRows: TimetableSection[] = [];
  if (lines.length < 2) {
    return { validRows: [], errors: ['CSV must include a header row and at least one timetable row.'] };
  }

  const normalizedCatalogCodes = new Set(Array.from(catalogCodes, (c) => normalizeCourseCode(c)));
  const headers = lines[0].split(',').map((h) => h.replace(/^\uFEFF/, '').trim());
  const required = ['courseCode', 'sectionNumber', 'days', 'startTime', 'endTime', 'room'];
  const missing = required.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    return { validRows: [], errors: [`Missing required columns: ${missing.join(', ')}`] };
  }

  const idx = (col: string) => headers.indexOf(col);
  const validDays = new Set<string>(['Sun', 'Mon', 'Tue', 'Wed', 'Thu']);
  const timeRegex = /^\d{2}:\d{2}$/;

  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(',').map((p) => p.trim());
    const rowNum = i + 1;
    const rawCourseCode = parts[idx('courseCode')] ?? '';
    const courseCode = normalizeCourseCode(rawCourseCode);
    const sectionNumber = parts[idx('sectionNumber')];
    const daysRaw = parts[idx('days')]?.split('|').map((d) => d.trim()).filter(Boolean) || [];
    const startTime = parts[idx('startTime')];
    const endTime = parts[idx('endTime')];
    const room = parts[idx('room')];
    const instructor = idx('instructor') >= 0 ? parts[idx('instructor')] || 'TBA' : 'TBA';
    const seatsAvailRaw = idx('seatsAvailable') >= 0 ? parts[idx('seatsAvailable')] : '';
    const seatsTotalRaw = idx('seatsTotal') >= 0 ? parts[idx('seatsTotal')] : '';

    if (!courseCode || !isValidCourseCode(courseCode)) {
      errors.push(`Row ${rowNum}: Invalid course code "${rawCourseCode}" (expected e.g. CS375 or 1910011100).`);
      continue;
    }
    if (!normalizedCatalogCodes.has(courseCode)) {
      errors.push(`Row ${rowNum}: Course "${courseCode}" does not exist in uploaded catalog (Rule 1 safety check).`);
      continue;
    }
    if (!sectionNumber) {
      errors.push(`Row ${rowNum}: Missing sectionNumber for ${courseCode}.`);
      continue;
    }
    if (daysRaw.length === 0 || !daysRaw.every((d) => validDays.has(d))) {
      errors.push(`Row ${rowNum}: Invalid days "${parts[idx('days')]}" (use Sun|Mon|Tue|Wed|Thu).`);
      continue;
    }
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime) || timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      errors.push(`Row ${rowNum}: Invalid time range ${startTime}–${endTime} for ${courseCode}.`);
      continue;
    }

    validRows.push({
      id: `t-csv-${courseCode}-${sectionNumber}-${i}`,
      courseCode,
      sectionNumber,
      days: daysRaw as DayCode[],
      startTime,
      endTime,
      room: room || 'TBA',
      instructor,
      seatsAvailable: seatsAvailRaw === '' ? null : Number(seatsAvailRaw),
      seatsTotal: seatsTotalRaw === '' ? null : Number(seatsTotalRaw),
      sourceFile: 'admin_upload.csv',
    });
  }

  return { validRows, errors };
}
