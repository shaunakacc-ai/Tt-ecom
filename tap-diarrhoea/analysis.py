"""Tap coverage and child diarrhoea in Karnataka districts (NFHS-5, JJM 2019 baseline).

Reruns everything from the files in data/raw.
    python analysis.py checks   -> cleaning + pre-regression checks only
    python analysis.py plot     -> ... plus the Step 1 scatter
    python analysis.py karnataka -> ... plus the Step 2 models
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
    k = step2_karnataka(ka)
    if stage == "karnataka":
        return
    p1, p1df, _ = step3_phase1(ka)
    final_plot(ka, k)
    write_results(ka, k, p1, p1df)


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


# ---------------------------------------------------------------- Step 2
# Fixed before any model was run:
#  - HC3 robust standard errors, with t (not normal) critical values because n is small.
#  - Taps are centred on the mean of the sample being fitted, then squared.
#  - Influence flag: Cook's distance > 4/n (from the ordinary OLS fit).
#  - "Survives without Bangalore" = squared term still p < 0.05 with the same sign.
MODELS = {
    "A": "diarrhoea ~ taps",
    "B": "diarrhoea ~ taps + sanitation",
    "C": "diarrhoea ~ taps_c + taps_c2 + sanitation",
    "B-school": "diarrhoea ~ taps + schooling",
}


def centred(df):
    df = df.copy()
    df["taps_c"] = df["taps"] - df["taps"].mean()
    df["taps_c2"] = df["taps_c"] ** 2
    return df


def loo_rmse(df, formula):
    """Leave one district out, refit, predict it; root mean squared error."""
    err = []
    for i in df.index:
        m = smf.ols(formula, df.drop(i)).fit()
        err.append(df.loc[i, "diarrhoea"] - m.predict(df.loc[[i]]).iloc[0])
    return float(np.sqrt(np.mean(np.square(err))))


def numpy_check(df, formula, fit):
    """Second calculation by matrix algebra: (X'X)^-1 X'y, HC3 errors, R squared."""
    cols = [c.strip() for c in formula.split("~")[1].split("+")]
    X = np.column_stack([np.ones(len(df))] + [df[c].to_numpy(float) for c in cols])
    y = df["diarrhoea"].to_numpy(float)
    n, k = X.shape
    XtXi = np.linalg.inv(X.T @ X)
    b = XtXi @ X.T @ y
    e = y - X @ b
    h = np.sum((X @ XtXi) * X, axis=1)
    V = XtXi @ (X.T @ (X * ((e / (1 - h)) ** 2)[:, None])) @ XtXi
    r2 = 1 - e @ e / np.sum((y - y.mean()) ** 2)
    adj = 1 - (1 - r2) * (n - 1) / (n - k)
    mine = np.concatenate([b, np.sqrt(np.diag(V)), [r2, adj]])
    theirs = np.concatenate([fit.params, fit.bse, [fit.rsquared, fit.rsquared_adj]])
    return float(np.max(np.abs(mine - theirs)))


def fit_report(df, key, tag, tables):
    df = centred(df)
    f = MODELS[key]
    m = smf.ols(f, df).fit(cov_type="HC3", use_t=True)
    ci = m.conf_int()
    print(f"\n-- Model {key} [{tag}]: {f}   n = {int(m.nobs)}")
    for v in m.params.index:
        print(f"   {v:<11} {m.params[v]:>9.4f}  95% CI [{ci.loc[v, 0]:.4f}, {ci.loc[v, 1]:.4f}]  p = {m.pvalues[v]:.4f}")
        tables.append({"model": key, "sample": tag, "n": int(m.nobs), "term": v, "coef": m.params[v],
                       "ci_low": ci.loc[v, 0], "ci_high": ci.loc[v, 1], "p": m.pvalues[v],
                       "r2": m.rsquared, "adj_r2": m.rsquared_adj})
    res = {"fit": m, "loo": loo_rmse(df, f), "adj": m.rsquared_adj}
    print(f"   R2 = {m.rsquared:.4f}, adjusted R2 = {m.rsquared_adj:.4f}, leave-one-out RMSE = {res['loo']:.4f}")
    if key == "C":
        ft = m.f_test("taps_c = 0, taps_c2 = 0")
        b1, b2 = m.params["taps_c"], m.params["taps_c2"]
        tp = df["taps"].mean() - b1 / (2 * b2)
        inside = df["taps"].min() <= tp <= df["taps"].max()
        res.update(tp=tp, inside=inside, F=float(ft.fvalue), Fp=float(ft.pvalue))
        print(f"   joint F-test on both tap terms (HC3): F = {res['F']:.3f}, p = {res['Fp']:.4f}")
        print(f"   turning point at taps = {tp:.1f}%  ({'minimum' if b2 > 0 else 'maximum'}), "
              f"{'inside' if inside else 'OUTSIDE'} the data range {df['taps'].min():.1f} to {df['taps'].max():.1f}")
    cook = pd.Series(smf.ols(f, df).fit().get_influence().cooks_distance[0], index=df["district"])
    flag = cook[cook > 4 / len(df)].sort_values(ascending=False)
    print(f"   Cook's distance > {4 / len(df):.3f}: " + (", ".join(f"{d} ({v:.2f})" for d, v in flag.items()) or "none"))
    if key in ("B", "C"):
        gap = numpy_check(df, f, m)
        check(gap < 5e-7, f"numpy matrix algebra matches Model {key} [{tag}] to 6 d.p. (largest gap {gap:.1e})")
    return res


def step2_karnataka(ka):
    print("\n== Step 2: Karnataka models ==")
    tables = []
    nob = ka[ka["district"] != "Bangalore"]
    A = fit_report(ka, "A", "30 districts", tables)
    B = fit_report(ka, "B", "30 districts", tables)
    C = fit_report(ka, "C", "30 districts", tables)
    Bn = fit_report(nob, "B", "without Bangalore", tables)
    Cn = fit_report(nob, "C", "without Bangalore", tables)
    S = fit_report(ka, "B-school", "30 districts", tables)
    pd.DataFrame(tables).to_csv(OUT / "karnataka_models.csv", index=False, float_format="%.6f")

    print("\n== Decision rule (fixed in advance) ==")
    p, pn = C["fit"].pvalues["taps_c2"], Cn["fit"].pvalues["taps_c2"]
    same = np.sign(C["fit"].params["taps_c2"]) == np.sign(Cn["fit"].params["taps_c2"])
    rules = [
        (p < 0.05, f"squared term p < 0.05 (p = {p:.4f})"),
        (C["adj"] > B["adj"], f"adjusted R2 beats Model B ({C['adj']:.4f} vs {B['adj']:.4f})"),
        (C["loo"] < B["loo"], f"leave-one-out error lower than Model B ({C['loo']:.4f} vs {B['loo']:.4f})"),
        (pn < 0.05 and same, f"survives without Bangalore (p = {pn:.4f}, same sign: {bool(same)})"),
    ]
    for ok, msg in rules:
        print(("  met      " if ok else "  NOT met  ") + msg)
    keep = all(ok for ok, _ in rules)
    print("  => " + ("keep the curve" if keep else "report the straight line; no good evidence of a curve"))

    my = ka[ka["district"] == "Mysore"].iloc[0]
    pred = B["fit"].predict(ka[ka["district"] == "Mysore"]).iloc[0]
    rank = (B["fit"].resid.abs().rank(ascending=False))[ka["district"] == "Mysore"].iloc[0]
    print(f"\nMysore: actual {my.diarrhoea:.1f}, Model B predicts {pred:.2f}, difference {my.diarrhoea - pred:+.2f} "
          f"(size of miss ranks {int(rank)} of {len(ka)}; residual SD {np.sqrt(B['fit'].scale):.2f})")
    return {"A": A, "B": B, "C": C, "Bn": Bn, "Cn": Cn, "S": S, "keep": keep}


# ---------------------------------------------------------------- Step 3
# Names identical in both files are matched as they are. Every difference is listed here.
# Rule fixed before running: a district is kept only if it can be rebuilt exactly from whole
# tap-data districts. If any source gives a new district more than one parent, all the
# parents are dropped.
STATE_NAMES = {"Andaman and Nicobar Island": "A & N Islands", "Jammu and Kashmir": "Jammu & Kashmir",
               "Dadra & Nagar Haveli and Daman & Diu": "D&NH and D&D"}
RENAMES = {
    "Andaman and Nicobar Island": {"Nicobar": "Nicobars", "North & Middle Andaman": "North And Middle Andaman",
                                   "South Andaman": "South Andamans"},
    "Assam": {"Kamrup Metropolitan": "Kamrup Metro", "Morigaon": "Marigaon"},
    "Bihar": {"Kaimur (Bhabua)": "Kaimur (bhabua)", "Purba Champaran": "Purbi Champaran"},
    "Dadra & Nagar Haveli and Daman & Diu": {"Dadra & Nagar Haveli": "Dadra And Nagar Haveli"},
    "Gujarat": {"Aravali": "Arvalli", "Banaskantha": "Banas Kantha", "Chhota Udaipur": "Chhotaudepur",
                "Panchmahal": "Panch Mahals", "Sabarkantha": "Sabar Kantha", "The Dangs": "Dangs"},
    "Himachal Pradesh": {"Lahul and Spiti": "Lahaul And Spiti"},
    "Jammu and Kashmir": {"Badgam": "Budgam", "Bandipore": "Bandipora", "Baramula": "Baramulla",
                          "Punch": "Poonch", "Shupiyan": "Shopian"},
    "Ladakh": {"Leh (Ladakh)": "Leh Ladakh"},
    "Maharashtra": {"Aurangabad": "Chhatrapati Sambhajinagar", "Bid": "Beed", "Buldana": "Buldhana",
                    "Gondiya": "Gondia", "Osmanabad": "Dharashiv", "Raigarh": "Raigad"},
    "Meghalaya": {"Ribhoi": "Ri Bhoi"},
    "Mizoram": {"Saiha": "Siaha"},
    "Sikkim": {"North District": "Mangan", "South District": "Namchi"},
    "Telangana": {"Komaram Bheem Asifabad": "Kumuram Bheem Asifabad", "Medchal-Malkajgiri": "Medchal Malkajgiri"},
    "West Bengal": {"Haora": "Howrah", "Hugli": "Hooghly", "Koch Bihar": "Cooch Behar", "Maldah": "Malda",
                    "North Twenty Four Parganas": "North 24 Parganas", "Paschim Barddhaman": "Paschim Bardhaman",
                    "Purba Barddhaman": "Purba Bardhaman", "Puruliya": "Purulia",
                    "South Twenty Four Parganas": "South 24 Parganas"},
}
SPLITS = {  # NFHS-5 district -> all the tap-data districts it became
    "Andhra Pradesh": {"Anantapur": ["Ananthapuramu", "Sri Sathya Sai"], "Kurnool": ["Kurnool", "Nandyal"]},
    "Assam": {"Barpeta": ["Barpeta", "Bajali"], "Baksa": ["Baksa", "Tamulpur"]},
    "Manipur": {"Imphal East": ["Imphal East", "Jiribam"], "Thoubal": ["Thoubal", "Kakching"],
                "Ukhrul": ["Ukhrul", "Kamjong"], "Senapati": ["Senapati", "Kangpokpi"],
                "Tamenglong": ["Tamenglong", "Noney"], "Churachandpur": ["Churachandpur", "Pherzawl"],
                "Chandel": ["Chandel", "Tengnoupal"]},
    "Meghalaya": {"West Khasi Hills": ["West Khasi Hills", "Eastern West Khasi Hills"]},
    "Mizoram": {"Lunglei": ["Lunglei", "Hnahthial"]},
    "Nagaland": {"Dimapur": ["Dimapur", "CHUMOUKEDIMA", "NIULAND"], "Kohima": ["Kohima", "TSEMINYU"],
                 "Tuensang": ["Tuensang", "NOKLAK", "SHAMATOR"]},
    "Sikkim": {"East District": ["Gangtok", "Pakyong"], "West District": ["Gyalshing", "Soreng"]},
    "Telangana": {"Jayashankar Bhupalapally": ["Jayashankar Bhupalapally", "Mulugu"],
                  "Mahabubnagar": ["Mahabubnagar", "Narayanpet"]},
    "West Bengal": {"Jalpaiguri": ["Jalpaiguri", "Alipurduar"], "Darjeeling": ["Darjeeling", "Kalimpong"],
                    "Paschim Medinipur": ["Paschim Medinipur", "Jhargram"]},
}
AP_WHY = "2022 redraw: could not confirm it rebuilds exactly from whole new districts"
URBAN = "city district, no rural households in the tap data"
DROPS = {
    "Andhra Pradesh": {d: AP_WHY for d in [
        "Chittoor", "East Godavari", "Guntur", "Krishna", "Prakasam", "Sri Potti Sriramulu Nellore",
        "Srikakulam", "Visakhapatnam", "Vizianagaram", "West Godavari", "Y.S.R."]},
    "Mizoram": {"Aizawl": "Saitual was taken from both Aizawl and Champhai",
                "Champhai": "Saitual was taken from both Aizawl and Champhai",
                "Serchhip": "one source lists it as a second parent of Khawzawl"},
    "Telangana": {"Warangal Urban": "2021 change swapped areas between the two Warangal districts",
                  "Warangal Rural": "2021 change swapped areas between the two Warangal districts",
                  "Hyderabad": URBAN},
    "Maharashtra": {"Mumbai": URBAN, "Mumbai Suburban": URBAN},
    "West Bengal": {"Kolkata": URBAN},
}


def build_phase1():
    h = load_health(RAW / "NFHS-5-Districts.csv")
    t = pd.read_csv(RAW / "jal_data.csv").set_index(["State", "District"])
    rows, table, used = [], [], set()
    for _, r in h.iterrows():
        st, d = r["State"], r["District"]
        jst = STATE_NAMES.get(st, st)
        if d in DROPS.get(st, {}):
            table.append((st, d, "", "dropped", DROPS[st][d]))
            continue
        if st == "Karnataka":
            jj = NAME_TABLE[d]
        else:
            jj = SPLITS.get(st, {}).get(d) or [RENAMES.get(st, {}).get(d, d)]
        missing = [j for j in jj if (jst, j) not in t.index]
        check_quiet(not missing, f"{st} / {d}: tap-data name(s) not found: {missing}")
        clash = used & {(jst, j) for j in jj}
        check_quiet(not clash, f"tap-data district used twice: {clash}")
        used |= {(jst, j) for j in jj}
        sub = t.loc[[(jst, j) for j in jj]]
        hh, c19 = sub["Total_Households"].sum(), sub["Connections_2019"].sum()
        status = "merged" if len(jj) > 1 else ("identical" if jj[0] == d else "renamed")
        table.append((st, d, " + ".join(jj), status, ""))
        rows.append({"state": st, "district": d, "jjm_name": " + ".join(jj), "rural_households": hh,
                     "connections_2019": c19, "taps": 100 * c19 / hh, "diarrhoea": r["diarrhoea"],
                     "sanitation": r["sanitation"], "schooling": r["schooling"]})
    table = pd.DataFrame(table, columns=["state", "nfhs_district", "jjm_districts", "status", "reason"])
    states = {STATE_NAMES.get(s, s) for s in h["State"].unique()}
    left = [k for k in t.index if k[0] in states and k not in used]
    return pd.DataFrame(rows), table, left, len(h)


def check_quiet(ok, msg):
    if not ok:
        check(False, msg)


def cluster_numpy_check(df, terms, m):
    """Models B and C with state dummies, by matrix algebra, with state-clustered errors."""
    st = pd.get_dummies(df["state"], dtype=float)
    X = np.column_stack([df[c].to_numpy(float) for c in terms] + [st.to_numpy()])
    y = df["diarrhoea"].to_numpy(float)
    n, k = X.shape
    XtXi = np.linalg.inv(X.T @ X)
    b = XtXi @ X.T @ y
    e = y - X @ b
    meat = np.zeros((k, k))
    for c in st.columns:
        u = X[st[c] == 1].T @ e[st[c] == 1]
        meat += np.outer(u, u)
    G = st.shape[1]
    V = XtXi @ meat @ XtXi * (G / (G - 1)) * ((n - 1) / (n - k))
    r2 = 1 - e @ e / np.sum((y - y.mean()) ** 2)
    q = len(terms)
    mine = np.concatenate([b[:q], np.sqrt(np.diag(V))[:q], [r2, 1 - (1 - r2) * (n - 1) / (n - k)]])
    theirs = np.concatenate([m.params[terms], m.bse[terms], [m.rsquared, m.rsquared_adj]])
    return float(np.max(np.abs(mine - theirs)))


def step3_phase1(ka):
    print("\n== Step 3: phase 1 districts ==")
    dates = pd.read_csv(ROOT / "data" / "survey_dates.csv", parse_dates=["start", "end"])
    late = dates[dates["end"] > "2020-01-30"]
    print("Fieldwork ending after 30 Jan 2020 (stated end of phase 1): " +
          "; ".join(f"{r.state} ({r.end:%d %b %Y})" for r in late.itertuples()))
    check((dates["end"] < "2020-03-01").all(), "no state's fieldwork ran past February 2020")
    df, table, left, total = build_phase1()
    check(set(df["state"]) <= set(dates["state"]), "survey dates found for every state")
    table.to_csv(CLEAN / "phase1_name_table.csv", index=False)
    df.to_csv(CLEAN / "phase1_clean.csv", index=False, float_format="%.6f")
    print(f"NFHS-5 districts: {total}. " + ", ".join(f"{k} {v}" for k, v in table["status"].value_counts().items()))
    for r in table[table["status"] == "merged"].itertuples():
        print(f"  MERGED  {r.state}: {r.nfhs_district} = {r.jjm_districts}")
    for r in table[table["status"] == "dropped"].itertuples():
        print(f"  DROPPED {r.state}: {r.nfhs_district} ({r.reason})")
    print("  Tap-data districts left unused: " + ", ".join(d for _, d in left))
    pct = df[["taps", "diarrhoea", "sanitation"]]
    check(not pct.isna().any().any() and ((pct >= 0) & (pct <= 100)).all().all(), "no blanks; all between 0 and 100")
    same = df[df["state"] == "Karnataka"].set_index("district")["taps"] - ka.set_index("district")["taps"]
    check(len(same) == 30 and same.abs().max() < 1e-9, "Karnataka rows identical to Step 2")
    print("  Zero taps in 2019: " + ", ".join(df.loc[df["taps"] == 0, "district"]))
    print("  100% taps in 2019: " + ", ".join(df.loc[df["taps"] == 100, "district"]))

    df = centred(df)
    df["g"] = df["state"].astype("category").cat.codes
    G = df["g"].nunique()
    tables, res = [], {}
    for key, terms in {"B": ["taps", "sanitation"], "C": ["taps_c", "taps_c2", "sanitation"]}.items():
        f = "diarrhoea ~ " + " + ".join(terms) + " + C(state)"
        m = smf.ols(f, df).fit(cov_type="cluster", cov_kwds={"groups": df["g"]}, use_t=True)
        ci = m.conf_int()
        print(f"\n-- Model {key} [phase 1, state fixed effects]   n = {int(m.nobs)}, states = {G}")
        for v in terms:
            print(f"   {v:<11} {m.params[v]:>9.5f}  95% CI [{ci.loc[v, 0]:.5f}, {ci.loc[v, 1]:.5f}]  p = {m.pvalues[v]:.4f}")
            tables.append({"model": key, "sample": "phase 1", "n": int(m.nobs), "term": v, "coef": m.params[v],
                           "ci_low": ci.loc[v, 0], "ci_high": ci.loc[v, 1], "p": m.pvalues[v],
                           "r2": m.rsquared, "adj_r2": m.rsquared_adj})
        r = {"fit": m, "adj": m.rsquared_adj, "loo": loo_rmse(df, f)}
        print(f"   R2 = {m.rsquared:.4f}, adjusted R2 = {m.rsquared_adj:.4f} (both include the state effects), "
              f"leave-one-out RMSE = {r['loo']:.4f}")
        if key == "C":
            ft = m.f_test("taps_c = 0, taps_c2 = 0")
            tp = df["taps"].mean() - m.params["taps_c"] / (2 * m.params["taps_c2"])
            r.update(F=float(ft.fvalue), Fp=float(ft.pvalue), tp=tp,
                     inside=df["taps"].min() <= tp <= df["taps"].max())
            print(f"   joint F-test on both tap terms (clustered): F = {r['F']:.3f}, p = {r['Fp']:.4f}")
            print(f"   turning point at taps = {tp:.1f}% ({'minimum' if m.params['taps_c2'] > 0 else 'maximum'}), "
                  f"{'inside' if r['inside'] else 'OUTSIDE'} the data range {df['taps'].min():.1f} to {df['taps'].max():.1f}")
        cook = pd.Series(smf.ols(f, df).fit().get_influence().cooks_distance[0], index=df["district"] + ", " + df["state"])
        flag = cook[cook > 4 / len(df)].sort_values(ascending=False)
        r["cook"] = flag
        print(f"   Cook's distance > {4 / len(df):.4f} ({len(flag)} districts): " +
              "; ".join(f"{d} ({v:.3f})" for d, v in flag.items()))
        gap = cluster_numpy_check(df, terms, m)
        check(gap < 5e-7, f"numpy matrix algebra matches Model {key} [phase 1] to 6 d.p. (largest gap {gap:.1e})")
        res[key] = r
    pd.DataFrame(tables).to_csv(OUT / "phase1_models.csv", index=False, float_format="%.6f")
    B, C = res["B"], res["C"]
    print("\n   Curve tests on phase 1: "
          f"squared term p = {C['fit'].pvalues['taps_c2']:.4f}; adjusted R2 {C['adj']:.4f} vs {B['adj']:.4f}; "
          f"leave-one-out {C['loo']:.4f} vs {B['loo']:.4f}")
    return res, df, table


# ---------------------------------------------------------------- Output
def final_plot(ka, k):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    check_quiet(not k["keep"], "curve was kept: final_plot needs the curve adding")
    grid = pd.DataFrame({"taps": np.linspace(ka["taps"].min(), ka["taps"].max(), 100)})
    grid["sanitation"] = ka["sanitation"].mean()
    fr = k["B"]["fit"].get_prediction(grid).summary_frame(alpha=0.05)
    fig, ax = plt.subplots(figsize=(8, 5.5), dpi=150)
    ax.fill_between(grid["taps"], fr["mean_ci_lower"], fr["mean_ci_upper"], color="#1d2bd8", alpha=0.12, lw=0)
    ax.plot(grid["taps"], fr["mean"], color="#1d2bd8", lw=2)
    ax.scatter(ka["taps"], ka["diarrhoea"], s=36, color="#222", zorder=3)
    for d, off in {"Mysore": (6, -13), "Bangalore": (6, -13), "Mandya": (-20, -16)}.items():
        r = ka[ka["district"] == d].iloc[0]
        ax.annotate(d, (r["taps"], r["diarrhoea"]), xytext=off, textcoords="offset points", fontsize=10)
    ax.text(41, fr["mean"].iloc[-1] + 0.55, "Model B line", color="#1d2bd8", fontsize=10)
    ax.set(xlabel=TAP_LABEL, ylabel=DIA_LABEL, xlim=(0, 60), ylim=(0, 12),
           title=f"Karnataka districts (n = {len(ka)}): straight-line model, sanitation held at its average")
    ax.grid(alpha=0.3)
    fig.text(0.01, 0.01, f"Line: Model B with sanitation fixed at {ka['sanitation'].mean():.1f}%. Shading: 95% confidence "
             "band for the line (HC3). Sources: NFHS-5 (2019-20); Jal Jeevan Mission.", fontsize=7, color="#555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))
    fig.savefig(OUT / "final_scatter.png")
    plt.close(fig)
    print("\nWrote output/final_scatter.png")


def write_results(ka, k, p1, p1df):
    """Numbers come from the fits. The wording assumes no curve and an unclear tap slope, so stop if that changes."""
    B, pB = k["B"]["fit"], p1["B"]["fit"]
    check_quiet(not k["keep"] and B.pvalues["taps"] > 0.05 and pB.pvalues["taps"] > 0.05
                and p1["C"]["fit"].pvalues["taps_c2"] > 0.05, "results changed: rewrite the text of results.md")

    def cell(m, v, d=3):
        if v not in m.params.index:
            return "-"
        lo, hi = m.conf_int().loc[v]
        d = 4 if abs(m.params[v]) < 0.001 else d
        pv = "p < 0.001" if m.pvalues[v] < 0.001 else f"p = {m.pvalues[v]:.3f}"
        return f"{m.params[v]:.{d}f} [{lo:.{d}f}, {hi:.{d}f}], {pv}"

    rows = []
    for name, r in [("A: taps", k["A"]), ("**B: taps + sanitation (main)**", k["B"]), ("C: B + taps squared", k["C"]),
                    ("B without Bangalore", k["Bn"]), ("C without Bangalore", k["Cn"]),
                    ("B with schooling, not sanitation", k["S"]),
                    ("B, phase 1 + state effects", p1["B"]), ("C, phase 1 + state effects", p1["C"])]:
        m = r["fit"]
        tap = "taps" if "taps" in m.params.index else "taps_c"
        ctl = "schooling" if "schooling" in m.params.index else "sanitation"
        rows.append(f"| {name} | {int(m.nobs)} | {cell(m, tap)} | {cell(m, 'taps_c2', 4)} | {cell(m, ctl)} | "
                    f"{m.rsquared:.3f} / {m.rsquared_adj:.3f} | {r['loo']:.2f} |")
    my = ka[ka["district"] == "Mysore"]
    act, pred = my["diarrhoea"].iloc[0], B.predict(my).iloc[0]
    lo, hi = B.conf_int().loc["taps"]
    C, Cn, P = k["C"], k["Cn"], p1["C"]
    n1, s1 = len(p1df), p1df["state"].nunique()
    text = f"""# Tap coverage and child diarrhoea: results

**Answer.** Across Karnataka's 30 districts, higher tap coverage was not clearly associated with lower child diarrhoea once sanitation was controlled for: the slope was {B.params['taps']:.3f} percentage points of diarrhoea per percentage point of taps, and its 95% confidence interval ({lo:.3f} to {hi:.3f}) includes zero. There was no good evidence of a curve, so the straight line is reported, and the wider test on {n1} districts agreed on both points.

| Model | n | Taps | Taps squared | Sanitation (or schooling) | R² / adjusted | Leave-one-out error |
|---|---|---|---|---|---|---|
{chr(10).join(rows)}

Cells show coefficient [95% confidence interval], p-value. Karnataka uses HC3 standard errors; phase 1 clusters by state ({s1} states) and its R² includes the state effects. In Model C, taps are centred on their mean. Karnataka intercepts are in `output/karnataka_models.csv`; Cook's distances are in `output/full_output.txt`.

**Curve decision (rule fixed in advance).** All four conditions failed in Karnataka: squared term p = {C['fit'].pvalues['taps_c2']:.3f}; adjusted R² {C['adj']:.3f} against {k['B']['adj']:.3f} for Model B; leave-one-out error {C['loo']:.2f} against {k['B']['loo']:.2f}; and p = {Cn['fit'].pvalues['taps_c2']:.3f} without Bangalore. The joint F-test on both tap terms gave F = {C['F']:.2f}, p = {C['Fp']:.3f} (phase 1: F = {P['F']:.2f}, p = {P['Fp']:.3f}). The turning points ({C['tp']:.1f}% and {P['tp']:.1f}%) fall inside the data range, but mean little when the squared term is indistinguishable from zero.

**Was my prediction right?** Not supported. I predicted less diarrhoea with more taps; the Karnataka slope is in that direction, but the data can't tell it apart from zero. The reason I gave (less crowding at each tap) was not tested.

**Mysore.** Reported diarrhoea was {act:.1f}%; Model B predicts {pred:.1f}%, so Mysore is {pred - act:.1f} points lower than predicted. That is within a typical miss for this model (residual standard deviation {np.sqrt(B.scale):.1f} points).

**Limitations**
- Districts aren't individuals: a district pattern may not hold for households or children.
- Tap data is rural, but health data covers whole districts. Bangalore is the extreme case.
- Diarrhoea is self-reported, for the two weeks before the survey.
- A tap doesn't guarantee clean water, or a steady supply.
- Richer districts may differ in other ways that these models leave out.
- Tap coverage divides 2019 connections by the dashboard's December 2026 household count, because no 2019 count was in the file.
- 30 districts is few: a real but modest association could be missed.
- Phase 1 dropped 20 of 341 districts: 11 in Andhra Pradesh, 5 in other states with redrawn boundaries, and 4 cities with no rural tap data. Lakshadweep is not in the health file. The three districts of Dadra & Nagar Haveli and Daman & Diu are recorded as exactly 0% taps in 2019, and Gandhinagar as 100%; these were kept as recorded.
"""
    (ROOT / "results.md").write_text(text)
    print("Wrote results.md")


class Tee:
    def __init__(self, *f):
        self.f = f

    def write(self, x):
        for f in self.f:
            f.write(x)

    def flush(self):
        for f in self.f:
            f.flush()


if __name__ == "__main__":
    try:
        stage = sys.argv[1] if len(sys.argv) > 1 else "all"
        if stage not in ("checks", "plot", "karnataka", "all"):
            sys.exit(__doc__)
        if stage == "all":
            OUT.mkdir(parents=True, exist_ok=True)
            sys.stdout = Tee(sys.__stdout__, open(OUT / "full_output.txt", "w"))
        main(stage)
    except CheckFailed as e:
        sys.exit(f"\nSTOPPED: check failed: {e}")
