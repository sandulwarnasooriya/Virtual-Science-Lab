import { Check, ChevronLeft, ChevronRight, ListChecks } from 'lucide-react';
import type { Experiment } from '../../lib/types';
import { useLab } from '../../store/labStore';
import { t } from '../../i18n/strings';

export function GuidePanel({ exp }: { exp: Experiment }) {
  const lang = useLab((s) => s.lang);
  const step = useLab((s) => s.step);
  const setStep = useLab((s) => s.setStep);
  const steps = exp.steps;

  return (
    <section data-testid="guide-panel" className="card flex h-full min-h-0 flex-col overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line/70 px-3 py-2">
        <ListChecks size={14} className="text-teal" />
        <span className="text-[12px] font-bold uppercase tracking-wider text-slate-200">{t('procedure', lang)}</span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">
          {step}/{steps.length}
        </span>
      </div>
      <ol className="scroll-thin flex-1 overflow-y-auto">
        {steps.map((s) => {
          const active = s.step_no === step;
          const done = s.step_no < step;
          return (
            <li
              key={s.step_no}
              data-testid={`guide-step-${s.step_no}`}
              onClick={() => setStep(s.step_no)}
              className={`cursor-pointer border-b border-line/40 px-3 py-2 transition-colors ${active ? 'step-active' : 'hover:bg-panel2/50'}`}
            >
              <div className="flex items-start gap-2">
                <span
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${
                    done
                      ? 'border-good/60 bg-good/15 text-good'
                      : active
                        ? 'border-teal bg-teal/20 text-teal'
                        : 'border-line text-slate-500'
                  }`}
                >
                  {done ? <Check size={11} /> : s.step_no}
                </span>
                <p className={`text-[12px] leading-snug ${active ? 'text-white' : done ? 'text-slate-400' : 'text-slate-300'} ${lang === 'si' ? 'font-si' : ''}`}>
                  {lang === 'si' ? s.instruction_si : s.instruction_en}
                </p>
              </div>
              {active && (
                <div className="mt-1.5 flex items-center gap-1 pl-7">
                  <span className="chip border-violet/30 bg-violet/10 font-mono text-[8.5px] text-violet">{s.required_action}</span>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex items-center gap-1.5 border-t border-line/70 p-2">
        <button
          data-testid="guide-prev"
          onClick={() => setStep(Math.max(1, step - 1))}
          disabled={step <= 1}
          className="btn btn-ghost flex-1 py-1 text-[11px]"
        >
          <ChevronLeft size={13} /> {t('prevStep', lang)}
        </button>
        <button
          data-testid="guide-next"
          onClick={() => setStep(Math.min(steps.length, step + 1))}
          disabled={step >= steps.length}
          className="btn btn-primary flex-1 py-1 text-[11px]"
        >
          {t('nextStep', lang)} <ChevronRight size={13} />
        </button>
      </div>
    </section>
  );
}
