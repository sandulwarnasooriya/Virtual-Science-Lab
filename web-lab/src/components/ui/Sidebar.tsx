import { useMemo, useState } from 'react';
import { Search, FlaskConical, ChevronDown } from 'lucide-react';
import { EXPERIMENTS, useLab } from '../../store/labStore';
import { DOMAIN_META, type Domain } from '../../lib/types';
import { t } from '../../i18n/strings';

export function Sidebar({ open = true }: { open?: boolean }) {
  const lang = useLab((s) => s.lang);
  const activeId = useLab((s) => s.activeId);
  const setActive = useLab((s) => s.setActive);
  const [q, setQ] = useState('');
  const [grade, setGrade] = useState<0 | 10 | 11>(0);
  const [domain, setDomain] = useState<'ALL' | Domain>('ALL');

  const list = useMemo(
    () =>
      EXPERIMENTS.filter((e) => {
        if (grade && e.grade !== grade) return false;
        if (domain !== 'ALL' && e.domain !== domain) return false;
        if (!q.trim()) return true;
        const hay = `${e.title.en} ${e.title.si} ${e.id} ${e.chapter_title.en} ${e.activity_number}`.toLowerCase();
        return hay.includes(q.toLowerCase());
      }),
    [q, grade, domain],
  );

  if (!open) return null;
  return (
    <aside className="card sticky top-0 flex h-full min-h-0 w-[318px] shrink-0 flex-col self-start overflow-hidden" aria-label="Experiment library">
      <div className="border-b border-line/70 p-3">
        <div className="mb-2 flex items-center gap-2">
          <FlaskConical size={16} className="text-teal" />
          <span className="text-[13px] font-bold tracking-wide text-slate-100">{t('experiments', lang)}</span>
          <span className="ml-auto rounded-full bg-teal/10 px-2 py-0.5 font-mono text-[10px] text-teal">
            {list.length}/{EXPERIMENTS.length}
          </span>
        </div>
        <div className="relative">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-2 text-slate-500" />
          <input
            data-testid="search-experiments"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('searchPlaceholder', lang)}
            className="w-full rounded-lg border border-line bg-[#0a1826] py-1.5 pl-8 pr-2 text-[12px] text-slate-200 placeholder:text-slate-500 focus:border-teal/60 focus:outline-none"
          />
        </div>
        <div className="mt-2 flex gap-1.5">
          {([0, 10, 11] as const).map((g) => (
            <button
              key={g}
              onClick={() => setGrade(g)}
              className={`chip transition-colors ${grade === g ? 'border-teal/60 bg-teal/15 text-teal' : 'border-line bg-panel2 text-slate-400 hover:text-slate-200'}`}
            >
              {g === 0 ? t('allGrades', lang) : `${t('grade', lang)} ${g}`}
            </button>
          ))}
        </div>
        <div className="mt-2">
          <div className="relative">
            <select
              value={domain}
              onChange={(e) => setDomain(e.target.value as 'ALL' | Domain)}
              className="w-full appearance-none rounded-lg border border-line bg-[#0a1826] px-2 py-1.5 pr-7 text-[12px] text-slate-200 focus:border-teal/60 focus:outline-none"
            >
              <option value="ALL">{t('allDomains', lang)}</option>
              {(Object.keys(DOMAIN_META) as Domain[]).map((d) => (
                <option key={d} value={d}>
                  {DOMAIN_META[d][lang]} ({EXPERIMENTS.filter((e) => e.domain === d).length})
                </option>
              ))}
            </select>
            <ChevronDown size={13} className="pointer-events-none absolute right-2 top-2 text-slate-500" />
          </div>
        </div>
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto p-2">
        {(['PHYSICS_MECHANICS', 'PHYSICS_OPTICS', 'PHYSICS_ELECTRICITY', 'PHYSICS_THERMAL',
          'CHEMISTRY_REACTION', 'CHEMISTRY_TITRATION', 'CHEMISTRY_ELECTRO',
          'BIOLOGY_MICROSCOPY', 'BIOLOGY_PHYSIOLOGY'] as Domain[]).map((d) => {
          const items = list.filter((e) => e.domain === d);
          if (!items.length) return null;
          const meta = DOMAIN_META[d];
          return (
            <div key={d} className="mb-1.5">
              <div className="z-10 flex items-center gap-1.5 bg-[#0e1c2b] px-1.5 py-1">
                <span style={{ color: meta.color }} className="text-[11px]">{meta.icon}</span>
                <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: meta.color }}>
                  {meta[lang]}
                </span>
                <span className="ml-auto font-mono text-[9px] text-slate-500">{items.length}</span>
              </div>
              {items.map((e) => {
                const active = e.id === activeId;
                return (
                  <button
                    key={e.id}
                    data-testid={`exp-${e.id}`}
                    data-experiment-id={e.id}
                    onClick={() => setActive(e.id)}
                    title={`${e.id} · ${e.chapter_title[lang]} · p.${e.source.page_en ?? e.source.page_si ?? '—'}`}
                    className={`mb-0.5 w-full rounded-lg border px-2 py-1.5 text-left transition-colors ${
                      active
                        ? 'border-teal/60 bg-teal/10 shadow-[inset_0_0_18px_rgba(39,211,192,.08)]'
                        : 'border-transparent hover:border-line hover:bg-panel2/70'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#0a1826] px-1 py-[1px] font-mono text-[9px] text-slate-400">
                        G{e.grade} · {e.activity_number}
                      </span>
                      <span className={`ml-auto chip border-transparent px-1 py-0 text-[8.5px] ${
                        e.solver.kind === 'FULL' ? 'bg-good/15 text-good'
                        : e.solver.kind === 'MEDIUM' ? 'bg-amber/15 text-amber'
                        : 'bg-violet/15 text-violet'
                      }`}>
                        {e.solver.kind}
                      </span>
                    </div>
                    <div className={`mt-0.5 text-[12px] font-semibold leading-snug ${active ? 'text-white' : 'text-slate-300'}`}>
                      {e.title[lang]}
                    </div>
                  </button>
                );
              })}
            </div>
          );
        })}
        {list.length === 0 && (
          <div className="p-4 text-center text-[12px] text-slate-500">
            {lang === 'si' ? 'ප්‍රතිඵල නොමැත' : 'No experiments match the filters.'}
          </div>
        )}
      </div>
      <div className="border-t border-line/70 px-3 py-2 text-[10px] text-slate-500">
        {EXPERIMENTS.length} {t('totalExpr', lang)}
      </div>
    </aside>
  );
}
