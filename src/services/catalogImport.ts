import * as XLSX from 'xlsx';
import type { Course } from '../types';

export type CatalogFieldKey =
  | 'code'
  | 'nameEn'
  | 'credits'
  | 'nameAr'
  | 'department'
  | 'level'
  | 'difficulty'
  | 'offeredThisSemester'
  | 'prerequisites'
  | 'corequisites'
  | 'category';

export interface CatalogFieldDef {
  key: CatalogFieldKey;
  labelAr: string;
  labelEn: string;
  required: boolean;
  defaultNoteAr?: string;
  defaultNoteEn?: string;
  aliases: string[];
}

export const CATALOG_FIELDS: CatalogFieldDef[] = [
  {
    key: 'code',
    labelAr: 'رمز المادة (code)',
    labelEn: 'Course Code (code)',
    required: true,
    aliases: [
      'code',
      'coursecode',
      'course code',
      'courseid',
      'course id',
      'subjectcode',
      'subject code',
      'course no',
      'courseno',
      'coursenumber',
      'symbol',
      'id',
      'رمز',
      'رمز المادة',
      'رمز المساق',
      'رقم المادة',
      'رقم المساق',
      'كود',
      'كود المادة',
      'كود المساق',
      'الرمز',
    ],
  },
  {
    key: 'nameEn',
    labelAr: 'اسم المادة (nameEn)',
    labelEn: 'Course Name (nameEn)',
    required: true,
    aliases: [
      'nameen',
      'name en',
      'name',
      'title',
      'titleen',
      'title en',
      'coursename',
      'course name',
      'coursetitle',
      'course title',
      'course',
      'subject',
      'subjectname',
      'subject name',
      'englishname',
      'english name',
      'name english',
      'اسم المادة',
      'اسم المساق',
      'الاسم',
      'عنوان المادة',
      'عنوان المساق',
      'المادة',
      'المساق',
      'الاسم بالانجليزي',
      'الاسم بالانجليزية',
      'الاسم الانجليزي',
      'اسم المادة بالانجليزي',
      'اسم المادة بالانجليزية',
      'اسم المادة انجليزي',
    ],
  },
  {
    key: 'credits',
    labelAr: 'عدد الساعات (credits)',
    labelEn: 'Credit Hours (credits)',
    required: true,
    aliases: [
      'credits',
      'credit',
      'credithours',
      'credit hours',
      'credithour',
      'credit hour',
      'hours',
      'hour',
      'hrs',
      'hr',
      'cr',
      'units',
      'unit',
      'الساعات',
      'عدد الساعات',
      'الساعات المعتمدة',
      'ساعات',
      'ساعة',
      'ساعات معتمدة',
      'الوحدات',
      'عدد الوحدات',
      'وحدات',
    ],
  },
  {
    key: 'nameAr',
    labelAr: 'الاسم بالعربية (nameAr)',
    labelEn: 'Arabic Name (nameAr)',
    required: false,
    defaultNoteAr: 'يُنسخ من اسم المادة تلقائياً',
    defaultNoteEn: 'Defaults to course name',
    aliases: [
      'namear',
      'name ar',
      'titlear',
      'title ar',
      'arabicname',
      'arabic name',
      'name arabic',
      'اسم المادة بالعربي',
      'اسم المادة بالعربية',
      'اسم المادة عربي',
      'الاسم بالعربي',
      'الاسم بالعربية',
      'الاسم العربي',
      'اسم المساق بالعربي',
      'اسم المساق بالعربية',
      'اسم المادة',
      'اسم المساق',
      'عنوان المادة',
      'الاسم',
      'عربي',
    ],
  },
  {
    key: 'department',
    labelAr: 'القسم (department)',
    labelEn: 'Department (department)',
    required: false,
    defaultNoteAr: 'يُستخرج من حروف رمز المادة',
    defaultNoteEn: 'Derived from course code letters',
    aliases: [
      'department',
      'dept',
      'dep',
      'major',
      'faculty',
      'college',
      'school',
      'القسم',
      'قسم',
      'التخصص',
      'تخصص',
      'الكلية',
      'كلية',
    ],
  },
  {
    key: 'difficulty',
    labelAr: 'الصعوبة (difficulty)',
    labelEn: 'Difficulty (difficulty)',
    required: false,
    defaultNoteAr: 'افتراضي: 3',
    defaultNoteEn: 'Default: 3',
    aliases: [
      'difficulty',
      'diff',
      'difficulty level',
      'difficultylevel',
      'hardness',
      'الصعوبة',
      'صعوبة',
      'درجة الصعوبة',
      'مستوى الصعوبة',
      'صعوبة المادة',
    ],
  },
  {
    key: 'offeredThisSemester',
    labelAr: 'مطروحة هذا الفصل (offeredThisSemester)',
    labelEn: 'Offered (offeredThisSemester)',
    required: false,
    defaultNoteAr: 'افتراضي: نعم (true)',
    defaultNoteEn: 'Default: true',
    aliases: [
      'offeredthissemester',
      'offered this semester',
      'offered',
      'isoffered',
      'is offered',
      'available',
      'active',
      'status',
      'open',
      'thissemester',
      'this semester',
      'semesteroffered',
      'مطروحة',
      'مطروح',
      'مطروحة هذا الفصل',
      'مطروح هذا الفصل',
      'متاحة',
      'متاح',
      'متوفرة',
      'متوفر',
      'حالة الطرح',
      'الطرح',
      'مفعلة',
      'مفعل',
      'الحالة',
    ],
  },
  {
    key: 'level',
    labelAr: 'المستوى (level)',
    labelEn: 'Level (level)',
    required: false,
    defaultNoteAr: 'يُشتق من رقم المادة أو 300',
    defaultNoteEn: 'Derived from course number or 300',
    aliases: [
      'level',
      'courselevel',
      'course level',
      'year',
      'study year',
      'studyyear',
      'yr',
      'academic level',
      'academic year',
      'المستوى',
      'مستوى',
      'السنة',
      'سنة',
      'السنة الدراسية',
      'سنة الدراسة',
    ],
  },
  {
    key: 'prerequisites',
    labelAr: 'المتطلبات السابقة (prerequisites)',
    labelEn: 'Prerequisites (prerequisites)',
    required: false,
    defaultNoteAr: 'اختياري (فارغ)',
    defaultNoteEn: 'Optional (empty)',
    aliases: [
      'prerequisites',
      'prerequisite',
      'prereqs',
      'prereq',
      'pre',
      'requires',
      'المتطلبات السابقة',
      'المتطلب السابق',
      'متطلبات سابقة',
      'متطلب سابق',
      'المتطلبات',
      'متطلبات',
      'السابق',
    ],
  },
  {
    key: 'corequisites',
    labelAr: 'المتطلبات المتزامنة (corequisites)',
    labelEn: 'Corequisites (corequisites)',
    required: false,
    defaultNoteAr: 'اختياري (فارغ)',
    defaultNoteEn: 'Optional (empty)',
    aliases: [
      'corequisites',
      'corequisite',
      'coreqs',
      'coreq',
      'co',
      'المتطلبات المتزامنة',
      'المتطلب المتزامن',
      'متطلبات متزامنة',
      'متطلب متزامن',
      'متزامن',
    ],
  },
  {
    key: 'category',
    labelAr: 'الفئة (category)',
    labelEn: 'Category (category)',
    required: false,
    defaultNoteAr: 'افتراضي: Elective',
    defaultNoteEn: 'Default: Elective',
    aliases: [
      'category',
      'type',
      'coursetype',
      'course type',
      'group',
      'الفئة',
      'فئة',
      'النوع',
      'نوع المادة',
      'تصنيف',
      'التصنيف',
    ],
  },
];

