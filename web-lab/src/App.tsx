import { useMemo, useState } from 'react';
import { BookOpen, FlaskConical, GraduationCap } from 'lucide-react';
import { EXPERIMENTS, useLab } from './store/labStore';
import type { Experiment } from './lib/types';
import { Sidebar } from './components/ui/Sidebar';
import { TopBar } from './components/ui/TopBar';
import { TheoryPanel } from './components/ui/TheoryPanel';
import { GuidePanel } from './components/ui/GuidePanel';
import { Telemetry } from './components/ui/Telemetry';
import { ReportModal } from './components/ui/ReportModal';
import { FontFixture } from './components/ui/FontFixture';
import { LabCanvas } from './components/lab-environment/LabCanvas';
import { t } from './i18n/strings';

export default function App() {
  const lang = useLab((s) => s.lang);
  const activeId = useLab((s) => s.activeId);
  const fontPassed = useLab((s) => s.fontFixturePassed);
  const [reportOpen, setReportOpen] = useState(false);
  const exp = useMemo<Experiment>(() => EXPERIMENTS.find((e) => e.id === activeId) ?? EXPERIMENTS[0], [activeId]);

  return (
    <div className="flex h-screen flex-col overflow-hidden p-2.5">
      <FontFixture />
      {!fontPassed && (
        <div className="mb-1.5 rounded-lg border border-amber/40 bg-amber/10 px-3 py-1 text-[11px] text-amber" data-testid="font-warning">
          Sinhala webfont not ready — glyphs may be incomplete while loading.
        </div>
      )}
      <TopBar exp={exp} onOpenReport={() => setReportOpen(true)} />
      <div className="flex min-h-0 flex-1 gap-2.5">
        <Sidebar />
        <main className="relative min-h-0 min-w-0 flex-1">
          <div className="absolute inset-0 overflow-hidden rounded-2xl border border-line/70">
            <LabCanvas exp={exp} />
            {/* vignette overlay labels */}
            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-xl border border-line/60 bg-[#081420]/80 px-2.5 py-1.5 backdrop-blur">
              <FlaskConical size={13} className="text-teal" />
              <div className="text-[10px] leading-tight text-slate-400">
                <div className="font-bold text-slate-200">{t('appTitle', lang)}</div>
                <div>{t('appSubtitle', lang)}</div>
              </div>
              <GraduationCap size={13} className="ml-1 text-amber" />
            </div>
            <div className="pointer-events-none absolute right-3 top-3 rounded-lg border border-line/60 bg-[#081420]/70 px-2.5 py-1 font-mono text-[9px] text-slate-500 backdrop-blur">
              drag to orbit · scroll to zoom
            </div>
            <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg border border-line/60 bg-[#081420]/80 px-2.5 py-1 text-[9.5px] text-slate-500 backdrop-blur">
              <BookOpen size={11} className="text-amber" />
              {(() => {
                const src = exp.source;
                // prefer the English volume; fall back to the Sinhala volume,
                // then to the chapter title so the pill is never blank
                const pick = src.book_en
                  ? { book: src.book_en, page: src.page_en }
                  : src.book_si
                    ? { book: src.book_si, page: src.page_si }
                    : null;
                if (!pick?.book) return `G${exp.grade} · ${exp.chapter_title[lang]}`;
                const vol = pick.book.replace('.pdf', '').replace(/_/g, ' ');
                return pick.page ? `${vol} · p.${pick.page}` : vol;
              })()}
            </div>
          </div>
        </main>
        <div className="flex w-[340px] shrink-0 flex-col gap-2.5 overflow-hidden">
          <div className="min-h-0 flex-[1.25]">
            <TheoryPanel exp={exp} />
          </div>
          <div className="min-h-0 flex-[1]">
            <GuidePanel exp={exp} />
          </div>
        </div>
        <div className="flex min-h-0 w-[372px] shrink-0 flex-col">
          <Telemetry exp={exp} />
        </div>
      </div>
      <ReportModal exp={exp} open={reportOpen} onClose={() => setReportOpen(false)} />
    </div>
  );
}
