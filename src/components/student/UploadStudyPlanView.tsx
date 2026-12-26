import React, { useState, useRef, useEffect } from 'react';
import {
  FileUp,
  FileText,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  Trash2,
  Check,
  X,
  HelpCircle,
  Loader2,
  ShieldAlert,
  Plus,
} from 'lucide-react';
import {
  AuthApiError,
  confirmStudyPlanApi,
  extractStudyPlanApi,
  saveStudyPlanDraftApi,
  type StudentDashboardPayload,
} from '../../services/api';
import { normalizeCourseCode } from '../../services/catalogImport';
import type { Course, ExtractedCourseRow, Language, UploadedPlanMeta } from '../../types';

interface UploadStudyPlanViewProps {
  lang: Language;
  catalog: Course[];
  extractedRows: ExtractedCourseRow[];
  uploadedPlan: UploadedPlanMeta | null;
  onSetExtractedRows: (rows: ExtractedCourseRow[]) => void;
  onSetUploadedPlan: (meta: UploadedPlanMeta | null) => void;
  planConfirmed: boolean;
  onConfirmPlanSuccess: (payload: StudentDashboardPayload) => void;
  onToast: (type: 'success' | 'error' | 'info', msg: string) => void;
}

const VALID_GRADE_OPTIONS = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'F', 'W', 'I', 'IP'];

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (!base64) {
        reject(new Error('Could not read file contents.'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export const UploadStudyPlanView: React.FC<UploadStudyPlanViewProps> = ({
  lang,
  catalog,
  extractedRows,
  uploadedPlan,
  onSetExtractedRows,
  onSetUploadedPlan,
  planConfirmed,
  onConfirmPlanSuccess,
  onToast,
}) => {
  const isAr = lang === 'ar';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: string; type: string } | null>(
    uploadedPlan
      ? {
          name: uploadedPlan.fileName,
          size: `${(uploadedPlan.fileSize / 1024).toFixed(1)} KB`,
          type: uploadedPlan.fileType,
        }
      : null
  );
  const [stage, setStage] = useState<'idle' | 'uploading' | 'processing' | 'ready'>(
    extractedRows.length > 0 ? 'ready' : 'idle'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    code: string;
    name: string;
    credits: string;
    semester: string;
    grade: string;
  }>({
    code: '',
    name: '',
    credits: '3',
    semester: '',
    grade: '',
  });
  const [confirming, setConfirming] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);

  useEffect(() => {
    if (uploadedPlan && !selectedFile) {
      setSelectedFile({
        name: uploadedPlan.fileName,
        size: `${(uploadedPlan.fileSize / 1024).toFixed(1)} KB`,
        type: uploadedPlan.fileType,
      });
    }
    if (extractedRows.length > 0 && stage === 'idle') {
      setStage('ready');
    }
  }, [uploadedPlan, extractedRows.length, selectedFile, stage]);

  const unresolvedCount = extractedRows.filter((r) => !r.resolved).length;

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const resolveMimeType = (file: File): string => {
    if (file.type === 'application/pdf' || file.type === 'image/png' || file.type === 'image/jpeg') {
      return file.type;
    }
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.pdf')) return 'application/pdf';
    if (lower.endsWith('.png')) return 'image/png';
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
    return '';
  };

  const persistDraftRows = async (rows: ExtractedCourseRow[]) => {
    setSavingDraft(true);
    setErrorMsg(null);
    try {
      const saved = await saveStudyPlanDraftApi(rows);
      onSetExtractedRows(saved.rows);
      setStage('ready');
    } catch (err) {
      const msg =
        err instanceof AuthApiError
          ? err.message
          : isAr
          ? 'تعذر حفظ التعديلات على الخادم.'
          : 'Failed to save draft changes to the server.';
      setErrorMsg(msg);
      onToast('error', msg);
    } finally {
      setSavingDraft(false);
    }
  };

  const processFile = async (file: File) => {
    setErrorMsg(null);
    const mimeType = resolveMimeType(file);
    if (!mimeType) {
      setErrorMsg(
        isAr
          ? 'صيغة الملف غير مدعومة. يرجى رفع ملف PDF أو PNG أو JPG فقط.'
          : 'Unsupported file format. Please upload a PDF, PNG, or JPG file only.'
      );
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg(
        isAr
          ? 'حجم الملف يتجاوز الحد المسموح به (10 ميجابايت).'
          : 'File exceeds the 10 MB upload limit.'
      );
      return;
    }

    setSelectedFile({
      name: file.name,
      size: formatBytes(file.size),
      type: mimeType,
    });
    setStage('uploading');

    try {
      const fileBase64 = await readFileAsBase64(file);
      setStage('processing');
      const result = await extractStudyPlanApi({
        fileName: file.name,
        mimeType,
        fileBase64,
      });
      onSetUploadedPlan(result.uploadedPlan);
      onSetExtractedRows(result.rows);
      setStage('ready');
      onToast(
        'info',
        isAr
          ? `تم استخراج ${result.rows.length} صفاً عبر الخادم. يرجى المراجعة والتأكيد قبل الاعتماد.`
          : `Extracted ${result.rows.length} row(s) via server AI. Review carefully and confirm before use.`
      );
    } catch (err) {
      setStage(extractedRows.length > 0 ? 'ready' : 'idle');
      const msg =
        err instanceof AuthApiError
          ? err.message
          : err instanceof Error
          ? err.message
          : isAr
          ? 'تعذر استخراج بيانات الملف. يرجى المحاولة مرة أخرى.'
          : 'Unable to extract course data from this file.';
      setErrorMsg(msg);
      onToast('error', msg);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const startEdit = (row: ExtractedCourseRow) => {
    setEditingId(row.id);
    setEditDraft({
      code: normalizeCourseCode(row.rawCode),
      name: row.rawName,
      credits: row.credits !== null && row.credits !== undefined ? String(row.credits) : '',
      semester: row.semester || '',
      grade: row.grade,
    });
  };

  const saveEdit = async (id: string) => {
    const parsedCredits = editDraft.credits.trim() === '' ? null : Number(editDraft.credits);
    const nextRows = extractedRows.map((r) =>
      r.id === id
        ? {
            ...r,
            rawCode: normalizeCourseCode(editDraft.code),
            rawName: editDraft.name.trim(),
            credits: parsedCredits !== null && Number.isFinite(parsedCredits) ? parsedCredits : null,
            semester: editDraft.semester.trim(),
            grade: editDraft.grade.trim().toUpperCase(),
          }
        : r
    );
    setEditingId(null);
    await persistDraftRows(nextRows);
  };

  const handleAddManualRow = async () => {
    const newId = `manual-${Date.now()}`;
    const newRow: ExtractedCourseRow = {
      id: newId,
      rawCode: '',
      rawName: '',
      credits: 3,
      semester: '',
      grade: '',
      confidence: 'uncertain',
      resolved: false,
      issueEn: 'Fill in course code, credit hours, and grade.',
      issueAr: 'أدخل رمز المادة والساعات والدرجة.',
    };
    const nextRows = [...extractedRows, newRow];
    onSetExtractedRows(nextRows);
    setStage('ready');
    startEdit(newRow);
    await persistDraftRows(nextRows);
  };

  const resolveSuggestedCode = async (row: ExtractedCourseRow) => {
    if (!row.suggestedCode) return;
    const nextRows = extractedRows.map((r) =>
      r.id === row.id ? { ...r, rawCode: normalizeCourseCode(row.suggestedCode!) } : r
    );
    await persistDraftRows(nextRows);
    onToast(
      'success',
      isAr ? `تم تصحيح رمز المادة إلى ${row.suggestedCode}` : `Updated course code to ${row.suggestedCode}.`
    );
  };

  const resolveGradeChoice = async (id: string, grade: string) => {
    const nextRows = extractedRows.map((r) => (r.id === id ? { ...r, grade } : r));
    await persistDraftRows(nextRows);
    onToast(
      'success',
      isAr ? `تم تحديد الدرجة ${grade}` : `Selected grade ${grade}.`
    );
  };

  const removeRow = async (id: string) => {
    const nextRows = extractedRows.filter((r) => r.id !== id);
    await persistDraftRows(nextRows);
    onToast('info', isAr ? 'تم حذف السطر.' : 'Row removed.');
  };

  const handleConfirm = async () => {
    if (extractedRows.length === 0) {
      onToast(
        'error',
        isAr ? 'أضف مادة واحدة على الأقل قبل الاعتماد.' : 'Add or extract at least one course before confirming.'
      );
      return;
    }
    if (unresolvedCount > 0) {
      onToast(
        'error',
        isAr
          ? 'يرجى معالجة كافة المواد غير المؤكدة أو حذف غير المطابقة قبل الاعتماد.'
          : 'Please resolve or remove all flagged rows before confirming your study plan.'
      );
      return;
    }
    setConfirming(true);
    setErrorMsg(null);
    try {
      const payload = await confirmStudyPlanApi(extractedRows);
      onConfirmPlanSuccess(payload);
    } catch (err) {
      const msg =
        err instanceof AuthApiError
          ? err.message
          : isAr
          ? 'تعذر تأكيد الخطة الدراسية.'
          : 'Unable to confirm study plan.';
      setErrorMsg(msg);
      onToast('error', msg);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
            {isAr ? 'رفع الخطة الدراسية وكشف العلامات' : 'Upload Study Plan'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAr
              ? 'ارفع خطتك الدراسية بصيغة PDF أو صورة لاستخراج المواد فعلياً عبر الخادم. لن تُستخدم أي بيانات قبل تأكيدك الصريح.'
              : 'Upload a PDF, PNG, or JPG transcript for real server-side extraction. No data is used before you explicitly confirm it.'}
          </p>
        </div>
        {planConfirmed && (
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 whitespace-nowrap shrink-0">
            <CheckCircle2 className="w-4 h-4" />
            {isAr ? 'الخطة مؤكدة ومحفوظة' : 'Study plan confirmed'}
          </div>
        )}
      </div>

      {/* Upload Dropzone */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${
            dragging
              ? 'border-[#5B3FD3] bg-[#F5F3FF]'
              : 'border-slate-300 bg-slate-50/60 hover:border-[#5B3FD3]/60'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void processFile(f);
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="w-12 h-12 mx-auto rounded-xl bg-[#EDE9FE] text-[#5B3FD3] flex items-center justify-center mb-4">
            <FileUp className="w-6 h-6" />
          </div>

          <h2 className="font-display text-base font-bold text-[#0D152B]">
            {isAr
              ? 'اسحب وأفلت ملف الخطة الدراسية هنا'
              : 'Drag and drop your study plan file here'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {isAr ? 'الصيغ المدعومة: PDF · PNG · JPG (بحد أقصى 10 MB)' : 'Supported formats: PDF · PNG · JPG (max 10 MB)'}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={stage === 'uploading' || stage === 'processing'}
              className="rounded-xl bg-[#0D152B] hover:bg-[#162244] disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              {isAr ? 'تصفح الملفات' : 'Browse Files'}
            </button>
            <button
              type="button"
              onClick={() => void handleAddManualRow()}
              disabled={savingDraft}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#5B3FD3]/30 bg-[#F5F3FF] hover:bg-[#EDE9FE] px-4 py-2.5 text-sm font-semibold text-[#4A30B8] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {isAr ? 'إضافة مادة يدوياً' : 'Add Course Manually'}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* File Info & Real Status Indicator */}
        {selectedFile && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 text-[#5B3FD3]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0D152B] truncate">
                    {selectedFile.name}
                  </div>
                  <div className="text-xs text-slate-500 tabular-nums">
                    {selectedFile.size}
                    <span className="mx-1.5">·</span>
                    {selectedFile.type}
                  </div>
                </div>
              </div>

              <div className="text-xs font-medium text-[#5B3FD3] flex items-center gap-2">
                {stage === 'uploading' && (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isAr ? 'جارٍ قراءة الملف...' : 'Reading file...'}
                  </>
                )}
                {stage === 'processing' && (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isAr ? 'جارٍ استخراج المواد والعلامات عبر الذكاء الاصطناعي...' : 'Extracting courses and grades via server AI...'}
                  </>
                )}
                {stage === 'ready' && (
                  <span className="text-emerald-700 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {planConfirmed
                      ? isAr ? 'تم الاعتماد والحفظ في قاعدة البيانات' : 'Confirmed and saved'
                      : isAr ? 'تم الاستخراج — بانتظار المراجعة والتأكيد' : 'Ready — review and confirm required'}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Catalog notice if empty */}
      {catalog.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-5 py-3 text-xs text-amber-900">
          {isAr
            ? 'ملاحظة: لم يقم المسؤول برفع دليل المواد بعد. يمكنك حفظ موادك وتأكيدها الآن، وسيتم فحص الأهلية وبناء الجداول فور رفع الدليل.'
            : 'Note: The administrator has not uploaded the course catalog yet. You can still confirm your courses now; eligibility and schedule checks will run once the catalog is uploaded.'}
        </div>
      )}

      {/* Extracted Results Review Section */}
      {extractedRows.length > 0 && stage === 'ready' && (
        <>
          {/* Safety Gate Notice */}
          <div
            className={`rounded-xl border px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              unresolvedCount > 0
                ? 'border-amber-200 bg-amber-50 text-amber-900'
                : planConfirmed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-[#DDD6FE] bg-[#F5F3FF] text-[#3B268C]'
            }`}
          >
            <div className="flex items-start gap-3">
              {unresolvedCount > 0 ? (
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
              ) : (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-700" />
              )}
              <div className="text-xs sm:text-[13px] leading-relaxed">
                <div className="font-bold">
                  {unresolvedCount > 0
                    ? isAr
                      ? `يوجد ${unresolvedCount} صفوف تحتاج لتأكيدك قبل الاعتماد`
                      : `${unresolvedCount} item(s) need your confirmation or correction`
                    : planConfirmed
                    ? isAr
                      ? 'تم تأكيد خطتك الدراسية وحفظها في قاعدة البيانات.'
                      : 'Your study plan is confirmed and saved across Progress and Eligibility views.'
                    : isAr
                    ? 'تمت مراجعة كافة الصفوف. اضغط زر الاعتماد للسماح باستخدامها.'
                    : 'All rows are verified. Click Confirm Study Plan to save and use this data.'}
                </div>
                <p className="mt-0.5 opacity-85">
                  {isAr
                    ? 'قاعدة أمان: لا يتم تخمين القيم غير الواضحة ولا يُسمح باستخدام البيانات قبل تأكيد الطالب.'
                    : 'Safety rule: Unclear values are never guessed, and no extracted data is used before student confirmation.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleConfirm()}
              disabled={confirming || savingDraft || unresolvedCount > 0}
              className="rounded-xl bg-[#5B3FD3] hover:bg-[#4A30B8] disabled:bg-slate-300 disabled:text-slate-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
            >
              {confirming
                ? isAr ? 'جارٍ التأكيد...' : 'Confirming...'
                : planConfirmed
                ? isAr ? 'إعادة تأكيد الخطة' : 'Re-confirm Plan'
                : isAr ? 'تأكيد الخطة الدراسية' : 'Confirm Study Plan'}
            </button>
          </div>

          {/* Clarification Questions for Uncertain Items */}
          {unresolvedCount > 0 && (
            <section className="rounded-xl border border-amber-200 bg-white overflow-hidden">
              <div className="px-6 py-4 border-b border-amber-100 bg-amber-50/50 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-amber-700" />
                <h2 className="font-display text-sm font-bold text-[#0D152B]">
                  {isAr ? 'أسئلة تحتاج لإجابتك لتوضيح البيانات غير المؤكدة' : 'Clarification Questions for Uncertain Rows'}
                </h2>
              </div>
              <div className="divide-y divide-slate-100">
                {extractedRows
                  .filter((r) => !r.resolved)
                  .map((row) => (
                    <div key={row.id} className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-[#0D152B]">
                          <span className="font-mono">{row.rawCode || (isAr ? '(رمز مفقود)' : '(missing code)')}</span>
                          {row.rawName ? ` — ${row.rawName}` : ''}
                        </div>
                        <p className="mt-1 text-xs text-amber-800">
                          {isAr ? row.issueAr : row.issueEn}
                        </p>
                        <p className="mt-1 text-xs font-medium text-slate-700">
                          {isAr ? row.questionAr : row.questionEn}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {row.suggestedCode && (
                          <button
                            type="button"
                            onClick={() => void resolveSuggestedCode(row)}
                            className="rounded-lg bg-[#5B3FD3] hover:bg-[#4A30B8] px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                          >
                            {isAr ? `نعم، صحح إلى ${row.suggestedCode}` : `Use ${row.suggestedCode}`}
                          </button>
                        )}
                        {(!row.grade || !VALID_GRADE_OPTIONS.includes(row.grade.toUpperCase())) && (
                          <>
                            {['IP', 'W', 'F', 'D', 'C', 'B', 'A'].map((g) => (
                              <button
                                key={g}
                                type="button"
                                onClick={() => void resolveGradeChoice(row.id, g)}
                                className="rounded-lg border border-slate-300 bg-white hover:border-[#5B3FD3] hover:text-[#5B3FD3] px-2.5 py-1.5 text-xs font-mono font-semibold text-[#0D152B] transition-colors cursor-pointer"
                              >
                                {g}
                              </button>
                            ))}
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(row)}
                          className="rounded-lg border border-slate-300 bg-white hover:border-[#5B3FD3] px-3 py-1.5 text-xs font-semibold text-[#0D152B] transition-colors cursor-pointer"
                        >
                          {isAr ? 'تعديل' : 'Edit Row'}
                        </button>
                        {row.confidence === 'unmatched' && (
                          <button
                            type="button"
                            onClick={() => void removeRow(row.id)}
                            className="rounded-lg border border-red-300 bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-800 transition-colors cursor-pointer"
                          >
                            {isAr ? 'حذف السطر' : 'Remove Row'}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}

          {/* Extracted Courses Editable Table */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#0D152B]">
                {isAr ? 'المواد المستخرجة (قابلة للتعديل)' : 'Extracted Courses (Editable)'}
              </h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 tabular-nums">
                  {extractedRows.length} {isAr ? 'مواد' : 'rows'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleAddManualRow()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 hover:border-[#5B3FD3] px-2.5 py-1 text-xs font-semibold text-[#0D152B] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAr ? 'إضافة صف' : 'Add Row'}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-5 text-start">{isAr ? 'رمز المادة' : 'Course Code'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'اسم المادة' : 'Course Name'}</th>
                    <th className="py-3 px-4 text-end">{isAr ? 'الساعات' : 'Credits'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'الفصل' : 'Semester'}</th>
                    <th className="py-3 px-4 text-center">{isAr ? 'الدرجة' : 'Grade'}</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'حالة التحقق' : 'Verification'}</th>
                    <th className="py-3 px-5 text-end">{isAr ? 'إجراءات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {extractedRows.map((row) => {
                    const isEditing = editingId === row.id;
                    const flagged = !row.resolved;

                    return (
                      <tr
                        key={row.id}
                        className={
                          flagged
                            ? row.confidence === 'unmatched'
                              ? 'bg-red-50/60'
                              : 'bg-amber-50/60'
                            : 'hover:bg-slate-50/70'
                        }
                      >
                        <td className="py-3 px-5 font-mono font-semibold text-[#0D152B]">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDraft.code}
                              placeholder="CS101"
                              onChange={(e) => setEditDraft({ ...editDraft, code: e.target.value })}
                              className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono"
                            />
                          ) : (
                            row.rawCode || '—'
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-800">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDraft.name}
                              onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                              className="w-full min-w-[160px] rounded-lg border border-slate-300 px-2 py-1 text-xs"
                            />
                          ) : (
                            row.rawName || '—'
                          )}
                        </td>
                        <td className="py-3 px-4 text-end font-mono tabular-nums text-slate-700">
                          {isEditing ? (
                            <input
                              type="number"
                              min={1}
                              max={12}
                              value={editDraft.credits}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, credits: e.target.value })
                              }
                              className="w-16 rounded-lg border border-slate-300 px-2 py-1 text-xs text-end"
                            />
                          ) : (
                            row.credits ?? '—'
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editDraft.semester}
                              placeholder="Fall 2025"
                              onChange={(e) => setEditDraft({ ...editDraft, semester: e.target.value })}
                              className="w-28 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                            />
                          ) : (
                            row.semester || '—'
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-semibold text-[#0D152B]">
                          {isEditing ? (
                            <select
                              value={editDraft.grade}
                              onChange={(e) => setEditDraft({ ...editDraft, grade: e.target.value })}
                              className="w-20 rounded-lg border border-slate-300 px-1.5 py-1 text-xs text-center bg-white"
                            >
                              <option value="">—</option>
                              {VALID_GRADE_OPTIONS.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                          ) : (
                            row.grade || '—'
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs">
                          {row.resolved ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {catalog.length > 0
                                ? isAr ? 'مطابقة مع الدليل' : 'Verified & matched'
                                : isAr ? 'مكتملة للمراجعة' : 'Fields verified'}
                            </span>
                          ) : row.confidence === 'unmatched' ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {isAr ? 'غير موجودة بالدليل' : 'Unmatched in catalog'}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 font-medium text-amber-800">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              {isAr ? 'تحتاج إكمال/مراجعة' : 'Needs verification'}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-5 text-end">
                          {isEditing ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void saveEdit(row.id)}
                                className="p-1.5 rounded-lg text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                                aria-label="Save row"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                                aria-label="Cancel edit"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => startEdit(row)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#5B3FD3] hover:bg-[#F5F3FF] cursor-pointer"
                                aria-label="Edit row"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void removeRow(row.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                                aria-label="Delete row"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