export type CatalogColumnMapping = Record<CatalogFieldKey, number>;

export interface ParsedCatalogSheet {
  fileName: string;
  fileType: 'csv' | 'xlsx' | 'xls';
  sheetName: string;
  encoding: string;
  headers: string[];
  rows: string[][]; // Data rows only (excluding header row)
}

export interface CatalogValidationError {
  rowNumber: number | null; // Excel/CSV line number (1-indexed, header is row 1)
  column: string;
  messageAr: string;
}

export interface CatalogRowValidationResult {
  rowNumber: number;
  rawRow: string[];
  course: Course | null;
  errors: CatalogValidationError[];
}

export interface CatalogImportPreviewResult {
  mapping: CatalogColumnMapping;
  missingRequired: CatalogFieldDef[];
  rowResults: CatalogRowValidationResult[];
  validCourses: Course[];
  errors: CatalogValidationError[];
}

const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** Normalize Arabic-Indic & Persian digits into ASCII digits */
export function normalizeDigits(input: string): string {
  return input
    .replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
}

/** Strip BOM, zero-width characters, diacritics, punctuation, and normalize Arabic forms for header matching */
export function normalizeHeader(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/\u0640/g, '') // tatweel
    .replace(/[\u064B-\u065F\u0670]/g, '') // Arabic diacritics
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\s_\-./()[\]{}:;]+/g, ' ')
    .trim()
    .toLowerCase();
}

