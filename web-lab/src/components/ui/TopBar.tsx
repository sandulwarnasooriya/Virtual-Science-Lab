import { Beaker, BookOpen, Camera, FileText, Languages, ListChecks, Microscope, Move3d, PencilRuler, Play, RotateCcw } from 'lucide-react';
import { useLab } from '../../store/labStore';
import { DOMAIN_META } from '../../lib/types';
import type { Experiment } from '../../lib/types';
import { t } from '../../i18n/strings';

export function TopBar({
  exp,
  onOpenReport,
}: {
  exp: Experiment;
  onOpenReport: () => void;
}) {
  const lang = useLab((s) => s.lang);
  const setLang = useLab((s) => s.setLang);
  const mode = useLab((s) => s.mode);
  const setMode = useLab((s) => s.setMode);
  const cameraView = useLab((s) => s.cameraView);
  const setCameraView = useLab((s) => s.setCameraView);
  const clearReadings = useLab((s) => s.clearReadings);
  const meta = DOMAIN_META[exp.domain];

  const camBtn = (id: 'bench' | 'closeup' | 'top' | 'side', Icon: typeof Move3d, label: string) => (
    <button
      key={id}
      data-testid={`cam-${id}`}
      onClick={() => setCameraView(id)}
      title={label}
      className={`btn px-2 py-1.5 ${cameraView === id ? 'bg-teal/15 text-teal border border-teal/50' : 'border border-transparent text-slate-400 hover:text-slate-200 hover:bg-panel2'}`}
    >
      <Icon size={14} />
    </button>
  );

  return (
    <header className="card mb-2 flex items-center gap-3 px-3 py-2">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <div
          className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border"
          style={{ borderColor: `${meta.color}55`, background: `${meta.color}14`, color: meta.color }}
        >
          <Beaker size={17} />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            <span style={{ color: meta.color }}>{meta[lang]}</span>
            <span>·</span>
            <span>
              {t('grade', lang)} {exp.grade} · {t('activity', lang)} {exp.activity_number}
            </span>
            <span>·</span>
            <span className="truncate">{exp.chapter_title[lang]}</span>
          </div>
          <h1 data-testid="exp-title" className={`truncate text-[15px] font-bold leading-tight text-white ${lang === 'si' ? 'font-si' : ''}`}>
            {exp.title[lang]}
          </h1>
        </div>
      </div>

      <div className="hidden items-center gap-0.5 rounded-lg border border-line bg-panel2/60 p-0.5 lg:flex" aria-label={t('cameraViews', lang)}>
        {camBtn('bench', Move3d, t('bench', lang))}
        {camBtn('closeup', Microscope, t('closeup', lang))}
        {camBtn('top', PencilRuler, t('top', lang))}
        {camBtn('side', Camera, t('side', lang))}
      </div>

      <div className="flex items-center gap-0.5 rounded-lg border border-line bg-panel2/60 p-0.5">
        <button
          data-testid="mode-guided"
          onClick={() => setMode('guided')}
          className={`btn px-2 py-1.5 text-[11px] ${mode === 'guided' ? 'bg-teal/15 text-teal' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <ListChecks size={13} /> {t('guided', lang)}
        </button>
        <button
          data-testid="mode-sandbox"
          onClick={() => setMode('sandbox')}
          className={`btn px-2 py-1.5 text-[11px] ${mode === 'sandbox' ? 'bg-teal/15 text-teal' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Play size={13} /> {t('sandbox', lang)}
        </button>
      </div>

      <button onClick={clearReadings} title={t('clear', lang)} data-testid="clear-readings" className="btn btn-ghost px-2 py-1.5">
        <RotateCcw size={13} />
      </button>
      <button onClick={onOpenReport} data-testid="open-report" className="btn btn-ghost px-2.5 py-1.5 text-[12px]">
        <FileText size={13} /> <span className="hidden xl:inline">{t('report', lang)}</span>
      </button>

      <div className="flex rounded-lg border border-line bg-[#0a1826] p-0.5" role="group" aria-label="Language">
        <button
          data-testid="lang-en"
          onClick={() => setLang('en')}
          className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${lang === 'en' ? 'bg-teal text-[#062020]' : 'text-slate-400 hover:text-slate-200'}`}
        >
          English
        </button>
        <button
          data-testid="lang-si"
          onClick={() => setLang('si')}
          className={`rounded-md px-2.5 py-1 text-[11px] font-bold font-si ${lang === 'si' ? 'bg-teal text-[#062020]' : 'text-slate-400 hover:text-slate-200'}`}
        >
          සිංහල
        </button>
      </div>
      <Languages size={13} className="hidden text-slate-500 xl:block" />
    </header>
  );
}
