import React, { useMemo, useState, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, BookOpen } from 'lucide-react';
import { REGISTRATION_RULES } from '../../data/registrationGuide';
import type { Language } from '../../types';

interface RegistrationGuideViewProps {
  lang: Language;
  focusRuleId?: string | null;
  onClearFocus: () => void;
}

export const RegistrationGuideView: React.FC<RegistrationGuideViewProps> = ({
  lang,
  focusRuleId,
  onClearFocus,
}) => {
  const isAr = lang === 'ar';
  const [query, setQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<string[]>(['R1', 'R4']);

  useEffect(() => {
    if (focusRuleId) {
      setExpandedIds((prev) => (prev.includes(focusRuleId) ? prev : [...prev, focusRuleId]));
      setTimeout(() => {
        const el = document.getElementById(`rule-${focusRuleId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
      onClearFocus();
    }
  }, [focusRuleId, onClearFocus]);

  const toggleRule = (id: string) => {
    setExpandedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const expandAll = () => setExpandedIds(REGISTRATION_RULES.map((r) => r.id));
  const collapseAll = () => setExpandedIds([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return REGISTRATION_RULES;
    return REGISTRATION_RULES.filter(
      (r) =>
        r.id.toLowerCase().includes(q) ||
        r.article.toLowerCase().includes(q) ||
        r.titleEn.toLowerCase().includes(q) ||
        r.titleAr.includes(q) ||
        r.summaryEn.toLowerCase().includes(q) ||
        r.summaryAr.includes(q) ||
        r.detailsEn.toLowerCase().includes(q) ||
        r.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0D152B] tracking-tight">
            {isAr ? 'دليل التسجيل والقواعد الرسمية (R1–R9)' : 'Registration Guide (Rules R1–R9)'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {isAr
              ? 'ابحث في جميع قواعد التسجيل التسع المعتمدة في APEX LOGIC للتحقق من الأهلية وبناء الجداول.'
              : 'Searchable reference of all nine registration rules enforced across eligibility checks and schedule suggestions.'}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs shrink-0">
          <button
            type="button"
            onClick={expandAll}
            className="font-semibold text-[#5B3FD3] hover:underline cursor-pointer"
          >
            {isAr ? 'توسيع الكل' : 'Expand all'}
          </button>
          <span className="text-slate-300">|</span>
          <button
            type="button"
            onClick={collapseAll}
            className="font-semibold text-slate-600 hover:text-[#0D152B] cursor-pointer"
          >
            {isAr ? 'طي الكل' : 'Collapse all'}
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث مثل: متطلب سابق، R4، تعارض، مقاعد، ساعات، إنذار...'
                : 'Search rules (e.g., prerequisite, R4, overlap, seats, probation, hard courses)...'
            }
            className="w-full rounded-lg border border-slate-200 bg-slate-50 focus:bg-white ps-10 pe-4 py-2.5 text-sm text-[#0D152B] focus:outline-none focus:ring-2 focus:ring-[#5B3FD3]/25 focus:border-[#5B3FD3]"
          />
        </div>
      </div>

      {/* Rules Accordion */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            {isAr ? 'لم يتم العثور على قواعد مطابقة لبحثك.' : 'No registration rules match your search.'}
          </div>
        ) : (
          filtered.map((rule) => {
            const isOpen = expandedIds.includes(rule.id);
            return (
              <article
                key={rule.id}
                id={`rule-${rule.id}`}
                className={`rounded-xl border bg-white overflow-hidden transition-colors ${
                  isOpen ? 'border-[#5B3FD3]/50' : 'border-slate-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleRule(rule.id)}
                  className="w-full text-start px-6 py-4 flex items-start justify-between gap-4 hover:bg-slate-50/60 transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#5B3FD3]">{rule.id}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="text-slate-500 font-medium">{rule.article}</span>
                    </div>
                    <h2 className="mt-1 font-display text-[15.5px] font-bold text-[#0D152B]">
                      {isAr ? rule.titleAr : rule.titleEn}
                    </h2>
                    <p className="mt-1 text-sm text-slate-700 leading-relaxed">
                      {isAr ? rule.summaryAr : rule.summaryEn}
                    </p>
                  </div>

                  <span className="p-1 text-slate-400 shrink-0 mt-1">
                    {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-5 pt-3 border-t border-slate-100 bg-slate-50/60 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs leading-relaxed">
                    <div>
                      <div className="font-semibold text-[#0D152B] mb-1.5 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-[#5B3FD3]" />
                        {isAr ? 'شرح القاعدة' : 'Policy Explanation'}
                      </div>
                      <p className="text-slate-700">{isAr ? rule.detailsAr : rule.detailsEn}</p>
                    </div>
                    <div>
                      <div className="font-semibold text-[#0D152B] mb-1.5">
                        {isAr ? 'مثال تطبيقي' : 'Practical Example'}
                      </div>
                      <p className="text-slate-700 rounded-lg border border-slate-200 bg-white p-3">
                        {isAr ? rule.exampleAr : rule.exampleEn}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
};