function compactHeader(normalized: string): string {
  return normalized.replace(/\s+/g, '');
}

const NORMALIZED_ALIASES = new Map<CatalogFieldKey, Set<string>>();
for (const field of CATALOG_FIELDS) {
  const set = new Set<string>();
  for (const alias of field.aliases) {
    const n = normalizeHeader(alias);
    set.add(n);
    set.add(compactHeader(n));
  }
  NORMALIZED_ALIASES.set(field.key, set);
}

/**
 * Unified course code normalization:
 * Always returns a string, converts Arabic-Indic/Persian digits, strips BOM/zero-width/spaces/hyphens/underscores,
 * avoids scientific notation for integer Excel numbers, and preserves leading zeros for string inputs.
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

/**
 * Unified course code validator:
 * Accepts purely numeric codes (e.g. 1910011100, 121601099, 0102030) and letter+digit codes (e.g. CS375, MATH101A).
 */
export const COURSE_CODE_REGEX = /^(?:\d{3,20}|[A-Z]{1,8}\d{2,6}[A-Z]?)$/;

export function isValidCourseCode(code: string): boolean {
  return COURSE_CODE_REGEX.test(code);
}

/**
 * Parse study year (1-6 -> 100-600) or academic level (100-600).
 * Returns null if the value is invalid.
 */
export function parseLevelValue(raw: unknown): number | null {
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

/** Clean cell text while preserving Arabic letters and exact integer numbers without scientific notation or commas */
function cleanCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    return Number.isInteger(value) ? BigInt(Math.trunc(value)).toString() : String(value);
  }
  return String(value)
    .replace(/\uFEFF/g, '')
    .replace(/[\u200B-\u200D]/g, '')
    .trim();
}

/** Detect CSV delimiter from the first non-empty line */
function detectDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
  const counts: Record<string, number> = {
    ',': (firstLine.match(/,/g) || []).length,
    ';': (firstLine.match(/;/g) || []).length,
    '\t': (firstLine.match(/\t/g) || []).length,
  };
  let best = ',';
  let max = -1;
  for (const [sep, count] of Object.entries(counts)) {
    if (count > max) {
      max = count;
      best = sep;
    }
  }
  return max > 0 ? best : ',';
}

/** Decode CSV bytes cleanly: handles UTF-8 BOM, UTF-16 BOM, plain UTF-8, and Windows-1256 Arabic fallback */
export function decodeCsvBytes(buffer: ArrayBuffer): { text: string; encoding: string } {
  const bytes = new Uint8Array(buffer);

  // UTF-8 BOM
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return {
      text: new TextDecoder('utf-8').decode(bytes.subarray(3)),
      encoding: 'UTF-8 (BOM)',
    };
  }
  // UTF-16 LE BOM
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return {
      text: new TextDecoder('utf-16le').decode(bytes.subarray(2)),
      encoding: 'UTF-16 LE',
    };
  }
  // UTF-16 BE BOM
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return {
      text: new TextDecoder('utf-16be').decode(bytes.subarray(2)),
      encoding: 'UTF-16 BE',
    };
  }

  // Strict UTF-8 check first; if invalid bytes (e.g. Excel Arabic ANSI export), fall back to Windows-1256
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { text, encoding: 'UTF-8' };
  } catch {
    try {
      const text = new TextDecoder('windows-1256').decode(bytes);
      return { text, encoding: 'Windows-1256' };
    } catch {
      return {
        text: new TextDecoder('utf-8').decode(bytes),
        encoding: 'UTF-8',
      };
    }
  }
}

