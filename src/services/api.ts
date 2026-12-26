import type {
  AcademicPolicy,
  ActivityItem,
  AdvisorPortalRequest,
  AdvisorReviewCourseItem,
  AdvisorReviewSubmission,
  AppNotification,
  AuthenticatedUser,
  Course,
  EligibilityDecision,
  ExtractedCourseRow,
  GeneratedSchedule,
  ParsedScheduleRequest,
  StudentCourseRecord,
  StudentMetrics,
  TimetableSection,
  UploadedPlanMeta,
  UploadHistoryItem,
} from '../types';

/**
 * APEX LOGIC — Real Backend API Service Layer
 *
 * All authentication, catalog, timetable, student academic records, study plan
 * extraction (server-side Gemini API), eligibility evaluation, and bilingual
 * schedule parsing call real authenticated Express endpoints (`/api/*`).
 *
 * Bearer tokens live strictly in JS memory (never in localStorage or sessionStorage).
 * Student name, email, and university ID are NEVER sent to any AI model.
 */

let authTokenInMemory: string | null = null;
let onSessionExpiredCallback: ((message: string) => void) | null = null;

export function setAuthToken(token: string | null) {
  authTokenInMemory = token;
}

export function getAuthToken(): string | null {
  return authTokenInMemory;
}

export function setSessionExpiredHandler(cb: ((message: string) => void) | null) {
  onSessionExpiredCallback = cb;
}

export interface ApiErrorPayload {
  error: string;
  code?: string;
  fieldErrors?: Record<string, string>;
}

export class AuthApiError extends Error {
  status: number;
  code?: string;
  fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    message: string,
    fieldErrors?: Record<string, string>,
    code?: string
  ) {
    super(message);
    this.name = 'AuthApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

async function authFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (authTokenInMemory) {
    headers.set('Authorization', `Bearer ${authTokenInMemory}`);
  }
  const response = await fetch(url, { ...init, headers });
  const data = (await response.json().catch(() => ({}))) as T & Partial<ApiErrorPayload>;
  if (!response.ok) {
    if (
      response.status === 401 &&
      authTokenInMemory &&
      data.code === 'SESSION_EXPIRED' &&
      onSessionExpiredCallback
    ) {
      authTokenInMemory = null;
      onSessionExpiredCallback(data.error || 'Session expired. Please sign in again.');
    }
    throw new AuthApiError(
      response.status,
      data.error || 'Request failed. Please try again.',
      data.fieldErrors,
      data.code
    );
  }
  return data;
}

export interface RegisterStudentInput {
  fullName: string;
  email: string;
  universityId: string;
  password: string;
  confirmPassword: string;
  major: string;
}

