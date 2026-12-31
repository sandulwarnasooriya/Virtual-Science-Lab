#!/usr/bin/env python3
"""
extract_experiments.py
======================
Scans all 8 official G.C.E. O/L Science textbooks and extracts EVERY
laboratory activity / experiment / demonstration / practical with:

  * legacy FM-Abhaya -> Unicode Sinhala conversion (per text span, font-aware)
  * chapter segmentation via large-numeral chapter openers (MyriadPro-Bold >36pt)
  * activity detection:
        EN : "Activity 12.3" | "Activity - 04" | "Experiment 5.2" | "Demonstration"
        SI : "ක්‍රියාකාරකම - 14.1" | "පරීක්ෂණය ..."       (ZWJ-insensitive matching)
  * bilingual alignment (EN book <-> SI book of the same grade & part)
  * domain classification + apparatus-keyword mapping
  * page renders for Vision verification  (page_renders/*.png, 150 DPI)
  * per-book raw text dumps (extracted_raw/*.txt)

Output: extracted_raw/experiments_extracted.json  (all found activities)
        extracted_raw/extraction_report.json      (coverage funnel)

The curriculum solver knowledge-base (theory, formulas, proof conditions,
variable ranges, steps) is merged in by enrich_curriculum.py which produces
the final shared-data/experiments_master.json.
"""
import json
import os
import re
import sys
import unicodedata

import fitz  # PyMuPDF
try:
    import sinhalanorm
except ImportError:  # pragma: no cover
    sinhalanorm = None

BASE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(BASE, "raw_pdfs")
OUT = os.path.join(BASE, "extracted_raw")
RENDERS = os.path.join(BASE, "page_renders")
os.makedirs(OUT, exist_ok=True)
os.makedirs(RENDERS, exist_ok=True)

# ----------------------------------------------------------------------------
# Book registry
# ----------------------------------------------------------------------------
BOOKS = [
    {"file": "G10_Science_Part1_EN.pdf", "grade": 10, "part": 1, "lang": "en"},
    {"file": "G10_Science_Part2_EN.pdf", "grade": 10, "part": 2, "lang": "en"},
    {"file": "G10_Science_Part1_SI.pdf", "grade": 10, "part": 1, "lang": "si"},
    {"file": "G10_Science_Part2_SI.pdf", "grade": 10, "part": 2, "lang": "si"},
    {"file": "G11_Science_Part1_EN.pdf", "grade": 11, "part": 1, "lang": "en"},
    {"file": "G11_Science_Part2_EN.pdf", "grade": 11, "part": 2, "lang": "en"},
    {"file": "G11_Science_Part1_SI.pdf", "grade": 11, "part": 1, "lang": "si"},
    {"file": "G11_Science_Part2_SI.pdf", "grade": 11, "part": 2, "lang": "si"},
]