/** Parse CSV / XLSX / XLS file using SheetJS while preserving Arabic text */
export function parseCatalogArrayBuffer(
  buffer: ArrayBuffer,
  fileName: string
): { sheet: ParsedCatalogSheet | null; errorAr: string | null } {
  const lower = fileName.toLowerCase();
  const fileType: 'csv' | 'xlsx' | 'xls' | null = lower.endsWith('.csv')
    ? 'csv'
    : lower.endsWith('.xlsx')
    ? 'xlsx'
    : lower.endsWith('.xls')
    ? 'xls'
    : null;

  if (!fileType) {
    return {
      sheet: null,
      errorAr: 'صيغة الملف غير مدعومة. الصيغ المقبولة هي: .csv و .xlsx و .xls فقط.',
    };
  }

  try {
    let workbook: XLSX.WorkBook;
    let encoding = 'Unicode (Excel)';

    if (fileType === 'csv') {
      const decoded = decodeCsvBytes(buffer);
      encoding = decoded.encoding;
      const cleanedText = decoded.text.replace(/^\uFEFF/, '');
      const delimiter = detectDelimiter(cleanedText);
      workbook = XLSX.read(cleanedText, {
        type: 'string',
        raw: true,
        FS: delimiter,
      });
    } else {
      workbook = XLSX.read(buffer, {
        type: 'array',
        codepage: 65001,
      });
    }

    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return { sheet: null, errorAr: 'الملف لا يحتوي على أي ورقة بيانات (Sheet).' };
    }

    const worksheet = workbook.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
      blankrows: false,
      raw: true,
    });

    const nonEmptyRows = matrix
      .map((row) => (Array.isArray(row) ? row.map(cleanCell) : []))
      .filter((row) => row.some((cell) => cell.length > 0));

    if (nonEmptyRows.length < 2) {
      return {
        sheet: null,
        errorAr: 'يجب أن يحتوي الملف على صف عناوين الأعمدة وصف بيانات واحد على الأقل.',
      };
    }

    const rawHeaderRow = nonEmptyRows[0];
    const colCount = Math.max(
      rawHeaderRow.length,
      ...nonEmptyRows.slice(1).map((r) => r.length)
    );

    const headers = Array.from({ length: colCount }, (_, i) => {
      const label = rawHeaderRow[i] || '';
      return label || `عمود ${i + 1}`;
    });

    const rows = nonEmptyRows.slice(1).map((r) =>
      Array.from({ length: colCount }, (_, i) => r[i] ?? '')
    );

    return {
      sheet: {
        fileName,
        fileType,
        sheetName: firstSheetName,
        encoding,
        headers,
        rows,
      },
      errorAr: null,
    };
  } catch {
    return {
      sheet: null,
      errorAr: 'تعذر قراءة الملف. تأكد من أن الملف سليم وبصيغة CSV أو Excel صالحة.',
    };
  }
}

export async function readCatalogFile(
  file: File
): Promise<{ sheet: ParsedCatalogSheet | null; errorAr: string | null }> {
  const buffer = await file.arrayBuffer();
  return parseCatalogArrayBuffer(buffer, file.name);
}

