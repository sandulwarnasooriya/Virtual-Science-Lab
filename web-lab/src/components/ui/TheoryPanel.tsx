import katex from 'katex';
import { useMemo } from 'react';
import { BookOpen, ExternalLink, FlaskConical, ShieldCheck, Sigma, Target } from 'lucide-react';
import type { Experiment } from '../../lib/types';
import { useLab } from '../../store/labStore';
import { t } from '../../i18n/strings';

const texMap: [RegExp, string][] = [
  [/^V = I \* R$/i, 'V = I \\cdot R'],
  [/^F = µR$/i, 'F = \\mu R'],
  [/^M = M_obj × M_eye$/, 'M = M_{obj} \\times M_{eye}'],
  [/^rate = Δ\[starch\] \/ Δt$/, '\\text{rate} = \\dfrac{\\Delta[\\text{starch}]}{\\Delta t}'],
  [/^C₆H₁₂O₆ \+ 6O₂ → 6CO₂ \+ 6H₂O \+ energy$/, '\\mathrm{C_6H_{12}O_6 + 6O_2 \\rightarrow 6CO_2 + 6H_2O + energy}'],
  [/^F₁d₁ = F₂d₂$/, 'F_1 d_1 = F_2 d_2'],
  [/^P = hρg$/, 'P = h\\rho g'],
  [/^U = Vρg$/, 'U = V\\rho g'],
  [/^R² = F₁² \+ F₂² \+ 2F₁F₂cosθ$/, 'R^2 = F_1^2 + F_2^2 + 2F_1F_2\\cos\\theta'],
  [/^mgh = ½mv²$/, 'mgh = \\tfrac{1}{2}mv^2'],
  [/^P\(tall\) = 3\/4, P\(short\) = 1\/4$/, 'P(\\text{tall}) = \\tfrac{3}{4},\\; P(\\text{short}) = \\tfrac{1}{4}'],
  [/^I = V\/R \(conductance ∝ free ion concentration\)$/, 'I = V/R'],
  [/^R = ρl\/A$/, 'R = \\rho \\dfrac{l}{A}'],
  [/^R_s = ΣRᵢ ; 1\/R_p = Σ1\/Rᵢ$/, 'R_s = \\sum R_i \\quad;\\quad \\dfrac{1}{R_p} = \\sum \\dfrac{1}{R_i}'],
  [/^rate ∝ light intensity I \(∝ 1\/d²\)$/, '\\text{rate} \\propto I \\propto \\dfrac{1}{d^2}'],
  [/^colour change = positive test$/, '\\text{colour change} \\Rightarrow \\text{positive test}'],
  [/^1\/f = 1\/u \+ 1\/v$/, '\\dfrac{1}{f} = \\dfrac{1}{u} + \\dfrac{1}{v}'],
  [/^n = sin i \/ sin r$/, 'n = \\dfrac{\\sin i}{\\sin r}'],
  [/^1\/f = 1\/v - 1\/u$/, '\\dfrac{1}{f} = \\dfrac{1}{v} - \\dfrac{1}{u}'],
  [/^M_aV_a = M_bV_b$/, 'M_a V_a = M_b V_b'],
  [/^q = mcΔθ$/, 'q = mc\\Delta\\theta'],
  [/^c = mcΔθ⁻¹ \.\.\. q = mcΔθ$/, 'q = mc\\Delta\\theta'],
  [/^Δl = α l₀ Δθ$/, '\\Delta l = \\alpha\\, l_0\\, \\Delta\\theta'],
  [/^I = I₀\(e\^\{V\/V_T\} − 1\)$/, 'I = I_0\\left(e^{V/V_T} - 1\\right)'],
  [/^m = \(Q\/F\)\(M\/z\)$/, 'm = \\dfrac{Q}{F} \\cdot \\dfrac{M}{z}'],
  [/^B ∝ NI\/L$/, 'B \\propto \\dfrac{NI}{L}'],
  [/^ε = −N dΦ\/dt ; Vs\/Vp = Ns\/Np$/, '\\varepsilon = -N\\dfrac{d\\Phi}{dt}\\;;\\; \\dfrac{V_s}{V_p} = \\dfrac{N_s}{N_p}'],
  [/^v = fλ$/, 'v = f\\lambda'],
  [/^f = 1\/T$/, 'f = \\dfrac{1}{T}'],
  [/^germination % = germinated\/total × 100%$/, '\\text{germination}\\% = \\dfrac{\\text{germinated}}{\\text{total}} \\times 100\\%'],
  [/^pH = −log\[H⁺\]$/, 'pH = -\\log[H^+]'],
  [/^rate = ΔV\(O₂\)\/Δt$/, '\\text{rate} = \\dfrac{\\Delta V(O_2)}{\\Delta t}'],
  [/^CₙH₂ₙ₊₂ \+ O₂ → CO₂ \+ H₂O$/, '\\mathrm{C_nH_{2n+2} + O_2 \\rightarrow CO_2 + H_2O}'],
  [/^efficiency = mass recovered \/ mass in mixture × 100%$/, '\\text{efficiency} = \\dfrac{m_{recovered}}{m_{total}} \\times 100\\%'],
  [/^rate ∝ T, 1\/M$/, '\\text{rate} \\propto T \\;,\\; \\dfrac{1}{M}'],
  [/^ion product > Ksp → precipitation$/, '\\text{ion product} > K_{sp}'],
  [/^activity ∝ −E°\(M²⁺\/M\)$/, '\\text{activity} \\propto -E^\\circ(M^{2+}/M)'],
  [/^F = kq₁q₂\/r²$/, 'F = k\\dfrac{q_1 q_2}{r^2}'],
  [/^B ∝ 1\/r³ \(dipole\)$/, 'B \\propto \\dfrac{1}{r^3}'],
  [/^Vs\/Vp = Ns\/Np$/, '\\dfrac{V_s}{V_p} = \\dfrac{N_s}{N_p}'],
  [/^Ic = βIb$/, 'I_c = \\beta I_b'],
  [/^E°cell = E°cathode − E°anode$/, 'E^\\circ_{cell} = E^\\circ_{cathode} - E^\\circ_{anode}'],
  [/^4Fe \+ 3O₂ \+ xH₂O → 2Fe₂O₃·xH₂O$/, '\\mathrm{4Fe + 3O_2 + xH_2O \\rightarrow 2Fe_2O_3\\cdot xH_2O}'],
  [/^observation log$/, '\\text{observation log}'],
  [/^T = 2π√\(L\/g\)$/, 'T = 2\\pi\\sqrt{L/g}'],
  [/^F = kx$/, 'F = kx'],
];

