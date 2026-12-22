"""Tap coverage and child diarrhoea in Karnataka districts (NFHS-5, JJM 2019 baseline).

Reruns everything from the files in data/raw.
    python analysis.py checks   -> cleaning + pre-regression checks only
    python analysis.py all      -> everything
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

ROOT = Path(__file__).resolve().parent
RAW = ROOT / "data" / "raw"
CLEAN = ROOT / "data" / "clean"
OUT = ROOT / "output"

IND = {
    "diarrhoea": "61. Prevalence of diarrhoea in the 2 weeks preceding the survey (%)",
    "sanitation": "9. Population living in households that use an improved sanitation facility2 (%)",
    "schooling": "15. Women with 10 or more years of schooling (%)",
}

# Explicit name table: NFHS-5 district name -> JJM district name(s).
# A district with two JJM names is the sum of both (a split after the survey).
NAME_TABLE = {
    "Bagalkot": ["Bagalkote"],
    "Bangalore": ["Bengaluru Urban"],
    "Bangalore Rural": ["Bengaluru Rural"],
    "Belgaum": ["Belagavi"],
    "Bellary": ["Ballari", "Vijayanagar"],  # Vijayanagara carved out of Ballari in 2021
    "Bidar": ["Bidar"],
    "Bijapur": ["Vijayapura"],
    "Chamarajanagar": ["Chamarajanagara"],
    "Chikkaballapura": ["Chikkaballapura"],
    "Chikmagalur": ["Chikkamagaluru"],
    "Chitradurga": ["Chitradurga"],
    "Dakshina Kannada": ["Dakshina Kannada"],
    "Davanagere": ["Davangere"],
    "Dharwad": ["Dharwad"],
    "Gadag": ["Gadag"],
    "Gulbarga": ["Kalaburagi"],
    "Hassan": ["Hassan"],
    "Haveri": ["Haveri"],
    "Kodagu": ["Kodagu"],
    "Kolar": ["Kolar"],
    "Koppal": ["Koppal"],
    "Mandya": ["Mandya"],
    "Mysore": ["Mysuru"],
    "Raichur": ["Raichur"],
    "Ramanagara": ["Ramanagara"],
    "Shimoga": ["Shivamogga"],
    "Tumkur": ["Tumakuru"],
    "Udupi": ["Udupi"],
    "Uttara Kannada": ["Uttara Kannada"],
    "Yadgir": ["Yadgir"],
}


class CheckFailed(Exception):
    pass


def check(ok, msg):
    print(("PASS  " if ok else "FAIL  ") + msg)
    if not ok:
        raise CheckFailed(msg)


def load_health(path):
    d = pd.read_csv(path)
    d = d[d["Indicator"].isin(IND.values())]
    w = d.pivot_table(index=["State", "District"], columns="Indicator", values="NFHS-5", aggfunc="first")
    w = w.rename(columns={v: k for k, v in IND.items()}).reset_index()
    for c in IND:
        w[c] = pd.to_numeric(w[c], errors="coerce")
    return w


def load_taps_karnataka():
    t = pd.read_csv(RAW / "jal_data.csv")
    return t[t["State"] == "Karnataka"].copy()


def build_karnataka():
    h = load_health(RAW / "NFHS-5-KA-Karnataka.csv").drop(columns="State")
    t = load_taps_karnataka()
    rows, log = [], []
    used = set()
    for nf, jj in NAME_TABLE.items():
        sub = t[t["District"].isin(jj)]
        if len(sub) != len(jj):
            log.append(f"UNMATCHED {nf}: expected {jj}, found {list(sub['District'])}")
            continue
        used.update(jj)
        hh, c19 = sub["Total_Households"].sum(), sub["Connections_2019"].sum()
        if len(jj) > 1:
            log.append(f"MERGED {nf} = " + " + ".join(jj) + f" (households {hh}, connections {c19})")
        elif nf != jj[0]:
            log.append(f"RENAMED {nf} <- {jj[0]}")
        rows.append({"district": nf, "jjm_name": " + ".join(jj), "rural_households": hh,
                     "connections_2019": c19, "taps": 100 * c19 / hh})
    for name in sorted(set(t["District"]) - used):
        log.append(f"DROPPED from tap data, no NFHS-5 district: {name}")
    for name in sorted(set(h["District"]) - set(NAME_TABLE)):
        log.append(f"DROPPED from NFHS-5, not in name table: {name}")
    taps = pd.DataFrame(rows)
    ka = h.rename(columns={"District": "district"}).merge(taps, on="district", how="outer", indicator=True)
    return ka, t, log


def run_checks(ka, t):
    print("\n== Checks ==")
    check(len(ka) == 30, f"Karnataka has 30 districts (found {len(ka)})")
    check(not ka["district"].duplicated().any(), "no duplicate districts")
    check((ka["_merge"] == "both").all(), "every district matched in both files")
    blanks = ka[["diarrhoea", "sanitation", "schooling", "taps"]].isna().sum()
    check(blanks.sum() == 0, "no blank values in diarrhoea, sanitation, schooling, taps " + str(blanks.to_dict()))
    tot = t["Connections_2019"].sum()
    check(abs(tot - 2_450_000) / 2_450_000 < 0.03,
          f"2019 connections total about 24.5 lakh (found {tot:,} = {tot / 1e5:.2f} lakh)")
    pct = ka[["diarrhoea", "sanitation", "schooling", "taps"]]
    check(((pct >= 0) & (pct <= 100)).all().all(),
          f"all percentages between 0 and 100 (taps range {ka.taps.min():.1f} to {ka.taps.max():.1f})")
    expect = {"Bagalkot": (4.3, 51.3), "Dharwad": (1.9, 79.3), "Gulbarga": (9.4, 36.5), "Dakshina Kannada": (3.9, 97.1)}
    for d, (di, sa) in expect.items():
        r = ka.set_index("district").loc[d]
        check(r.diarrhoea == di and r.sanitation == sa,
              f"{d}: diarrhoea {r.diarrhoea}, sanitation {r.sanitation} (expected {di}, {sa})")
    leave = ["Ramanagara", "Shimoga", "Tumkur", "Udupi", "Uttara Kannada", "Yadgir"]
    sub = ka[~ka["district"].isin(leave)]
    m = smf.ols("diarrhoea ~ sanitation", sub).fit()
    check(len(sub) == 24 and abs(m.params["sanitation"] + 0.089) < 0.0015 and abs(m.rsquared - 0.398) < 0.0015,
          f"diarrhoea on sanitation, 24 districts: slope {m.params['sanitation']:.4f}, R2 {m.rsquared:.4f}, n {int(m.nobs)}")


def main(stage):
    CLEAN.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    ka, t, log = build_karnataka()
    print("== Matching log ==")
    print("\n".join(log))
    run_checks(ka, t)
    ka = ka.drop(columns="_merge").sort_values("district")
    ka.to_csv(CLEAN / "karnataka_clean.csv", index=False, float_format="%.6f")
    print("\nWrote data/clean/karnataka_clean.csv")
    if stage == "checks":
        return
    step1_scatter(ka)
    if stage == "plot":
        return


TAP_LABEL = "Rural households with a tap, 2019 baseline (%)"
DIA_LABEL = "Children under 5 with diarrhoea in past 2 weeks (%)"


def iqr_outliers(df, col):
    """Outlier rule fixed before looking at any model: beyond 1.5 x IQR from the quartiles."""
    q1, q3 = df[col].quantile([0.25, 0.75])
    i = q3 - q1
    return df.loc[(df[col] < q1 - 1.5 * i) | (df[col] > q3 + 1.5 * i), "district"].tolist()


def step1_scatter(ka):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    out = sorted(set(iqr_outliers(ka, "taps") + iqr_outliers(ka, "diarrhoea")))
    label = ["Mysore", "Bangalore"] + [d for d in out if d not in ("Mysore", "Bangalore")]
    print("\n== Step 1: scatter ==")
    print("Outliers by the 1.5 x IQR rule:", out or "none")
    fig, ax = plt.subplots(figsize=(8, 5.5), dpi=150)
    ax.scatter(ka["taps"], ka["diarrhoea"], s=40, color="#1d2bd8", zorder=3)
    for _, r in ka[ka["district"].isin(label)].iterrows():
        ax.annotate(r["district"], (r["taps"], r["diarrhoea"]), xytext=(6, 5),
                    textcoords="offset points", fontsize=10)
    ax.set_xlabel(TAP_LABEL)
    ax.set_ylabel(DIA_LABEL)
    ax.set_title(f"Karnataka districts (n = {len(ka)}): tap coverage and child diarrhoea")
    ax.set_xlim(0, 60)
    ax.set_ylim(0, 12)
    ax.grid(alpha=0.3)
    fig.text(0.01, 0.01, "Sources: NFHS-5 district fact sheets (2019-20); Jal Jeevan Mission, "
             "2019 connections / Dec 2026 rural households. Outlier rule: 1.5 x IQR.",
             fontsize=7, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(OUT / "step1_scatter.png")
    plt.close(fig)
    print("Wrote output/step1_scatter.png")


if __name__ == "__main__":
    try:
        main(sys.argv[1] if len(sys.argv) > 1 else "all")
    except CheckFailed as e:
        sys.exit(f"\nSTOPPED: check failed: {e}")