# Verified chapter opener pages (0-indexed) and titles, from the vision/OCR
# inspection of the 8 books (see README - Phase 2).  Runtime detection below
# refreshes these page numbers; titles are bilingual canonical names.
CHAPTER_TITLES = {
    (10, 1): {1: ("Chemical basis of life", "ජීවයේ රසායනික පදනම"),
              2: ("Motion in a straight line", "සරල රේඛීය චලිතය"),
              3: ("Structure of matter", "පදාර්ථයේ ව්‍යුහය"),
              4: ("Newton's laws of motion", "චලිතය පිළිබඳ නිව්ටන් නියම"),
              5: ("Friction", "ඝර්ෂණය"),
              6: ("Structure and functions of the plant and animal cell", "ශාක හා සත්ත්ව සෛලවල ව්‍යුහය හා කෘත්‍ය"),
              7: ("Quantification of elements and compounds", "මූලද්‍රව්‍ය හා සංයෝග ප්‍රමාණනය"),
              8: ("Characteristics of organisms", "ජීවින්ගේ ලාක්ෂණික"),
              9: ("Resultant force", "සම්ප්‍රයුක්ත බලය"),
              10: ("Chemical bonds", "රසායනික බන්ධන"),
              11: ("Turning effect of a force", "බලයක භ්‍රමණ ආචරණය"),
              12: ("Equilibrium of forces", "බල සමතුලිතතාව")},
    (10, 2): {13: ("The world of life", "ජීව ලෝකය"),
              14: ("Continuity of life", "ජීවයේ අඛණ්ඩතාව"),
              15: ("Hydrostatic pressure and its applications", "ජලස්ථිති පීඩනය හා එහි යෙදීම්"),
              16: ("Changes in matter", "පදාර්ථයේ වෙනස් වීම්"),
              17: ("Rate of reactions", "ප්‍රතික්‍රියා ශීඝ්‍රතාව"),
              18: ("Work, energy and power", "කාර්යය, ශක්තිය හා ජවය"),
              19: ("Current electricity", "ධාරා විද්‍යුතය"),
              20: ("Inheritance", "ප්‍රවේණිය")},
    (11, 1): {1: ("Living tissues", "ජීවී පටක"),
              2: ("Photosynthesis", "ප්‍රභාසංශ්ලේෂණය"),
              3: ("Mixtures", "මිශ්‍රණ"),
              4: ("Waves and their applications", "තරංග සහ ඒවායේ යෙදීම්"),
              5: ("Geometrical optics", "ප්‍රකාශ විද්‍යාව"),
              6: ("Biological processes in human body", "මානව දේහ ක්‍රියාවලි"),
              7: ("Acids, bases and salts", "අම්ල, භස්ම හා ලවණ"),
              8: ("Heat changes associated with chemical reactions", "රසායනික ප්‍රතික්‍රියා ආශ්‍රිත තාප වෙනස්වීම්")},
    (11, 2): {9: ("Heat", "තාපය"),
              10: ("Power and energy of electric appliances", "විද්‍යුත් උපකරණවල ජවය හා ශක්තිය"),
              11: ("Electronics", "ඉලෙක්ට්‍රොනික විද්‍යාව"),
              12: ("Electrochemistry", "විද්‍යුත් රසායනය"),
              13: ("Electromagnetism and electromagnetic induction", "විද්‍යුත් චුම්බකත්වය සහ විද්‍යුත් චුම්බක ප්‍රේරණය"),
              14: ("Hydrocarbons and their derivatives", "හයිඩ්‍රොකාබන හා ඒවායේ ව්‍යුත්පන්න"),
              15: ("Biosphere", "ජෛවගෝලය")},
}

# Verified opener pages (0-indexed) per book file  (page -> chapter)
OPENER_HINTS = {
    "G10_Science_Part1_EN.pdf": {14: 1, 36: 2, 65: 3, 97: 4, 111: 5, 123: 6, 136: 7, 152: 8, 169: 9, 181: 10, 202: 11, 214: 12},
    "G10_Science_Part2_EN.pdf": {10: 13, 36: 14, 72: 15, 95: 16, 113: 17, 134: 18, 146: 19, 178: 20},
    "G11_Science_Part1_EN.pdf": {10: 1, 29: 2, 39: 3, 81: 4, 114: 5, 152: 6, 199: 7, 211: 8},
    "G11_Science_Part2_EN.pdf": {10: 9, 41: 10, 59: 11, 88: 12, 124: 13, 160: 14, 176: 15},
    "G10_Science_Part1_SI.pdf": {12: 1, 34: 2, 63: 3, 93: 4, 108: 5, 119: 6, 132: 7, 146: 8, 164: 9, 175: 10, 196: 11, 209: 12},
    "G10_Science_Part2_SI.pdf": {10: 13, 37: 14, 72: 15, 96: 16, 114: 17, 135: 18, 150: 19, 179: 20},
    "G11_Science_Part1_SI.pdf": {12: 1, 30: 2, 40: 3, 79: 4, 113: 5, 151: 6, 203: 7, 215: 8},
    "G11_Science_Part2_SI.pdf": {12: 9, 42: 10, 60: 11, 89: 12, 125: 13, 161: 14, 178: 15},
}

ZWJ = "\u200d"


def fm_span(text, font):
    """Convert legacy FM-Abhaya spans to Unicode; leave Unicode spans untouched."""
    if sinhalanorm is None:
        return text
    if font.startswith("FM") and not re.search(r"[\u0D80-\u0DFF]", text[:20] or "x"):
        try:
            return sinhalanorm.legacy_to_unicode(text)
        except Exception:
            return text
    return text


def page_lines(doc, pno, is_si):
    """Ordered, de-tabbed lines with font-aware Sinhala conversion."""
    out = []
    for b in doc[pno].get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            t = "".join(fm_span(s["text"], s["font"]) for s in l["spans"]) if is_si \
                else "".join(s["text"] for s in l["spans"])
            t = unicodedata.normalize("NFC", t.replace("\t", " "))
            if t.strip():
                out.append((l["bbox"][1], t))
    out.sort(key=lambda x: x[0])
    return [t for _, t in out]