function Formula({ f }: { f: string }) {
  const html = useMemo(() => {
    const tex = texMap.find(([re]) => re.test(f.trim()))?.[1];
    try {
      return katex.renderToString(tex ?? f.replace(/[<>]/g, ''), { throwOnError: false, displayMode: false, output: 'html' });
    } catch {
      return f;
    }
  }, [f]);
  return <span className="text-[13px] text-teal" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function TheoryPanel({ exp }: { exp: Experiment }) {
  const lang = useLab((s) => s.lang);
  const x = useLab((s) => s.x);
  const theory = exp.theory_and_proof;
  const iv = theory.independent_variable;
  const source = exp.source;

  return (
    <section data-testid="theory-panel" className="card flex h-full min-h-0 flex-col overflow-y-auto scroll-thin">
      <div className="flex items-center gap-2 border-b border-line/70 px-3 py-2">
        <BookOpen size={14} className="text-amber" />
        <span className="text-[12px] font-bold uppercase tracking-wider text-slate-200">{t('theory', lang)}</span>
        <span className="ml-auto chip border-teal/30 bg-teal/10 text-[9px] text-teal">{exp.solver.kind}</span>
      </div>
      <div className="space-y-3 p-3">
        <div>
          <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <FlaskConical size={11} /> {lang === 'si' ? 'විද්‍යාත්මක නියමය' : 'Scientific law'}
          </div>
          <p className={`text-[12.5px] leading-relaxed text-slate-300 ${lang === 'si' ? 'font-si' : ''}`}>
            {theory.scientific_law[lang]}
          </p>
        </div>
        <div className="rounded-xl border border-teal/25 bg-[#0a1c25] px-3 py-2">
          <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <Sigma size={11} /> {lang === 'si' ? 'ගණිතමය සූත්‍රය' : 'Mathematical formula'}
          </div>
          <Formula f={theory.mathematical_formula} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-line bg-panel2/60 p-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">{t('independentVar', lang)}</div>
            <div className="mt-0.5 text-[12px] font-semibold text-slate-200">
              <span className="font-mono text-teal">{iv.symbol}</span> · {lang === 'si' ? iv.name_si : iv.name_en}
            </div>
            <div className="font-mono text-[10px] text-slate-500">
              {iv.unit} · [{iv.min}, {iv.max}]
            </div>
            <div className="mt-1 text-[13px] font-bold text-white">
              {x.toFixed(2)} <span className="text-[10px] font-normal text-slate-400">{iv.unit}</span>
            </div>
          </div>
          <div className="rounded-lg border border-line bg-panel2/60 p-2">
            <div className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500">
              {lang === 'si' ? 'පරායත්ත විචල්‍යය' : 'Dependent variable'}
            </div>
            <div className="mt-0.5 text-[12px] font-semibold text-slate-200">
              <span className="font-mono text-amber">{theory.dependent_variable.symbol}</span> ·{' '}
              {lang === 'si' ? theory.dependent_variable.name_si : theory.dependent_variable.name_en}
            </div>
            <div className="font-mono text-[10px] text-slate-500">{theory.dependent_variable.unit}</div>
          </div>
        </div>
        {theory.controlled_variables.length > 0 && (
          <div>
            <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              <Target size={11} /> {t('controlledVars', lang)}
            </div>
            <div className="flex flex-wrap gap-1">
              {theory.controlled_variables.map((c) => (
                <span key={c.symbol} className="chip border-line bg-panel2 text-slate-300">
                  <span className="font-mono text-violet">{c.symbol}</span> {lang === 'si' ? c.name_si : c.name_en}
                  {c.default !== undefined && <span className="text-slate-500">= {String(c.default)}</span>}
                  {c.unit && <span className="text-slate-500">{c.unit}</span>}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="rounded-xl border border-good/25 bg-good/5 px-3 py-2">
          <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-good/80">
            <ShieldCheck size={11} /> {t('proofCondition', lang)}
          </div>
          <p className={`text-[12px] leading-relaxed text-emerald-100/90 ${lang === 'si' ? 'font-si' : ''}`}>
            {theory.proof_condition[lang]}
          </p>
        </div>
        <div>
          <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">{t('expectation', lang)}</div>
          <p className={`text-[12px] leading-relaxed text-slate-400 ${lang === 'si' ? 'font-si' : ''}`}>
            {exp.expected_observations[lang]}
          </p>
        </div>
        <div className="rounded-lg border border-line/60 bg-[#081420] px-2.5 py-1.5 text-[10px] leading-relaxed text-slate-500">
          <div className="flex items-center gap-1">
            <ExternalLink size={10} />
            <span className="font-semibold text-slate-400">{t('page', lang)}:</span>
            <span className="font-mono">
              {source.book_en?.replace('.pdf', '')} p.{source.page_en ?? '—'}
              {source.book_si && ` · ${source.book_si.replace('.pdf', '')} p.${source.page_si ?? '—'}`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