/** Auto-detect column indices matching Arabic or English headers (case, spaces, BOM insensitive) */
export function autoDetectCatalogMapping(headers: string[]): CatalogColumnMapping {
  const mapping: CatalogColumnMapping = {
    code: -1,
    nameEn: -1,
    credits: -1,
    nameAr: -1,
    department: -1,
    level: -1,
    difficulty: -1,
    offeredThisSemester: -1,
    prerequisites: -1,
    corequisites: -1,
    category: -1,
  };

  const usedIndices = new Set<number>();
  const normalizedHeaders = headers.map((h) => normalizeHeader(h));
  const compactHeaders = normalizedHeaders.map((h) => compactHeader(h));

  // Pass 1: exact alias matches (normalized or compact)
  for (const field of CATALOG_FIELDS) {
    const aliases = NORMALIZED_ALIASES.get(field.key)!;
    const isMatch = (i: number) =>
      !usedIndices.has(i) &&
      normalizedHeaders[i].length > 0 &&
      (aliases.has(normalizedHeaders[i]) || aliases.has(compactHeaders[i]));

    let matchIdx = -1;
    if (field.key === 'nameEn') {
      // If both an English name column and an Arabic name column exist, prefer the English one for nameEn
      const enIdx = headers.findIndex(
        (_h, i) => isMatch(i) && !/[\u0600-\u06FF]/.test(normalizedHeaders[i])
      );
      matchIdx = enIdx >= 0 ? enIdx : headers.findIndex((_h, i) => isMatch(i));
    } else {
      matchIdx = headers.findIndex((_h, i) => isMatch(i));
    }

    if (matchIdx >= 0) {
      mapping[field.key] = matchIdx;
      usedIndices.add(matchIdx);
    }
  }

  // Pass 2: soft substring match for still-unmapped headers (e.g. "Course Name (English)")
  const softMatchers: { key: CatalogFieldKey; regex: RegExp }[] = [
    { key: 'code', regex: /\bcode\b|course\s*id|رمز|كود/i },
    { key: 'nameAr', regex: /arabic|بالعرب|عربي|\bar\b/i },
    { key: 'nameEn', regex: /\bname\b|\btitle\b|اسم\s*الماد|اسم\s*المساق|عنوان/i },
    { key: 'credits', regex: /credit|\bhrs?\b|ساع|وحدات/i },
    { key: 'department', regex: /dept|department|faculty|major|قسم|تخصص|كلي/i },
    { key: 'difficulty', regex: /diff|صعوب/i },
    { key: 'offeredThisSemester', regex: /offer|avail|مطروح|متاح|طرح/i },
    { key: 'prerequisites', regex: /prereq|سابق/i },
    { key: 'corequisites', regex: /coreq|متزامن/i },
    { key: 'level', regex: /level|year|مستو|سنه|سنة/i },
    { key: 'category', regex: /categ|فئه|تصنيف/i },
  ];

  for (const { key, regex } of softMatchers) {
    if (mapping[key] >= 0) continue;
    const idx = headers.findIndex(
      (_h, i) => !usedIndices.has(i) && regex.test(normalizedHeaders[i])
    );
    if (idx >= 0) {
      mapping[key] = idx;
      usedIndices.add(idx);
    }
  }

  return mapping;
}

function parseOfferedValue(raw: string): boolean | null {
  const norm = normalizeHeader(normalizeDigits(raw));
  if (!norm) return true; // Optional default when empty
  const truthy = new Set([
    'true',
    '1',
    'yes',
    'y',
    'offered',
    'available',
    'active',
    'open',
    'نعم',
    'مطروحه',
    'مطروح',
    'متاحه',
    'متاح',
    'متوفره',
    'متوفر',
    'صحيح',
    'مفعله',
    'مفعل',
    'موجود',
    'ايوه',
    '✓',
    '✔',
  ]);
  const falsy = new Set([
    'false',
    '0',
    'no',
    'n',
    'not offered',
    'notoffered',
    'unavailable',
    'inactive',
    'closed',
    'لا',
    'غير مطروحه',
    'غير مطروح',
    'غير متاحه',
    'غير متاح',
    'غير متوفر',
    'خطا',
    'مغلق',
    'مغلقه',
    '✗',
    '✕',
  ]);
  if (truthy.has(norm)) return true;
  if (falsy.has(norm)) return false;
  return null;
}

function parseCategory(raw: string): Course['category'] {
  const norm = normalizeHeader(raw);
  if (!norm) return 'Elective';
  if (norm === 'core' || norm.includes('اساس') || norm.includes('اجباري')) return 'Core';
  if (norm.includes('math') || norm.includes('science') || norm.includes('علوم') || norm.includes('رياض')) {
    return 'Math & Science';
  }
  if (norm.includes('university') || norm.includes('uni') || norm.includes('جامع')) {
    return 'University Requirement';
  }
  if (norm.includes('elective') || norm.includes('اختيار')) return 'Elective';
  return 'Elective';
}