# ----------------------------------------------------------------------------
# Chapter segmentation
# ----------------------------------------------------------------------------
def detect_openers(doc):
    """Return {chapter_number: page_index} using >36pt numerals on opener pages."""
    found = {}
    for pno in range(doc.page_count):
        for b in doc[pno].get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                for s in l["spans"]:
                    t = s["text"].strip()
                    if s["size"] > 36 and re.fullmatch(r"0?\d{1,2}", t):
                        found.setdefault(int(t), pno)
    return found


def build_chapter_map(doc, book):
    # Start from verified hints ({page: chapter} -> {chapter: page}), refresh
    # with runtime detection where both agree within 2 pages.
    op = {ch: pno for pno, ch in OPENER_HINTS[book["file"]].items()}
    runtime = detect_openers(doc)
    for ch, pno in runtime.items():
        if ch in op and abs(op[ch] - pno) <= 2:  # confirm agreement
            op[ch] = pno
    ordered = sorted(op.values()) + [doc.page_count]
    ch_pages = {}
    for ch in sorted(op):
        start = op[ch]
        nxt = min([p for p in ordered if p > start])
        ch_pages[ch] = (start, nxt)
    return ch_pages


# ----------------------------------------------------------------------------
# Activity detection
# ----------------------------------------------------------------------------
EN_MARK = re.compile(
    r"\b(?:Activity|Experiment|Practical|Demonstration)\s*(?:-|–|:)?\s*"
    r"(?:(\d{1,2})[\.\-](\d{1,2})|(\d{1,2}))\b")
SI_MARK = re.compile(
    "(?:" + "|".join(x.replace("\u200d", "") for x in
                     ("ක්‍රියාකාරකම", "පරීක්ෂණය", "ප්‍රායෝගිකය", "ප්‍රායෝගික", "නිරූපණය")) + ")"
    + r"\s*(?:-|–|:)?\s*(?:(\d{1,2})[\.\-](\d{1,2})|(\d{1,2}))")


def strip_zwj(s):
    return s.replace(ZWJ, "")


# Sinhala books sometimes place the number first:  "14'1' ක්‍රියාකාරකම"
SI_NUM_FIRST = re.compile(r"^\s*(\d{1,2})[.'’](\d{1,2})[.'’]?\s")
SI_SKIP = ("rEm", "talu", "NlaIH", "wNHdih", "idudkH f,alï")  # figure / table / index / assignment
SI_WORDS = ["ක්‍රියාකාරකම", "පරීක්ෂණය", "ප්‍රායෝගික", "නිරූපණය"]
SI_WORDS_ZWF = [w.replace("\u200d", "") for w in SI_WORDS]  # ZWJ-free for stripped text


def detect_activities(doc, book, chapter_pages):
    """Detect every activity marker; returns dicts with explicit page/line anchors."""
    is_si = book["lang"] == "si"
    marks = []
    page_text = {}
    for ch, (a, b2) in sorted(chapter_pages.items()):
        for pno in range(a, min(b2, a + 30)):
            lines = page_lines(doc, pno, is_si)
            page_text[pno] = lines
            stripped = [strip_zwj(l) for l in lines] if is_si else lines
            found = []  # (line_idx, local_no, label)
            for li, ln in enumerate(stripped):
                pat = SI_MARK if is_si else EN_MARK
                hit = None
                for m in pat.finditer(ln):
                    if m.group(3):
                        loc = int(m.group(3))
                        if m.group(1) and int(m.group(1)) != ch:
                            continue  # cross-references to other chapters (figures etc.)
                    else:
                        loc = int(m.group(2))
                        if m.group(1) and int(m.group(1)) != ch:
                            continue
                    hit = (loc, m.group(0).strip())
                    break
                if hit is None and is_si:
                    m = SI_NUM_FIRST.match(ln)
                    if m and int(m.group(1)) == ch:
                        after = ln[m.end():m.end() + 45]
                        kw_after = any(w in after for w in SI_WORDS_ZWF)
                        if kw_after and not any(sk in after[:12] for sk in SI_SKIP):
                            hit = (int(m.group(2)), m.group(0).strip())
                if hit:
                    found.append((li, hit[0], hit[1]))
            for li, loc, lab in found:
                if 0 < loc <= 40:
                    ln = stripped[li] if is_si else lines[li]
                    # heading score: short standalone heading lines win over
                    # in-sentence cross references ("... in activity 13.3 we ...")
                    score = 2 if (len(ln.strip()) <= 60 and re.search(
                        r"^(?:\s*(?:\d{1,2}[.'’]\d{1,2}))?\s*(?:ක්‍රියාකාරකම|පරීක්ෂණය|Activity|Experiment|Practical|Demonstration)", ln.replace("\u200d", ""))) else 0
                    marks.append({"chapter": ch, "local_no": loc, "page": pno,
                                  "line_idx": li, "match": lab, "heading_score": score})
    # dedupe (chapter, local_no): prefer the best heading-like occurrence,
    # tie-break on earliest page
    best = {}
    for m in marks:
        key = (m["chapter"], m["local_no"])
        cur = best.get(key)
        if cur is None or (m["heading_score"], -m["page"]) > (cur["heading_score"], -cur["page"]):
            best[key] = m
    uniq = sorted(best.values(), key=lambda m: (m["chapter"], m["local_no"]))
    # capture context lines following each marker (line-anchored, robust)
    for m in uniq:
        lines = page_text.get(m["page"], [])
        li = m.get("line_idx", 0)
        ctx = lines[li: li + 25]
        if len(ctx) < 6 and m["page"] + 1 in page_text:
            ctx += ["--- next page ---"] + page_text[m["page"] + 1][:15]
        m["context"] = ctx
    return uniq


