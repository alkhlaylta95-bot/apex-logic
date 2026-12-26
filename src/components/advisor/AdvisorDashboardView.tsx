import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  CalendarRange,
  MessageSquareText,
  UserRound,
  Loader2,
} from 'lucide-react';
import type { AdvisorPortalRequest, AdvisorReviewStatus, Language } from '../../types';
import { dayLabel } from '../../utils/i18n';

interface AdvisorDashboardViewProps {
  lang: Language;
  requests: AdvisorPortalRequest[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onDecide: (
    anonymousCode: string,
    requestId: string,
    decision: 'approved' | 'rejected',
    reply: string
  ) => Promise<void>;
}

export const AdvisorDashboardView: React.FC<AdvisorDashboardViewProps> = ({
  lang,
  requests,
  loading,
  onRefresh,
  onDecide,
}) => {
  const isAr = lang === 'ar';
  const [filter, setFilter] = useState<'all' | AdvisorReviewStatus>('all');
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of requests) {
      if (r.status === 'approved') approved += 1;
      else if (r.status === 'rejected') rejected += 1;
      else pending += 1;
    }
    return { all: requests.length, pending, approved, rejected };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const handleDecision = async (req: AdvisorPortalRequest, decision: 'approved' | 'rejected') => {
    const key = `${req.anonymousCode}:${req.id}`;
    const replyText =
      replies[key] !== undefined ? replies[key] : req.advisorReply || '';
    setBusyKey(`${key}:${decision}`);
    try {
      await onDecide(req.anonymousCode, req.id, decision, replyText);
    } finally {
      setBusyKey(null);
    }
  };

