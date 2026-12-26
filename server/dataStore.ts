import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const APEX_DATA_DIR = path.resolve(__dirname, '..', '.data');
export const APEX_DATA_STORE_PATH = path.resolve(APEX_DATA_DIR, 'apex-data-store.json');

export type DayCode = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu';

export type Grade =
  | 'A' | 'A-'
  | 'B+' | 'B' | 'B-'
  | 'C+' | 'C' | 'C-'
  | 'D+' | 'D'
  | 'F' | 'W' | 'I'
  | 'IP'
  | null;

export type CourseStatus =
  | 'passed'
  | 'failed'
  | 'withdrawn'
  | 'in_progress'
  | 'remaining';

export interface CourseRecord {
  code: string;
  nameEn: string;
  nameAr: string;
  credits: number;
  department: string;
  level: number;
  difficulty: 1 | 2 | 3 | 4 | 5;
  prerequisites: string[];
  corequisites: string[];
  offeredThisSemester: boolean;
  category: 'Core' | 'Math & Science' | 'Elective' | 'University Requirement';
}

export interface TimetableSectionRecord {
  id: string;
  courseCode: string;
  sectionNumber: string;
  days: DayCode[];
  startTime: string;
  endTime: string;
  room: string;
  instructor: string;
  seatsAvailable: number | null;
  seatsTotal: number | null;
  sourceFile: string;
}

export interface StudentCourseRecordData {
  courseCode: string;
  courseName?: string;
  credits?: number;
  grade: Grade;
  status: CourseStatus;
  semester?: string;
}

export interface ExtractedCourseRowData {
  id: string;
  rawCode: string;
  rawName: string;
  credits: number | null;
  semester: string;
  grade: string;
  confidence: 'high' | 'uncertain' | 'unmatched';
  issueEn?: string;
  issueAr?: string;
  questionEn?: string;
  questionAr?: string;
  resolved: boolean;
  suggestedCode?: string;
}

export interface UploadedPlanMeta {
  fileName: string;
  fileType: string;
  fileSize: number;
  uploadedAt: string;
}

export interface UploadHistoryRecord {
  id: string;
  fileName: string;
  type: 'catalog' | 'timetable' | 'study_plan';
  uploadedAt: string;
  uploadedBy: string;
  rowCount: number;
  status: 'validated' | 'rejected' | 'pending_review';
  notes: string;
}

export interface NotificationRecord {
  id: string;
  titleEn: string;
  titleAr: string;
  detailEn: string;
  detailAr: string;
  timeEn: string;
  timeAr: string;
  read: boolean;
}

export interface ActivityRecord {
  id: string;
  titleEn: string;
  titleAr: string;
  timeEn: string;
  timeAr: string;
  metaEn: string;
  metaAr: string;
}

export interface AdvisorReviewCourseItem {
  code: string;
  nameEn: string;
  nameAr: string;
  sectionNumber: string;
  credits: number;
  days: DayCode[];
  startTime: string;
  endTime: string;
  room: string;
  instructor: string;
}

export type AdvisorReviewStatus = 'pending' | 'approved' | 'rejected';

export interface AdvisorReviewRecord {
  id: string;
  type: 'overload_18_plus' | 'union_advisor';
  requestedCredits: number;
  scheduleLabel: string;
  studentNote: string;
  submittedAt: string;
  status: AdvisorReviewStatus | 'draft_submitted';
  courses?: AdvisorReviewCourseItem[];
  advisorReply?: string;
  decidedAt?: string;
  decidedBy?: string;
}

export interface AcademicPolicy {
  gradePoints: Record<string, number>;
  passingGrades: string[];
  repeatableGrades: string[];
  standardMinCredits: number;
  standardMaxCredits: number;
  overloadMaxCredits: number;
  overloadMinGpa: number;
  probationGpaThreshold: number;
  probationMaxCredits: number;
  hardCourseDifficultyThreshold: number;
  maxHardCoursesStandard: number;
  maxHardCoursesProbation: number;
  totalRequiredCredits: number | null;
  termLabelEn: string;
  termLabelAr: string;
  registrationWindowEn: string;
  registrationWindowAr: string;
}

export interface StudentAcademicData {
  anonymousCode?: string;
  extractedRows: ExtractedCourseRowData[];
  uploadedPlan: UploadedPlanMeta | null;
  confirmedRecords: StudentCourseRecordData[];
  planConfirmed: boolean;
  planConfirmedAt: string | null;
  notifications: NotificationRecord[];
  activity: ActivityRecord[];
  advisorReviews: AdvisorReviewRecord[];
}

export interface ApexDataStore {
  catalog: CourseRecord[];
  timetable: TimetableSectionRecord[];
  uploadHistory: UploadHistoryRecord[];
  policy: AcademicPolicy;
  studentData: Record<string, StudentAcademicData>;
}