# ----------------------------------------------------------------------------
# Domain + apparatus classification
# ----------------------------------------------------------------------------
DOMAIN_RULES = [
    ("BIOLOGY_MICROSCOPY", ["microscope", "ක්ෂුද්‍ර", "slide", "ස්ලයිඩ", "onion", "ළූණු", "cheek", "dicot", "monocot",
                            "cell", "සෛල", "peel", "පොතු", "lens paper", "cover slip"]),
    ("BIOLOGY_PHYSIOLOGY", ["potometer", "පොටෝමීටර", "photosynthesis", "ප්‍රභාසංශ්ලේෂ", "transpiration", "භාෂ්ප",
                            "respiration", "ශ්වසන", "benedict", "බෙනඩික්ට්", "biuret", "බියුරෙ", "starch", "පිෂ්ඨ",
                            "enzyme", "එන්සයිම", "germinat", "ප්‍රරෝහණ", "yeast", "යීස්", "oxygen bubble", "lime water",
                            "හුණු දිය", "hydrogen carbonate", "හයිඩ්‍රජන් කාබනේට්"]),
    ("CHEMISTRY_TITRATION", ["burette", "බියුරෙට්", "titration", "ප්‍රමාණාත්මක", "pipette", "පිපෙට්", "phenolphthalein",
                             "ෆිනොල්ෆ්තලීන්", "methyl orange", "මෙතිල් ඔරේන්ජ්", "neutrali", "උදාසීන"]),
    ("CHEMISTRY_ELECTRO", ["electrolysis", "විද්‍යුත් විච්ඡේද", "electrode", "ඉලෙක්ට්‍රෝඩ", "electroplat", "සින්ක්",
                           "copper sulphate", "තඹ සල්ෆේට", "galvanic", "voltaic cell", "කෝෂය", "corrosion", "විඛාදන",
                           "electrolyte", "විද්‍යුත් විච්ඡේදක"]),
    ("CHEMISTRY_REACTION", ["flame", "දැල්ල", "burn", "දහන", "heat", "තාපන", "reaction", "ප්‍රතික්‍රියා", "acids", "අම්ල",
                            "bases", "භස්ම", "salt", "ලවණ", "precipitat", "අවක්ෂේප", "litmus", "ලිට්මස්", "pH", "test tube",
                            "පරීක්ෂණ නළ", "hydroxide", "හයිඩ්‍රොක්සයිඩ", "carbonate", "කාබනේට", "enthalpy", "තාප කිලෝ",
                            "MnO2", "catal", "උත්ප්‍රේර"]),
    ("PHYSICS_OPTICS", ["lens", "කාච", "mirror", "දර්පණ", "prism", "ප්‍රිස්ම", "refract", "වර්තන", "reflect", "පරාවර්තන",
                        "ray", "කිරණ", "light", "ආලෝක", "focal", "නාභි", "glass block", "කාචය", "pinhole", "සිදුරු"]),
    ("PHYSICS_ELECTRICITY", ["ammeter", "ඇමීටර", "voltmeter", "වෝල්ට්මීටර", "resistor", "ප්‍රතිරෝධක", "rheostat",
                             "ධාරා නියාමක", "circuit", "පරිපථ", "current", "ධාරා", "voltage", "වෝල්ටීයතා", "diode",
                             "transistor", "ට්‍රාන්සිස්ට", "magnet", "චුම්බක", "solenoid", "ohm", "ඕම්", "dry cell",
                             "වියළි කෝෂ", "galvanometer", "ගැල්වනෝමීටර"]),
    ("PHYSICS_THERMAL", ["thermometer", "තාපමාන", "temperature", "උෂ්ණත්ව", "calorimeter", "කැලරිමාන", "heat capacity",
                         "තාප ධාරිතා", "latent", "ගුප්ත", "expansion", "ප්‍රසාරණ", "conduction", "සන්නයන", "convection",
                         "සංවහන", "radiation", "විකිරණ", "boiling", "තැපීම", "melting", "දියවීම"]),
    ("PHYSICS_MECHANICS", ["force", "බලය", "friction", "ඝර්ෂණ", "mass", "ස්කන්ධ", "weight", "බර", "spring balance",
                           "ස්ප්‍රිංග", "pendulum", "ලෝලක", "pressure", "පීඩන", "density", "ඝනත්ව", "moment", "භ්‍රමණ",
                           "equilibrium", "සමතුලිත", "pulley", "කප්පි", "inclined", "ආනත", "trolley", "වේගය මැන",
                           "hydrometer", "ජලමාපක", "upthrust", "උඩුතෙරපුම", "speed", "වේග"]),
]

