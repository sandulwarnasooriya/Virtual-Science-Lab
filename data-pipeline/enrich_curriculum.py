#!/usr/bin/env python3
"""
enrich_curriculum.py
====================
Merges the 124 bilingual experiment slots extracted from the 8 official
textbooks (extract_experiments.py -> extracted_raw/experiments_extracted.json)
with the verified curriculum knowledge base:

  * canonical bilingual titles (aligned EN <-> SI, checked against both books)
  * corrected domain classification
  * scientific law / formula / variables / proof condition (bilingual)
  * simulation tier:
        FULL   - bespoke 3D scene + live measurement + mathematical proof
        MEDIUM - shared parametric 3D scene, same record/proof workflow
        GUIDE  - 3D apparatus display + guided textbook procedure
  * apparatus lists (3D types) aligned with the textbook diagrams
  * step-by-step procedure (bilingual)

Output: ../shared-data/experiments_master.json
"""
import json
import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(BASE, "extracted_raw", "experiments_extracted.json")
OUT = os.path.join(BASE, "..", "shared-data", "experiments_master.json")

# --------------------------------------------------------------------------
# Solver knowledge base.  Each entry defines the bilingual scientific law,
# formula, live variables and the mathematical proof condition.
# --------------------------------------------------------------------------
SOLVERS = {
 "friction": dict(
   law_en="The limiting frictional force between two surfaces is directly proportional to the normal reaction (F = µR) and depends on the nature of the surfaces but not on the area of contact.",
   law_si="පෘෂ්ඨ දෙකක් අතර සීමාකාරී ඝර්ෂණ බලය ලම්බ ප්‍රතික්‍රියාවට අනුලෝමව සමානුපාතික වේ (F = µR). එය පෘෂ්ඨවල ස්වභාවය මත රඳා පවතින අතර ස්පර්ශ වර්ගඵලය මත රඳා නොපවතී.",
   formula="F = µR", x=("F_a","Applied force","යොදන බලය","N",0,10,0.5),
   y=("f","Limiting friction","සීමාකාරී ඝර්ෂණය","N"),
   ctrl=[("R","Normal reaction","ලම්බ ප්‍රතික්‍රියාව","N",40.0)],
   proof_en="F vs R graph is a straight line through the origin; slope = coefficient of friction µ.",
   proof_si="F එදිරිව R ප්‍රස්තාරය මූල ලක්ෂ්‍යය හරහා යන සරල රේඛාවකි; බෑවුම = ඝර්ෂණ සංගුණකය µ.",
   obs_en="The block just begins to slide when the applied force equals the limiting friction; multiplying the load doubles the friction.",
   obs_si="යොදන බලය සීමාකාරී ඝර්ෂණයට සමාන වන විට කුට්ටිය ලිස්සා යාම ඇරඹේ; බර දෙගුණ කළ විට ඝර්ෂණය ද දෙගුණ වේ."),
 "microscope": dict(
   law_en="A compound microscope forms a magnified virtual image. Total magnification = magnification of objective × magnification of eyepiece.",
   law_si="සංයුක්ත ක්ෂුද්‍ර දර්ශකය විශාල කරන ලද අබෞතික ප්‍රතිබිම්බයක් සාදයි. මුළු විශාලනය = වස්තු කාචයේ විශාලනය × අක්ෂි කාචයේ විශාලනය.",
   formula="M = M_obj × M_eye", x=("M_obj","Objective magnification","වස්තු කාච විශාලනය","×",4,40,1),
   y=("M","Total magnification","මුළු විශාලනය","×"),
   ctrl=[("M_eye","Eyepiece magnification","අක්ෂි කාච විශාලනය","×",10.0)],
   proof_en="Total magnification equals objective × eyepiece; changing the objective changes the visible field of view and cell size.",
   proof_si="මුළු විශාලනය වස්තු කාචයේ විශාලනය හා අක්ෂි කාචයේ විශාලනයේ ගුණිතයට සමාන වේ.",
   obs_en="Cheek cells are irregular with a dark nucleus and no cell wall; onion epidermal cells are rectangular with a cell wall, large vacuole and nucleus.",
   obs_si="කම්මුල් සෛල අක්‍රමවත් ය; තද පැහැති න්‍යෂ්ටියක් ඇත; සෛල බිත්තියක් නැත. ළූණු පොත්තේ සෛල සෘජුකෝණාස්‍රාකාර ය."),
 "enzyme": dict(
   law_en="Enzymes are biological catalysts. Amylase hydrolyses starch to reducing sugars; enzyme activity is maximal at the optimum temperature (~37 °C) and pH, and is destroyed when denatured.",
   law_si="එන්සයිම ජෛව උත්ප්‍රේරක වේ. ඇමිලේස් පිෂ්ඨය බහුඅවයවික සීනි බවට දර්ශක කරයි. ප්‍රශස්ත උෂ්ණත්වයේ (~37 °C) දී ක්‍රියාකාරීත්වය උපරිම වේ.",
   formula="rate = Δ[starch] / Δt", x=("T","Temperature","උෂ්ණත්වය","°C",20,80,5),
   y=("rate","Activity (iodine clearing time)⁻¹","ක්‍රියාකාරීත්වය","s⁻¹"),
   ctrl=[("pH","pH","pH අගය","pH",6.8)],
   proof_en="The rate–temperature curve peaks near the optimum temperature at 37 °C and falls sharply on denaturation.",
   proof_si="උෂ්ණත්ව–ක්‍රියාකාරීත්ව වක්‍රයේ උපරිමය 37 °C අවට පවතී; ඉන් ඉහළදී එන්සයිම විඛාදනය වේ.",
   obs_en="Iodine added to the starch–amylase mixture turns from blue-black to brown as starch is digested.",
   obs_si="පිෂ්ඨය ජීර්ණය වන විට අයඩින් ද්‍රාවණයේ නිල්-කළු පැහැය දුඹුරු පැහැයට හැරේ."),
 "respiration": dict(
   law_en="Aerobic respiration releases CO₂ and absorbs O₂: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + energy.",
   law_si="වායුශ්වසනයේ දී CO₂ පිටවේ, O₂ අවශෝෂණය වේ: C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + ශක්තිය.",
   formula="CO₂ produced = limewater turbidity", x=("t","Time","කාලය","min",0,30,1),
   y=("bubbles","CO₂ released (limewater clouding)","පිටවන CO₂ ප්‍රමාණය","a.u."),
   ctrl=[("T","Temperature","උෂ්ණත්වය","°C",30.0)],
   proof_en="Limewater turns milky (CaCO₃ precipitate) confirming CO₂ production, which is faster with germinating seeds.",
   proof_si="හුණු දිය කිරි වර්ණයට හැරීම (CaCO₃ අවක්ෂේපය) මගින් CO₂ පිටවන බව සනාථ වේ.",
   obs_en="Limewater becomes milky as exhaled/seed CO₂ reacts with calcium hydroxide.",
   obs_si="CO₂ හුණු දිය සමඟ ප්‍රතික්‍රියා කරන විට එය කිරි වර්ණයට හැරේ."),
 "moments": dict(
   law_en="Principle of moments: when a body is in equilibrium, the sum of clockwise moments about any point equals the sum of anticlockwise moments (M = F × d).",
   law_si="ඝූර්ණ නියමය: වස්තුවක් සමතුලිතව පවතින විට, එම ලක්ෂ්‍යය වටා දක්ෂිණාවර්ත ඝූර්ණ එකතුව වාමාවර්ත ඝූර්ණ එකතුවට සමාන වේ (M = F × d).",
   formula="F₁d₁ = F₂d₂", x=("d2","Distance of load","බරේ දුර","m",10,50,2),
   y=("F2","Balancing force","සමතුලිත බලය","N"),
   ctrl=[("F1","Load","බර","N",2.0),("d1","Load distance","බර දුර","m",15.0)],
   proof_en="Left-hand moments equal right-hand moments; F₁d₁ − F₂d₂ = 0 within measurement error.",
   proof_si="වාමාවර්ත ඝූර්ණය = දක්ෂිණාවර්ත ඝූර්ණය; F₁d₁ − F₂d₂ = 0.",
   obs_en="The metre rule balances when the moments balance; adding load nearer the pivot requires a larger balancing force.",
   obs_si="ඝූර්ණ සමතුලිත වන විට මීටර් කෝදුව සමතුලිතව පවතී."),
 "pressure": dict(
   law_en="Pressure in a liquid at depth h is P = hρg (independent of the shape of the vessel).",
   law_si="ද්‍රවයක ගැඹුර h හි දී පීඩනය P = hρg වේ. එය භාජනයේ හැඩය මත රඳා නොපවතී.",
   formula="P = hρg", x=("h","Depth","ගැඹුර","m",0.1,2.0,0.1),
   y=("P","Pressure","පීඩනය","Pa"),
   ctrl=[("rho","Density","ඝනත්වය","kg/m³",1000.0),("g","g","ගුරුත්වජ ත්වරණය","m/s²",9.8)],
   proof_en="P vs depth h is a straight line through the origin with slope ρg.",
   proof_si="P එදිරිව h ප්‍රස්තාරය මූලය හරහා යන සරල රේඛාවක් වන අතර බෑවුම ρg වේ.",
   obs_en="Water jets out fastest from the lowest hole — pressure increases with depth.",
   obs_si="පහළම සිදුරෙන් ජලය වේගයෙන් ඉසිනු ලැබේ; ගැඹුර වැඩි වන විට පීඩනය වැඩි වේ."),
 "buoyancy": dict(
   law_en="Archimedes' principle: upthrust equals the weight of fluid displaced, U = Vρg. A floating body displaces fluid whose weight equals the object's weight.",
   law_si="ආකිමිඩීස් නියමය: උඩුතෙරපුම, විස්ථාපිත තරලයේ බරට සමාන වේ: U = Vρg.",
   formula="U = Vρg", x=("V","Submerged volume","ගිලුණු පරිමාව","cm³",10,100,5),
   y=("U","Upthrust","උඩුතෙරපුම","N"),
   ctrl=[("rho","Liquid density","තරල ඝනත්වය","g/cm³",1.0),("g","g","ගුරුත්වජ ත්වරණය","m/s²",9.8)],
   proof_en="U vs submerged volume V is a straight line through the origin with slope ρg.",
   proof_si="U එදිරිව V ප්‍රස්තාරය මූලය හරහා යන සරල රේඛාවක් වන අතර බෑවුම ρg වේ.",
   obs_en="Apparent weight in water is less than in air; the loss equals the stored upthrust.",
   obs_si="ජලයේ දී දෘශ්‍ය බර වාතයේ දී පවතින බරට වඩා අඩු ය; වෙනස උඩුතෙරපුමට සමාන වේ."),
 "vectors": dict(
   law_en="Two forces acting at a point can be replaced by a single resultant: R = √(F₁² + F₂² + 2F₁F₂cosθ).",
   law_si="ලක්ෂ්‍යයක් මත ක්‍රියා කරන බල දෙකක් එක් සම්ප්‍රයුක්ත බලයකින් නිරූපණය කළ හැක: R = √(F₁² + F₂² + 2F₁F₂cosθ).",
   formula="R² = F₁² + F₂² + 2F₁F₂cosθ", x=("theta","Angle between forces","බල අතර කෝණය","°",0,180,10),
   y=("R","Resultant force","සම්ප්‍රයුක්ත බලය","N"),
   ctrl=[("F1","Force 1","බලය 1","N",5.0),("F2","Force 2","බලය 2","N",5.0)],
   proof_en="The measured resultant lies on the theoretical R(θ) curve; at θ=180° R=|F₁−F₂|, at θ=0° R=F₁+F₂.",
   proof_si="මනින ලද සම්ප්‍රයුක්තය R(θ) වක්‍රයට අනුකූල වේ.",
   obs_en="The equilibrant balances the resultant of the two forces.",
   obs_si="සමතුලිතක බලය බල දෙකේ සම්ප්‍රයුක්තය සමතුලිත කරයි."),
 "energy": dict(
   law_en="Gravitational potential energy E = mgh and kinetic energy E = ½mv². In free fall, mgh converts completely to ½mv².",
   law_si="ගුරුත්වජ විභව ශක්තිය E = mgh ය. නිදහස් වැටීමේ දී mgh සම්පූර්ණයෙන් ½mv² බවට හැරේ.",
   formula="mgh = ½mv²", x=("h","Height","උස","m",0.2,2.0,0.2),
   y=("v","Impact velocity","වැදීමේ ප්‍රවේගය","m/s"),
   ctrl=[("m","Mass","ස්කන්ධය","kg",0.2),("g","g","ගුරුත්වජ ත්වරණය","m/s²",9.8)],
   proof_en="v = √(2gh) — measured velocity follows the theoretical curve; potential energy converts to kinetic energy.",
   proof_si="v = √(2gh) — මනින ලද ප්‍රවේගය න්‍යායාත්මක වක්‍රයට අනුකූල වේ.",
   obs_en="A greater drop height produces a deeper depression in the clay.",
   obs_si="වැටීමේ උස වැඩි වන විට මැටියේ ගැඹුරු ගැට්ටක් සෑදේ."),
 "genetics": dict(
   law_en="Mendel's law of segregation: each gamete carries one allele; random fertilisation gives phenotype ratio 3:1 (Tt × Tt).",
   law_si="මෙන්ඩල්ගේ වෙන්වීමේ නියමය: ජාන ශ්‍රේණියකට ඇලීලයක් එකක් ගෙන යයි; අහඹු සංසේචනයෙන් ප්‍රකාශ අනුපාතය 3:1 වේ.",
   formula="P(tall) = 3/4, P(short) = 1/4", x=("n","Draws","ඇදීම් ගණන","#",4,40,4),
   y=("ratio","Observed tall : short","නිරීක්ෂිත අනුපාතය","ratio"),
   ctrl=[("cross","Cross","සංකරණය","Tt×Tt","Tt×Tt")],
   proof_en="Observed ratio → 3:1 as the number of bead draws increases (Law of Large Numbers).",
   proof_si="ඇදීම් සංඛ්‍යාව වැඩි වන විට නිරීක්ෂිත අනුපාතය 3:1 ට ළඟා වේ.",
   obs_en="Approximately 3 tall : 1 short plants appear in the F₂ generation.",
   obs_si="F₂ පරම්පරාවේ දළ වශයෙන් උස 3 : මිටි 1 අනුපාතයක් දිස් වේ."),
 "conductivity": dict(
   law_en="Ionic compounds conduct electricity when molten or dissolved (free ions); covalent compounds do not conduct.",
   law_si="අයනික සංයෝග දියවූ විට හෝ ද්‍රාවණය වූ විට විදුලිය සන්නයනය කරයි (නිදහස් අයන). සහසංයුජ සංයෝග සන්නයනය නොකරයි.",
   formula="I = V/R (conductance ∝ free ion concentration)", x=("c","Concentration","සාන්ද්‍රණය","mol/dm³",0.0,1.0,0.1),
   y=("I","Current","ධාරාව","mA"),
   ctrl=[("V","Voltage","වෝල්ටීයතාව","V",6.0)],
   proof_en="Current increases linearly with ion concentration; zero current for the covalent (sugar) solution.",
   proof_si="ධාරාව අයන සාන්ද්‍රණය සමඟ රේඛීයව වැඩි වේ; සහසංයුජ ද්‍රාවණයේ දී ධාරාව ශුන්‍ය වේ.",
   obs_en="The bulb lights with salt solution but not with sugar solution.",
   obs_si="ලුණු ද්‍රාවණයේ දී බල්බය දැල්වේ; සීනි ද්‍රාවණයේ දී නොදැල්වේ."),
 "ohm": dict(
   law_en="Ohm's law: at constant temperature, the current through a conductor is directly proportional to the potential difference across it (V = IR).",
   law_si="ඕම් නියමය: උෂ්ණත්වය නියතව පවතින විට සන්නායකයක් හරහා ගලන ධාරාව එහි දෙකෙළවර අතර විභව අන්තරයට අනුලෝමව සමානුපාතික වේ (V = IR).",
   formula="V = IR", x=("I","Current","ධාරාව","A",0.1,2.0,0.1),
   y=("V","Potential difference","විභව අන්තරය","V"),
   ctrl=[("R","Resistance","ප්‍රතිරෝධය","Ω",10.0),("T","Temperature","උෂ්ණත්වය","°C",25.0)],
   proof_en="V vs I is a straight line through the origin; slope equals the resistance R.",
   proof_si="V එදිරිව I ප්‍රස්තාරය මූලය හරහා යන සරල රේඛාවකි; බෑවුම ප්‍රතිරෝධය R ට සමාන වේ.",
   obs_en="Both the ammeter and voltmeter readings increase together; V/I stays constant.",
   obs_si="ඇමීටර හා වෝල්ට්මීටර පාඨාංක එකට වැඩි වේ; V/I නියතව පවතී."),
 "resistance": dict(
   law_en="Resistance of a uniform wire: R = ρl/A — proportional to length, inversely proportional to cross-sectional area.",
   law_si="ඒකාකාර කම්බියක ප්‍රතිරෝධය R = ρl/A — දිගට අනුලෝමව ද වර්ගඵලයට ප්‍රතිලෝමව ද සමානුපාතික වේ.",
   formula="R = ρl/A", x=("l","Length","දිග","cm",10,100,10),
   y=("R","Resistance","ප්‍රතිරෝධය","Ω"),
   ctrl=[("A","Cross-section","ක්ෂේත්‍රඵලය","mm²",0.5),("rho","Resistivity","ප්‍රතිරෝධකතාව","Ω·mm²/m",1.1)],
   proof_en="R vs l is a straight line through the origin; R halves when the area doubles.",
   proof_si="R එදිරිව l ප්‍රස්තාරය මූලය හරහා යන සරල රේඛාවකි.",
   obs_en="Longer nichrome wire gives a higher ammeter reading drop; thicker wire gives lower resistance.",
   obs_si="දිගු නික්‍රෝම් කම්බියේ ප්‍රතිරෝධය වැඩි ය."),
 "circuit": dict(
   law_en="Series: R = R₁+R₂+R₃, same current. Parallel: 1/R = 1/R₁+1/R₂+1/R₃, same voltage.",
   law_si="ශ්‍රේණිගතව: R = R₁+R₂+R₃, ධාරාව සමානය. සමාන්තරගතව: 1/R = 1/R₁+1/R₂+1/R₃, වෝල්ටීයතාව සමානය.",
   formula="R_s = ΣRᵢ ; 1/R_p = Σ1/Rᵢ", x=("mode","Connection","සම්බන්ධතාවය","mode",0,1,1),
   y=("R","Equivalent resistance","සමක ප්‍රතිරෝධය","Ω"),
   ctrl=[("R1","Resistor 1","ප්‍රතිරෝධකය 1","Ω",10.0),("R2","Resistor 2","ප්‍රතිරෝධකය 2","Ω",20.0)],
   proof_en="Series equivalent = sum of resistors; parallel equivalent is always less than the smallest resistor.",
   proof_si="ශ්‍රේණියේ සමකය = ප්‍රතිරෝධක එකතුව; සමාන්තර සමකය කුඩාම ප්‍රතිරෝධකයට වඩා අඩු වේ.",
   obs_en="The bulb dims in series (higher resistance) and brightens in parallel.",
   obs_si="ශ්‍රේණියේ දී බල්බය මුවහ වේ; සමාන්තරගතව දී දීප්තිමත් වේ."),
 "photosynthesis": dict(
   law_en="Photosynthesis: 6CO₂ + 6H₂O --light/chlorophyll--> C₆H₁₂O₆ + 6O₂. Rate increases with light intensity and CO₂ and asymptotes at saturation.",
   law_si="ප්‍රභාසංශ්ලේෂණය: 6CO₂ + 6H₂O --ආලෝකය/ක්ලෝරොෆිල්--> C₆H₁₂O₆ + 6O₂. දීප්තිය වැඩි වන විට වේගය වැඩි වේ.",
   formula="rate ∝ light intensity I (∝ 1/d²)", x=("d","Lamp distance","ලාම්පු දුර","cm",10,60,5),
   y=("bpm","O₂ bubbles","O₂ බුබුළු","per min"),
   ctrl=[("co2","CO₂ (NaHCO₃)","CO₂ සාන්ද්‍රණය","%",0.5),("T","Temperature","උෂ්ණත්වය","°C",28.0)],
   proof_en="Bubble rate decreases as ~1/d² when the lamp moves away, confirming light energy drives photosynthesis.",
   proof_si="ලාම්පුව දුරස් වන විට බුබුළු වේගය ~1/d² ලෙස අඩු වේ.",
   obs_en="O₂ bubbles collect under the funnel and the gas relights a glowing splint; starch forms in illuminated leaves.",
   obs_si="පුනීලය යට O₂ බුබුළු එකතු වේ; ආලෝකයට නිරාවරණය වූ කොළවල පිෂ්ඨය සාදයි."),
 "foodtest": dict(
   law_en="Food tests: starch + iodine → blue-black; reducing sugar + Benedict's → brick-red Cu₂O; protein + Biuret → purple; lipids → translucent spot.",
   law_si="ආහාර පරීක්ෂණ: පිෂ්ඨය + අයඩින් → නිල්-කළු; බෙනඩික්ට් → ගඩොල් රතු; ප්‍රෝටීන් + බියුරේ → දම් පැහැය.",
   formula="colour change = positive test", x=("vol","Reagent added","එකතු කළ ප්‍රතිකාරකය","drops",1,10,1),
   y=("obs","Colour intensity","වර්ණ තීව්‍රතාව","%"),
   ctrl=[("T","Water-bath temperature","ජල නාන උෂ්ණත්වය","°C",60.0)],
   proof_en="A positive test is proven only when the characteristic colour change appears within the specified time.",
   proof_si="නියමිත වර්ණ වෙනස්වීම පමණක් ධනාත්මක පරීක්ෂණයක් ලෙස සලකනු ලැබේ.",
   obs_en="The solution changes to the characteristic colour of each specific food test.",
   obs_si="එක් එක් ආහාර පරීක්ෂණයට ආවේණික වර්ණය ද්‍රාවණයේ දිස් වේ."),
 "mirror": dict(
   law_en="Spherical mirror formula: 1/f = 1/u + 1/v, magnification m = -v/u. f = R/2.",
   law_si="ගෝලීය දර්පණ සූත්‍රය: 1/f = 1/u + 1/v, විශාලනය m = -v/u. f = R/2.",
   formula="1/f = 1/u + 1/v", x=("u","Object distance","වස්තු දුර","cm",10,60,2),
   y=("v","Image distance","ප්‍රතිබිම්බ දුර","cm"),
   ctrl=[("f","Focal length","නාභි දුර","cm",15.0)],
   proof_en="1/u + 1/v is constant and equals 1/f for every object distance.",
   proof_si="සෑම වස්තු දුරකටම 1/u + 1/v නියත වන අතර එය 1/f ට සමාන වේ.",
   obs_en="A real inverted image forms on the screen when u > f; it moves away as the object approaches the focus.",
   obs_si="u > f වන විට තිරය මත සැබෑ උල්‍ළ ලෙස පෙනෙන ප්‍රතිබිම්බයක් සෑදේ."),
 "refraction": dict(
   law_en="Snell's law: n₁sinθ₁ = n₂sinθ₂. The refractive index n = sin i / sin r.",
   law_si="ස්නෙල් නියමය: n₁sinθ₁ = n₂sinθ₂. වර්තනාංකය n = sin i / sin r.",
   formula="n = sin i / sin r", x=("i","Angle of incidence","පතන කෝණය","°",5,80,5),
   y=("r","Angle of refraction","වර්තන කෝණය","°"),
   ctrl=[("n","Refractive index","වර්තනාංකය","",1.5)],
   proof_en="The graph of sin i vs sin r is a straight line with slope n; total internal reflection occurs above the critical angle.",
   proof_si="sin i එදිරිව sin r ප්‍රස්තාරය n බෑවුමක් සහිත සරල රේඛාවකි.",
   obs_en="The ray bends towards the normal entering the glass block and away from it on exit.",
   obs_si="වීදුරු කුට්ටියට ඇතුළු වන විට කිරණය ලම්බය දෙසට නැමේ."),
 "lens": dict(
   law_en="Thin lens formula: 1/f = 1/v - 1/u, magnification m = v/u. The power P = 1/f (dioptres).",
   law_si="සිහින් කාච සූත්‍රය: 1/f = 1/v - 1/u, විශාලනය m = v/u. බලය P = 1/f.",
   formula="1/f = 1/v - 1/u", x=("u","Object distance","වස්තු දුර","cm",10,80,5),
   y=("v","Image distance","ප්‍රතිබිම්බ දුර","cm"),
   ctrl=[("f","Focal length","නාභි දුර","cm",15.0)],
   proof_en="1/v − 1/u = 1/f for every object distance; the image is magnified when the object is within 2f.",
   proof_si="සෑම වස්තු දුරකම සඳහා 1/v − 1/u = 1/f වේ.",
   obs_en="A real image forms on the screen beyond 2f when the object is between f and 2f.",
   obs_si="වස්තුව f සහ 2f අතර විට 2f පිටුපස තිරය මත සැබෑ ප්‍රතිබිම්බයක් සෑදේ."),
 "titration": dict(
   law_en="In a neutralisation titration the moles of acid consumed equal the moles of base: M_aV_a/n_a = M_bV_b/n_b. pH = −log[H⁺].",
   law_si="උදාසීනීකරණ ප්‍රමාණාත්මක විශ්ලේෂණයේ දී අම්ල මවුල = භස්ම මවුල: M_aV_a/n_a = M_bV_b/n_b. pH = −log[H⁺].",
   formula="M_aV_a = M_bV_b", x=("Vb","Base added","එකතු කළ භස්ම පරිමාව","cm³",0,50,1),
   y=("pH","pH","pH අගය","pH"),
   ctrl=[("Ma","Acid concentration","අම්ල සාන්ද්‍රණය","mol/dm³",0.1),("Mb","Base concentration","භස්ම සාන්ද්‍රණය","mol/dm³",0.1)],
   proof_en="The pH–volume curve shows a sharp equivalence jump; titrated equivalence volume matches M_aV_a/M_b.",
   proof_si="pH–පරිමා වක්‍රයේ තියුණු සමානතා පිම්මක් දිස්වේ; සමානතා පරිමාව න්‍යායාත්මක අගයට අනුකූල වේ.",
   obs_en="Phenolphthalein turns from pink to colourless exactly at the end point.",
   obs_si="සමානතා ලක්ෂ්‍යයේ දී ෆිනොල්ෆ්තලීන් රෝස පැහැයෙන් වර්ණ රහිත බවට හැරේ."),
 "enthalpy": dict(
   law_en="Heat change of reaction: q = mcΔθ. Exothermic reactions release heat (ΔT>0); endothermic reactions absorb heat (ΔT<0).",
   law_si="ප්‍රතික්‍රියා තාප වෙනස්වීම: q = mcΔθ. තාපදායක ප්‍රතික්‍රියා තාපය පිට කරයි; තාපග්‍රාහී ප්‍රතික්‍රියා තාපය උරා ගනී.",
   formula="q = mcΔθ", x=("m","Solute mass","ද්‍රාව්‍ය ස්කන්ධය","g",1,10,1),
   y=("dT","Temperature change","උෂ්ණත්ව වෙනස","°C"),
   ctrl=[("c","Specific heat","විශිෂ්ට තාප ධාරිතාව","J/g°C",4.2),("V","Water volume","ජල පරිමාව","cm³",50.0)],
   proof_en="ΔT is proportional to the amount of solute dissolved; the sign of ΔT defines exo/endothermic.",
   proof_si="ΔT ද්‍රාව්‍ය ප්‍රමාණයට අනුලෝමව සමානුපාතික වේ.",
   obs_en="Dissolving NaOH raises the temperature; dissolving NH₄Cl lowers it.",
   obs_si="NaOH දියවන විට උෂ්ණත්වය ඉහළ යයි; NH₄Cl දියවන විට අඩු වේ."),
 "calorimetry": dict(
   law_en="Specific heat capacity c = q/(mΔθ). For mixing, heat lost = heat gained (method of mixtures).",
   law_si="විශිෂ්ට තාප ධාරිතාව c = q/(mΔθ). මිශ්‍ර කිරීමේ දී අහිමි තාපය = ලබන තාපය.",
   formula="c = mcΔθ⁻¹ ... q = mcΔθ", x=("m","Water mass","ජල ස්කන්ධය","g",50,200,10),
   y=("dT","Temperature rise","උෂ්ණත්ව ඉහළයාම","°C"),
   ctrl=[("q","Heat supplied","සපයන ලද තාපය","J",2100.0)],
   proof_en="Δθ = q/(mc): the temperature rise is inversely proportional to mass for a fixed heat input.",
   proof_si="දී ඇති තාප ප්‍රමාණයකට උෂ්ණත්ව ඉහළයාම ස්කන්ධයට ප්‍රතිලෝමව සමානුපාතික වේ.",
   obs_en="Larger water masses show smaller temperature rises for the same burner time.",
   obs_si="එකම ලාම්පු කාලයක් සඳහා වැඩි ජල ස්කන්ධයක උෂ්ණත්ව ඉහළයාම අඩු ය."),
 "expansion": dict(
   law_en="Solids expand on heating: Δl = αl₀Δθ; a metal ball no longer passes through its ring after heating.",
   law_si="උණුසුම් වූ විට ඝන ද්‍රව්‍ය ප්‍රසාරණය වේ: Δl = αl₀Δθ.",
   formula="Δl = α l₀ Δθ", x=("dT","Temperature rise","උෂ්ණත්ව ඉහළයාම","°C",0,300,10),
   y=("dl","Expansion","ප්‍රසාරණය","mm"),
   ctrl=[("l0","Original length","මුල් දිග","mm",100.0),("alpha","Expansion coeff.","ප්‍රසාරණ සංගුණකය","10⁻⁵/°C",1.7)],
   proof_en="Expansion is proportional to temperature rise (Δl ∝ Δθ) and to original length.",
   proof_si="ප්‍රසාරණය උෂ්ණත්ව ඉහළයාමට අනුලෝමව සමානුපාතික වේ.",
   obs_en="The heated ball cannot pass through the ring until it cools.",
   obs_si="උණුසුම් වූ බෝලය සිසිල් වන තෙක් වළල්ල හරහා නොයයි."),
 "diode": dict(
   law_en="A p-n junction diode conducts in forward bias above the barrier potential (~0.7 V for Si) and blocks reverse current.",
   law_si="p-n සන්ධි ඩයෝඩය ඉදිරි නැඹුරුවේදී පමණක් ධාරාව ගෙන යයි (Si සඳහා ~0.7 V).",
   formula="I = I₀(e^{V/V_T} − 1)", x=("V","Applied voltage","යොදන වෝල්ටීයතාව","V",-2,1.2,0.1),
   y=("I","Current","ධාරාව","mA"),
   ctrl=[("bias","Bias","නැඹුරුව","mode","forward")],
   proof_en="Current is ~0 for V < 0.7 V and rises sharply beyond — the I–V characteristic shows rectification.",
   proof_si="V < 0.7 V සඳහා ධාරාව ~0 වන අතර ඉන් ඉහළදී තියුණු ලෙස වැඩි වේ.",
   obs_en="The bulb lights only when the diode is forward biased; reversing the diode extinguishes it.",
   obs_si="ඩයෝඩය ඉදිරි නැඹුරුවේ දී පමණක් බල්බය දැල්වේ."),
 "electrolysis": dict(
   law_en="Electrolysis of CuSO₄: at the anode Cu → Cu²⁺ + 2e⁻; at the cathode Cu²⁺ + 2e⁻ → Cu. Mass deposited m = (Q/F)(M/z).",
   law_si="CuSO₄ විද්‍යුත් විච්ඡේදනය: ඇනෝඩය Cu → Cu²⁺ + 2e⁻; කැතෝඩය Cu²⁺ + 2e⁻ → Cu. m = (Q/F)(M/z).",
   formula="m = (Q/F)(M/z)", x=("t","Electrolysis time","විද්‍යුත් විච්ඡේදන කාලය","min",1,20,1),
   y=("m","Mass deposited","ආලේපිත ස්කන්ධය","g"),
   ctrl=[("I","Current","ධාරාව","A",0.5),("z","Valency","සංයුජතාව","",2.0)],
   proof_en="Mass deposited is directly proportional to charge passed (Faraday's first law).",
   proof_si="ආලේපිත ස්කන්ධය ගමන් කළ ආරෝපණයට අනුලෝමව සමානුපාතික වේ (ෆැරඩේගේ පළමු නියමය).",
   obs_en="Copper plates the cathode, the anode dissolves and the blue colour of the solution fades.",
   obs_si="කැතෝඩය මත තඹ ආලේපනය වේ; ඇනෝඩය දියවේ; ද්‍රාවණයේ නිල් පැහැය මැකී යයි."),
 "electromagnet": dict(
   law_en="A soft-iron core inside a current-carrying solenoid becomes a strong electromagnet; strength ∝ NI.",
   law_si="ධාරාවක් ගලන සොලිනොයිඩය තුළ යටිකුරු යකඩ සිලින්ඩරයක් ශක්තිමත් විද්‍යුත් චුම්බකයක් වේ.",
   formula="B ∝ NI/L", x=("I","Current","ධාරාව","A",0.1,2.0,0.1),
   y=("Npins","Paper clips picked","ඇදගන්නා ක්ලිප්","count"),
   ctrl=[("N","Turns","වට ගණන","#",300.0)],
   proof_en="Clips lifted increases linearly with current and with the number of coil turns.",
   proof_si="ඇදගන්නා ක්ලිප් ගණන ධාරාව හා වට ගණන සමඟ රේඛීයව වැඩි වේ.",
   obs_en="Only soft iron is strongly attracted; the electromagnet loses magnetism when the switch opens.",
   obs_si="මෘදු යකඩ පමණක් බලවත් ලෙස ආකර්ෂණය වේ."),
 "induction": dict(
   law_en="Faraday's law: induced emf ε = −N dΦ/dt. A transformer steps voltage by Ns/Np = Vs/Vp.",
   law_si="ෆැරඩේ නියමය: ප්‍රේරිත විග්‍රහ බලය ε = −N dΦ/dt. ට්‍රාන්ස්ෆෝමරයේ Ns/Np = Vs/Vp.",
   formula="ε = −N dΦ/dt ; Vs/Vp = Ns/Np", x=("v","Magnet speed","චුම්බක වේගය","cm/s",2,20,2),
   y=("emf","Induced emf","ප්‍රේරිත වි.ගත බලය","mV"),
   ctrl=[("N","Coil turns","දඟර වට","#",400.0)],
   proof_en="The induced emf is proportional to the rate of change of magnetic flux (magnet speed).",
   proof_si="ප්‍රේරිත විග්‍රහ බලය චුම්බක ප්‍රවාහයේ වෙනස්වීමේ වේගයට අනුලෝමව සමානුපාතික වේ.",
   obs_en="The galvanometer deflects only while the magnet moves, and deflects the opposite way when withdrawn.",
   obs_si="චුම්බකය චලනය වන විට පමණක් ගැල්වනෝමීටරය අපගමනය වේ."),
 "waves": dict(
   law_en="Wave equation: v = fλ. Transverse waves oscillate perpendicular to propagation; longitudinal waves parallel to it.",
   law_si="තරංග සමීකරණය: v = fλ. තීර්යක තරංගවල අංශු චලිතය ප්‍රචාරණ දිශාවට ලම්බක වේ.",
   formula="v = fλ", x=("f","Frequency","සංඛ්‍යාතය","Hz",0.5,5,0.5),
   y=("lam","Wavelength","තරංග ආයාමය","m"),
   ctrl=[("v","Wave speed","තරංග වේගය","m/s",2.0)],
   proof_en="λ = v/f — wavelength is inversely proportional to frequency at constant wave speed.",
   proof_si="λ = v/f — නියත තරංග වේගයකට තරංග ආයාමය සංඛ්‍යාතයට ප්‍රතිලෝමව සමානුපාතික වේ.",
   obs_en="More shakes per second produce shorter waves travelling at the same speed.",
   obs_si="තත්පරයට වැඩි චලන මගින් කෙටි තරංග සෑදේ."),
 "vibration": dict(
   law_en="The frequency of a vibrating blade: f = 1/T. A longer free length vibrates more slowly.",
   law_si="කම්පනය වන පත්‍රිකාවක සංඛ්‍යාතය f = 1/T. දිගු නිදහස් දිගක් සෙමින් කම්පනය වේ.",
   formula="f = 1/T", x=("l","Free length","නිදහස් දිග","cm",2,12,1),
   y=("f","Frequency","සංඛ්‍යාතය","Hz"),
   ctrl=[("E","Material stiffness","ද්‍රව්‍ය දෘඩතාව","GPa",200.0)],
   proof_en="Frequency decreases as the free length increases; f ∝ 1/l² for a vibrating bar.",
   proof_si="නිදහස් දිග වැඩි වන විට සංඛ්‍යාතය අඩු වේ.",
   obs_en="A shorter blade buzzes at a higher pitch.",
   obs_si="කෙටි පත්‍රිකාව ඉහළ ස්වරයකින් නාද වේ."),
 "growth": dict(
   law_en="Seed germination requires water, oxygen and a suitable temperature; enzymes mobilise stored food and the radicle emerges first.",
   law_si="බීජ ප්‍රරෝහණයට ජලය, ඔක්සිජන් හා සුදුසු උෂ්ණත්වය අවශ්‍ය වේ.",
   formula="germination % = germinated/total × 100%", x=("d","Days","දින","day",1,10,1),
   y=("H","Radicle length","මූලාග්‍ර දිග","mm"),
   ctrl=[("T","Temperature","උෂ්ණත්වය","°C",28.0),("water","Water","ජලය","mL",20.0)],
   proof_en="Radicle length increases with time only when all required factors are present.",
   proof_si="සියලු අවශ්‍ය සාධක ඇති විට පමණක් කාලය සමඟ මූල දිග වැඩි වේ.",
   obs_en="Seeds with water, air and warmth germinate while boiled or dry seeds do not.",
   obs_si="ජලය, වාතය හා තාපය ඇති බීජ ප්‍රරෝහණය වේ."),
 "pH": dict(
   law_en="pH = −log[H⁺]; acids give pH < 7, bases pH > 7. Universal indicator gives a characteristic colour for each pH.",
   law_si="pH = −log[H⁺]; අම්ලවල pH < 7, භස්මවල pH > 7. සර්ව දර්ශකය එක් එක් pH අගයට වර්ණයක් දක්වයි.",
   formula="pH = −log[H⁺]", x=("acid","Acid added","එකතු කළ අම්ල පරිමාව","cm³",0,20,2),
   y=("pH","pH","pH අගය","pH"),
   ctrl=[("c0","Initial concentration","ආරම්භක සාන්ද්‍රණය","mol/dm³",0.1)],
   proof_en="pH falls smoothly as acid is added; the indicator colour matches the pH scale.",
   proof_si="අම්ලය එකතු කරන විට pH ක්‍රමයෙන් අඩු වේ.",
   obs_en="The universal indicator paper turns red in acid and blue-purple in alkali.",
   obs_si="සර්ව දර්ශක කඩදාසිය අම්ලවලදී රතු වන අතර භස්මවලදී නිල්-දම් වේ."),
 "rate": dict(
   law_en="Rate of reaction increases with temperature, concentration and surface area, and with a suitable catalyst (MnO₂ on H₂O₂).",
   law_si="ප්‍රතික්‍රියා ශීඝ්‍රතාව උෂ්ණත්වය, සාන්ද්‍රණය හා පෘෂ්ඨ වර්ගඵලය සමඟ වැඩි වේ.",
   formula="rate = ΔV(O₂)/Δt", x=("T","Temperature","උෂ්ණත්වය","°C",10,60,5),
   y=("rate","O₂ volume rate","O₂ පරිමා වේගය","cm³/s"),
   ctrl=[("cat","Catalyst MnO₂","උත්ප්‍රේරකය","g",1.0),("conc","H₂O₂ conc.","H₂O₂ සාන්ද්‍රණය","%",10.0)],
   proof_en="The gas collection rate rises with temperature (~doubles per 10 °C) and jumps when MnO₂ is added.",
   proof_si="උෂ්ණත්වය සමඟ වායු එකතු වීමේ වේගය වැඩි වේ; MnO₂ එකතු කළ විට තියුණු ලෙස වැඩි වේ.",
   obs_en="Brisk effervescence is seen with the catalyst; the glowing splint relights in the O₂.",
   obs_si="උත්ප්‍රේරකය සමඟ වේගවත් වායු නිකුතුවක් දිස් වේ."),
 "combustion": dict(
   law_en="Burning candle wax (a hydrocarbon) gives CO₂ + H₂O, proving the presence of carbon and hydrogen.",
   law_si="දැල්ලෙන් දැවෙන ඉටි පහනෙන් CO₂ හා H₂O ලැබේ; එය කාබන් හා හයිඩ්‍රජන් ඇති බව තහවුරු කරයි.",
   formula="CₙH₂ₙ₊₂ + O₂ → CO₂ + H₂O", x=("t","Burning time","දැවෙන කාලය","s",5,60,5),
   y=("turb","Limewater clouding","හුණු දිය කිරි වර්ණ වීම","%"),
   ctrl=[("air","Air flow","වායු ප්‍රවාහය","%",100.0)],
   proof_en="Limewater clouds (CO₂) and the anhydrous CuSO₄ turns blue (H₂O), proving C and H in the wax.",
   proof_si="හුණු දිය කිරි වර්ණ වීම හා CuSO₄ නිල් වීම මගින් කාබන් හා හයිඩ්‍රජන් සනාථ වේ.",
   obs_en="White precipitate appears in limewater; blue crystals form in the drying tube.",
   obs_si="හුණු දියේ සුදු අවක්ෂේපයක් සෑදේ."),
 "separation": dict(
   law_en="Mixtures are separated using differences in physical properties: filtration, evaporation, distillation, sublimation.",
   law_si="භෞතික ගුණවල වෙනස්කම් මත මිශ්‍රණ වෙන් කරනු ලැබේ: පෙරීම, වාෂ්පීකරණය, ආසවනය, ඌර්ධවපාතනය.",
   formula="efficiency = mass recovered / mass in mixture × 100%", x=("vol","Elapsed time","ගත වූ කාලය","min",1,20,1),
   y=("mass","Collected mass","එකතු වූ ස්කන්ධය","g"),
   ctrl=[("method","Method","ක්‍රමය","name","filtration")],
   proof_en="The separated components regain their distinct properties; the recovery approaches the theoretical mass.",
   proof_si="වෙන් කළ සංඝටක ඒවායේ ගුණ නැවත පෙන්නුම් කරයි.",
   obs_en="The filtrate is clear and the residue stays on the filter paper.",
   obs_si="පෙරන ලද ද්‍රවය පැහැදිලි වන අතර අවශේෂය පෙරහන් කඩදාසියේ රැඳේ."),
 "diffusion": dict(
   law_en="Diffusion is the net movement of particles from high to low concentration; rate increases with temperature.",
   law_si="විසරණය යනු අධික සාන්ද්‍රණයේ සිට අඩු සාන්ද්‍රණයට අංශු ගමන් කිරීමයි.",
   formula="rate ∝ T, 1/M", x=("T","Temperature","උෂ්ණත්වය","°C",20,80,5),
   y=("spread","Spread distance","ව්‍යාප්ත දුර","mm"),
   ctrl=[("conc","Initial concentration","ආරම්භක සාන්ද්‍රණය","%",1.0)],
   proof_en="KMnO₄ spreads faster in hotter water — diffusion rate increases with temperature.",
   proof_si="උණුසුම් ජලයේ KMnO₄ වේගයෙන් ව්‍යාප්ත වේ.",
   obs_en="The purple colour spreads slowly at room temperature but rapidly in hot water.",
   obs_si="දම් පැහැය කාමර උෂ්ණත්වයේ සෙමින් ව්‍යාප්ත වේ."),
 "precipitation": dict(
   law_en="A precipitate forms when two solutions react to give an insoluble product: AgNO₃ + NaCl → AgCl↓ + NaNO₃.",
   law_si="ද්‍රාවණ දෙකක් ප්‍රතික්‍රියා කර අද්‍රාව්‍ය නිෂ්පාදනයක් ලබා දෙන විට අවක්ෂේපයක් සෑදේ.",
   formula="ion product > Ksp → precipitation", x=("vol","Drops added","එකතු කළ බිංදු","#",1,12,1),
   y=("mass","Precipitate mass","අවක්ෂේප ස්කන්ධය","g"),
   ctrl=[("c","Concentration","සාන්ද්‍රණය","mol/dm³",0.1)],
   proof_en="The precipitate appears only when the ion product exceeds Ksp; its mass increases with reagent volume.",
   proof_si="අයන ගුණිතය Ksp ඉක්මවන විට පමණක් අවක්ෂේපය සෑදේ.",
   obs_en="A thick white precipitate of AgCl forms immediately.",
   obs_si="සුදු පැහැති AgCl අවක්ෂේපය වහාම සෑදේ."),
 "reactivity": dict(
   law_en="Metal reactivity series: K > Na > Ca > Mg > Al > Zn > Fe > Pb > Cu > Ag > Au. More reactive metals displace less reactive ones.",
   law_si="ලෝහ ක්‍රියාකාරීත්ව ශ්‍රේණිය: Na > Mg > Zn > Fe > Cu. වඩාත් ක්‍රියාකාරී ලෝහ අඩු ක්‍රියාකාරී ලෝහ විස්ථාපනය කරයි.",
   formula="activity ∝ −E°(M²⁺/M)", x=("metal","Metal","ලෝහය","series",1,5,1),
   y=("rate","Reaction rate","ප්‍රතික්‍රියා වේගය","s⁻¹"),
   ctrl=[("acid","Acid","අම්ලය","name","dil. HCl")],
   proof_en="Reaction rate with dilute acid follows the reactivity series; displacement reactions confirm the order.",
   proof_si="තනුක අම්ලය සමඟ ප්‍රතික්‍රියා වේගය ක්‍රියාකාරීත්ව ශ්‍රේණියට අනුකූල වේ.",
   obs_en="Sodium reacts vigorously, magnesium steadily, zinc slowly and copper not at all.",
   obs_si="සෝඩියම් ඉතා වේගයෙන්, මැග්නීසියම් මධ්‍යස්ථව, තඹ ප්‍රතික්‍රියා නොකරයි."),
 "static": dict(
   law_en="Static charge builds up by friction (triboelectric effect): like charges repel, unlike charges attract.",
   law_si="ඝර්ෂණයෙන් ස්ථිති ආරෝපණ ඇති වේ; සමාන ආරෝපණ විකර්ෂණය වේ.",
   formula="F = kq₁q₂/r²", x=("r","Distance","දුර","cm",2,20,2),
   y=("F","Force","බලය","mN"),
   ctrl=[("q","Charge","ආරෝපණය","nC",10.0)],
   proof_en="Attraction/repulsion force falls off with distance following Coulomb's law.",
   proof_si="කූලෝම් නියමයට අනුව බලය දුර වැඩි වන විට අඩු වේ.",
   obs_en="A rubbed PVC rod attracts small paper pieces and repels another rubbed rod.",
   obs_si="ඇගිලි වලින් ඝර්ෂණය කළ PVC දණ්ඩ කුඩා කඩදාසි කැබලි ආකර්ෂණය කරයි."),
 "magnetism": dict(
   law_en="Magnetic materials (Fe, Ni, Co) are attracted to magnets; field lines run from N to S pole and repel like poles.",
   law_si="චුම්බක ද්‍රව්‍ය (Fe, Ni, Co) චුම්බක මගින් ආකර්ෂණය වේ.",
   formula="B ∝ 1/r³ (dipole)", x=("r","Distance from pole","ධ්‍රැවයේ සිට දුර","cm",1,10,1),
   y=("B","Field strength","ක්ෂේත්‍ර ශක්තිය","mT"),
   ctrl=[("mag","Magnet strength","චුම්බක ශක්තිය","mT",80.0)],
   proof_en="Field strength drops with distance from the pole; only ferromagnetic materials are attracted.",
   proof_si="ධ්‍රැවයේ සිට දුර වැඩි වන විට ක්ෂේත්‍ර ශක්තිය අඩු වේ.",
   obs_en="The compass needle aligns along the field lines of the bar magnet.",
   obs_si="මාලිමා කටුව චුම්බක ක්ෂේත්‍ර රේඛා ඔස්සේ පෙළගැසේ."),
 "transformer": dict(
   law_en="Ideal transformer: Vs/Vp = Ns/Np; power is conserved, so Is/Ip = Np/Ns.",
   law_si="පරිපූර්ණ ට්‍රාන්ස්ෆෝමරය: Vs/Vp = Ns/Np; ජවය සංරක්ෂිත වේ.",
   formula="Vs/Vp = Ns/Np", x=("Ns","Secondary turns","ද්විතීය වට","#",50,1000,50),
   y=("Vs","Secondary voltage","ද්විතීය වෝල්ටීයතාව","V"),
   ctrl=[("Vp","Primary voltage","ප්‍රාථමික වෝල්ටීයතාව","V",240.0),("Np","Primary turns","ප්‍රාථමික වට","#",500.0)],
   proof_en="Secondary voltage scales linearly with turns ratio; step-up and step-down responses match theory.",
   proof_si="ද්විතීය වෝල්ටීයතාව වට අනුපාතය සමඟ රේඛීයව වෙනස් වේ.",
   obs_en="A step-down coil lights a 6 V bulb from 240 V; the core becomes warm with load.",
   obs_si="පියවර-අඩු දඟරයක් 6 V බල්බයක් දල්වයි."),
 "transistor": dict(
   law_en="In a transistor, a small base current controls a large collector current: Ic = βIb.",
   law_si="ට්‍රාන්සිස්ටරයේ කුඩා බේස ධාරාවක් විශාල සංග්‍රාහක ධාරාවක් පාලනය කරයි: Ic = βIb.",
   formula="Ic = βIb", x=("Ib","Base current","බේස ධාරාව","μA",5,100,5),
   y=("Ic","Collector current","සංග්‍රාහක ධාරාව","mA"),
   ctrl=[("beta","β","β","",150.0)],
   proof_en="Collector current is proportional to base current with slope β (current gain).",
   proof_si="සංග්‍රාහක ධාරාව බේස ධාරාවට β බෑවුමකින් සමානුපාතික වේ.",
   obs_en="The bulb brightens as the base current increases — the transistor amplifies.",
   obs_si="බේස ධාරාව වැඩි වන විට බල්බය දීප්තිමත් වේ."),
 "cell": dict(
   law_en="A simple cell converts chemical energy to electrical energy; emf depends on the electrode pair (Daniel cell ≈ 1.1 V).",
   law_si="සරල කෝෂයක් රසායනික ශක්තිය විද්‍යුත් ශක්තියට හරවයි.",
   formula="E°cell = E°cathode − E°anode", x=("pair","Electrode pair","ඉලෙක්ට්‍රෝඩ යුගලය","pair",1,3,1),
   y=("emf","Cell emf","කෝෂ වි.ගත බලය","V"),
   ctrl=[("T","Temperature","උෂ්ණත්වය","°C",25.0)],
   proof_en="The measured emf matches E°cell values from the standard reduction potentials.",
   proof_si="මනින ලද විද්‍යුත්ගාමී බලය සම්මත අගයන්ට අනුකූල වේ.",
   obs_en="The zinc plate dissolves and copper deposits on the copper electrode.",
   obs_si="සින්ක් තහඩුව දියවෙද්දී තඹ මත තඹ ආලේපනය වේ."),
 "corrosion": dict(
   law_en="Iron rusts in the presence of both oxygen and water; salt accelerates rusting, painted/greased iron does not rust.",
   law_si="ඔක්සිජන් හා ජලය දෙකම ඇති විට යකඩ මල කනවා; ලුණු මල කෑම වේගවත් කරයි.",
   formula="4Fe + 3O₂ + xH₂O → 2Fe₂O₃·xH₂O", x=("t","Days","දින","day",1,10,1),
   y=("rust","Rust coverage","මල සෑදීම","%"),
   ctrl=[("salt","Salt (NaCl)","ලුණු","%",3.0),("coat","Protection","ආරක්ෂණය","","none")],
   proof_en="Rust coverage grows fastest in salt water, slower in water, and near zero when protected.",
   proof_si="ලුණු ජලයේ දී වේගයෙන් මල මැලියම් සෑදේ.",
   obs_en="Nails in salt water rust first; oiled nails stay shiny.",
   obs_si="ලුණු ජලයේ ඇණ වේගයෙන් මල කයි."),
 "soak": dict(
   law_en="Vegetative propagation / tissue observation activities: structures are identified and measured under magnification.",
   law_si="අලිංගික ප්‍රජනන ක්‍රියාකාරකම්: ව්‍යුහ විශාලනය යටතේ හඳුනාගෙන මනිනු ලැබේ.",
   formula="observation log", x=("t","Observation step","නිරීක්ෂණ පියවර","#",1,6,1),
   y=("obs","Structures identified","හඳුනාගත් ව්‍යුහ","count"),
   ctrl=[("mag","Lens","කාචය","×",10.0)],
   proof_en="All labelled structures are identified in the correct order.",
   proof_si="සියලු ව්‍යුහ නිවැරදි පිළිවෙළින් හඳුනා ගැනේ.",
   obs_en="The observed structures match the textbook diagram.",
   obs_si="නිරීක්ෂිත ව්‍යුහ පෙළපොත් සටහනට ගැළපේ."),
}

