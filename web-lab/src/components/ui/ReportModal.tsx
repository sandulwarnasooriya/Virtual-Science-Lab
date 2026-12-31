import { X, Printer } from 'lucide-react';
import { useLab } from '../../store/labStore';
import type { Experiment } from '../../lib/types';
import { runModel } from '../simulation-engines/models';
import { t } from '../../i18n/strings';

export function ReportModal({ exp, open, onClose }: { exp: Experiment; open: boolean; onClose: () => void }) {
  const lang = useLab((s) => s.lang);
  const readings = useLab((s) => s.readings);
  const proven = useLab((s) => s.proven);
  const controls = useLab((s) => s.controls);
  if (!open) return null;
  const out = runModel(exp.solver.id, readings.length ? readings[readings.length - 1].x : 0, controls);
  const when = new Date();

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-6 backdrop-blur-sm print:bg-white print:p-0" role="dialog" aria-modal="true">
      <div className="card max-h-[92vh] w-full max-w-2xl overflow-y-auto scroll-thin print:max-h-none print:shadow-none">
        <div className="sticky top-0 flex items-center gap-2 border-b border-line bg-panel/95 px-4 py-2.5 backdrop-blur print:static">
          <h2 className="text-[13px] font-bold text-white">{t('report', lang)}</h2>
          <button onClick={onClose} className="btn btn-ghost ml-auto px-2 py-1" aria-label="Close report">
            <X size={14} />
          </button>
          <button onClick={() => window.print()} className="btn btn-primary px-2.5 py-1 text-[11px]">
            <Printer size={13} /> {t('printReport', lang)}
          </button>
        </div>
        <div className="space-y-3 p-4 text-[12px] text-slate-300">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                {t('grade', lang)} {exp.grade} · {exp.chapter_title[lang]} · {t('activity', lang)} {exp.activity_number}
              </div>
              <div className={`text-[16px] font-bold text-white ${lang === 'si' ? 'font-si' : ''}`}>{exp.title[lang]}</div>
            </div>
            <div className="text-right text-[10px] text-slate-500">
              <div>{when.toLocaleDateString()}</div>
              <div>{exp.id}</div>
            </div>
          </div>
          <div className="rounded-lg border border-line bg-panel2/50 p-3">
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{lang === 'si' ? 'විද්‍යාත්මක නියමය' : 'Scientific law'}</div>
            <p className={lang === 'si' ? 'font-si' : ''}>{exp.theory_and_proof.scientific_law[lang]}</p>
            <div className="mt-1 font-mono text-teal">{exp.theory_and_proof.mathematical_formula}</div>
          </div>
          <div>
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{t('procedure', lang)}</div>
            <ol className="list-decimal space-y-0.5 pl-5 text-slate-400">
              {exp.steps.map((s) => (
                <li key={s.step_no} className={lang === 'si' ? 'font-si' : ''}>
                  {lang === 'si' ? s.instruction_si : s.instruction_en}
                </li>
              ))}
            </ol>
          </div>
          <div>
            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{t('dataLogger', lang)}</div>
            {readings.length ? (
              <table className="data-table w-full rounded border border-line">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{exp.theory_and_proof.independent_variable.symbol} ({exp.theory_and_proof.independent_variable.unit})</th>
                    <th>{exp.theory_and_proof.dependent_variable.symbol} ({out.unitY})</th>
                  </tr>
                </thead>
                <tbody>
                  {readings.map((r) => (
                    <tr key={r.i}>
                      <td>{r.i}</td>
                      <td>{r.x.toFixed(2)}</td>
                      <td>{r.y}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-slate-500">{t('noReadings', lang)}</p>
            )}
          </div>
          <div className={`rounded-lg border px-3 py-2 ${proven?.proven ? 'border-good/50 bg-good/10 text-emerald-100' : 'border-line bg-panel2/40 text-slate-400'}`}>
            <div className="text-[11px] font-bold">{proven?.proven ? `✅ ${t('proven', lang)}` : `◻ ${t('notProven', lang)}`}</div>
            <div className="mt-0.5 text-[11px]">
              {t('pctError', lang)}: {proven?.pctError != null ? `${proven.pctError.toFixed(2)}%` : '—'} · {t('slope', lang)}: {proven?.slope?.toFixed(3) ?? '—'} · {t('theoryVal', lang)}: {proven?.expected != null ? Number(proven.expected).toFixed(3) : '—'}
            </div>
            {proven?.note && <p className={`mt-1 text-[11px] ${lang === 'si' ? 'font-si' : ''}`}>{proven.note[lang]}</p>}
          </div>
          <div className="text-[10px] text-slate-500">{exp.expected_observations[lang]}</div>
        </div>
      </div>
    </div>
  );
}
