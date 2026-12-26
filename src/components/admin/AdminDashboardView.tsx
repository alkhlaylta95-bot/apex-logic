import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileUp,
  Download,
  Search,
  CheckCircle2,
  AlertTriangle,
  Database,
  Table2,
  History,
  ShieldCheck,
  Users,
  UserCog,
  LogOut,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { SAMPLE_CATALOG_CSV, SAMPLE_TIMETABLE_CSV } from '../../data/mockData';
import {
  AuthApiError,
  fetchAdminOverviewApi,
  fetchAdminStudentsApi,
  updateStudentStatusApi,
  type AdminOverviewResponse,
} from '../../services/api';
import {
  CATALOG_FIELDS,
  autoDetectCatalogMapping,
  normalizeCourseCode,
  readCatalogFile,
  validateCatalogWithMapping,
  type CatalogColumnMapping,
  type CatalogFieldKey,
  type ParsedCatalogSheet,
} from '../../services/catalogImport';
import { parseAndValidateTimetableCsv } from '../../services/ruleEngine';
import type {
  AdminPage,
  AuthenticatedUser,
  Course,
  Language,
  TimetableSection,
  UploadHistoryItem,
} from '../../types';
import { dayLabel } from '../../utils/i18n';

interface AdminDashboardViewProps {
  lang: Language;
  page: AdminPage;
  adminUser: AuthenticatedUser;
  onNavigate: (page: AdminPage) => void;
  onSignOut: () => void;
  catalog: Course[];
  timetable: TimetableSection[];
  uploadHistory: UploadHistoryItem[];
  onAddCatalogCourses: (courses: Course[], fileName: string) => void;
  onAddTimetableSections: (sections: TimetableSection[], fileName: string) => void;
  onRecordRejectedUpload: (type: 'catalog' | 'timetable', fileName: string, note: string) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  lang,
  page,
  adminUser,
  onNavigate,
  onSignOut,
  catalog,
  timetable,
  uploadHistory,
  onAddCatalogCourses,
  onAddTimetableSections,
  onRecordRejectedUpload,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const catalogInputRef = useRef<HTMLInputElement>(null);
  const timetableInputRef = useRef<HTMLInputElement>(null);

  const [dragging, setDragging] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [pendingCatalogSheet, setPendingCatalogSheet] = useState<ParsedCatalogSheet | null>(null);
  const [catalogMapping, setCatalogMapping] = useState<CatalogColumnMapping | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');