APPARATUS_VOCAB = [
    ("BEAKER", "Beaker", "බීකරය", ["beaker", "බීකර"]),
    ("TEST_TUBE", "Test tube", "පරීක්ෂණ නළය", ["test tube", "පරීක්ෂණ නළ"]),
    ("BOILING_TUBE", "Boiling tube", "තැවෙන නළය", ["boiling tube", "තැවෙන නළ", "උණු නළ"]),
    ("CONICAL_FLASK", "Conical flask", "කේතුකාකාර තැටිය", ["conical flask", "කේතුකාකාර"]),
    ("FLAT_FLASK", "Flat bottom flask", "පැතලි තැටිය", ["flat bottom flask", "round bottom flask", "තැටිය"]),
    ("BURETTE", "Burette", "බියුරෙට් නළය", ["burette", "බියුරෙට්"]),
    ("PIPETTE", "Pipette", "පිපෙට්ටුව", ["pipette", "පිපෙට්"]),
    ("MEASURING_CYLINDER", "Measuring cylinder", "මාපන සිලින්ඩරය", ["measuring cylinder", "මාපන සිලින්ඩර"]),
    ("DROPPER", "Dropper", "බිංදු මාපකය", ["dropper", "බිංදු"]),
    ("FUNNEL", "Funnel", "පුනීලය", ["funnel", "පුනීල"]),
    ("FILTER_PAPER", "Filter paper", "පෙරහන් කඩදාසි", ["filter paper", "පෙරහන්"]),
    ("EVAPORATING_DISH", "Evaporating dish", "වාෂ්පීකරණ තැටිය", ["evaporating dish", "වාෂ්පීකරණ"]),
    ("WATCH_GLASS", "Watch glass", "ඔරලෝසු වීදුරුව", ["watch glass", "වීදුරු තැටිය"]),
    ("BUNSEN_BURNER", "Bunsen burner / spirit lamp", "බන්සන් දාහකය / ස්ප්‍රීතු ලාම්පුව", ["bunsen", "spirit lamp", "ස්ප්‍රීතු", "බන්සන්", "flame", "දැල්ල"]),
    ("TRIPOD", "Tripod stand", "තුන්පාද ස්ටෑන්ඩය", ["tripod", "තුන්පාද", "wire gauze", "ගෝස්"]),
    ("RETORT_STAND", "Retort stand", "රිටෝට් ස්ටෑන්ඩය", ["retort stand", "retort", "ස්ටෑන්ඩය", "clamp", "ක්ලැම්පය"]),
    ("THERMOMETER", "Thermometer", "තාපමානය", ["thermometer", "තාපමාන"]),
    ("CALORIMETER", "Calorimeter", "කැලරිමානය", ["calorimeter", "කැලරිමාන"]),
    ("STOPWATCH", "Stopwatch", "නැවතුම් ඔරලෝසුව", ["stopwatch", "stop watch", "නැවතුම් ඔරලෝසු", "stop clock", "තත්පර මාපක"]),
    ("METRE_RULE", "Metre rule", "මීටර් කෝදුව", ["metre rule", "meter rule", "ruler", "කෝදුව", "මාන පටිය"]),
    ("SPRING_BALANCE", "Spring balance", "ස්ප්‍රිං තරාදිය", ["spring balance", "newton meter", "ස්ප්‍රිං තරාදි"]),
    ("SLOTTED_MASS", "Slotted masses", "සිදුරු සහිත බර", ["slotted mass", "slotted masses", "mass", "බර", "ස්කන්ධ"]),
    ("PULLEY", "Pulley", "කප්පිය", ["pulley", "කප්පි"]),
    ("TROLLEY", "Trolley", "ට්‍රොලිය", ["trolley", "ට්‍රොලි", "ticker"]),
    ("INCLINED_PLANE", "Inclined plane", "ආනත තලය", ["inclined plane", "inclined", "ආනත තල"]),
    ("PENDULUM", "Simple pendulum", "සරල ලෝලකය", ["pendulum", "ලෝලක", "bob", "ගෝලක"]),
    ("HYDROMETER", "Hydrometer", "ජලමාපකය", ["hydrometer", "ජලමාපක"]),
    ("DENSITY_BOTTLE", "Density bottle", "ඝනත්ව බෝතලය", ["density bottle", "ඝනත්ව බෝතල"]),
    ("MEASURING_JUG", "Measuring jug", "මාපන ජග් එක", ["jug", "ජග්", "overflow can", "පිටාර"]),
    ("LENS_CONVEX", "Convex lens", "උත්තල කාචය", ["convex lens", "උත්තල"]),
    ("LENS_CONCAVE", "Concave lens", "අවතල කාචය", ["concave lens", "අවතල"]),
    ("MIRROR_CONCAVE", "Concave mirror", "අවතල දර්පණය", ["concave mirror", "අවතල දර්පණ"]),
    ("MIRROR_PLANE", "Plane mirror", "තල දර්පණය", ["plane mirror", "තල දර්පණ"]),
    ("PRISM", "Glass prism", "වීදුරු ප්‍රිස්මය", ["prism", "ප්‍රිස්ම"]),
    ("GLASS_BLOCK", "Glass block", "වීදුරු කුට්ටිය", ["glass block", "වීදුරු කුට්ටි", "rectangular glass"]),
    ("RAY_BOX", "Ray box", "කිරණ පෙට්ටිය", ["ray box", "කිරණ පෙට්ටි", "light source", "ආලෝක ප්‍රභව"]),
    ("SCREEN", "White screen", "සුදු තිරය", ["screen", "තිරය", "තිර"]),
    ("PIN", "Optical pins", "ඔප්ටිකල් ඇණ", ["optical pin", "pins", "ඇණ"]),
    ("CANDLE", "Candle", "යටි පහන", ["candle", "යටි පහන", "යටිපහන්"]),
    ("POWER_SUPPLY", "DC power supply / cells", "විදුලි සැපයුම / කෝෂ", ["power supply", "dry cell", "battery", "වියළි කෝෂ", "බැටරි", "විදුලි සැපයුම", "accumulator"]),
    ("AMMETER", "Ammeter", "ඇමීටරය", ["ammeter", "ඇමීටර"]),
    ("VOLTMETER", "Voltmeter", "වෝල්ට්මීටරය", ["voltmeter", "වෝල්ට්මීටර"]),
    ("GALVANOMETER", "Galvanometer", "ගැල්වනෝමීටරය", ["galvanometer", "ගැල්වනෝමීටර"]),
    ("RHEOSTAT", "Rheostat", "ධාරා නියාමකය", ["rheostat", "ධාරා නියාමක"]),
    ("RESISTOR", "Resistor / nichrome wire", "ප්‍රතිරෝධකය / නික්‍රෝම් කම්බිය", ["resistor", "nichrome", "ප්‍රතිරෝධක", "නික්‍රෝම්"]),
    ("SWITCH", "Switch", "ස්විචය", ["switch", "ස්විච"]),
    ("WIRES", "Connecting wires", "සම්බන්ධක කම්බි", ["connecting wire", "wires", "සම්බන්ධක කම්බ"]),
    ("DIODE", "Diode", "ඩයෝඩය", ["diode", "ඩයෝඩ"]),
    ("TRANSISTOR", "Transistor", "ට්‍රාන්සිස්ටරය", ["transistor", "ට්‍රාන්සිස්ට"]),
    ("MAGNET_BAR", "Bar magnet", "සරල චුම්බකය", ["bar magnet", "magnet", "චුම්බක"]),
    ("SOLENOID", "Solenoid coil", "සොලිනොයිඩ ගොනුව", ["solenoid", "coil", "ගොනුව", "දඟරය"]),
    ("COMPASS", "Compass needle", "මාලිමා කටුව", ["compass", "මාලිමා"]),
    ("MICROSCOPE", "Compound microscope", "සංයුක්ත ක්ෂුද්‍ර දර්ශකය", ["microscope", "ක්ෂුද්‍ර දර්ශක"]),
    ("SLIDE", "Glass slide", "වීදුරු ස්ලයිඩය", ["slide", "ස්ලයිඩ", "cover slip", "පොතු"]),
    ("POTOMETER", "Potometer", "පොටෝමීටරය", ["potometer", "පොටෝමීටර"]),
    ("BELL_JAR", "Bell jar", "වීදුරු වැස්ම", ["bell jar", "වැස්ම", "jar", "ජා" ]),
    ("LITMUS", "Litmus paper", "ලිට්මස් කඩදාසි", ["litmus", "ලිට්මස්", "pH paper", "universal indicator", "දර්ශක"]),
    ("INDICATOR_BOTTLE", "Indicator bottle", "දර්ශක බෝතලය", ["phenolphthalein", "methyl orange", "indicator", "ෆිනොල්ෆ්තලීන්", "දර්ශකය"]),
    ("REAGENT_BOTTLE", "Reagent bottles", "ප්‍රතිකාරක බෝතල", ["reagent", "solution", "ද්‍රාවණ", "dilute", "හයිඩ්‍රොක්සයිඩ", "sulphate", "සල්ෆේට"]),
    ("DELIVERY_TUBE", "Delivery tube", "සන්නායක නළය", ["delivery tube", "සන්නායක", "rubber tube", "රබර් නළ"]),
    ("GAS_JAR", "Gas jar", "ගෑස් ජා", ["gas jar", "ගෑස් ජා"]),
    ("FILTER_STAND", "Filter stand", "පෙරහන් ස්ටෑන්ඩය", ["filter stand", "හූප්", "hoop"]),
    ("BOILING_TUBE_HOLDER", "Test tube holder", "නළ අල්ලනය", ["test tube holder", "holder", "අල්ලනය"]),
    ("HAND_LENS", "Hand lens", "අත් කාචය", ["hand lens", "අත් කාච", "magnifying"]),
    ("DROPPING_FUNNEL", "Dropping funnel", "බිංදු පුනීලය", ["dropping funnel", "බිංදු පුනීල"]),
    ("WATER_BATH", "Water bath", "ජල නානය", ["water bath", "ජල නාන"]),
    ("CONICAL_JAR", "Conical flask jar", "කේතුකාකාර ජා", ["conical jar"]),
]


