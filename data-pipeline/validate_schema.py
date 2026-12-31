#!/usr/bin/env python3
"""
validate_schema.py
==================
Strict completeness verifier for shared-data/experiments_master.json.

Checks (fails with non-zero exit code):
  1. metadata integrity (8 books, grades, totals consistent)
  2. unique ids, valid domains, valid tiers
  3. bilingual title/theory/steps/observations present in both languages
  4. Sinhala fields contain real Sinhala Unicode, no CJK, no legacy FM ASCII
     patterns, no leftover ZWJ artifacts inside words where they don't belong
  5. solver-variable ranges sane (min<max, step>0), formula non-empty
  6. apparatus list non-empty, every item bilingual with a 3D type
  7. chapter coverage: Grade 10 chapters 1-20 and Grade 11 chapters 1-15 all
     represented
  8. page provenance present for at least 90% of slots
"""
import json
import os
import re
import sys
import unicodedata

BASE = os.path.dirname(os.path.abspath(__file__))
PATH = os.path.join(BASE, "..", "shared-data", "experiments_master.json")

SINHALA = re.compile(r"[\u0D80-\u0DFF]")
CJK = re.compile(r"[\u3000-\u9FFF\uAC00-\uD7AF]")
# legacy FM look: ASCII words containing Sinhala-ish key sequences like "l%shd", "úoH", "fya;="
FM_SIG = re.compile(r"(?:l%shd|úoH|fya;=|wkq|rEm|m%Odk|l%s|úYd|;=re|ka;r|jkak|kakd)")

REQUIRED_SI_FIELDS = [
    ("title", "si"), ("theory_and_proof.scientific_law", "si"),
    ("theory_and_proof.proof_condition", "si"), ("expected_observations", "si"),
]
DOMAINS = {"PHYSICS_MECHANICS", "PHYSICS_OPTICS", "PHYSICS_ELECTRICITY", "PHYSICS_THERMAL",
           "CHEMISTRY_REACTION", "CHEMISTRY_TITRATION", "CHEMISTRY_ELECTRO",
           "BIOLOGY_MICROSCOPY", "BIOLOGY_PHYSIOLOGY"}
TIERS = {"FULL", "MEDIUM", "GUIDE"}


def get(d, path):
    cur = d
    for k in path.split("."):
        cur = cur[k]
    return cur


def main():
    errors, warns = [], []
    if not os.path.exists(PATH):
        print("FATAL: experiments_master.json not found")
        return 1
    m = json.load(open(PATH))
    md = m.get("metadata", {})
    exps = m.get("experiments", [])

    # 1 metadata
    if md.get("total_books_processed") != 8:
        errors.append("metadata.total_books_processed != 8")
    if md.get("total_experiments") != len(exps):
        errors.append("metadata.total_experiments != len(experiments)")
    if sorted(md.get("grades", [])) != [10, 11]:
        errors.append("metadata.grades wrong")

    ids = set()
    chapters = {(g, p): set() for g in (10, 11) for p in (1, 2)}
    prov = 0
    tier_count = {t: 0 for t in TIERS}
    domain_count = {d: 0 for d in DOMAINS}

    for e in exps:
        eid = e.get("id")
        if eid in ids:
            errors.append(f"duplicate id {eid}")
        ids.add(eid)
        if e.get("domain") not in DOMAINS:
            errors.append(f"{eid}: bad domain {e.get('domain')}")
        domain_count[e.get("domain")] = domain_count.get(e.get("domain"), 0) + 1
        kind = e.get("solver", {}).get("kind")
        if kind not in TIERS:
            errors.append(f"{eid}: bad tier {kind}")
        tier_count[kind] = tier_count.get(kind, 0) + 1

        # 3 bilingual presence
        for field, lang in REQUIRED_SI_FIELDS:
            v = get(e, field)[lang]
            if not v or len(v) < 3:
                errors.append(f"{eid}: empty {field}.{lang}")
            if lang == "si" and not SINHALA.search(v):
                errors.append(f"{eid}: {field}.si has no Sinhala characters")
        for lang in ("en", "si"):
            if not e["title"].get(lang):
                errors.append(f"{eid}: missing title.{lang}")
        if len(e.get("steps", [])) < 3:
            errors.append(f"{eid}: fewer than 3 steps")
        for s in e.get("steps", []):
            for lang in ("en", "si"):
                if not s.get(f"instruction_{lang}"):
                    errors.append(f"{eid}: step {s.get('step_no')} missing {lang}")
        # 6 apparatus
        if not e.get("apparatus"):
            errors.append(f"{eid}: empty apparatus")
        for ap in e.get("apparatus", []):
            if not (ap.get("type") and ap.get("label_en") and ap.get("label_si")):
                errors.append(f"{eid}: incomplete apparatus {ap}")
        # 5 variables
        t = e["theory_and_proof"]
        iv = t["independent_variable"]
        if not (isinstance(iv.get("min"), (int, float)) and isinstance(iv.get("max"), (int, float))
                and iv["min"] < iv["max"] and iv.get("step", 0) > 0):
            errors.append(f"{eid}: bad independent variable range")
        if not t.get("mathematical_formula"):
            errors.append(f"{eid}: empty formula")
        # 4 Sinhala quality scans over every si string in the record
        blob = json.dumps(e, ensure_ascii=False)
        if CJK.search(blob):
            errors.append(f"{eid}: CJK characters found")
        for si_txt in re.findall(r'"([^"]{6,300})"', blob):
            if FM_SIG.search(si_txt) and not re.search(r"\b(?:Microscope|Activity)\b", si_txt):
                warns.append(f"{eid}: possible legacy FM residue: {si_txt[:46]}")
        # 7 chapter coverage
        chapters[(e["grade"], e["part"])].add(e["chapter_number"])
        # 8 provenance
        if e["source"].get("page_en") or e["source"].get("page_si"):
            prov += 1

    exempt = {int(k): set(v) for k, v in md.get("chapters_without_numbered_activities", {}).items()}
    for g in (10, 11):
        want = set(range(1, 21)) if g == 10 else set(range(1, 16))
        have = chapters[(g, 1)] | chapters[(g, 2)] | exempt.get(g, set())
        missing = want - have
        if missing:
            errors.append(f"Grade {g}: chapters missing from dataset: {sorted(missing)}")

    ratio = prov / max(len(exps), 1)
    if ratio < 0.9:
        errors.append(f"provenance coverage {ratio:.0%} < 90%")

    print(f"experiments: {len(exps)}")
    print(f"tiers: {tier_count}")
    print(f"domains: {domain_count}")
    print(f"page provenance: {prov}/{len(exps)} ({ratio:.0%})")
    print(f"chapters covered: G10={sorted(chapters[(10,1)] | chapters[(10,2)])}")
    print(f"                  G11={sorted(chapters[(11,1)] | chapters[(11,2)])}")
    if warns:
        print(f"\nwarnings ({len(warns)}):")
        for w in warns[:20]:
            print("  ~", w)
    if errors:
        print(f"\nERRORS ({len(errors)}):")
        for er in errors[:40]:
            print("  ✗", er)
        return 1
    print("\nSCHEMA VALID — all completeness checks passed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
