import { useEffect, useMemo } from 'react';
import { Activity, Award, BookMarked, LineChart, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import {
  CartesianGrid, Legend, Line, LineChart as RLineChart, ReferenceLine, ResponsiveContainer, Scatter, ComposedChart, Tooltip, XAxis, YAxis,
} from 'recharts';
import { useLab } from '../../store/labStore';
import type { Experiment } from '../../lib/types';
import { evaluateProof, runModel } from '../simulation-engines/models';
import { t } from '../../i18n/strings';

export function Telemetry({ exp }: { exp: Experiment }) {
  const lang = useLab((s) => s.lang);
  const x = useLab((s) => s.x);
  const setX = useLab((s) => s.setX);
  const controls = useLab((s) => s.controls);
  const setControl = useLab((s) => s.setControl);
  const readings = useLab((s) => s.readings);
  const record = useLab((s) => s.record);
  const clearReadings = useLab((s) => s.clearReadings);
  const proven = useLab((s) => s.proven);
  const setProven = useLab((s) => s.setProven);

  const theory = exp.theory_and_proof;
  const iv = theory.independent_variable;
  const out = useMemo(() => runModel(exp.solver.id, x, controls), [exp.solver.id, x, controls]);

  useEffect(() => {
    const pts = readings.map((r) => ({ x: r.x, y: r.y }));
    const result = evaluateProof(exp.solver.id, exp, pts, controls);
    if (readings.length < 3) {
      setProven(null);
      return;
    }
    setProven({
      proven: result.proven,
      slope: result.slope,
      expected: result.expected,
      pctError: result.pctError,
      r2: result.r2,
      note: {
        en: result.proven ? theory.proof_condition.en : `Keep adjusting ${iv.symbol} — current deviation from the theoretical curve is ${(result.pctError ?? 0).toFixed(1)}%.`,
        si: result.proven ? theory.proof_condition.si : `${iv.symbol} වෙනස් කරමින් දිගටම පාඨාංක ගන්න — බැහැරවීම ${(result.pctError ?? 0).toFixed(1)}%.`,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readings, controls]);

  // chart data: recorded points + theoretical curve + fitted line
  const chartData = useMemo(() => {
    const theo = out.series ?? [];
    const map = new Map<number, any>();
    theo.forEach((p) => map.set(+p.x.toFixed(3), { x: p.x, theory: p.y }));
    readings.forEach((r) => {
      const k = +r.x.toFixed(3);
      const rec = map.get(k) ?? { x: r.x };
      // a reading taken right at a pole (v → ∞) is off-scale: keep the row but break the chart
      map.set(k, { ...rec, measured: r.y >= 9000 ? null : r.y });
    });
    // fit line
    if (readings.length >= 2) {
      const n = readings.length;
      const sx = readings.reduce((a, r) => a + r.x, 0);
      const sy = readings.reduce((a, r) => a + r.y, 0);
      const sxx = readings.reduce((a, r) => a + r.x * r.x, 0);
      const sxy = readings.reduce((a, r) => a + r.x * r.y, 0);
      const den = n * sxx - sx * sx || 1e-9;
      const m = (n * sxy - sx * sy) / den;
      const b = (sy - m * sx) / n;
      const xs = readings.map((r) => r.x);
      const lo = Math.min(...xs);
      const hi = Math.max(...xs);
      for (const k of [lo, hi]) {
        const rec = map.get(+k.toFixed(3)) ?? { x: k };
        map.set(+k.toFixed(3), { ...rec, fit: m * k + b });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.x - b.x);
  }, [out.series, readings]);

  const isGuide = exp.solver.kind === 'GUIDE';
  const slopeStr = proven?.slope != null ? proven.slope.toFixed(3) : '—';
  const expStr = proven?.expected != null ? Number(proven.expected).toFixed(3) : '—';

  return (
    <section data-testid="telemetry" className="card flex h-full min-h-0 flex-col overflow-y-auto scroll-thin">
      <div className="flex items-center gap-2 border-b border-line/70 px-3 py-2">
        <Activity size={14} className="text-lime" />
        <span className="text-[12px] font-bold uppercase tracking-wider text-slate-200">{t('dataLogger', lang)}</span>
        <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-slate-500">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-good" />
          {t('liveMeas', lang)}: <span data-testid="live-y" className="font-bold text-lime">{out.y >= 9000 ? '∞' : out.y}</span> {out.unitY}
        </span>
      </div>

      {isGuide ? (
        <div className="p-3 text-[12px] leading-relaxed text-slate-400">{t('guideNote', lang)}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2 border-b border-line/60 p-2.5">
            <div>
              <div className="mb-1 flex items-center gap-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                <SlidersHorizontal size={10} /> {lang === 'si' ? iv.name_si : iv.name_en} ({iv.symbol})
              </div>
              <div className="flex items-center gap-2">
                <input
                  data-testid="slide-x"
                  type="range"
                  aria-label={`${iv.name_en} slider`}
                  className="input-range flex-1"
                  min={iv.min}
                  max={iv.max}
                  step={iv.step}
                  value={x}
                  onChange={(e) => setX(Number(e.target.value))}
                />
                <span className="w-16 rounded bg-[#0a1826] px-1 py-0.5 text-center font-mono text-[11px] text-teal">
                  {x.toFixed(2)} {iv.unit}
                </span>
              </div>
            </div>
            <div>
              <div className="mb-1 text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
                {lang === 'si' ? theory.dependent_variable.name_si : theory.dependent_variable.name_en} ({theory.dependent_variable.symbol})
              </div>
              <div className="rounded bg-[#0a1826] px-2 py-1">
                <span className="font-mono text-[13px] font-bold text-amber">{out.y}</span>
                <span className="ml-1 font-mono text-[10px] text-slate-500">{out.unitY}</span>
              </div>
            </div>
          </div>
          {theory.controlled_variables.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-b border-line/60 px-2.5 py-1.5">
              {theory.controlled_variables.map((c) => (
                <label key={c.symbol} className="flex items-center gap-1 rounded-md border border-line/70 bg-panel2/60 px-1.5 py-0.5 text-[10px] text-slate-400">
                  <span className="font-mono text-violet">{c.symbol}</span>
                  {typeof controls[c.symbol] === 'number' ? (
                    <input
                      data-testid={`ctrl-${c.symbol}`}
                      type="number"
                      step={(c as any).step ?? 1}
                      value={Number(controls[c.symbol])}
                      onChange={(e) => setControl(c.symbol, Number(e.target.value))}
                      className="w-14 bg-transparent text-right font-mono text-[10.5px] text-slate-200 focus:outline-none"
                    />
                  ) : (
                    <span className="font-mono text-slate-300">{String(controls[c.symbol] ?? c.default ?? '')}</span>
                  )}
                  {c.unit && <span className="text-slate-600">{c.unit}</span>}
                </label>
              ))}
            </div>
          )}

          {/* data table + record */}
          <div className="flex items-center gap-1.5 border-b border-line/60 px-2.5 py-1.5">
            <button data-testid="record-reading" onClick={record} className="btn btn-primary px-2.5 py-1 text-[11px]">
              <Plus size={13} /> {t('recordReading', lang)}
            </button>
            <button onClick={clearReadings} className="btn btn-ghost px-2 py-1 text-[11px]" title={t('clear', lang)}>
              <Trash2 size={12} />
            </button>
            <span className="ml-auto font-mono text-[10px] text-slate-500">n = {readings.length}</span>
          </div>
          <div className="max-h-[92px] overflow-y-auto scroll-thin border-b border-line/60">
            <table className="data-table w-full" data-testid="readings-table">
              <thead>
                <tr>
                  <th className="w-8">#</th>
                  <th>{iv.symbol} ({iv.unit})</th>
                  <th>{theory.dependent_variable.symbol} ({theory.dependent_variable.unit})</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((r) => (
                  <tr key={r.i}>
                    <td className="text-slate-500">{r.i}</td>
                    <td>{r.x.toFixed(2)}</td>
                    <td className="text-lime">{r.y >= 9000 ? '∞' : r.y}</td>
                  </tr>
                ))}
                {readings.length === 0 && (
                  <tr>
                    <td colSpan={3} className="py-2 text-center text-[10.5px] text-slate-500">
                      {t('noReadings', lang)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* graph */}
          <div className="flex items-center gap-1.5 px-3 pt-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <LineChart size={11} className="text-teal" /> {t('graph', lang)}
            <span className="ml-auto flex items-center gap-2 font-normal normal-case">
              <span className="flex items-center gap-1"><i className="inline-block h-0.5 w-4 bg-teal" />theory</span>
              <span className="flex items-center gap-1"><i className="inline-block h-2 w-2 rounded-full bg-amber" />measured</span>
            </span>
          </div>
          <div className="h-[150px] shrink-0 px-1" data-testid="graph-panel">
            <ResponsiveContainer width="100%" height="100%" minHeight={118}>
              <ComposedChart data={chartData} margin={{ top: 8, right: 10, bottom: 2, left: -14 }}>
                <CartesianGrid stroke="#163046" strokeDasharray="3 3" />
                <XAxis dataKey="x" type="number" domain={['dataMin', 'dataMax']} tick={{ fill: '#64748b', fontSize: 9 }} stroke="#1e3a52" tickCount={6} />
                <YAxis tick={{ fill: '#64748b', fontSize: 9 }} stroke="#1e3a52" width={40} />
                <Tooltip
                  contentStyle={{ background: '#0b1826', border: '1px solid #1e3a52', borderRadius: 8, fontSize: 10 }}
                  labelStyle={{ color: '#94a3b8' }}
                  formatter={(v: any, name: any) => [v, name]}
                />
                <Line type="monotone" dataKey="theory" stroke="#27d3c0" strokeWidth={2} dot={false} isAnimationActive={false} name="theory" />
                <Line type="linear" dataKey="fit" stroke="#a78bfa" strokeWidth={1.4} strokeDasharray="5 4" dot={false} isAnimationActive={false} name="fit" connectNulls />
                <Scatter dataKey="measured" fill="#ffb648" isAnimationActive={false} name="measured" />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* verification */}
          <div className="border-t border-line/60 p-2.5">
            {proven?.proven ? (
              <div data-testid="proven-badge" className="badge-proven rounded-xl px-3 py-2">
                <div className="flex items-center gap-2">
                  <Award size={18} className="text-good" />
                  <div>
                    <div className={`text-[12.5px] font-extrabold tracking-wide ${lang === 'si' ? 'font-si' : ''}`}>{t('proven', lang)}</div>
                    <div className="font-mono text-[9.5px] text-emerald-200/80">
                      {t('pctError', lang)} {proven.pctError?.toFixed(2)}% {proven.r2 != null && `· R² ${proven.r2.toFixed(3)}`}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div data-testid="proven-pending" className="rounded-xl border border-dashed border-line bg-panel2/40 px-3 py-2 text-[11px] text-slate-400">
                <BookMarked size={12} className="mr-1 inline text-slate-500" />
                {readings.length < 3 ? t('notProven', lang) : proven?.note?.[lang]}
              </div>
            )}
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 font-mono text-[9px] text-slate-500">
              <div className="rounded bg-[#0a1826] px-1.5 py-1">
                <div className="text-[8px] uppercase text-slate-600">{t('slope', lang)}</div>
                <div data-testid="fit-slope" className="text-[10.5px] text-slate-200">{slopeStr}</div>
              </div>
              <div className="rounded bg-[#0a1826] px-1.5 py-1">
                <div className="text-[8px] uppercase text-slate-600">{t('theoryVal', lang)}</div>
                <div className="text-[10.5px] text-slate-200">{expStr}</div>
              </div>
              <div className="rounded bg-[#0a1826] px-1.5 py-1">
                <div className="text-[8px] uppercase text-slate-600">{t('pctError', lang)}</div>
                <div data-testid="pct-error" className="text-[10.5px] text-slate-200">
                  {proven?.pctError != null ? `${proven.pctError.toFixed(2)}%` : '—'}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