export async function registerStudentApi(input: RegisterStudentInput): Promise<{
  message: string;
  user: AuthenticatedUser;
}> {
  return authFetch('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function loginStudentApi(email: string, password: string): Promise<{
  token: string;
  user: AuthenticatedUser;
}> {
  const res = await authFetch<{ token: string; user: AuthenticatedUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function loginAdminApi(email: string, password: string): Promise<{
  token: string;
  user: AuthenticatedUser;
}> {
  const res = await authFetch<{ token: string; user: AuthenticatedUser }>('/api/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function loginAdvisorApi(email: string, password: string): Promise<{
  token: string;
  user: AuthenticatedUser;
}> {
  const res = await authFetch<{ token: string; user: AuthenticatedUser }>('/api/auth/advisor/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(res.token);
  return res;
}

export async function fetchCurrentUserApi(): Promise<{ user: AuthenticatedUser }> {
  return authFetch('/api/auth/me');
}

export interface AdminOverviewResponse {
  registeredStudentCount: number;
  activeStudentCount: number;
  suspendedStudentCount: number;
  adminEmail: string;
  adminPasswordSource: 'env' | 'static';
  passwordUpdatedAt: string | null;
}

export async function fetchAdminOverviewApi(): Promise<AdminOverviewResponse> {
  return authFetch('/api/admin/overview');
}

export async function fetchAdminStudentsApi(): Promise<{ students: AuthenticatedUser[] }> {
  return authFetch('/api/admin/students');
}

export async function updateStudentStatusApi(
  studentId: string,
  status: 'active' | 'suspended'
): Promise<{ student: AuthenticatedUser }> {
  return authFetch(`/api/admin/students/${encodeURIComponent(studentId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function logoutApi(): Promise<void> {
  if (authTokenInMemory) {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors when clearing session
    }
  }
  setAuthToken(null);
}

// Shared Catalog & Admin Upload Persistence APIs
export interface CatalogPayload {
  catalog: Course[];
  timetable: TimetableSection[];
  policy: AcademicPolicy;
  uploadHistory: UploadHistoryItem[];
}

export async function fetchCatalogApi(): Promise<CatalogPayload> {
  return authFetch('/api/catalog');
}

export async function uploadCatalogApi(
  courses: Course[],
  fileName: string
): Promise<{ catalog: Course[]; uploadHistory: UploadHistoryItem[]; mergedCount: number }> {
  return authFetch('/api/admin/catalog', {
    method: 'POST',
    body: JSON.stringify({ courses, fileName }),
  });
}

export async function uploadTimetableApi(
  sections: TimetableSection[],
  fileName: string
): Promise<{ timetable: TimetableSection[]; uploadHistory: UploadHistoryItem[]; addedCount: number }> {
  return authFetch('/api/admin/timetable', {
    method: 'POST',
    body: JSON.stringify({ sections, fileName }),
  });
}

export async function recordRejectedUploadApi(
  type: 'catalog' | 'timetable',
  fileName: string,
  note: string
): Promise<{ uploadHistory: UploadHistoryItem[] }> {
  return authFetch('/api/admin/upload-history/rejected', {
    method: 'POST',
    body: JSON.stringify({ type, fileName, note }),
  });
}

// Student Portal Real Data APIs
export interface StudentDashboardPayload {
  user: AuthenticatedUser;
  metrics: StudentMetrics;
  confirmedRecords: StudentCourseRecord[];
  extractedRows: ExtractedCourseRow[];
  uploadedPlan: UploadedPlanMeta | null;
  planConfirmed: boolean;
  planConfirmedAt: string | null;
  notifications: AppNotification[];
  activity: ActivityItem[];
  advisorReviews: AdvisorReviewSubmission[];
  eligibility: EligibilityDecision[];
  catalog: Course[];
  timetable: TimetableSection[];
  policy: AcademicPolicy;
}

export async function fetchStudentDashboardApi(): Promise<StudentDashboardPayload> {
  return authFetch('/api/student/dashboard');
}

export async function extractStudyPlanApi(input: {
  fileName: string;
  mimeType: string;
  fileBase64: string;
}): Promise<{
  fileName: string;
  extractedAt: string;
  uploadedPlan: UploadedPlanMeta;
  rows: ExtractedCourseRow[];
  aiModelUsed: string;
}> {
  return authFetch('/api/student/study-plan/extract', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function saveStudyPlanDraftApi(rows: ExtractedCourseRow[]): Promise<{
  rows: ExtractedCourseRow[];
  planConfirmed: boolean;
}> {
  return authFetch('/api/student/study-plan/draft', {
    method: 'PUT',
    body: JSON.stringify({ rows }),
  });
}

export async function confirmStudyPlanApi(
  rows: ExtractedCourseRow[]
): Promise<StudentDashboardPayload> {
  return authFetch('/api/student/study-plan/confirm', {
    method: 'POST',
    body: JSON.stringify({ rows }),
  });
}

export async function checkEligibilityApi(): Promise<{
  decisions: EligibilityDecision[];
  catalogCount: number;
  timetableCount: number;
}> {
  return authFetch('/api/student/eligibility');
}

export async function generateSchedulesApi(rawPrompt: string): Promise<{
  parsed: ParsedScheduleRequest;
  schedules: GeneratedSchedule[];
  aiModelUsed: string;
}> {
  return authFetch('/api/student/schedules/generate', {
    method: 'POST',
    body: JSON.stringify({ prompt: rawPrompt }),
  });
}

export async function fetchAdvisorReviewsApi(): Promise<{
  submissions: AdvisorReviewSubmission[];
}> {
  return authFetch('/api/student/advisor-reviews');
}

export async function submitAdvisorReviewApi(submission: {
  type: 'overload_18_plus' | 'union_advisor';
  requestedCredits: number;
  scheduleLabel: string;
  studentNote: string;
  courses?: AdvisorReviewCourseItem[];
}): Promise<AdvisorReviewSubmission> {
  return authFetch('/api/student/advisor-reviews', {
    method: 'POST',
    body: JSON.stringify(submission),
  });
}

// Advisor Portal APIs (server-enforced ADVISOR role only)
export async function fetchAdvisorPortalRequestsApi(): Promise<{
  requests: AdvisorPortalRequest[];
}> {
  return authFetch('/api/advisor/requests');
}

export async function decideAdvisorRequestApi(
  anonymousCode: string,
  requestId: string,
  decision: 'approved' | 'rejected',
  reply: string
): Promise<{ request: AdvisorPortalRequest }> {
  return authFetch(
    `/api/advisor/requests/${encodeURIComponent(anonymousCode)}/${encodeURIComponent(requestId)}/decision`,
    {
      method: 'POST',
      body: JSON.stringify({ decision, reply }),
    }
  );
}

export async function markNotificationsReadApi(): Promise<{ ok: boolean }> {
  return authFetch('/api/student/notifications/read', {
    method: 'POST',
  });
}