function extractDepartmentFromCode(code: string): string {
  const match = code.match(/^[A-Z]+/);
  return match ? match[0] : 'GEN';
}

function extractLevelFromCode(code: string): number {
  const match = code.match(/^[A-Z]+(\d)\d{2}/);
  if (match) {
    const digit = Number(match[1]);
    if (digit >= 1 && digit <= 6) return digit * 100;
  }
  return 300;
}

function parseCodeList(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[|,،;]+/)
    .map((s) => normalizeCourseCode(s))
    .filter(Boolean);
}

/** Validate parsed catalog sheet rows using a given column mapping (auto or manual) */
export function validateCatalogWithMapping(
  sheet: ParsedCatalogSheet,
  mapping: CatalogColumnMapping
): CatalogImportPreviewResult {
  const missingRequired = CATALOG_FIELDS.filter((f) => f.required && mapping[f.key] < 0);
  const colLabel = (key: CatalogFieldKey) => {
    const def = CATALOG_FIELDS.find((f) => f.key === key)!;
    const mappedIdx = mapping[key];
    if (mappedIdx >= 0 && sheet.headers[mappedIdx]) {
      return `${def.labelAr} ← "${sheet.headers[mappedIdx]}"`;
    }
    return def.labelAr;
  };

  if (missingRequired.length > 0) {
    const names = missingRequired.map((f) => f.labelAr).join('، ');
    return {
      mapping,
      missingRequired,
      rowResults: [],
      validCourses: [],
      errors: [
        {
          rowNumber: 1,
          column: names,
          messageAr: `السطر 1 — أعمدة إلزامية غير مربوطة: ${names}. يرجى ربطها يدوياً من القائمة أعلاه.`,
        },
      ],
    };
  }

  const read = (row: string[], key: CatalogFieldKey): string => {
    const idx = mapping[key];
    return idx >= 0 ? (row[idx] ?? '').trim() : '';
  };

  const rowResults: CatalogRowValidationResult[] = [];
  const validCourses: Course[] = [];
  const allErrors: CatalogValidationError[] = [];

  for (let i = 0; i < sheet.rows.length; i++) {
    const row = sheet.rows[i];
    const rowNumber = i + 2; // Row 1 is headers
    const rowErrors: CatalogValidationError[] = [];

    const rawCode = read(row, 'code');
    const code = normalizeCourseCode(rawCode);
    const nameEn = read(row, 'nameEn');
    const nameArRaw = read(row, 'nameAr');
    const creditsRaw = normalizeDigits(read(row, 'credits'));
    const credits = Number(creditsRaw);
    const deptRaw = read(row, 'department');
    const levelRaw = normalizeDigits(read(row, 'level'));
    const diffRaw = normalizeDigits(read(row, 'difficulty'));
    const offeredRaw = read(row, 'offeredThisSemester');
    const prereqsRaw = read(row, 'prerequisites');
    const coreqsRaw = read(row, 'corequisites');
    const categoryRaw = read(row, 'category');

    // Required: code
    if (!code) {
      rowErrors.push({
        rowNumber,
        column: colLabel('code'),
        messageAr: `السطر ${rowNumber} — عمود ${colLabel('code')}: القيمة فارغة (مثال: CS375 أو 1910011100).`,
      });
    } else if (!isValidCourseCode(code)) {
      rowErrors.push({
        rowNumber,
        column: colLabel('code'),
        messageAr: `السطر ${rowNumber} — عمود ${colLabel('code')}: رمز مادة غير صالح "${rawCode}" (مثال: CS375 أو 1910011100).`,
      });
    }

    // Required: nameEn
    if (!nameEn) {
      rowErrors.push({
        rowNumber,
        column: colLabel('nameEn'),
        messageAr: `السطر ${rowNumber} — عمود ${colLabel('nameEn')}: اسم المادة فارغ${code ? ` للمادة ${code}` : ''}.`,
      });
    }

    // Required: credits
    if (!creditsRaw) {
      rowErrors.push({
        rowNumber,
        column: colLabel('credits'),
        messageAr: `السطر ${rowNumber} — عمود ${colLabel('credits')}: عدد الساعات فارغ${code ? ` للمادة ${code}` : ''}.`,
      });
    } else if (!Number.isFinite(credits) || credits < 1 || credits > 6) {
      rowErrors.push({
        rowNumber,
        column: colLabel('credits'),
        messageAr: `السطر ${rowNumber} — عمود ${colLabel('credits')}: قيمة غير صالحة "${creditsRaw}" (يجب أن تكون بين 1 و 6).`,
      });
    }

    // Optional: difficulty (default = 3)
    let difficulty: Course['difficulty'] = 3;
    if (diffRaw) {
      const parsedDiff = Number(diffRaw);
      if (!Number.isFinite(parsedDiff) || parsedDiff < 1 || parsedDiff > 5) {
        rowErrors.push({
          rowNumber,
          column: colLabel('difficulty'),
          messageAr: `السطر ${rowNumber} — عمود ${colLabel('difficulty')}: قيمة غير صالحة "${diffRaw}" (يجب أن تكون بين 1 و 5).`,
        });
      } else {
        difficulty = Math.round(parsedDiff) as Course['difficulty'];
      }
    }

    // Optional: offeredThisSemester (default = true)
    let offeredThisSemester = true;
    if (offeredRaw) {
      const parsedOffered = parseOfferedValue(offeredRaw);
      if (parsedOffered === null) {
        rowErrors.push({
          rowNumber,
          column: colLabel('offeredThisSemester'),
          messageAr: `السطر ${rowNumber} — عمود ${colLabel('offeredThisSemester')}: قيمة غير مفهومة "${offeredRaw}" (استخدم نعم/لا أو true/false).`,
        });
      } else {
        offeredThisSemester = parsedOffered;
      }
    }

    // Optional: department (default = letters from course code)
    const department = deptRaw ? deptRaw.trim() : extractDepartmentFromCode(code);

    // Optional: level / study year (default = derived from letter+digit code or 300)
    // Accepts study year 1-6 (converted to 100-600) or academic level 100-600.
    let level = extractLevelFromCode(code);
    if (levelRaw) {
      const parsedLevel = parseLevelValue(levelRaw);
      if (parsedLevel === null) {
        rowErrors.push({
          rowNumber,
          column: colLabel('level'),
          messageAr: `السطر ${rowNumber} — عمود ${colLabel('level')}: قيمة غير صالحة "${levelRaw}" (أدخل السنة الدراسية 1–6 أو المستوى 100–600).`,
        });
      } else {
        level = parsedLevel;
      }
    }

    // Optional: prerequisites & corequisites (same unified course code format)
    const prerequisites = parseCodeList(prereqsRaw);
    for (const prereq of prerequisites) {
      if (!isValidCourseCode(prereq)) {
        rowErrors.push({
          rowNumber,
          column: colLabel('prerequisites'),
          messageAr: `السطر ${rowNumber} — عمود ${colLabel('prerequisites')}: رمز متطلب سابق غير صالح "${prereq}" (مثال: CS375 أو 1910011100).`,
        });
      }
    }

    const corequisites = parseCodeList(coreqsRaw);
    for (const coreq of corequisites) {
      if (!isValidCourseCode(coreq)) {
        rowErrors.push({
          rowNumber,
          column: colLabel('corequisites'),
          messageAr: `السطر ${rowNumber} — عمود ${colLabel('corequisites')}: رمز متطلب متزامن غير صالح "${coreq}" (مثال: CS375 أو 1910011100).`,
        });
      }
    }

    if (rowErrors.length > 0) {
      allErrors.push(...rowErrors);
      rowResults.push({ rowNumber, rawRow: row, course: null, errors: rowErrors });
      continue;
    }

    const course: Course = {
      code,
      nameEn,
      nameAr: nameArRaw || nameEn,
      credits,
      department,
      level,
      difficulty,
      prerequisites,
      corequisites,
      offeredThisSemester,
      category: parseCategory(categoryRaw),
    };
    validCourses.push(course);
    rowResults.push({ rowNumber, rawRow: row, course, errors: [] });
  }

  return {
    mapping,
    missingRequired,
    rowResults,
    validCourses,
    errors: allErrors,
  };
}
