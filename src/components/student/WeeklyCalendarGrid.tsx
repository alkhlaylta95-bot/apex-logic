import React from 'react';
import { timeToMinutes } from '../../services/ruleEngine';
import type { DayCode, GeneratedSchedule, Language } from '../../types';
import { dayLabel } from '../../utils/i18n';

interface WeeklyCalendarGridProps {
  schedule: GeneratedSchedule;
  lang: Language;
}

const DAYS: DayCode[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
const START_HOUR = 8;
const END_HOUR = 18;
const HOUR_HEIGHT = 56; // px per hour

const BLOCK_PALETTE = [
  'bg-[#EDE9FE] border-[#7C3AED] text-[#2E1065]',
  'bg-[#E0E7FF] border-[#4338CA] text-[#1E1B4B]',
  'bg-[#DBEAFE] border-[#1D4ED8] text-[#172554]',
  'bg-[#E2E8F0] border-[#334155] text-[#0F172A]',
  'bg-[#D1FAE5] border-[#047857] text-[#064E3B]',
  'bg-[#FCE7F3] border-[#BE185D] text-[#500724]',
];

export const WeeklyCalendarGrid: React.FC<WeeklyCalendarGridProps> = ({ schedule, lang }) => {
  const hours = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i);
  const totalHeight = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

  const colorMap = new Map<string, string>();
  schedule.items.forEach((item, index) => {
    colorMap.set(item.course.code, BLOCK_PALETTE[index % BLOCK_PALETTE.length]);
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
      <div className="min-w-[680px]">
        {/* Day Header */}
        <div className="grid grid-cols-[64px_repeat(5,1fr)] border-b border-slate-200 bg-slate-50/80">
          <div className="py-3 px-2 text-center text-[11px] font-semibold text-slate-500">
            {lang === 'ar' ? 'الوقت' : 'Time'}
          </div>
          {DAYS.map((day) => {
            const isFree = !schedule.daysUsed.includes(day);
            return (
              <div
                key={day}
                className={`py-3 px-2 text-center border-s border-slate-200 text-xs font-bold ${
                  isFree ? 'text-emerald-700 bg-emerald-50/40' : 'text-[#0D152B]'
                }`}
              >
                <div>{dayLabel(day, lang)}</div>
                {isFree && (
                  <div className="text-[10px] font-medium text-emerald-700 mt-0.5">
                    {lang === 'ar' ? 'يوم فاضي' : 'Free day'}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Time Grid Body */}
        <div className="grid grid-cols-[64px_repeat(5,1fr)] relative" style={{ height: `${totalHeight}px` }}>
          {/* Hour Labels */}
          <div className="relative bg-slate-50/40">
            {hours.slice(0, -1).map((h) => (
              <div
                key={h}
                className="absolute w-full text-[11px] font-mono text-slate-500 tabular-nums text-end pe-2 -mt-2"
                style={{ top: `${(h - START_HOUR) * HOUR_HEIGHT}px` }}
              >
                {String(h).padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* Day Columns */}
          {DAYS.map((day) => {
            const dayItems = schedule.items.filter((item) => item.section.days.includes(day));
            return (
              <div key={day} className="relative border-s border-slate-200">
                {/* Horizontal Hour Lines */}
                {hours.slice(0, -1).map((h) => (
                  <div
                    key={h}
                    className="absolute inset-x-0 border-t border-slate-100"
                    style={{ top: `${(h - START_HOUR) * HOUR_HEIGHT}px` }}
                  />
                ))}

                {/* Course Blocks */}
                {dayItems.map((item) => {
                  const startMin = timeToMinutes(item.section.startTime);
                  const endMin = timeToMinutes(item.section.endTime);
                  const top = ((startMin - START_HOUR * 60) / 60) * HOUR_HEIGHT;
                  const height = Math.max(36, ((endMin - startMin) / 60) * HOUR_HEIGHT - 2);
                  const colorClass = colorMap.get(item.course.code) || BLOCK_PALETTE[0];

                  return (
                    <div
                      key={`${item.section.id}-${day}`}
                      className={`absolute inset-x-1 rounded-lg border px-2 py-1.5 overflow-hidden ${colorClass}`}
                      style={{ top: `${top}px`, height: `${height}px` }}
                      title={`${item.course.code} Sec ${item.section.sectionNumber} · ${item.section.startTime}–${item.section.endTime} · ${item.section.room}`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-mono font-bold leading-tight">
                        <span className="truncate">{item.course.code}</span>
                        <span className="opacity-75 shrink-0">#{item.section.sectionNumber}</span>
                      </div>
                      <div className="text-[10.5px] font-medium truncate leading-tight mt-0.5">
                        {lang === 'ar' ? item.course.nameAr : item.course.nameEn}
                      </div>
                      <div className="text-[10px] font-mono tabular-nums opacity-80 truncate mt-0.5">
                        {item.section.startTime}–{item.section.endTime} · {item.section.room}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
