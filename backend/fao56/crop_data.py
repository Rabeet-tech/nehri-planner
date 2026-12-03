"""FAO-56 crop coefficients (Kc) and growth-stage lengths for 4 crops.

Sources: FAO Irrigation and Drainage Paper 56, Table 11 (stage lengths, days)
and Table 12 (Kc values, standard conditions), Table 22 (rooting depth,
depletion fraction p). Values are the commonly used South Asia choices.
VERIFY against the paper before shipping: a few cells are a judgement call
between the ranges FAO gives (noted in `note`).

Stages: initial, development, mid-season, late-season.
Kc is constant in 'initial' and 'mid', linear in 'development' and 'late'.
"""

CROPS = {
    "wheat": {
        "kc_ini": 0.30, "kc_mid": 1.15, "kc_end": 0.25,
        "days": {"initial": 20, "development": 25, "mid": 60, "late": 30},
        "root_depth_m": 1.2, "p": 0.55,
        "note": "Central-India style winter wheat (135 d). Kc_end 0.25-0.40 in FAO.",
    },
    "rice": {
        "kc_ini": 1.05, "kc_mid": 1.20, "kc_end": 0.75,
        "days": {"initial": 30, "development": 30, "mid": 60, "late": 30},
        "root_depth_m": 0.5, "p": 0.20,
        "note": "Kc_end 0.60-0.90 in FAO (0.90 if not drained early).",
    },
    "sugarcane": {
        "kc_ini": 0.40, "kc_mid": 1.25, "kc_end": 0.75,
        "days": {"initial": 35, "development": 60, "mid": 190, "late": 120},
        "root_depth_m": 1.5, "p": 0.65,
        "note": "Virgin cane, 405 d. Ratoon crops are shorter.",
    },
    "cotton": {
        "kc_ini": 0.35, "kc_mid": 1.15, "kc_end": 0.70,
        "days": {"initial": 30, "development": 50, "mid": 60, "late": 55},
        "root_depth_m": 1.4, "p": 0.65,
        "note": "195 d Pakistan/Egypt row of Table 11. Kc_mid 1.15-1.20, Kc_end 0.50-0.70.",
    },
}

STAGES = ["initial", "development", "mid", "late"]


def stage_kc(crop: str, stage: str) -> float:
    """Representative Kc for a stage (development/late use the mean of endpoints)."""
    c = CROPS[crop]
    if stage == "initial":
        return c["kc_ini"]
    if stage == "development":
        return (c["kc_ini"] + c["kc_mid"]) / 2
    if stage == "mid":
        return c["kc_mid"]
    if stage == "late":
        return (c["kc_mid"] + c["kc_end"]) / 2
    raise ValueError(stage)


def kc_on_day(crop: str, day_after_sowing: int) -> float:
    """Kc for a given day after sowing (linear interpolation in the sloped stages)."""
    c = CROPS[crop]
    d = c["days"]
    n = day_after_sowing
    if n < 0:
        raise ValueError("day_after_sowing must be >= 0")
    if n < d["initial"]:
        return c["kc_ini"]
    n -= d["initial"]
    if n < d["development"]:
        return c["kc_ini"] + (c["kc_mid"] - c["kc_ini"]) * n / d["development"]
    n -= d["development"]
    if n < d["mid"]:
        return c["kc_mid"]
    n -= d["mid"]
    if n < d["late"]:
        return c["kc_mid"] + (c["kc_end"] - c["kc_mid"]) * n / d["late"]
    return c["kc_end"]


def stage_water_table(et0_mm_day: dict) -> list:
    """Rows of (crop, stage, days, Kc, ETc mm/day, stage total mm).

    et0_mm_day: assumed reference ET per crop season, e.g. {"wheat": 2.5, ...}.
    ETc = Kc x ET0 (FAO-56 eq. 58). Replace the assumed ET0 with real station data.
    """
    rows = []
    for crop, c in CROPS.items():
        et0 = et0_mm_day[crop]
        for s in STAGES:
            kc = stage_kc(crop, s)
            etc = kc * et0
            rows.append((crop, s, c["days"][s], round(kc, 2), round(etc, 1),
                         round(etc * c["days"][s])))
    return rows


if __name__ == "__main__":
    # PLACEHOLDER seasonal-average ET0 (mm/day). Replace with local data.
    ASSUMED_ET0 = {"wheat": 2.5, "rice": 5.5, "sugarcane": 5.0, "cotton": 7.0}
    print("| Crop | Stage | Days | Kc | ETc (mm/day) | Stage total (mm) |")
    print("|---|---|---|---|---|---|")
    for r in stage_water_table(ASSUMED_ET0):
        print("| " + " | ".join(str(x) for x in r) + " |")