  // Protected server-backed admin data
  const [overviewData, setOverviewData] = useState<AdminOverviewResponse | null>(null);
  const [studentAccounts, setStudentAccounts] = useState<AuthenticatedUser[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadOverview = async () => {
    try {
      const data = await fetchAdminOverviewApi();
      setOverviewData(data);
    } catch (err) {
      if (err instanceof AuthApiError) onToast('error', err.message);
    }
  };

  const loadStudents = async () => {
    setStudentsLoading(true);
    try {
      const data = await fetchAdminStudentsApi();
      setStudentAccounts(data.students);
    } catch (err) {
      if (err instanceof AuthApiError) onToast('error', err.message);
    } finally {
      setStudentsLoading(false);
    }
  };

  useEffect(() => {
    if (page === 'overview' || page === 'profile') {
      void loadOverview();
    }
    if (page === 'students') {
      void loadStudents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleToggleStudentStatus = async (student: AuthenticatedUser) => {
    const nextStatus: 'active' | 'suspended' =
      student.status === 'suspended' ? 'active' : 'suspended';
    setTogglingId(student.id);
    try {
      const res = await updateStudentStatusApi(student.id, nextStatus);
      setStudentAccounts((prev) =>
        prev.map((s) => (s.id === student.id ? res.student : s))
      );
      onToast(
        'success',
        nextStatus === 'suspended'
          ? isAr
            ? `تم تعليق حساب ${student.fullName}.`
            : `Suspended account for ${student.fullName}.`
          : isAr
          ? `تم إعادة تفعيل حساب ${student.fullName}.`
          : `Reactivated account for ${student.fullName}.`
      );
      void loadOverview();
    } catch (err) {
      if (err instanceof AuthApiError) onToast('error', err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return studentAccounts;
    return studentAccounts.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.universityId || '').toLowerCase().includes(q) ||
        (s.major || '').toLowerCase().includes(q)
    );
  }, [studentAccounts, studentSearch]);

  const catalogCodes = useMemo(
    () => new Set(catalog.map((c) => normalizeCourseCode(c.code))),
    [catalog]
  );
  const departments = useMemo(
    () => ['ALL', ...Array.from(new Set(catalog.map((c) => c.department)))],
    [catalog]
  );

  const offeredCount = catalog.filter((c) => c.offeredThisSemester).length;
  const fullSectionsCount = timetable.filter((t) => t.seatsAvailable === 0).length;
  const missingSeatDataCount = timetable.filter((t) => t.seatsAvailable === null).length;

  const downloadSample = (content: string, fileName: string) => {
    // Prefix UTF-8 BOM so Excel opens Arabic characters cleanly without distortion
    const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const catalogPreview = useMemo(() => {
    if (!pendingCatalogSheet || !catalogMapping) return null;
    return validateCatalogWithMapping(pendingCatalogSheet, catalogMapping);
  }, [pendingCatalogSheet, catalogMapping]);

  const handleCatalogFile = async (file: File) => {
    setUploadErrors([]);
    setUploadSuccess(null);
    setPendingCatalogSheet(null);
    setCatalogMapping(null);

    const { sheet, errorAr } = await readCatalogFile(file);
    if (!sheet || errorAr) {
      const msg = errorAr || 'تعذر قراءة الملف. يرجى رفع ملف .csv أو .xlsx أو .xls صالح.';
      setUploadErrors([msg]);
      onRecordRejectedUpload('catalog', file.name, msg);
      onToast('error', msg);
      return;
    }

    const detected = autoDetectCatalogMapping(sheet.headers);
    setPendingCatalogSheet(sheet);
    setCatalogMapping(detected);
    onToast(
      'info',
      isAr
        ? `تمت قراءة ${sheet.rows.length} صفاً من "${file.name}". راجع ربط الأعمدة والمعاينة ثم اضغط تأكيد الحفظ.`
        : `Loaded ${sheet.rows.length} row(s) from "${file.name}". Review column mapping and preview before saving.`
    );
  };

  const handleConfirmCatalogImport = () => {
    if (!pendingCatalogSheet || !catalogPreview) return;
    if (catalogPreview.missingRequired.length > 0) {
      const msg = catalogPreview.errors[0]?.messageAr || 'يرجى ربط جميع الأعمدة الإلزامية قبل الحفظ.';
      onToast('error', msg);
      return;
    }
    if (catalogPreview.validCourses.length === 0) {
      const msgs = catalogPreview.errors.map((e) => e.messageAr);
      setUploadErrors(msgs.length > 0 ? msgs : ['لا توجد صفوف صالحة للاستيراد في الملف.']);
      onRecordRejectedUpload(
        'catalog',
        pendingCatalogSheet.fileName,
        `${catalogPreview.errors.length} خطأ تحقق — لم يتم استيراد أي صف.`
      );
      onToast('error', 'لم يتم حفظ أي مادة لوجود أخطاء في البيانات.');
      return;
    }

    const savedCount = catalogPreview.validCourses.length;
    const fileName = pendingCatalogSheet.fileName;
    const remainingErrors = catalogPreview.errors.map((e) => e.messageAr);
    onAddCatalogCourses(catalogPreview.validCourses, fileName);
    setPendingCatalogSheet(null);
    setCatalogMapping(null);
    setUploadErrors(remainingErrors);
    const okMsg = isAr
      ? `تم استيراد ${savedCount} مادة بنجاح من "${fileName}".`
      : `Imported ${savedCount} validated course(s) from "${fileName}".`;
    setUploadSuccess(okMsg);
    onToast('success', okMsg);
  };

  const handleCancelCatalogImport = () => {
    setPendingCatalogSheet(null);
    setCatalogMapping(null);
    setUploadErrors([]);
  };

  const handleUpdateCatalogMapping = (fieldKey: CatalogFieldKey, colIndex: number) => {
    setCatalogMapping((prev) => (prev ? { ...prev, [fieldKey]: colIndex } : prev));
  };

  const handleTimetableFile = async (file: File) => {
    setUploadErrors([]);
    setUploadSuccess(null);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      const msg = isAr ? 'يجب رفع ملف بصيغة CSV فقط.' : 'Invalid file type. Please upload a .csv file.';
      setUploadErrors([msg]);
      onRecordRejectedUpload('timetable', file.name, msg);
      onToast('error', msg);
      return;
    }

    const text = await file.text();
    const { validRows, errors } = parseAndValidateTimetableCsv(text, catalogCodes);
    if (errors.length > 0 && validRows.length === 0) {
      setUploadErrors(errors);
      onRecordRejectedUpload('timetable', file.name, `${errors.length} validation error(s).`);
      onToast('error', isAr ? 'تم رفض ملف جدول الشعب لوجود أخطاء.' : 'Timetable CSV rejected due to validation errors.');
      return;
    }

    if (errors.length > 0) setUploadErrors(errors);
    onAddTimetableSections(validRows, file.name);
    const okMsg = isAr
      ? `تم استيراد ${validRows.length} شعبة جديدة من ${file.name}.`
      : `Imported ${validRows.length} validated timetable section(s) from ${file.name}.`;
    setUploadSuccess(okMsg);
    onToast('success', okMsg);
  };

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((c) => {
      if (deptFilter !== 'ALL' && c.department !== deptFilter) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.nameAr.includes(q)
      );
    });
  }, [catalog, searchQuery, deptFilter]);