  const renderStatus = (status: AdvisorReviewStatus) => {
    if (status === 'approved') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          {isAr ? 'مقبول' : 'Approved'}
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5" />
          {isAr ? 'مرفوض' : 'Rejected'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 whitespace-nowrap">
        <Clock className="w-3.5 h-3.5" />
        {isAr ? 'قيد الانتظار' : 'Pending'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
            {isAr ? 'طلبات المراجعة الأكاديمية' : 'Academic Review Requests'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAr
              ? 'راجع طلبات الطلاب والجداول المقترحة وأرسل قرارك مباشرة إلى إشعارات الطالب.'
              : 'Review student notes and proposed schedules, then send your decision directly to student notifications.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-[#5B3FD3] px-4 py-2 text-xs font-semibold text-[#0D152B] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 text-[#5B3FD3] ${loading ? 'animate-spin' : ''}`} />
          {isAr ? 'تحديث الطلبات' : 'Refresh'}
        </button>
      </div>

      {/* Compact Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(
          [
            { id: 'all', labelAr: 'إجمالي الطلبات', labelEn: 'Total', value: counts.all, color: 'text-[#0D152B]' },
            { id: 'pending', labelAr: 'قيد الانتظار', labelEn: 'Pending', value: counts.pending, color: 'text-amber-700' },
            { id: 'approved', labelAr: 'مقبول', labelEn: 'Approved', value: counts.approved, color: 'text-emerald-700' },
            { id: 'rejected', labelAr: 'مرفوض', labelEn: 'Rejected', value: counts.rejected, color: 'text-red-700' },
          ] as const
        ).map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                active
                  ? 'border-[#5B3FD3] bg-[#F5F3FF]/60 ring-1 ring-[#5B3FD3]/25'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="text-xs font-medium text-slate-500">
                {isAr ? item.labelAr : item.labelEn}
              </div>
              <div className={`mt-1 font-display text-2xl font-bold tabular-nums ${item.color}`}>
                {item.value}
              </div>
            </button>
          );
        })}
      </div>

      {/* Requests List */}
      {filteredRequests.length === 0 ? (
        <section className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
            <MessageSquareText className="w-6 h-6" />
          </div>
          <h2 className="font-display text-base font-bold text-[#0D152B]">
            {isAr ? 'لا توجد طلبات مراجعة حالياً' : 'No student requests found'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            {filter === 'all'
              ? isAr
                ? 'عندما يرسل أحد الطلاب طلب مراجعة مرشد أكاديمي سيظهر هنا مباشرة.'
                : 'When students submit an advisor review request, it will appear here immediately.'
              : isAr
              ? 'لا توجد طلبات مطابقة للحالة المحددة.'
              : 'No requests match the selected status filter.'}
          </p>
        </section>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => {
            const key = `${req.anonymousCode}:${req.id}`;
            const replyValue =
              replies[key] !== undefined ? replies[key] : req.advisorReply || '';
            const isApproving = busyKey === `${key}:approved`;
            const isRejecting = busyKey === `${key}:rejected`;
            const isBusy = isApproving || isRejecting;
            const dateLabel = new Date(req.submittedAt).toLocaleString(
              isAr ? 'ar-EG' : 'en-US',
              {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              }
            );

            return (
              <section
                key={key}
                className="rounded-xl border border-slate-200 bg-white overflow-hidden"
              >
                {/* Request Header */}
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#EDE9FE] text-[#5B3FD3] flex items-center justify-center shrink-0">
                      <UserRound className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0D152B] truncate font-mono tabular-nums">
                        {isAr ? `طالب #${req.anonymousCode}` : `Student #${req.anonymousCode}`}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span>{req.major}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{dateLabel}</span>
                      </div>
                    </div>
                  </div>
                  {renderStatus(req.status)}
                </div>

                {/* Request Body */}
                <div className="p-5 space-y-4">
                  {/* Student Note */}
                  <div>
                    <div className="text-xs font-semibold text-slate-500 mb-1">
                      {isAr ? 'ملاحظة الطالب' : 'Student Note'}
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#0D152B] leading-relaxed">
                      {req.studentNote || (isAr ? 'لا توجد ملاحظة نصية مرفقة.' : 'No note provided.')}
                    </div>
                  </div>

                  {/* Proposed Schedule */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                        <CalendarRange className="w-4 h-4 text-[#5B3FD3]" />
                        <span>{isAr ? 'الجدول المقترح' : 'Proposed Schedule'}</span>
                      </div>
                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-[#0D152B]">{req.scheduleLabel}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span className="font-mono font-semibold text-[#5B3FD3] tabular-nums">
                          {req.requestedCredits} {isAr ? 'ساعة' : 'cr'}
                        </span>
                        {req.type === 'overload_18_plus' && (
                          <span className="ms-2 rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">
                            {isAr ? 'تجاوز 18 ساعة (R4)' : 'Overload (R4)'}
                          </span>
                        )}
                      </div>
                    </div>

                    {req.courses && req.courses.length > 0 ? (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                              <th className="py-2 px-3 text-start">{isAr ? 'الرمز' : 'Code'}</th>
                              <th className="py-2 px-3 text-start">{isAr ? 'المادة' : 'Course'}</th>
                              <th className="py-2 px-3 text-center">{isAr ? 'الشعبة' : 'Sec'}</th>
                              <th className="py-2 px-3 text-start">{isAr ? 'الأيام والوقت' : 'Days & Time'}</th>
                              <th className="py-2 px-3 text-end">{isAr ? 'الساعات' : 'Credits'}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {req.courses.map((course, idx) => (
                              <tr key={`${course.code}-${course.sectionNumber}-${idx}`}>
                                <td className="py-2 px-3 font-mono font-semibold text-[#0D152B] whitespace-nowrap">
                                  {course.code}
                                </td>
                                <td className="py-2 px-3 text-slate-800">
                                  {isAr ? course.nameAr || course.nameEn : course.nameEn}
                                </td>
                                <td className="py-2 px-3 text-center font-mono text-slate-600">
                                  {course.sectionNumber || '—'}
                                </td>
                                <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                                  {course.days.length > 0
                                    ? `${course.days.map((d) => dayLabel(d, lang)).join('/')} · ${course.startTime}–${course.endTime}`
                                    : '—'}
                                </td>
                                <td className="py-2 px-3 text-end font-mono tabular-nums text-slate-700">
                                  {course.credits}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-dashed border-slate-200 px-3.5 py-2.5 text-xs text-slate-500">
                        {isAr
                          ? 'لم يُرفق جدول مواد محدد مع هذا الطلب.'
                          : 'No specific course schedule was attached to this request.'}
                      </div>
                    )}
                  </div>

                  {/* Reply Box & Decision Buttons */}
                  <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div>
                      <label
                        htmlFor={`reply-${key}`}
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        {isAr ? 'رد المرشد للطالب' : 'Advisor Reply'}
                      </label>
                      <textarea
                        id={`reply-${key}`}
                        rows={2}
                        value={replyValue}
                        onChange={(e) =>
                          setReplies((prev) => ({ ...prev, [key]: e.target.value }))
                        }
                        placeholder={
                          isAr
                            ? 'اكتب ردك أو ملاحظتك للطالب (سيصل في الإشعارات)...'
                            : 'Write a reply or feedback for the student (sent via notifications)...'
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/30 focus:border-[#5B3FD3] resize-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-[11.5px] text-slate-500">
                        {req.decidedAt && (
                          <span>
                            {isAr ? 'آخر تحديث: ' : 'Last updated: '}
                            <span className="tabular-nums">
                              {new Date(req.decidedAt).toLocaleString(isAr ? 'ar-EG' : 'en-US')}
                            </span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(req, 'rejected')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-4 py-2 text-xs font-semibold text-red-700 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {isRejecting ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5" />
                          )}
                          {isAr ? 'رفض' : 'Reject'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDecision(req, 'approved')}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B3FD3] hover:bg-[#4A30B8] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
                        >
                          {isApproving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {isAr ? 'قبول' : 'Approve'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