export function createDefaultPolicy(): AcademicPolicy {
  return {
    gradePoints: {
      A: 4.0,
      'A-': 3.7,
      'B+': 3.3,
      B: 3.0,
      'B-': 2.7,
      'C+': 2.3,
      C: 2.0,
      'C-': 1.7,
      'D+': 1.3,
      D: 1.0,
      F: 0.0,
    },
    passingGrades: ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D'],
    repeatableGrades: ['C-', 'D+', 'D'],
    standardMinCredits: 12,
    standardMaxCredits: 18,
    overloadMaxCredits: 21,
    overloadMinGpa: 3.0,
    probationGpaThreshold: 2.0,
    probationMaxCredits: 12,
    hardCourseDifficultyThreshold: 4,
    maxHardCoursesStandard: 2,
    maxHardCoursesProbation: 1,
    totalRequiredCredits: null,
    termLabelEn: 'Current Term',
    termLabelAr: 'الفصل الحالي',
    registrationWindowEn: 'Advisor review required prior to official registration.',
    registrationWindowAr: 'يتطلب مراجعة المرشد قبل التسجيل الرسمي.',
  };
}

export function createEmptyStudentData(): StudentAcademicData {
  return {
    extractedRows: [],
    uploadedPlan: null,
    confirmedRecords: [],
    planConfirmed: false,
    planConfirmedAt: null,
    notifications: [],
    activity: [],
    advisorReviews: [],
  };
}

export function loadApexDataStore(): ApexDataStore {
  try {
    if (fs.existsSync(APEX_DATA_STORE_PATH)) {
      const raw = fs.readFileSync(APEX_DATA_STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ApexDataStore>;
      return {
        catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
        timetable: Array.isArray(parsed.timetable) ? parsed.timetable : [],
        uploadHistory: Array.isArray(parsed.uploadHistory) ? parsed.uploadHistory : [],
        policy: {
          ...createDefaultPolicy(),
          ...(parsed.policy && typeof parsed.policy === 'object' ? parsed.policy : {}),
        },
        studentData:
          parsed.studentData && typeof parsed.studentData === 'object' && !Array.isArray(parsed.studentData)
            ? parsed.studentData
            : {},
      };
    }
  } catch {
    // Fall back to empty store if unreadable
  }
  return {
    catalog: [],
    timetable: [],
    uploadHistory: [],
    policy: createDefaultPolicy(),
    studentData: {},
  };
}

export function saveApexDataStore(data: ApexDataStore): void {
  if (!fs.existsSync(APEX_DATA_DIR)) {
    fs.mkdirSync(APEX_DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const tmpPath = `${APEX_DATA_STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, APEX_DATA_STORE_PATH);
}

export function getOrCreateStudentData(
  dataStore: ApexDataStore,
  studentId: string
): StudentAcademicData {
  if (!Object.prototype.hasOwnProperty.call(dataStore.studentData, studentId)) {
    dataStore.studentData[studentId] = createEmptyStudentData();
  }
  const entry = dataStore.studentData[studentId];
  if (!Array.isArray(entry.extractedRows)) entry.extractedRows = [];
  if (!Array.isArray(entry.confirmedRecords)) entry.confirmedRecords = [];
  if (!Array.isArray(entry.notifications)) entry.notifications = [];
  if (!Array.isArray(entry.activity)) entry.activity = [];
  if (!Array.isArray(entry.advisorReviews)) entry.advisorReviews = [];
  if (typeof entry.planConfirmed !== 'boolean') entry.planConfirmed = false;
  return entry;
}

/**
 * Generates and persists a random, unique, non-derivable numeric code for a student
 * (e.g. "4821") used exclusively to hide student identity in the advisor portal.
 * Returns { code, created } so callers know whether to persist the store.
 */
export function ensureAnonymousStudentCode(
  dataStore: ApexDataStore,
  studentId: string
): { code: string; created: boolean } {
  const entry = getOrCreateStudentData(dataStore, studentId);
  if (typeof entry.anonymousCode === 'string' && /^\d{4,6}$/.test(entry.anonymousCode)) {
    return { code: entry.anonymousCode, created: false };
  }

  const used = new Set<string>();
  for (const data of Object.values(dataStore.studentData)) {
    if (data && typeof data.anonymousCode === 'string') {
      used.add(data.anonymousCode);
    }
  }

  let candidate = '';
  const maxAttempts = 500;
  for (let i = 0; i < maxAttempts; i++) {
    const val = crypto.randomInt(1000, 10000);
    const str = String(val);
    if (!used.has(str)) {
      candidate = str;
      break;
    }
  }
  if (!candidate) {
    // Expand to 5–6 digits if the 4-digit range is crowded
    for (let i = 0; i < maxAttempts; i++) {
      const val = crypto.randomInt(10000, 1000000);
      const str = String(val);
      if (!used.has(str)) {
        candidate = str;
        break;
      }
    }
  }
  if (!candidate) {
    throw new Error('Unable to allocate unique anonymous student code.');
  }

  entry.anonymousCode = candidate;
  return { code: candidate, created: true };
}