# common apparatus library used for 3D composition when a slot does not list
DOMAIN_DEFAULT_APPARATUS = {
 "PHYSICS_MECHANICS": [("RETORT_STAND", "Retort stand", "රිටෝට් ස්ටෑන්ඩය"), ("SPRING_BALANCE", "Spring balance", "ස්ප්‍රිං තරාදිය"), ("METRE_RULE", "Metre rule", "මීටර් කෝදුව")],
 "PHYSICS_OPTICS": [("RAY_BOX", "Ray box", "කිරණ පෙට්ටිය"), ("SCREEN", "White screen", "සුදු තිරය"), ("METRE_RULE", "Metre rule", "මීටර් කෝදුව")],
 "PHYSICS_ELECTRICITY": [("POWER_SUPPLY", "DC power supply", "විදුලි සැපයුම"), ("AMMETER", "Ammeter", "ඇමීටරය"), ("WIRES", "Connecting wires", "සම්බන්ධක කම්බි")],
 "PHYSICS_THERMAL": [("THERMOMETER", "Thermometer", "තාපමානය"), ("BUNSEN_BURNER", "Bunsen burner", "බන්සන් දාහකය"), ("TRIPOD", "Tripod stand", "තුන්පාද ස්ටෑන්ඩය")],
 "CHEMISTRY_REACTION": [("TEST_TUBE", "Test tubes", "පරීක්ෂණ නළ"), ("BUNSEN_BURNER", "Bunsen burner", "බන්සන් දාහකය"), ("REAGENT_BOTTLE", "Reagent bottles", "ප්‍රතිකාරක බෝතල")],
 "CHEMISTRY_TITRATION": [("BURETTE", "Burette", "බියුරෙට් නළය"), ("CONICAL_FLASK", "Conical flask", "කේතුකාර තැටිය"), ("PIPETTE", "Pipette", "පිපෙට්ටුව"), ("INDICATOR_BOTTLE", "Phenolphthalein", "ෆිනොල්ෆ්තලීන්")],
 "CHEMISTRY_ELECTRO": [("BEAKER", "Beaker", "බීකරය"), ("POWER_SUPPLY", "DC power supply", "විදුලි සැපයුම"), ("WIRES", "Connecting wires", "සම්බන්ධක කම්බි")],
 "BIOLOGY_MICROSCOPY": [("MICROSCOPE", "Compound microscope", "සංයුක්ත ක්ෂුද්‍ර දර්ශකය"), ("SLIDE", "Glass slide", "වීදුරු ස්ලයිඩය"), ("DROPPER", "Dropper", "බිංදු මාපකය")],
 "BIOLOGY_PHYSIOLOGY": [("BEAKER", "Beaker", "බීකරය"), ("TEST_TUBE", "Test tube", "පරීක්ෂණ නළය"), ("THERMOMETER", "Thermometer", "තාපමානය")],
}