  const filteredTimetable = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return timetable.filter((t) => {
      if (!q) return true;
      return (
        t.courseCode.toLowerCase().includes(q) ||
        t.instructor.toLowerCase().includes(q) ||
        t.room.toLowerCase().includes(q) ||
        t.days.join(' ').toLowerCase().includes(q)
      );
    });
  }, [timetable, searchQuery]);

  // Helper upload box
  const renderUploadBox = (kind: 'catalog' | 'timetable') => {
    const isCat = kind === 'catalog';
    const inputRef = isCat ? catalogInputRef : timetableInputRef;
    const onFile = isCat ? handleCatalogFile : handleTimetableFile;

    return (
      <section className="rounded-xl border border-slate-300 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#111827]">
              {isCat
                ? isAr
                  ? 'رفع دليل المواد (CSV / Excel)'
                  : 'Upload Course Catalog (CSV / Excel)'
                : isAr
                ? 'رفع جدول الشعب (CSV)'
                : 'Upload Course Timetable (CSV)'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              {isCat
                ? isAr
                  ? 'يدعم .csv و .xlsx و .xls. الأعمدة الإلزامية فقط: code، nameEn، credits (يقبل الأسماء العربية والإنجليزية).'
                  : 'Supports .csv, .xlsx, .xls. Required only: code, nameEn, credits (Arabic & English headers supported).'
                : isAr
                ? 'الأعمدة المطلوبة: courseCode, sectionNumber, days, startTime, endTime, room (يتحقق من وجود المادة بالدليل)'
                : 'Required columns: courseCode, sectionNumber, days, startTime, endTime, room (validated against catalog)'}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              downloadSample(
                isCat ? SAMPLE_CATALOG_CSV : SAMPLE_TIMETABLE_CSV,
                isCat ? 'sample_catalog_template.csv' : 'sample_timetable_template.csv'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-3 py-2 text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            {isAr ? 'تحميل قالب CSV تجريبي' : 'Download Sample CSV'}
          </button>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void onFile(f);
          }}
          className={`rounded-xl border-2 border-dashed p-7 text-center transition-colors ${
            dragging ? 'border-[#111827] bg-slate-100' : 'border-slate-300 bg-slate-50/70'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept={
              isCat
                ? '.csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'
                : '.csv,text/csv'
            }
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
              e.target.value = '';
            }}
            className="hidden"
          />
          <FileUp className="w-7 h-7 mx-auto text-slate-600 mb-2" />
          <div className="text-sm font-semibold text-[#111827]">
            {isCat
              ? isAr
                ? 'اسحب وأفلت ملف CSV أو Excel هنا أو اختره من جهازك'
                : 'Drag and drop a CSV or Excel (.xlsx / .xls) file here'
              : isAr
              ? 'اسحب وأفلت ملف CSV هنا أو اختره من جهازك'
              : 'Drag and drop a CSV file here'}
          </div>
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg bg-[#111827] hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              {isCat
                ? isAr
                  ? 'اختيار ملف (CSV / Excel)'
                  : 'Select File (CSV / Excel)'
                : isAr
                ? 'اختيار ملف CSV'
                : 'Select CSV File'}
            </button>
            <button
              type="button"
              onClick={() => {
                const sample = isCat ? SAMPLE_CATALOG_CSV : SAMPLE_TIMETABLE_CSV;
                const file = new File(
                  [sample],
                  isCat ? 'sample_catalog_import.csv' : 'sample_timetable_import.csv',
                  { type: 'text/csv' }
                );
                void onFile(file);
              }}
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              {isAr ? 'تجربة استيراد ملف صالح' : 'Run Sample Valid Import'}
            </button>
            <button
              type="button"
              onClick={() => {
                const badCsv = isCat
                  ? 'code,nameEn,credits\nBAD!,Broken Course,9'
                  : 'courseCode,sectionNumber,days,startTime,endTime,room\nZZ999,01,Sun,10:00,11:00,IT-101';
                const file = new File([badCsv], 'invalid_test.csv', { type: 'text/csv' });
                void onFile(file);
              }}
              className="rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-4 py-2 text-xs font-semibold text-red-800 cursor-pointer"
            >
              {isAr ? 'تجربة رفض ملف خاطئ' : 'Test Validation Error'}
            </button>
          </div>
        </div>

        {/* Interactive Column Mapping & Preview before saving (Catalog only) */}
        {isCat && pendingCatalogSheet && catalogMapping && catalogPreview && (
          <div className="rounded-xl border border-slate-300 bg-slate-50/70 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#111827]">
                  {isAr ? 'معاينة الملف وربط الأعمدة قبل الحفظ' : 'Preview & Column Mapping Before Saving'}
                </div>
                <div className="mt-0.5 text-xs text-slate-600 tabular-nums">
                  {pendingCatalogSheet.fileName} · {pendingCatalogSheet.encoding} ·{' '}
                  {pendingCatalogSheet.rows.length} {isAr ? 'صف بيانات' : 'row(s)'} ·{' '}
                  <span className="font-semibold text-emerald-700">
                    {catalogPreview.validCourses.length} {isAr ? 'صالح' : 'valid'}
                  </span>
                  {catalogPreview.errors.length > 0 && (
                    <span className="font-semibold text-red-700">
                      {' '}· {catalogPreview.errors.length} {isAr ? 'خطأ' : 'error(s)'}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelCatalogImport}
                  className="rounded-lg border border-slate-300 bg-white hover:bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  {isAr ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={
                    catalogPreview.missingRequired.length > 0 ||
                    catalogPreview.validCourses.length === 0
                  }
                  onClick={handleConfirmCatalogImport}
                  className="rounded-lg bg-[#111827] hover:bg-slate-800 px-4 py-1.5 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
                >
                  {isAr
                    ? `تأكيد وحفظ (${catalogPreview.validCourses.length}) مادة`
                    : `Confirm & Save (${catalogPreview.validCourses.length})`}
                </button>
              </div>
            </div>

            {/* Column Mapping Grid */}
            <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-3">
              <div className="text-xs font-bold text-[#111827]">
                {isAr
                  ? 'ربط الأعمدة (الأعمدة الإلزامية محددة بـ *، والباقي اختياري بقيم افتراضية)'
                  : 'Column Mapping (Required marked with *, others optional with smart defaults)'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CATALOG_FIELDS.map((field) => {
                  const selected = catalogMapping[field.key];
                  const isMissingReq = field.required && selected < 0;
                  return (
                    <div key={field.key} className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-700">
                        {isAr ? field.labelAr : field.labelEn}
                        {field.required && <span className="text-red-700 ms-0.5">*</span>}
                      </label>
                      <select
                        value={selected}
                        onChange={(e) =>
                          handleUpdateCatalogMapping(field.key, Number(e.target.value))
                        }
                        className={`w-full rounded-lg border px-2.5 py-1.5 text-xs bg-white text-[#111827] ${
                          isMissingReq
                            ? 'border-red-400 bg-red-50/40'
                            : 'border-slate-300'
                        }`}
                      >
                        <option value={-1}>
                          {field.required
                            ? isAr
                              ? '— اختر العمود (مطلوب) —'
                              : '— Select column (required) —'
                            : isAr
                            ? `— استخدام القيمة الافتراضية —`
                            : '— Use default value —'}
                        </option>
                        {pendingCatalogSheet.headers.map((h, idx) => (
                          <option key={`${idx}-${h}`} value={idx}>
                            {h}
                          </option>
                        ))}
                      </select>
                      {!field.required && selected < 0 && (
                        <div className="text-[10px] text-slate-500">
                          {isAr ? field.defaultNoteAr : field.defaultNoteEn}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Preview Table */}
            {catalogPreview.rowResults.length > 0 && (
              <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-between gap-2">
                  <span>
                    {isAr
                      ? `معاينة أول ${Math.min(10, catalogPreview.rowResults.length)} صفوف من أصل ${catalogPreview.rowResults.length}`
                      : `Previewing first ${Math.min(10, catalogPreview.rowResults.length)} of ${catalogPreview.rowResults.length} row(s)`}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-600 font-semibold">
                        <th className="py-2 px-3 text-start">{isAr ? 'السطر' : 'Row'}</th>
                        <th className="py-2 px-3 text-start">{isAr ? 'الرمز' : 'Code'}</th>
                        <th className="py-2 px-3 text-start">{isAr ? 'اسم المادة' : 'Course Name'}</th>
                        <th className="py-2 px-3 text-end">{isAr ? 'الساعات' : 'Cr'}</th>
                        <th className="py-2 px-3 text-start">{isAr ? 'القسم' : 'Dept'}</th>
                        <th className="py-2 px-3 text-center">{isAr ? 'الصعوبة' : 'Diff'}</th>
                        <th className="py-2 px-3 text-start">{isAr ? 'مطروحة؟' : 'Offered'}</th>
                        <th className="py-2 px-3 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {catalogPreview.rowResults.slice(0, 10).map((rr) => (
                        <tr
                          key={rr.rowNumber}
                          className={rr.errors.length > 0 ? 'bg-red-50/40' : 'hover:bg-slate-50'}
                        >
                          <td className="py-2 px-3 font-mono tabular-nums text-slate-500">
                            {rr.rowNumber}
                          </td>
                          <td className="py-2 px-3 font-mono font-semibold text-[#111827]">
                            {rr.course?.code || (catalogMapping.code >= 0 ? rr.rawRow[catalogMapping.code] : '—')}
                          </td>
                          <td className="py-2 px-3 text-slate-800">
                            {rr.course
                              ? isAr
                                ? rr.course.nameAr
                                : rr.course.nameEn
                              : catalogMapping.nameEn >= 0
                              ? rr.rawRow[catalogMapping.nameEn]
                              : '—'}
                          </td>
                          <td className="py-2 px-3 text-end font-mono tabular-nums">
                            {rr.course?.credits ??
                              (catalogMapping.credits >= 0 ? rr.rawRow[catalogMapping.credits] : '—')}
                          </td>
                          <td className="py-2 px-3 text-slate-600">{rr.course?.department || '—'}</td>
                          <td className="py-2 px-3 text-center font-mono tabular-nums">
                            {rr.course ? `${rr.course.difficulty}/5` : '—'}
                          </td>
                          <td className="py-2 px-3">
                            {rr.course
                              ? rr.course.offeredThisSemester
                                ? isAr
                                  ? 'نعم'
                                  : 'Yes'
                                : isAr
                                ? 'لا'
                                : 'No'
                              : '—'}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {rr.errors.length > 0 ? (
                              <span className="font-semibold text-red-700">
                                {isAr ? `خطأ (${rr.errors.length})` : `Error (${rr.errors.length})`}
                              </span>
                            ) : (
                              <span className="font-semibold text-emerald-700">
                                {isAr ? 'جاهز' : 'Valid'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Arabic row/column validation errors inside preview */}
            {catalogPreview.errors.length > 0 && (
              <div
                dir="rtl"
                className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 space-y-1 text-right"
              >
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>أخطاء التحقق من الملف ({catalogPreview.errors.length}):</span>
                </div>
                <ul className="list-disc ps-5 space-y-0.5 max-h-48 overflow-y-auto">
                  {catalogPreview.errors.map((err, i) => (
                    <li key={i}>{err.messageAr}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {uploadSuccess && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
        )}

        {uploadErrors.length > 0 && (
          <div
            dir={isCat ? 'rtl' : undefined}
            className={`rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900 space-y-1 ${
              isCat ? 'text-right' : ''
            }`}
          >
            <div className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {isCat || isAr ? 'أخطاء التحقق من الملف:' : 'File Validation Errors:'}
            </div>
            <ul className="list-disc ps-5 space-y-0.5">
              {uploadErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#111827] tracking-tight">
            {page === 'overview' && (isAr ? 'نظرة عامة — بوابة الإدارة' : 'Admin Overview')}
            {page === 'students' && (isAr ? 'إدارة حسابات الطلاب' : 'Student Account Management')}
            {page === 'catalog' && (isAr ? 'إدارة دليل المواد (CSV)' : 'Course Catalog Management')}
            {page === 'timetable' && (isAr ? 'إدارة جدول الشعب (CSV)' : 'Timetable Management')}
            {page === 'uploads' && (isAr ? 'سجل الملفات المرفوعة' : 'Uploaded Files History')}
            {page === 'profile' && (isAr ? 'ملف المسؤول والأمان' : 'Admin Profile & Security')}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAr
              ? `مساحة مستقلة للمسؤول (${adminUser.email}) لإدارة الحسابات وملفات الدليل وجدول الشعب.`
              : `Signed in as ${adminUser.email} · Role: ADMIN · Separate registrar operations portal.`}
          </p>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          {isAr ? 'تسجيل الخروج الآمن' : 'Secure Logout'}
        </button>
      </div>

      {/* Overview */}
      {page === 'overview' && (
        <>
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-300 bg-white p-5">
              <div className="text-xs text-slate-500">{isAr ? 'إجمالي المواد بالدليل' : 'Catalog Courses'}</div>
              <div className="mt-2 font-display text-3xl font-bold text-[#111827] tabular-nums">
                {catalog.length}
              </div>
              <div className="mt-1 text-xs text-slate-600 tabular-nums">
                {offeredCount} {isAr ? 'مطروحة هذا الفصل' : 'offered this term'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-300 bg-white p-5">
              <div className="text-xs text-slate-500">{isAr ? 'إجمالي الشعب' : 'Timetable Sections'}</div>
              <div className="mt-2 font-display text-3xl font-bold text-[#111827] tabular-nums">
                {timetable.length}
              </div>
              <div className="mt-1 text-xs text-amber-800 tabular-nums">
                {fullSectionsCount} {isAr ? 'شعبة ممتلئة (0 مقعد)' : 'full (0 seats)'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-300 bg-white p-5">
              <div className="text-xs text-slate-500">{isAr ? 'بيانات مقاعد ناقصة' : 'Missing Seat Data'}</div>
              <div className="mt-2 font-display text-3xl font-bold text-[#111827] tabular-nums">
                {missingSeatDataCount}
              </div>
              <div className="mt-1 text-xs text-slate-600">
                {isAr ? 'يُبلغ الطالب بعدم توفرها (R5)' : 'Flagged transparently (R5)'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-300 bg-white p-5">
              <div className="text-xs text-slate-500">{isAr ? 'عمليات الرفع' : 'Upload Records'}</div>
              <div className="mt-2 font-display text-3xl font-bold text-[#111827] tabular-nums">
                {uploadHistory.length}
              </div>
              <div className="mt-1 text-xs text-emerald-700 font-medium">
                {isAr ? 'جاهز للمعاينة' : 'Validation ready'}
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('students')}
              className="text-start rounded-xl border border-slate-300 bg-white p-5 hover:border-[#111827] transition-colors cursor-pointer"
            >
              <Users className="w-5 h-5 text-[#111827] mb-3" />
              <div className="font-display text-sm font-bold text-[#111827]">
                {isAr ? 'إدارة حسابات الطلاب' : 'Student Accounts'}
              </div>
              <p className="mt-1 text-xs text-slate-600 tabular-nums">
                {overviewData
                  ? `${overviewData.registeredStudentCount} ${isAr ? 'حساب مسجل على الخادم' : 'registered on server'}`
                  : isAr ? 'عرض وتعليق وتفعيل الحسابات.' : 'View, suspend, or reactivate students.'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('catalog')}
              className="text-start rounded-xl border border-slate-300 bg-white p-5 hover:border-[#111827] transition-colors cursor-pointer"
            >
              <Database className="w-5 h-5 text-[#111827] mb-3" />
              <div className="font-display text-sm font-bold text-[#111827]">
                {isAr ? 'رفع وتعديل دليل المواد' : 'Course Catalog CSV'}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {isAr ? 'التحقق من الساعات والمتطلبات السابقة.' : 'Validate credits, prerequisites, and offered flags.'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('timetable')}
              className="text-start rounded-xl border border-slate-300 bg-white p-5 hover:border-[#111827] transition-colors cursor-pointer"
            >
              <Table2 className="w-5 h-5 text-[#111827] mb-3" />
              <div className="font-display text-sm font-bold text-[#111827]">
                {isAr ? 'رفع وإدارة جدول الشعب' : 'Timetable CSV'}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {isAr ? 'رفض أي شعبة غير موجودة بالدليل.' : 'Reject sections referencing unknown catalog codes.'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="text-start rounded-xl border border-slate-300 bg-white p-5 hover:border-[#111827] transition-colors cursor-pointer"
            >
              <UserCog className="w-5 h-5 text-[#111827] mb-3" />
              <div className="font-display text-sm font-bold text-[#111827]">
                {isAr ? 'ملف المسؤول والأمان' : 'Admin Profile & Security'}
              </div>
              <p className="mt-1 text-xs text-slate-600 truncate">
                {adminUser.email}
              </p>
            </button>
          </section>

          <section className="rounded-xl border border-slate-300 bg-white p-5 flex items-start gap-3 text-xs text-slate-700 leading-relaxed">
            <ShieldCheck className="w-5 h-5 text-[#111827] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#111827] mb-1">
                {isAr ? 'حالة سلامة البيانات الحالية' : 'Data Readiness Summary'}
              </div>
              <p>
                {isAr
                  ? 'هذه البيانات محلية وتجريبية للعرض فقط. في النسخة الإنتاجية يجب أن تُنفذ جميع عمليات التحقق والأهلية على الخادم الخلفي.'
                  : 'All current catalog and timetable rows are local preview data. In production deployment, CSV ingestion, RBAC authorization, and eligibility checks run strictly on the backend server.'}
              </p>
            </div>
          </section>
        </>
      )}

      {/* Catalog Management */}
      {page === 'catalog' && (
        <div className="space-y-6">
          {renderUploadBox('catalog')}

          <section className="rounded-xl border border-slate-300 bg-white overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {departments.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDeptFilter(d)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      deptFilter === d ? 'bg-white text-[#111827] shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {d === 'ALL' ? (isAr ? 'الكل' : 'All') : d}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'بحث في الدليل...' : 'Search catalog...'}
                  className="w-full rounded-lg border border-slate-300 ps-9 pe-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5 text-start">{isAr ? 'الرمز' : 'Code'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'اسم المادة' : 'Title'}</th>
                    <th className="py-3 px-4 text-end">{isAr ? 'الساعات' : 'Cr'}</th>
                    <th className="py-3 px-4 text-center">{isAr ? 'الصعوبة' : 'Diff'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'المتطلبات السابقة' : 'Prerequisites'}</th>
                    <th className="py-3 px-5 text-start">{isAr ? 'مطروحة؟' : 'Offered'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredCatalog.map((c) => (
                    <tr key={c.code} className="hover:bg-slate-50">
                      <td className="py-3 px-5 font-mono font-bold text-[#111827]">{c.code}</td>
                      <td className="py-3 px-4 text-slate-800">{isAr ? c.nameAr : c.nameEn}</td>
                      <td className="py-3 px-4 text-end font-mono tabular-nums">{c.credits}</td>
                      <td className="py-3 px-4 text-center font-mono tabular-nums">{c.difficulty}/5</td>
                      <td className="py-3 px-4 font-mono text-slate-600">
                        {c.prerequisites.length ? c.prerequisites.join(', ') : '—'}
                      </td>
                      <td className="py-3 px-5">
                        <span
                          className={`font-semibold ${
                            c.offeredThisSemester ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {c.offeredThisSemester
                            ? isAr ? 'نعم' : 'Offered'
                            : isAr ? 'لا' : 'Not offered'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Timetable Management */}
      {page === 'timetable' && (
        <div className="space-y-6">
          {renderUploadBox('timetable')}

          <section className="rounded-xl border border-slate-300 bg-white overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-700 tabular-nums">
                {filteredTimetable.length} {isAr ? 'شعبة' : 'sections'}
              </span>
              <div className="relative w-64">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={isAr ? 'بحث بالرمز أو القاعة أو المدرس...' : 'Search course, room, instructor...'}
                  className="w-full rounded-lg border border-slate-300 ps-9 pe-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5 text-start">{isAr ? 'المادة / الشعبة' : 'Course / Sec'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'الأيام' : 'Days'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'الوقت' : 'Time'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'القاعة' : 'Room'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'المدرس' : 'Instructor'}</th>
                    <th className="py-3 px-5 text-end">{isAr ? 'المقاعد' : 'Seats'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredTimetable.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="py-3 px-5 font-mono font-bold text-[#111827] whitespace-nowrap">
                        {t.courseCode} <span className="text-slate-500 font-normal">#{t.sectionNumber}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {t.days.map((d) => dayLabel(d, lang)).join(' · ')}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {t.startTime}–{t.endTime}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-600">{t.room}</td>
                      <td className="py-3 px-4 text-slate-700">{t.instructor}</td>
                      <td className="py-3 px-5 text-end font-mono tabular-nums whitespace-nowrap">
                        {t.seatsAvailable === null ? (
                          <span className="text-slate-500 font-sans">
                            {isAr ? 'غير متوفر' : 'Unavailable'}
                          </span>
                        ) : t.seatsAvailable === 0 ? (
                          <span className="text-red-700 font-semibold">0/{t.seatsTotal} (Full)</span>
                        ) : (
                          <span className="text-emerald-700 font-semibold">
                            {t.seatsAvailable}/{t.seatsTotal}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Upload History */}
      {page === 'uploads' && (
        <section className="rounded-xl border border-slate-300 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5 text-start">{isAr ? 'اسم الملف' : 'File Name'}</th>
                  <th className="py-3 px-4 text-start">{isAr ? 'النوع' : 'Type'}</th>
                  <th className="py-3 px-4 text-end">{isAr ? 'الصفوف' : 'Rows'}</th>
                  <th className="py-3 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-3 px-4 text-start">{isAr ? 'التاريخ' : 'Timestamp'}</th>
                  <th className="py-3 px-5 text-start">{isAr ? 'ملاحظات' : 'Notes'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {uploadHistory.map((h) => (
                  <tr key={h.id} className="hover:bg-slate-50">
                    <td className="py-3 px-5 font-mono font-semibold text-[#111827]">{h.fileName}</td>
                    <td className="py-3 px-4 capitalize text-slate-600">{h.type.replace('_', ' ')}</td>
                    <td className="py-3 px-4 text-end font-mono tabular-nums">{h.rowCount}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {h.status === 'validated' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {isAr ? 'تم التحقق' : 'Validated'}
                        </span>
                      ) : h.status === 'rejected' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {isAr ? 'مرفوض' : 'Rejected'}
                        </span>
                      ) : (
                        <span className="font-semibold text-amber-800">
                          {isAr ? 'بانتظار المراجعة' : 'Pending Review'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 whitespace-nowrap">
                      {h.uploadedAt}
                    </td>
                    <td className="py-3 px-5 text-slate-600 max-w-xs">{h.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {/* Student Account Management */}
      {page === 'students' && (
        <section className="rounded-xl border border-slate-300 bg-white overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-700 tabular-nums">
                {filteredStudents.length} {isAr ? 'حساب طالب مسجل' : 'registered student account(s)'}
              </span>
              <button
                type="button"
                onClick={() => void loadStudents()}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#111827] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${studentsLoading ? 'animate-spin' : ''}`} />
                {isAr ? 'تحديث' : 'Refresh'}
              </button>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder={isAr ? 'بحث بالاسم أو البريد أو الرقم الجامعي...' : 'Search name, email, or ID...'}
                className="w-full rounded-lg border border-slate-300 ps-9 pe-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-5 text-start">{isAr ? 'الطالب' : 'Student'}</th>
                  <th className="py-3 px-4 text-start">{isAr ? 'البريد الجامعي' : 'Email'}</th>
                  <th className="py-3 px-4 text-start">{isAr ? 'الرقم الجامعي' : 'University ID'}</th>
                  <th className="py-3 px-4 text-start">{isAr ? 'التخصص' : 'Major'}</th>
                  <th className="py-3 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                  <th className="py-3 px-5 text-end">{isAr ? 'الإجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {studentsLoading ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin inline me-2" />
                      {isAr ? 'جارٍ تحميل حسابات الطلاب...' : 'Loading student accounts...'}
                    </td>
                  </tr>
                ) : filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      {isAr
                        ? 'لا توجد حسابات طلاب مسجلة بعد. يمكن للطلاب التسجيل عبر بوابة الطالب.'
                        : 'No student accounts registered yet. Students can create accounts from the Student Portal.'}
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-3 px-5 font-semibold text-[#111827] whitespace-nowrap">
                        {s.fullName}
                      </td>
                      <td className="py-3 px-4 text-slate-700">{s.email}</td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                        {s.universityId || '—'}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{s.major || '—'}</td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {s.status === 'suspended' ? (
                          <span className="font-semibold text-red-700">
                            {isAr ? 'معلّق' : 'Suspended'}
                          </span>
                        ) : (
                          <span className="font-semibold text-emerald-700">
                            {isAr ? 'نشط' : 'Active'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-5 text-end whitespace-nowrap">
                        <button
                          type="button"
                          disabled={togglingId === s.id}
                          onClick={() => void handleToggleStudentStatus(s)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50 ${
                            s.status === 'suspended'
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                          }`}
                        >
                          {s.status === 'suspended'
                            ? isAr ? 'إعادة تفعيل' : 'Reactivate'
                            : isAr ? 'تعليق الحساب' : 'Suspend'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Admin Profile & Security */}
      {page === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-xl border border-slate-300 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
              <UserCog className="w-4 h-4" />
              {isAr ? 'بيانات حساب المسؤول' : 'Administrator Account'}
            </div>
            <div className="space-y-3 text-sm divide-y divide-slate-100">
              <div className="flex justify-between gap-2 pt-2">
                <span className="text-slate-500">{isAr ? 'البريد الإلكتروني' : 'Admin Email'}</span>
                <span className="font-mono font-semibold text-[#111827]">{adminUser.email}</span>
              </div>
              <div className="flex justify-between gap-2 pt-3">
                <span className="text-slate-500">{isAr ? 'الدور الأمني' : 'Assigned Role'}</span>
                <span className="font-mono font-semibold text-[#111827]">ADMIN</span>
              </div>
              <div className="flex justify-between gap-2 pt-3">
                <span className="text-slate-500">{isAr ? 'مصدر الاعتماد' : 'Credential Source'}</span>
                <span className="text-slate-700 font-medium">
                  {(overviewData?.adminPasswordSource || adminUser.passwordSource) === 'env'
                    ? isAr ? 'متغير بيئة الخادم (ADMIN_PASSCODE)' : 'Server Secret (ADMIN_PASSCODE)'
                    : isAr ? 'حساب إداري ثابت مهيّأ على الخادم' : 'Predefined Static Account (Backend)'}
                </span>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-2 rounded-lg bg-[#111827] hover:bg-slate-800 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isAr ? 'تسجيل الخروج الآمن' : 'Sign Out Securely'}
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-slate-300 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
              <ShieldCheck className="w-4 h-4" />
              {isAr ? 'حالة أمان بوابة الإدارة' : 'Admin Portal Access Control'}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed rounded-lg border border-slate-200 bg-slate-50 p-4">
              {isAr
                ? 'تستخدم بوابة الإدارة حساب مسؤول ثابتاً واحداً مُهيأً بشكل آمن على الخادم الخلفي (مشفر بـ scrypt). لا توجد صفحة تسجيل عام للمسؤولين، ولا يمكن لحسابات الطلاب الوصول إلى بوابة الإدارة.'
                : 'The Admin Portal uses a single predefined static administrator account configured securely on the backend (salted scrypt hash). Public admin sign-up is disabled and student accounts cannot access admin routes or APIs.'}
            </p>
          </section>
        </div>
      )}
    </div>
  );
};
