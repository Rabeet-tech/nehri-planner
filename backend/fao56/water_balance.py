"""Daily root-zone water balance (FAO-56 depletion method).

Dr_t = Dr_{t-1} - effective_rain - irrigation + ETc_adj   (clamped to [0, TAW])

Dr  = root-zone depletion (mm). 0 means the soil is at field capacity.
TAW = total available water = 1000 * (theta_fc - theta_wp) * root_depth_m
RAW = p * TAW; once Dr > RAW the crop is stressed and ET is reduced by Ks.
Anything that would push Dr below 0 is deep percolation (lost water).
"""
from dataclasses import dataclass
import math


@dataclass
class DayResult:
    depletion_mm: float      # end-of-day depletion Dr
    etc_adj_mm: float        # actual crop ET used (stress-adjusted)
    deep_percolation_mm: float
    stress_ks: float         # 1.0 = no stress
    needs_irrigation: bool   # Dr >= RAW at end of day


def _check_finite(**values: float) -> None:
    for name, val in values.items():
        if not math.isfinite(val):
            raise ValueError(f"{name} must be a finite number")


def total_available_water(theta_fc: float, theta_wp: float, root_depth_m: float) -> float:
    _check_finite(theta_fc=theta_fc, theta_wp=theta_wp, root_depth_m=root_depth_m)
    if not 0.0 <= theta_wp < theta_fc <= 1.0:
        raise ValueError("must satisfy 0 <= theta_wp < theta_fc <= 1")
    if root_depth_m <= 0:
        raise ValueError("root_depth_m must be positive")
    return 1000.0 * (theta_fc - theta_wp) * root_depth_m


def effective_rain(rain_mm: float, threshold_mm: float = 5.0) -> float:
    """Ignore very light rain (<= threshold), which evaporates before reaching roots."""
    _check_finite(rain_mm=rain_mm, threshold_mm=threshold_mm)
    if rain_mm < 0 or threshold_mm < 0:
        raise ValueError("rain_mm and threshold_mm cannot be negative")
    return rain_mm if rain_mm > threshold_mm else 0.0


def water_balance_step(depletion_prev_mm: float, et0_mm: float, kc: float,
                       rain_mm: float, irrigation_mm: float,
                       taw_mm: float, p: float) -> DayResult:
    """Advance the soil water balance by one day."""
    _check_finite(
        depletion_prev_mm=depletion_prev_mm, et0_mm=et0_mm, kc=kc,
        rain_mm=rain_mm, irrigation_mm=irrigation_mm, taw_mm=taw_mm, p=p,
    )
    if min(et0_mm, kc, irrigation_mm) < 0:
        raise ValueError("et0_mm, kc and irrigation_mm cannot be negative")
    if taw_mm <= 0 or not 0 < p < 1:
        raise ValueError("taw_mm must be > 0 and p in (0, 1)")
    if not 0.0 <= depletion_prev_mm <= taw_mm:
        raise ValueError("depletion_prev_mm must be in [0, taw_mm]")

    raw = p * taw_mm
    dr_prev = depletion_prev_mm

    # Stress coefficient from yesterday's depletion
    if dr_prev <= raw:
        ks = 1.0
    else:
        ks = max((taw_mm - dr_prev) / (taw_mm - raw), 0.0)

    etc_adj = ks * kc * et0_mm
    dr = dr_prev - effective_rain(rain_mm) - irrigation_mm + etc_adj

    deep_perc = 0.0
    if dr < 0:
        deep_perc = -dr
        dr = 0.0
    if dr > taw_mm:
        etc_adj = max(0.0, etc_adj - (dr - taw_mm))
        dr = taw_mm

    return DayResult(dr, etc_adj, deep_perc, ks, dr >= raw)


def run_season(days: list, taw_mm: float, p: float,
               initial_depletion_mm: float = 0.0) -> list:
    """days: list of dicts with et0_mm, kc, rain_mm, irrigation_mm."""
    _check_finite(taw_mm=taw_mm, p=p, initial_depletion_mm=initial_depletion_mm)
    if taw_mm <= 0 or not 0 < p < 1:
        raise ValueError("taw_mm must be > 0 and p in (0, 1)")
    if not 0.0 <= initial_depletion_mm <= taw_mm:
        raise ValueError("initial_depletion_mm must be in [0, taw_mm]")
    out, dr = [], initial_depletion_mm
    for d in days:
        r = water_balance_step(dr, d["et0_mm"], d["kc"], d.get("rain_mm", 0.0),
                               d.get("irrigation_mm", 0.0), taw_mm, p)
        out.append(r)
        dr = r.depletion_mm
    return out