# --------------------------------------------------------------------------
# Curated per-slot table.  key = G{grade}-{activity_number}
# (en, si, domain, solver_or_None, kind)
# solver=None -> GUIDE entry (guided textbook procedure, no live measurement)
# --------------------------------------------------------------------------
SLOTS = {
 # ---------------- GRADE 10 ----------------
 "G10-1.1": ("Activity of amylase on starch", "පිෂ්ඨය මත ඇමිලේස් එන්සයිමයේ ක්‍රියාකාරකම", "BIOLOGY_PHYSIOLOGY", "enzyme", "FULL"),
 "G10-1.2": ("Identification of water as a constituent of food", "ආහාරවල ජලය සංඝටකයක් ලෙස හඳුනා ගැනීම", "CHEMISTRY_REACTION", "foodtest", "MEDIUM"),
 "G10-1.3": ("Identification of carbon in bio-molecules", "ජෛව අණුවල කාබන් අඩංගු බව හඳුනා ගැනීම", "CHEMISTRY_REACTION", "foodtest", "MEDIUM"),
 "G10-1.4": ("Identification of nitrogen in bio-molecules", "ජෛව අණුවල නයිට්‍රජන් අඩංගු බව හඳුනා ගැනීම", "CHEMISTRY_REACTION", "foodtest", "MEDIUM"),
 "G10-3.1": ("Sodium is stored in paraffin oil", "සෝඩියම් ලෝහ පැරෆින් තෙල් තුළ ගබඩා කරන ආකාරය", "CHEMISTRY_REACTION", "reactivity", "MEDIUM"),
 "G10-5.1": ("Effect of the nature of surfaces on limiting friction", "සීමාකාරී ඝර්ෂණය පෘෂ්ඨවල ස්වභාවය මත රඳා පැවතීම", "PHYSICS_MECHANICS", "friction", "FULL"),
 "G10-5.2": ("Effect of roughness of surfaces on friction", "පෘෂ්ඨවල රළු බව ඝර්ෂණයට බලපෑම", "PHYSICS_MECHANICS", "friction", "FULL"),
 "G10-5.3": ("Limiting friction does not depend on the area of contact", "සීමාකාරී ඝර්ෂණය ස්පර්ශ වර්ගඵලය මත රඳා නොපැවතීම", "PHYSICS_MECHANICS", "friction", "FULL"),
 "G10-5.4": ("Dependence of limiting friction on the normal reaction", "සීමාකාරී ඝර්ෂණය ලම්බ ප්‍රතික්‍රියාව මත රඳා පැවතීම", "PHYSICS_MECHANICS", "friction", "FULL"),
 "G10-6.1": ("Study of animal cells (cheek cells)", "සත්ත්ව සෛල (කම්මුල් සෛල) අධ්‍යයනය", "BIOLOGY_MICROSCOPY", "microscope", "FULL"),
 "G10-6.2": ("Study of plant cells (onion peel cells)", "ශාක සෛල (ළූණු පොතු සෛල) අධ්‍යයනය", "BIOLOGY_MICROSCOPY", "microscope", "FULL"),
 "G10-6.3": ("Observation of permanent slides and electron micrographs", "ස්ථිර ස්ලයිඩ හා ඉලෙක්ට්‍රෝන අන්වීක්ෂ සටහන් නිරීක්ෂණය", "BIOLOGY_MICROSCOPY", "microscope", "MEDIUM"),
 "G10-8.1": ("Observation of organisms in pond water", "ගල් ජලයේ ඇති සූක්ෂ්ම ජීවීන් නිරීක්ෂණය", "BIOLOGY_MICROSCOPY", "microscope", "MEDIUM"),
 "G10-8.2": ("Release of carbon dioxide during respiration", "ශ්වසනයේ දී කාබන් ඩයොක්සයිඩ් පිටවීම", "BIOLOGY_PHYSIOLOGY", "respiration", "FULL"),
 "G10-8.3": ("Absorption of oxygen during respiration", "ශ්වසනයේ දී ඔක්සිජන් අවශෝෂණය වීම", "BIOLOGY_PHYSIOLOGY", "respiration", "MEDIUM"),
 "G10-8.4": ("Observation of plant growth using an auxanometer", "ඕක්සනෝමීටරය භාවිතයෙන් ශාක වර්ධනය නිරීක්ෂණය", "BIOLOGY_PHYSIOLOGY", "growth", "MEDIUM"),
 "G10-9.1": ("Resultant of forces using a trolley (triangle of forces)", "ට්‍රොලියක් යොදාගෙන බල ත්‍රිකෝණය මගින් සම්ප්‍රයුක්ත බලය", "PHYSICS_MECHANICS", "vectors", "MEDIUM"),
 "G10-9.2": ("Resultant of two parallel forces", "සමාන්තර බල දෙකක සම්ප්‍රයුක්තය", "PHYSICS_MECHANICS", "vectors", "MEDIUM"),
 "G10-9.3": ("Equilibrium under three coplanar forces", "සමතල බල තුනක් යටතේ සමතුලිතතාව", "PHYSICS_MECHANICS", "vectors", "MEDIUM"),
 "G10-10.1": ("Displaying covalent bonds with models", "ආකෘති භාවිතයෙන් සහසංයුජ බන්ධන දැක්වීම", "CHEMISTRY_REACTION", "soak", "GUIDE"),
 "G10-10.2": ("Constructing models of molecules", "අණු ආකෘති තැනීම", "CHEMISTRY_REACTION", "soak", "GUIDE"),
 "G10-10.3": ("Electrical conductivity of ionic and covalent solutions", "අයනික හා සහසංයුජ සංයෝග ද්‍රාවණවල විද්‍යුත් සන්නායකතාව", "CHEMISTRY_REACTION", "conductivity", "FULL"),
 "G10-10.10": ("Model of the sodium chloride ionic lattice", "සෝඩියම් ක්ලෝරයිඩ් අයනික දැලිස් ආකෘතිය", "CHEMISTRY_REACTION", "soak", "GUIDE"),
 "G10-11.1": ("Verification of the principle of moments", "ඝූර්ණ නියමය සත්‍යාපනය කිරීම", "PHYSICS_MECHANICS", "moments", "FULL"),
 "G10-11.2": ("Experiment with a couple of forces", "බල යුග්මයක් සම්බන්ධ පරීක්ෂණය", "PHYSICS_MECHANICS", "moments", "MEDIUM"),
 "G10-11.3": ("Applications of the turning effect of forces", "බලයක භ්‍රමණ ආචරණයේ යෙදීම්", "PHYSICS_MECHANICS", "moments", "MEDIUM"),
 "G10-12.1": ("Equilibrium of a body under two forces", "බල දෙකක් යටතේ වස්තුවක සමතුලිතතාව", "PHYSICS_MECHANICS", "vectors", "MEDIUM"),
 "G10-12.2": ("Equilibrium under three coplanar parallel forces", "සමතල සමාන්තර බල තුනක් යටතේ සමතුලිතතාව", "PHYSICS_MECHANICS", "moments", "MEDIUM"),
 "G10-12.3": ("Equilibrium under three non-parallel forces", "සමාන්තර නොවන බල තුනක් යටතේ සමතුලිතතාව", "PHYSICS_MECHANICS", "vectors", "MEDIUM"),
 "G10-12.4": ("Centre of gravity of a lamina", "තහඩුවක ගුරුත්ව කේන්ද්‍රය සෙවීම", "PHYSICS_MECHANICS", "moments", "MEDIUM"),
 "G10-13.1": ("Classification of organisms", "ජීවීන් වර්ගීකරණය කිරීම", "BIOLOGY_PHYSIOLOGY", "soak", "GUIDE"),
 "G10-13.2": ("Observation of Mucor on a bread slice", "පාන් පෙති කැබැල්ලක මියුකෝර් නිරීක්ෂණය", "BIOLOGY_MICROSCOPY", "microscope", "MEDIUM"),
 "G10-13.3": ("Comparing tap root and fibrous root systems", "මුදුන් මුල් හා තන්තු මුල් පද්ධති සංසන්දනය", "BIOLOGY_MICROSCOPY", "microscope", "MEDIUM"),
 "G10-13.4": ("Scientific names of plants in the school garden", "පාසල් උද්‍යානයේ ශාකවල විද්‍යාත්මක නාම", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G10-14.1": ("Vegetative propagation in plants", "ශාකවල අලිංගික ප්‍රජනනය", "BIOLOGY_PHYSIOLOGY", "growth", "MEDIUM"),
 "G10-14.2": ("Ground layering", "භූමි අතු බැඳීම", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G10-14.3": ("Twig grafting / bud grafting", "අත්තු බද්ධය / අංකුර බද්ධය", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G10-14.4": ("Structure of a flower (hand lens)", "මලක ව්‍යුහය (අත් කාචයෙන්)", "BIOLOGY_MICROSCOPY", "microscope", "MEDIUM"),
 "G10-14.5": ("External factors required for seed germination", "බීජ ප්‍රරෝහණයට අවශ්‍ය බාහිර සාධක", "BIOLOGY_PHYSIOLOGY", "growth", "FULL"),
 "G10-15.1": ("Dependence of liquid pressure on the water column shape", "ද්‍රව පීඩනය ජල ස්තම්භයේ හැඩය මත රඳා පැවතීම", "PHYSICS_MECHANICS", "pressure", "FULL"),
 "G10-15.2": ("Investigation of gas pressure", "වායු පීඩනය පිළිබඳ පරීක්ෂණය", "PHYSICS_MECHANICS", "pressure", "MEDIUM"),
 "G10-15.3": ("Verification of Archimedes' principle with a spring balance", "ස්ප්‍රිං තරාදියක් යොදා ආකිමිඩීස් නියමය සත්‍යාපනය", "PHYSICS_MECHANICS", "buoyancy", "FULL"),
 "G10-15.4": ("Upthrust depends on the submerged volume", "උඩුතෙරපුම ගිලුණු පරිමාව මත රඳා පැවතීම", "PHYSICS_MECHANICS", "buoyancy", "FULL"),
 "G10-15.5": ("Floating and sinking of objects", "වස්තු පාවීම හා ගිලීම", "PHYSICS_MECHANICS", "buoyancy", "FULL"),
 "G10-16.1": ("Action of acids and bases (indicators, metals)", "අම්ල හා භස්මවල ක්‍රියාකාරීත්වය (දර්ශක, ලෝහ)", "CHEMISTRY_REACTION", "pH", "MEDIUM"),
 "G10-16.2": ("Precipitation reactions between solutions", "ද්‍රාවණ අතර අවක්ෂේපන ප්‍රතික්‍රියා", "CHEMISTRY_REACTION", "precipitation", "MEDIUM"),
 "G10-16.3": ("Reactions of sodium and magnesium with oxygen", "සෝඩියම් හා මැග්නීසියම් ඔක්සිජන් සමඟ ප්‍රතික්‍රියා කිරීම", "CHEMISTRY_REACTION", "reactivity", "MEDIUM"),
 "G10-16.4": ("Reaction of sodium with water", "සෝඩියම් ජලය සමඟ ප්‍රතික්‍රියා කිරීම", "CHEMISTRY_REACTION", "reactivity", "MEDIUM"),
 "G10-16.5": ("Reaction of magnesium with water / steam", "මැග්නීසියම් ජලය/වාෂ්ප සමඟ ප්‍රතික්‍රියා කිරීම", "CHEMISTRY_REACTION", "reactivity", "MEDIUM"),
 "G10-16.6": ("Reaction of metals with dilute acids", "ලෝහ තනුක අම්ල සමඟ ප්‍රතික්‍රියා කිරීම", "CHEMISTRY_REACTION", "reactivity", "FULL"),
 "G10-16.7": ("Displacement reaction: zinc with copper sulphate", "විස්ථාපන ප්‍රතික්‍රියාව: සින්ක් හා තඹ සල්ෆේට්", "CHEMISTRY_ELECTRO", "precipitation", "MEDIUM"),
 "G10-17.2": ("Effect of temperature on the rate of reaction", "උෂ්ණත්වය ප්‍රතික්‍රියා ශීඝ්‍රතාවට බලපෑම", "CHEMISTRY_REACTION", "rate", "FULL"),
 "G10-17.4": ("Effect of a catalyst (MnO₂) on H₂O₂ decomposition", "උත්ප්‍රේරකයේ (MnO₂) බලපෑම — H₂O₂ විඝටනය", "CHEMISTRY_REACTION", "rate", "FULL"),
 "G10-18.1": ("Variation of potential energy with height", "උස සමඟ විභව ශක්තියේ විචලනය", "PHYSICS_MECHANICS", "energy", "FULL"),
 "G10-18.2": ("Transformation of potential energy to kinetic energy", "විභව ශක්තිය චාලක ශක්තියට පත්වීම", "PHYSICS_MECHANICS", "energy", "MEDIUM"),
 "G10-18.18": ("Potential energy — supplementary readings", "විභව ශක්තිය — අතිරේක පාඨාංක", "PHYSICS_MECHANICS", "energy", "MEDIUM"),
 "G10-19.1": ("Static electricity with a PVC rod", "PVC දණ්ඩක් භාවිතයෙන් ස්ථිති විද්‍යුතය", "PHYSICS_ELECTRICITY", "static", "MEDIUM"),
 "G10-19.2": ("Measuring potential difference with a voltmeter", "වෝල්ට්මීටරයකින් විභව අන්තරය මැනීම", "PHYSICS_ELECTRICITY", "ohm", "MEDIUM"),
 "G10-19.3": ("Relationship between current and potential difference (Ohm's law)", "ධාරාව හා විභව අන්තරය අතර සම්බන්ධය (ඕම් නියමය)", "PHYSICS_ELECTRICITY", "ohm", "FULL"),
 "G10-19.4": ("Factors affecting the resistance of a conductor", "සන්නායකයක ප්‍රතිරෝධයට බලපාන සාධක", "PHYSICS_ELECTRICITY", "resistance", "FULL"),
 "G10-19.5": ("Series and parallel combinations of resistors", "ප්‍රතිරෝධක ශ්‍රේණිගත හා සමාන්තර සංයෝජන", "PHYSICS_ELECTRICITY", "circuit", "FULL"),
 "G10-19.16": ("Circuit current and voltage readings", "පරිපථයේ ධාරා හා වෝල්ටීයතා පාඨාංක", "PHYSICS_ELECTRICITY", "ohm", "MEDIUM"),
 "G10-19.19": ("A simple circuit with a switch", "ස්විචයක් සහිත සරල පරිපථයක්", "PHYSICS_ELECTRICITY", "circuit", "MEDIUM"),
 "G10-20.1": ("Inherited characteristics in a family", "පවුලක ප්‍රවේණි ලක්ෂණ", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G10-20.2": ("Probability patterns in a bead experiment", "පබළු පරීක්ෂණයේ සම්භාවිතා රටාව", "BIOLOGY_PHYSIOLOGY", "genetics", "FULL"),
 # ---------------- GRADE 11 ----------------
 "G11-1.1": ("Study of plant tissues (epidermal peels)", "ශාක පටක අධ්‍යයනය (පෘෂ්ඨීය පොතු)", "BIOLOGY_MICROSCOPY", "microscope", "FULL"),
 "G11-1.2": ("Observation of prop roots and stilt roots", "ආධාරක මුල් හා කුණ්ඩලාකාර මුල් නිරීක්ෂණය", "BIOLOGY_MICROSCOPY", "microscope", "MEDIUM"),
 "G11-1.3": ("Observation of a transverse section of a stem", "කඳක තිරස් ඡේදනයක් නිරීක්ෂණය", "BIOLOGY_MICROSCOPY", "microscope", "FULL"),
 "G11-2.1": ("Oxygen production in photosynthesis (Hydrilla)", "ප්‍රභාසංශ්ලේෂණයේදී ඔක්සිජන් නිපදවීම (හයිඩ්‍රිලා)", "BIOLOGY_PHYSIOLOGY", "photosynthesis", "FULL"),
 "G11-2.2": ("Testing the leaf for starch (destarching)", "පත්‍රයේ පිෂ්ඨය සෙවීම (පිෂ්ඨය ඉවත් කිරීම)", "BIOLOGY_PHYSIOLOGY", "foodtest", "FULL"),
 "G11-2.3": ("Light energy is required for photosynthesis", "ප්‍රභාසංශ්ලේෂණයට ආලෝක ශක්තිය අවශ්‍ය බව", "BIOLOGY_PHYSIOLOGY", "photosynthesis", "FULL"),
 "G11-2.4": ("Carbon dioxide is required for photosynthesis", "ප්‍රභාසංශ්ලේෂණයට CO₂ අවශ්‍ය බව", "BIOLOGY_PHYSIOLOGY", "photosynthesis", "MEDIUM"),
 "G11-2.5": ("Chlorophyll is required for photosynthesis", "ප්‍රභාසංශ්ලේෂණයට ක්ලෝරොෆිල් අවශ්‍ය බව", "BIOLOGY_PHYSIOLOGY", "photosynthesis", "MEDIUM"),
 "G11-2.6": ("Oxygen is produced during photosynthesis", "ප්‍රභාසංශ්ලේෂණයේදී O₂ නිපදවන බව", "BIOLOGY_PHYSIOLOGY", "photosynthesis", "FULL"),
 "G11-3.1": ("Separation of a naphthalene–copper sulphate mixture", "නැප්තලීන්–තඹ සල්ෆේට් මිශ්‍රණය වෙන් කිරීම", "CHEMISTRY_REACTION", "separation", "MEDIUM"),
 "G11-3.2": ("Diffusion of potassium permanganate in water", "පොටෑසියම් ප'මැංගනේට් ජලයේ විසරණය", "CHEMISTRY_REACTION", "diffusion", "FULL"),
 "G11-3.3": ("Filtration of a soil–water mixture", "පස්–ජල මිශ්‍රණයක් පෙරීම", "CHEMISTRY_REACTION", "separation", "MEDIUM"),
 "G11-4.1": ("Transverse waves with a slinky spring", "ස්ලින්කි ස්ප්‍රිංගයකින් තීර්යක තරංග", "PHYSICS_MECHANICS", "waves", "FULL"),
 "G11-4.2": ("Observing transverse wave motion with ribbons", "රිබන් පටි මගින් තීර්යක තරංග චලිතය නිරීක්ෂණය", "PHYSICS_MECHANICS", "waves", "MEDIUM"),
 "G11-4.3": ("Longitudinal waves: compression and rarefaction", "අන්වායාම තරංග: සම්පීඩන හා විරලන", "PHYSICS_MECHANICS", "waves", "MEDIUM"),
 "G11-4.4": ("Frequency of a vibrating hacksaw blade", "කම්පනය වන යකඩ කියත් තලයක සංඛ්‍යාතය", "PHYSICS_MECHANICS", "vibration", "FULL"),
 "G11-5.1": ("Focal length of a concave mirror (distant object)", "අවතල දර්පණයක නාභි දුර (දුරස් වස්තුව)", "PHYSICS_OPTICS", "mirror", "FULL"),
 "G11-5.2": ("Image formation by a concave mirror", "අවතල දර්පණයකින් ප්‍රතිබිම්බ සෑදීම", "PHYSICS_OPTICS", "mirror", "FULL"),
 "G11-5.3": ("Image formation by a convex mirror", "උත්තල දර්පණයකින් ප්‍රතිබිම්බ සෑදීම", "PHYSICS_OPTICS", "mirror", "MEDIUM"),
 "G11-5.4": ("Refraction of light through a glass block", "වීදුරු කුට්ටියක් හරහා ආලෝකයේ වර්තනය", "PHYSICS_OPTICS", "refraction", "FULL"),
 "G11-5.5": ("Convex lens concentrates sunlight at the focus", "උත්තල කාචයක් නාභියේදී හිරු එළිය එක්රැස් කිරීම", "PHYSICS_OPTICS", "lens", "MEDIUM"),
 "G11-5.6": ("Focal length of a convex lens (distant window)", "උත්තල කාචයක නාභි දුර (දුරස් කවුළුව)", "PHYSICS_OPTICS", "lens", "FULL"),
 "G11-5.7": ("Image formation by a convex lens", "උත්තල කාචයකින් ප්‍රතිබිම්බ සෑදීම", "PHYSICS_OPTICS", "lens", "FULL"),
 "G11-6.1": ("Test for starch in a leaf", "පත්‍රයක පිෂ්ඨය සඳහා පරීක්ෂණය", "BIOLOGY_PHYSIOLOGY", "foodtest", "MEDIUM"),
 "G11-6.2": ("Internal structure of a kidney", "වකුගඩුවක අභ්‍යන්තර ව්‍යුහය", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G11-6.3": ("Blood circulation in capillaries (fish tail)", "කේශනාලිකා තුළ රුධිර සංසරණය (මසුන්ගේ වල්ගය)", "BIOLOGY_MICROSCOPY", "microscope", "MEDIUM"),
 "G11-6.4": ("Structure of the heart", "හෘදයේ ව්‍යුහය", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G11-6.6": ("Internal structure of a kidney — supplementary", "වකුගඩුවක අභ්‍යන්තර ව්‍යුහය — අතිරේක", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G11-7.1": ("Identification of acids and bases using indicators", "දර්ශක භාවිතයෙන් අම්ල හා භස්ම හඳුනා ගැනීම", "CHEMISTRY_TITRATION", "titration", "FULL"),
 "G11-8.1": ("Exothermic and endothermic dissolution (NaOH / NH₄Cl)", "තාපදායක හා තාපග්‍රාහී දියවීම (NaOH/NH₄Cl)", "PHYSICS_THERMAL", "enthalpy", "FULL"),
 "G11-8.2": ("Heat change: magnesium with hydrochloric acid", "තාප වෙනස: මැග්නීසියම් හා හයිඩ්‍රොක්ලෝරික් අම්ලය", "PHYSICS_THERMAL", "enthalpy", "FULL"),
 "G11-8.3": ("Endothermic reaction: citric acid with bicarbonate", "තාපග්‍රාහී ප්‍රතික්‍රියාව: සිට්‍රික් අම්ල + බයිකාබනේට්", "CHEMISTRY_REACTION", "enthalpy", "MEDIUM"),
 "G11-8.4": ("Heat of neutralisation (NaOH + HCl calorimetry)", "උදාසීනීකරණ තාපය (NaOH + HCl කැලරිමිතිය)", "PHYSICS_THERMAL", "calorimetry", "FULL"),
 "G11-9.1": ("Specific heat capacity of a metal (iron block)", "ලෝහයක විශිෂ්ට තාප ධාරිතාව (යකඩ කුට්ටිය)", "PHYSICS_THERMAL", "calorimetry", "FULL"),
 "G11-9.2": ("Heating curves with three liquids", "ද්‍රව තුනක් සමඟ තාපන වක්‍ර", "PHYSICS_THERMAL", "calorimetry", "MEDIUM"),
 "G11-9.3": ("Thermal expansion: ball and ring experiment", "තාප ප්‍රසාරණය: බෝල හා වළල්ල පරීක්ෂණය", "PHYSICS_THERMAL", "expansion", "FULL"),
 "G11-9.4": ("Expansion of liquids in a test tube", "පරීක්ෂණ නළයක ද්‍රව ප්‍රසාරණය", "PHYSICS_THERMAL", "expansion", "MEDIUM"),
 "G11-9.5": ("Change of state: ice and balloon experiments", "අවස්ථා විපර්යාසය: අයිස් හා බැලූන් පරීක්ෂණ", "PHYSICS_THERMAL", "expansion", "MEDIUM"),
 "G11-11.1": ("p-n junction diode: forward and reverse bias", "p-n සන්ධි ඩයෝඩය: ඉදිරි හා පසු නැඹුරුව", "PHYSICS_ELECTRICITY", "diode", "FULL"),
 "G11-11.2": ("Full-wave rectification with four diodes", "ඩයෝඩ හතරක් සමඟ පූර්ණ තරංග ඍජුකරණය", "PHYSICS_ELECTRICITY", "diode", "MEDIUM"),
 "G11-11.3": ("Transistor as an amplifier (D400)", "ට්‍රාන්සිස්ටරය වර්ධකයක් ලෙස (D400)", "PHYSICS_ELECTRICITY", "transistor", "MEDIUM"),
 "G11-11.4": ("Transistor audio amplifier circuit", "ට්‍රාන්සිස්ටර ශ්‍රව්‍ය වර්ධක පරිපථය", "PHYSICS_ELECTRICITY", "transistor", "MEDIUM"),
 "G11-11.5": ("Power transistor circuit (D313)", "බල ට්‍රාන්සිස්ටර පරිපථය (D313)", "PHYSICS_ELECTRICITY", "transistor", "MEDIUM"),
 "G11-11.6": ("Light-dependent resistor (LDR) circuit", "ආලෝක සංවේදී ප්‍රතිරෝධක (LDR) පරිපථය", "PHYSICS_ELECTRICITY", "transistor", "MEDIUM"),
 "G11-12.1": ("Construction of a simple cell", "සරල කෝෂයක් තැනීම", "CHEMISTRY_ELECTRO", "cell", "MEDIUM"),
 "G11-12.2": ("Electrolysis of copper sulphate", "තඹ සල්ෆේට් විද්‍යුත් විච්ඡේදනය", "CHEMISTRY_ELECTRO", "electrolysis", "FULL"),
 "G11-12.3": ("Corrosion of iron (rusting) and protection", "යකඩ විඛාදනය (මල මැලියම්) හා ආරක්ෂණය", "CHEMISTRY_ELECTRO", "corrosion", "FULL"),
 "G11-13.1": ("Magnetic and non-magnetic materials", "චුම්බකීය හා අචුම්බකීය ද්‍රව්‍ය", "PHYSICS_ELECTRICITY", "magnetism", "MEDIUM"),
 "G11-13.2": ("Magnetic field around a current-carrying conductor", "ධාරාවක් ගෙන යන සන්නායකයක් වටා චුම්බක ක්ෂේත්‍රය", "PHYSICS_ELECTRICITY", "magnetism", "FULL"),
 "G11-13.3": ("Force on a current-carrying conductor in a magnetic field", "චුම්බක ක්ෂේත්‍රයක ධාරාවක් ගෙන යන සන්නායකයක් මත බලය", "PHYSICS_ELECTRICITY", "magnetism", "MEDIUM"),
 "G11-13.4": ("Electromagnet with a soft-iron core", "මෘදු යකඩ සිලින්ඩරයක් සහිත විද්‍යුත් චුම්බකය", "PHYSICS_ELECTRICITY", "electromagnet", "FULL"),
 "G11-13.5": ("Electromagnetic induction with a magnet and coil", "චුම්බකයක් හා දඟරයක් සමඟ විද්‍යුත් චුම්බක ප්‍රේරණය", "PHYSICS_ELECTRICITY", "induction", "FULL"),
 "G11-13.6": ("Mutual induction and the transformer", "අන්‍යෝන්‍ය ප්‍රේරණය හා ට්‍රාන්ස්ෆෝමරය", "PHYSICS_ELECTRICITY", "transformer", "FULL"),
 "G11-14.1": ("Carbon and hydrogen in candle wax", "ඉටි පහනේ ඉටියේ කාබන් හා හයිඩ්‍රජන් තහවුරු කිරීම", "CHEMISTRY_REACTION", "combustion", "FULL"),
 "G11-14.2": ("Making models of alkanes", "ඇල්කේන ආකෘති තැනීම", "CHEMISTRY_REACTION", "soak", "GUIDE"),
 "G11-15.1": ("Environmental pollutants in the school premises", "පාසල් භූමියේ පාරිසරික දූෂක", "BIOLOGY_PHYSIOLOGY", None, "GUIDE"),
 "G11-15.2": ("Acidity of rain water after a drought", "නියඟයෙන් පසු වැසි ජලයේ ආම්ලිකතාව", "CHEMISTRY_REACTION", "pH", "MEDIUM"),
 "G11-15.3": ("E-numbers of food items", "ආහාරවල E-අංක", "CHEMISTRY_REACTION", None, "GUIDE"),
 "G11-15.4": ("Investigation of food colourings and flavours", "ආහාර වර්ණක හා රසකාරක පිළිබඳ පරීක්ෂණය", "CHEMISTRY_REACTION", None, "GUIDE"),
}

# Per-slot bilingual steps for the simulation tiers (concise; textbook procedure)
DEFAULT_STEPS = {
 "friction": [("Place the wooden block on the bench and load it to obtain a known normal reaction R.", "කුට්ටිය මේසය මත තබා දන්නා ලම්බ ප්‍රතික්‍රියාවක් R ලබා ගන්න."),
              ("Pull the block gradually with the spring balance until it just begins to slide; record F.", "ස්ප්‍රිං තරාදියෙන් සෙමින් ඇද කුට්ටිය ලිස්සා යාම ඇරඹෙන තෙක් අදින්න; F සටහන් කරන්න."),
              ("Repeat for each load (R) and record the readings.", "එක් එක් බර (R) සඳහා නැවත කර පාඨාංක සටහන් කරන්න."),
              ("Plot the graph of F against R and find the gradient (µ).", "F එදිරිව R ප්‍රස්තාරය අඳින්න; බෑවුම (µ) සොයන්න.")],
 "microscope": [("Prepare a wet mount of the specimen on a clean glass slide.", "පිරිසිදු ස්ලයිඩයක් මත නියැදියේ තෙත් ස්ලයිඩයක් සාදන්න."),
                ("Place the slide on the stage and focus with the low-power objective.", "ස්ලයිඩය වේදිකාව මත තබා අඩු බලයේ කාචයෙන් නාභිගත කරන්න."),
                ("Observe the cells and draw labelled diagrams.", "සෛල නිරීක්ෂණය කර ලේබල් සහිත සටහන් අඳින්න."),
                ("Increase the magnification and record the structures seen.", "විශාලනය වැඩි කර දිස්වන ව්‍යුහ සටහන් කරන්න.")],
 "ohm": [("Connect the cells, switch, ammeter, rheostat and nichrome wire in series; connect the voltmeter in parallel across the wire.", "කෝෂ, ස්විචය, ඇමීටරය, ධාරා නියාමකය හා නික්‍රෝම් කම්බිය ශ්‍රේණිගතව සම්බන්ධ කරන්න; වෝල්ට්මීටරය කම්බියට සමාන්තරගතව සම්බන්ධ කරන්න."),
          ("Adjust the rheostat to obtain different currents.", "විවිධ ධාරා ලබා ගැනීමට ධාරා නියාමකය සකසන්න."),
          ("Record the ammeter and voltmeter readings at each setting.", "එක් එක් අවස්ථාවේ ඇමීටර හා වෝල්ට්මීටර පාඨාංක සටහන් කරන්න."),
          ("Plot V against I and calculate the gradient; this equals R.", "V එදිරිව I ප්‍රස්තාරය අඳින්න; බෑවුම R ට සමාන බව තහවුරු කරන්න.")],
 "titration": [("Fill the burette with the base solution and adjust to the zero mark.", "බියුරෙට්ටුව භස්ම ද්‍රාවණයෙන් පුරවා ශුන්‍ය ලකුණට සකසන්න."),
               ("Pipette the acid into the conical flask and add phenolphthalein.", "අම්ලය පිපෙට්ටුවෙන් කේතුකාර තැටියට ලබා ෆිනොල්ෆ්තලීන් එකතු කරන්න."),
               ("Titrate drop by drop until the colour changes at the end point.", "වර්ණය වෙනස් වන තෙක් බිංදුවෙන් බිංදුව උදාසීන කරන්න."),
               ("Record the end point volume and repeat for concordant values.", "අවසන් ලක්ෂ්‍ය පරිමාව සටහන් කර නැවත සිදු කර ගැළපෙන අගයන් ලබා ගන්න.")],
 "photosynthesis": [("Place the Hydrilla sprig in water with sodium bicarbonate inside the funnel under the boiling tube.", "හයිඩ්‍රිලා ශාකය සෝඩියම් බයිකාබනේට් සහිත ජලයේ පුනීලය යට තබන්න."),
                    ("Switch on the lamp at a measured distance from the apparatus.", "මනින ලද දුරකින් ලාම්පුව දල්වන්න."),
                    ("Count the oxygen bubbles released per minute.", "විනාඩියකට පිටවන ඔක්සිජන් බුබුළු ගණන් කරන්න."),
                    ("Vary the distance and plot bubble rate against 1/d².", "දුර වෙනස් කර 1/d² එදිරිව බුබුළු වේගය ප්‍රස්තාරගත කරන්න.")],
}
GENERIC_STEPS = [("Arrange the apparatus as shown in the textbook diagram.", "පෙළපොත් සටහනට අනුව උපකරණ සකසන්න."),
                 ("Follow the procedure carefully, observing safety rules.", "ආරක්ෂක නීති පිළිපදිමින් ක්‍රියාපටිපාටිය අනුගමනය කරන්න."),
                 ("Record the observations in the data table.", "නිරීක්ෂණ දත්ත වගුවේ සටහන් කරන්න."),
                 ("Compare the observations with the expected result and conclude.", "නිරීක්ෂණ අපේක්ෂිත ප්‍රතිඵලය සමඟ සංසන්දනය කර නිගමනය කරන්න.")]

GUIDE_THEORY = {
 "PHYSICS_MECHANICS": ("This activity builds the concept through a physical model/observation as described in the textbook; the recorded observation confirms the stated principle.",
                       "මෙම ක්‍රියාකාරකම පෙළපොතේ විස්තර කර ඇති පරිදි භෞතික ආකෘතියක්/නිරීක්ෂණයක් මගින් සංකල්පය ගොඩනඟයි."),
 "PHYSICS_OPTICS": ("The optical phenomenon is observed and compared with the ray diagram in the textbook.",
                    "ආලෝක සංසිද්ධිය නිරීක්ෂණය කර පෙළපොතේ කිරණ සටහන සමඟ සංසන්දනය කරයි."),
 "PHYSICS_ELECTRICITY": ("The circuit behaviour is observed and compared with the theoretical relationship.",
                         "පරිපථ තත්ත්වය නිරීක්ෂණය කර න්‍යායාත්මක සම්බන්ධය සමඟ සංසන්දනය කරයි."),
 "PHYSICS_THERMAL": ("Thermal behaviour is observed and explained using heat transfer principles.",
                     "තාප හැසිරීම නිරීක්ෂණය කර තාප සන්නයන මූලධර්ම මගින් විස්තර කරයි."),
 "CHEMISTRY_REACTION": ("The chemical change is observed and explained using reactions and equations from the chapter.",
                        "රසායනික වෙනස්වීම නිරීක්ෂණය කර පරිච්ඡේදයේ ප්‍රතික්‍රියා හා සමීකරණ මගින් විස්තර කරයි."),
 "CHEMISTRY_TITRATION": ("Indicator colour changes identify the acidic/basic nature of the solutions.",
                         "දර්ශක වර්ණ වෙනස්වීම් මගින් ද්‍රාවණවල අම්ල/භස්ම ස්වභාවය හඳුනා ගනී."),
 "CHEMISTRY_ELECTRO": ("The electrochemical change is observed and explained using electrode reactions.",
                       "විද්‍යුත් රසායනික වෙනස්වීම ඉලෙක්ට්‍රෝඩ ප්‍රතික්‍රියා මගින් විස්තර කරයි."),
 "BIOLOGY_MICROSCOPY": ("The specimen is examined under the microscope and the structures are identified and labelled.",
                         "නියැදිය ක්ෂුද්‍ර දර්ශකය යටතේ පරීක්ෂා කර ව්‍යුහ හඳුනාගෙන ලේබල් කරයි."),
 "BIOLOGY_PHYSIOLOGY": ("The biological process is observed and explained using the physiological principles of the chapter.",
                        "ජෛව ක්‍රියාවලිය නිරීක්ෂණය කර පරිච්ඡේදයේ කායික විද්‍යා මූලධර්ම මගින් විස්තර කරයි."),
}


def clean(s):
    s = re.sub(r"\s+", " ", (s or "")).strip()
    return s


def build_steps(en_ctx, si_ctx, solver):
    # Prefer the authentic textbook lines (bilingual) when they read as steps
    if solver and solver in DEFAULT_STEPS:
        steps = DEFAULT_STEPS[solver]
    else:
        en_lines = [clean(x) for x in (en_ctx or "").split("\n") if 12 < len(clean(x)) < 160]
        si_lines = [clean(x) for x in (si_ctx or "").split("\n") if 12 < len(clean(x)) < 160]
        steps = []
        for i in range(min(4, max(len(en_lines), 1))):
            en = en_lines[i] if i < len(en_lines) else None
            si = si_lines[i] if i < len(si_lines) else None
            if en and not re.search(r"(Materials? (required|needed)|Items required|Requirements|Apparatus)", en, re.I):
                steps.append((en, si or en))
        if len(steps) < 3:
            steps = GENERIC_STEPS
    out = []
    for i, (en, si) in enumerate(steps[:6]):
        out.append({
            "step_no": i + 1,
            "instruction_en": en,
            "instruction_si": si,
            "required_action": ["SETUP_APPARATUS", "ADJUST_VARIABLE", "OBSERVE", "RECORD_READING", "PLOT_GRAPH"][min(i, 4)],
        })
    return out


def apparatus_for(domain):
    return [{"type": t, "label_en": en, "label_si": si, "quantity": 1}
            for t, en, si in DOMAIN_DEFAULT_APPARATUS[domain]]


def main():
    src = json.load(open(SRC))
    aligned = src["aligned"]
    experiments = []
    missing = []
    for a in aligned:
        key = f"G{a['grade']}-{a['activity_number']}"
        slot = SLOTS.get(key)
        if not slot:
            missing.append(key)
            continue
        en_t, si_t, domain, solver, kind = slot
        ch_en, ch_si = a["chapter_title"]["en"], a["chapter_title"]["si"]
        if solver:
            S = SOLVERS[solver]
            theory = {
                "scientific_law": {"en": S["law_en"], "si": S["law_si"]},
                "mathematical_formula": S["formula"],
                "independent_variable": {"symbol": S["x"][0], "name_en": S["x"][1], "name_si": S["x"][2],
                                         "unit": S["x"][3], "min": S["x"][4], "max": S["x"][5], "step": S["x"][6]},
                "dependent_variable": {"symbol": S["y"][0], "name_en": S["y"][1], "name_si": S["y"][2], "unit": S["y"][3]},
                "controlled_variables": [{"symbol": c[0], "name_en": c[1], "name_si": c[2], "unit": c[3], "default": c[4]} for c in S["ctrl"]],
                "proof_condition": {"en": S["proof_en"], "si": S["proof_si"]},
            }
            obs = {"en": S["obs_en"], "si": S["obs_si"]}
            solver_obj = {"id": solver, "kind": kind}
        else:
            law_en, law_si = GUIDE_THEORY[domain]
            theory = {
                "scientific_law": {"en": law_en, "si": law_si},
                "mathematical_formula": "observation-based (qualitative)",
                "independent_variable": {"symbol": "step", "name_en": "Procedure step", "name_si": "ක්‍රියාපටිපාටි පියවර",
                                         "unit": "#", "min": 1, "max": 4, "step": 1},
                "dependent_variable": {"symbol": "obs", "name_en": "Observation", "name_si": "නිරීක්ෂණය", "unit": "-"},
                "controlled_variables": [],
                "proof_condition": {"en": "All listed observations are correctly identified following the textbook procedure.",
                                    "si": "පෙළපොත් ක්‍රියාපටිපාටිය අනුගමනය කරමින් සියලු නිරීක්ෂණ නිවැරදිව හඳුනා ගැනීම."},
            }
            obs = {"en": "The observed structures/effects match the textbook description.",
                   "si": "නිරීක්ෂිත ව්‍යුහ/ප්‍රතිඵල පෙළපොත් විස්තරයට ගැළපේ."}
            solver_obj = {"id": "soak" if solver == "soak" else "guide", "kind": "GUIDE"}

        # merge apparatus: detected guesses + domain defaults (dedupe by type)
        ap = []
        seen = set()
        for g in a["apparatus_guess"]:
            if g["type"] not in seen:
                seen.add(g["type"]); ap.append({**g, "quantity": 1})
        for g in apparatus_for(domain):
            if g["type"] not in seen:
                seen.add(g["type"]); ap.append(g)

        experiments.append({
            "id": f"G{a['grade']}-CH{a['chapter_number']:02d}-EXP{a['activity_number'].replace('.', '_')}",
            "grade": a["grade"], "part": a["part"], "chapter_number": a["chapter_number"],
            "activity_number": a["activity_number"],
            "domain": domain,
            "title": {"en": en_t, "si": si_t},
            "chapter_title": {"en": ch_en, "si": ch_si},
            "source": {"page_en": a["page_en"], "page_si": a["page_si"], "book_en": a["book_en"], "book_si": a["book_si"]},
            "theory_and_proof": theory,
            "apparatus": ap,
            "steps": build_steps(a["extracted_context_en"], a["extracted_context_si"], solver if kind != "GUIDE" else None),
            "expected_observations": obs,
            "solver": solver_obj,
        })

    experiments.sort(key=lambda e: (e["grade"], e["chapter_number"], [int(x) for x in re.findall(r"\d+", e["activity_number"])]))

    # Chapters that genuinely contain no numbered Activity/Experiment blocks in
    # the official textbooks (verified by full-text scan of both mediums).
    have = {(e["grade"], e["chapter_number"]) for e in experiments}
    no_activity = {}
    for g, rng in ((10, range(1, 21)), (11, range(1, 16))):
        miss = [c for c in rng if (g, c) not in have]
        if miss:
            no_activity[str(g)] = miss

    master = {
        "metadata": {
            "curriculum": "Sri Lanka GCE O/L National Curriculum",
            "grades": [10, 11],
            "total_books_processed": 8,
            "total_extracted_activity_slots": len(aligned),
            "total_experiments": len(experiments),
            "domains": sorted({e["domain"] for e in experiments}),
            "tiers": {k: sum(1 for e in experiments if e["solver"]["kind"] == k) for k in ("FULL", "MEDIUM", "GUIDE")},
            "generated_by": "extract_experiments.py + enrich_curriculum.py (FM-Abhaya -> Unicode, sinhalanorm)",
            "chapters_without_numbered_activities": no_activity,
            "books": ["G10_Science_Part1_EN", "G10_Science_Part2_EN", "G10_Science_Part1_SI", "G10_Science_Part2_SI",
                      "G11_Science_Part1_EN", "G11_Science_Part2_EN", "G11_Science_Part1_SI", "G11_Science_Part2_SI"],
        },
        "experiments": experiments,
    }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w") as fh:
        json.dump(master, fh, ensure_ascii=False, indent=1)
    print(f"wrote {OUT}: {len(experiments)} experiments")
    if missing:
        print("MISSING curated slots:", missing)
    print("tiers:", master["metadata"]["tiers"])
    print("domains:", {d: sum(1 for e in experiments if e['domain'] == d) for d in master["metadata"]["domains"]})
    return 0 if not missing else 2


if __name__ == "__main__":
    sys.exit(main())