def classify_domain(text):
    low = strip_zwj(text).lower()
    scores = {}
    for dom, kws in DOMAIN_RULES:
        s = sum(len(k) for k in kws if k.lower() in low or k in text)
        scores[dom] = s
    best = max(scores.items(), key=lambda x: x[1])
    return best[0] if best[1] > 0 else "PHYSICS_MECHANICS", scores


def find_apparatus(text):
    found = []
    low = strip_zwj(text)
    for typ, en, si, keys in APPARATUS_VOCAB:
        for k in keys:
            if k.lower() in low.lower() or (si and k in low):
                found.append({"type": typ, "label_en": en, "label_si": si})
                break
    return found


# ----------------------------------------------------------------------------
# Main pass
# ----------------------------------------------------------------------------
def render_pages(fname, grade, part, lang, pages):
    src = os.path.join(RAW, fname)
    doc = fitz.open(src)
    made = []
    for pno in pages:
        if pno >= doc.page_count:
            continue
        pix = doc[pno].get_pixmap(dpi=150)
        name = f"p{grade}_{'P'+str(part)}_{lang}_pg{pno+1:03d}.png"
        path = os.path.join(RENDERS, name)
        pix.save(path)
        made.append(os.path.relpath(path, BASE))
    return made


def main():
    all_books = {}
    for book in BOOKS:
        src = os.path.join(RAW, book["file"])
        if not os.path.exists(src):
            print(f"  missing {book['file']} - run download_books.py first")
            continue
        doc = fitz.open(src)
        is_si = book["lang"] == "si"
        ch_pages = build_chapter_map(doc, book)
        marks = detect_activities(doc, book, ch_pages)

        # dump raw text of book for audit
        dump = []
        for pno in range(doc.page_count):
            ch = max((c for c, (a, b2) in ch_pages.items() if a <= pno < b2), default=None)
            dump.append(f"\n### page {pno+1} ch={ch} ###")
            dump.extend(page_lines(doc, pno, is_si))
        open(os.path.join(OUT, f"{book['file'].replace('.pdf','')}.txt"), "w").write("\n".join(dump))

        for m in marks:
            m["is_si"] = is_si
            m["grade"] = book["grade"]
            m["part"] = book["part"]
            m["book"] = book["file"]
            m["context_text"] = "\n".join(m["context"])[:900]
            dom, scores = classify_domain(m["context_text"])
            m["domain_guess"] = dom
            m["apparatus_guess"] = find_apparatus(m["context_text"])
        all_books[book["file"]] = {"chapters": {str(k): v for k, v in ch_pages.items()},
                                   "marks": marks,
                                   "pages": doc.page_count,
                                   "chapters_detected": len(ch_pages)}
        doc.close()
        n_by_ch = {}
        for m in marks:
            n_by_ch[m["chapter"]] = n_by_ch.get(m["chapter"], 0) + 1
        print(f"  {book['file']:26s} chapters={len(ch_pages):2d}  activities={len(marks):3d}  per-ch={dict(sorted(n_by_ch.items()))}")

    # ------------------------------------------------------------------
    # Bilingual alignment: pair (grade, part, chapter, local_no) across langs
    # ------------------------------------------------------------------
    aligned = []
    nid = 0
    for grade in (10, 11):
        for part in (1, 2):
            en = all_books.get(f"G{grade}_Science_Part{part}_EN.pdf", {"marks": []})["marks"]
            si = all_books.get(f"G{grade}_Science_Part{part}_SI.pdf", {"marks": []})["marks"]
            si_index = {(m["chapter"], m["local_no"]): m for m in si}
            en_index = {(m["chapter"], m["local_no"]): m for m in en}
            keys = sorted(set(si_index) | set(en_index))
            for ch, loc in keys:
                e, s = en_index.get((ch, loc)), si_index.get((ch, loc))
                title_en, title_si = CHAPTER_TITLES.get((grade, part), {}).get(ch, ("Chapter %d" % ch, "පරිච්ඡේදය %d" % ch))
                nid += 1
                aligned.append({
                    "grade": grade, "part": part, "chapter_number": ch,
                    "chapter_title": {"en": title_en, "si": title_si},
                    "activity_number": f"{ch}.{loc}" if e or s else f"{ch}.{loc}",
                    "local_no": loc,
                    "book_en": e["book"] if e else None,
                    "book_si": s["book"] if s else None,
                    "page_en": (e["page"] + 1) if e else None,
                    "page_si": (s["page"] + 1) if s else None,
                    "label_observed": (e or s)["match"],
                    "label_observed_si": s["match"] if s else None,
                    "extracted_context_en": e["context_text"] if e else "",
                    "extracted_context_si": s["context_text"] if s else "",
                    "domain_guess": (e or s)["domain_guess"],
                    "apparatus_guess": (e or s)["apparatus_guess"],
                })

    out = {"pipeline": "extract_experiments.py", "books": {
        f: {"pages": b["pages"], "chapters_detected": b["chapters_detected"],
            "activities_found": len(b["marks"]),
            "activities": [{k: v for k, v in m.items() if k != "context"} for m in b["marks"]]}
        for f, b in all_books.items()}, "aligned": aligned}
    with open(os.path.join(OUT, "experiments_extracted.json"), "w") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=1)

    # ------------------------------------------------------------------
    # Vision page renders: one experiment page per grade/medium + TOC pages
    # ------------------------------------------------------------------
    renders = {}
    for grade, part in ((10, 1), (10, 2), (11, 1), (11, 2)):
        for lang in ("en", "si"):
            fname = f"G{grade}_Science_Part{part}_{lang.upper()}.pdf"
            b = all_books.get(fname)
            if not b:
                continue
            marks = [m for m in b["marks"] if m["context"][:3]]
            picks = [m["page"] for m in marks[:2]]
            if picks:
                doc = fitz.open(os.path.join(RAW, fname))
                picks = [p for p in picks if p < doc.page_count]
                renders[fname] = render_pages(fname, grade, part, lang, picks)
    report = {
        "books_processed": len(all_books),
        "total_activities_extracted": sum(b["activities_found"] for b in out["books"].values()),
        "total_aligned_experiment_slots": len(aligned),
        "per_book": {f: {"pages": b["pages"], "chapters": b["chapters_detected"],
                         "activities": b["activities_found"]} for f, b in out["books"].items()},
        "domain_distribution": {d: sum(1 for a in aligned if a["domain_guess"] == d)
                                for d in sorted({a["domain_guess"] for a in aligned})},
        "page_renders": renders,
        "fm_to_unicode": "sinhalanorm.legacy_to_unicode (FM-Abhaya), per-span, font-aware",
    }
    with open(os.path.join(OUT, "extraction_report.json"), "w") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=2)
    print(json.dumps({k: report[k] for k in ("books_processed", "total_activities_extracted",
                                             "total_aligned_experiment_slots", "domain_distribution")}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
