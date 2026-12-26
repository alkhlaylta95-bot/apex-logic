export type Language = 'en' | 'ar';
export type UserRole = 'STUDENT' | 'ADMIN' | 'ADVISOR';
export type StudentAccountStatus = 'active' | 'suspended';

export interface AuthenticatedUser {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  universityId?: string;
  major?: string;
  status?: StudentAccountStatus;
  passwordSource?: 'env' | 'static';
  createdAt?: string;
}

export const ACADEMIC_MAJORS = [
  { value: 'B.Sc. Computer Science', labelEn: 'B.Sc. Computer Science', labelAr: 'بكالوريوس علوم الحاسوب' },
  { value: 'B.Sc. Software Engineering', labelEn: 'B.Sc. Software Engineering', labelAr: 'بكالوريوس هندسة البرمجيات' },
  { value: 'B.Sc. Cybersecurity', labelEn: 'B.Sc. Cybersecurity', labelAr: 'بكالوريوس الأمن السيبراني' },
  { value: 'B.Sc. Data Science', labelEn: 'B.Sc. Data Science', labelAr: 'بكالوريوس علم البيانات' },
  { value: 'B.Sc. Artificial Intelligence', labelEn: 'B.Sc. Artificial Intelligence', labelAr: 'بكالوريوس الذكاء الاصطناعي' },
  { value: 'B.Sc. Computer Engineering', labelEn: 'B.Sc. Computer Engineering', labelAr: 'بكالوريوس هندسة الحاسوب' },
  { value: 'B.Sc. Information Systems', labelEn: 'B.Sc. Information Systems', labelAr: 'بكالوريوس نظم المعلومات' },
] as const;

export type StudentPage =
  | 'dashboard'
  | 'upload-plan'
  | 'progress'
  | 'eligible'
  | 'schedule'
  | 'guide';

export type AdminPage =
  | 'overview'
  | 'catalog'
  | 'timetable'
  | 'uploads'
  | 'students'
  | 'profile';

export type AdvisorPage = 'requests';

export type Grade =
  | 'A' | 'A-'
  | 'B+' | 'B' | 'B-'
  | 'C+' | 'C' | 'C-'
  | 'D+' | 'D'
  | 'F' | 'W' | 'I'
  | 'IP' // In Progress
  | null;

export type CourseStatus =
  | 'passed'
  | 'failed'
  | 'withdrawn'
  | 'in_progress'
  | 'remaining';

export type DayCode = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu';

export interface Course {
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

export interface TimetableSection {
  id: string;
  courseCode: string;
  sectionNumber: string;
  days: DayCode[];
  startTime: string; // 24h HH:mm
  endTime: string;   // 24h HH:mm
  room: string;
  instructor: string;
  seatsAvailable: number | null; // null = seat count unavailable
  seatsTotal: number | null;
  sourceFile: string;
}

export interface StudentCourseRecord {
  courseCode: string;
  courseName?: string;
  credits?: number;
  grade: Grade;
  status: CourseStatus;
  semester?: string;
}

export interface ExtractedCourseRow {
  id: string;
  rawCode: string;
  rawName: string;
  credits: number | null;
  semester?: string;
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

export interface StudentProfile {
  nameEn: string;
  nameAr: string;
  email: string;
  universityId: string;
  majorEn: string;
  majorAr: string;
  levelEn: string;
  levelAr: string;
  gpa: number | null;
  totalRequiredCredits: number | null;
  isOnProbation: boolean;
  avatarUrl: string;
  upcomingSemesterEn: string;
  upcomingSemesterAr: string;
  registrationWindowEn: string;
  registrationWindowAr: string;
}

export interface RegistrationRule {
  id: string; // R1..R9
  article: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  detailsEn: string;
  detailsAr: string;
  exampleEn: string;
  exampleAr: string;
  keywords: string[];
}

export interface EligibilityDecision {
  course: Course;
  eligible: boolean;
  canRetake: boolean;
  previousGrade?: Grade;
  reasonsEn: string[];
  reasonsAr: string[];
  missingPrerequisites: string[];
  missingCorequisites: string[];
  ruleRefs: string[]; // e.g., ['R1', 'R6']
  hasOpenSeats: boolean | null;
}

export interface RequestConstraint {
  id: string;
  labelEn: string;
  labelAr: string;
  type: 'condition' | 'preference';
  key: 'credits' | 'no_early' | 'free_day' | 'no_late' | 'max_hard' | 'include_course' | 'avoid_course' | 'compact';
  value?: string | number;
}

export interface ParsedScheduleRequest {
  rawText: string;
  languageDetected: Language;
  targetCredits: number;
  no8AM: boolean;
  freeDays: DayCode[];
  includeCourses: string[];
  avoidCourses: string[];
  noAfter4PM: boolean;
  constraints: RequestConstraint[];
  safetyNoteEn: string;
  safetyNoteAr: string;
}

export interface ScheduledCourseItem {
  course: Course;
  section: TimetableSection;
  reasonEn: string;
  reasonAr: string;
  prerequisiteStatusEn: string;
  prerequisiteStatusAr: string;
  ruleRefs: string[];
}

export interface GeneratedSchedule {
  id: string;
  labelEn: string;
  labelAr: string;
  totalCredits: number;
  items: ScheduledCourseItem[];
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

export interface UploadHistoryItem {
  id: string;
  fileName: string;
  type: 'catalog' | 'timetable' | 'study_plan';
  uploadedAt: string;
  uploadedBy: string;
  rowCount: number;
  status: 'validated' | 'rejected' | 'pending_review';
  notes: string;
}

export interface AppNotification {
  id: string;
  titleEn: string;
  titleAr: string;
  detailEn: string;
  detailAr: string;
  timeEn: string;
  timeAr: string;
  read: boolean;
}

export interface ActivityItem {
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

export interface AdvisorReviewSubmission {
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

export interface AdvisorPortalRequest extends AdvisorReviewSubmission {
  anonymousCode: string;
  major: string;
  status: AdvisorReviewStatus;
}
