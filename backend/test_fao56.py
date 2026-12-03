import pytest
from fao56.water_balance import (total_available_water, effective_rain,
                                 water_balance_step, run_season)
from fao56.crop_data import kc_on_day, stage_kc, stage_water_table, CROPS

TAW, P = 150.0, 0.5  # RAW = 75


def test_taw():
    assert total_available_water(0.30, 0.15, 1.0) == pytest.approx(150.0)


def test_taw_invalid():
    with pytest.raises(ValueError):
        total_available_water(0.1, 0.2, 1.0)
    with pytest.raises(ValueError):
        total_available_water(0.3, -0.05, 1.0)
    with pytest.raises(ValueError):
        total_available_water(1.1, 0.2, 1.0)
    with pytest.raises(ValueError):
        total_available_water(0.3, 0.15, 0.0)


def test_light_rain_ignored_heavy_counts():
    assert effective_rain(3) == 0
    assert effective_rain(5.0) == 0
    assert effective_rain(20) == 20


def test_et_increases_depletion():
    r = water_balance_step(10, et0_mm=5, kc=1.0, rain_mm=0, irrigation_mm=0, taw_mm=TAW, p=P)
    assert r.depletion_mm == pytest.approx(15)
    assert r.stress_ks == 1.0 and not r.needs_irrigation


def test_rain_and_irrigation_reduce_depletion():
    r = water_balance_step(40, 4, 1.0, rain_mm=20, irrigation_mm=10, taw_mm=TAW, p=P)
    assert r.depletion_mm == pytest.approx(40 - 20 - 10 + 4)


def test_excess_water_is_deep_percolation():
    r = water_balance_step(10, 4, 1.0, rain_mm=0, irrigation_mm=50, taw_mm=TAW, p=P)
    assert r.depletion_mm == 0
    assert r.deep_percolation_mm == pytest.approx(36)


def test_stress_reduces_et():
    r = water_balance_step(100, 5, 1.0, 0, 0, TAW, P)  # Dr 100 > RAW 75
    ks = (150 - 100) / (150 - 75)
    assert r.stress_ks == pytest.approx(ks)
    assert r.etc_adj_mm == pytest.approx(5 * ks)


def test_irrigation_flag():
    r = water_balance_step(72, 5, 1.0, 0, 0, TAW, P)
    assert r.depletion_mm == pytest.approx(77)
    assert r.needs_irrigation


def test_depletion_never_exceeds_taw_and_preserves_mass_balance():
    r = water_balance_step(149, 10, 1.2, 0, 0, TAW, P)
    assert r.depletion_mm <= TAW
    # Extreme ET demand must cap etc_adj_mm so mass balance holds at TAW
    r2 = water_balance_step(80, 100, 1.0, 0, 0, taw_mm=100.0, p=0.5)
    assert r2.depletion_mm == pytest.approx(100.0)
    assert r2.etc_adj_mm == pytest.approx(20.0)


def test_negative_and_out_of_range_inputs_rejected():
    with pytest.raises(ValueError):
        water_balance_step(0, -1, 1, 0, 0, TAW, P)
    with pytest.raises(ValueError):
        water_balance_step(-1, 5, 1, 0, 0, TAW, P)
    with pytest.raises(ValueError):
        water_balance_step(TAW + 1, 5, 1, 0, 0, TAW, P)
    with pytest.raises(ValueError):
        water_balance_step(0, 5, 1, 0, 0, TAW, 1.0)
    with pytest.raises(ValueError):
        water_balance_step(0, float("nan"), 1, 0, 0, TAW, P)
    with pytest.raises(ValueError):
        effective_rain(-1)
    with pytest.raises(ValueError):
        effective_rain(10, threshold_mm=-1)


def test_raw_boundary_stress_and_flag():
    # At Dr_prev == RAW, stress has not started yet (ks == 1.0),
    # and end-of-day Dr == RAW triggers needs_irrigation.
    r_at_raw = water_balance_step(70, 5, 1.0, 0, 0, TAW, P)
    assert r_at_raw.depletion_mm == pytest.approx(75.0)
    assert r_at_raw.needs_irrigation
    r_next = water_balance_step(75.0, 5, 1.0, 0, 0, TAW, P)
    assert r_next.stress_ks == 1.0


def test_run_season_mass_balance():
    days = [{"et0_mm": 5, "kc": 1.0, "rain_mm": 0, "irrigation_mm": 0}] * 10
    res = run_season(days, TAW, P)
    assert res[-1].depletion_mm == pytest.approx(50)
    days[4] = {"et0_mm": 5, "kc": 1.0, "rain_mm": 0, "irrigation_mm": 30}
    res = run_season(days, TAW, P)
    # Day 5: Dr 20 + 5 - 30 < 0 -> clamps to 0 (5 mm lost as deep percolation),
    # then 5 more days of 5 mm ET -> 25 mm.
    assert res[4].depletion_mm == 0
    assert res[4].deep_percolation_mm == pytest.approx(5)
    assert res[-1].depletion_mm == pytest.approx(25)


def test_run_season_30_days_rain_and_irrigation():
    days = []
    for day in range(30):
        rain = 3.0 if day in (2, 18) else (25.0 if day == 12 else 0.0)
        irrig = 45.0 if day in (9, 24) else 0.0
        days.append({
            "et0_mm": 5.0,
            "kc": kc_on_day("wheat", day),
            "rain_mm": rain,
            "irrigation_mm": irrig,
        })
    initial_dr = 10.0
    res = run_season(days, taw_mm=120.0, p=0.55, initial_depletion_mm=initial_dr)
    assert len(res) == 30
    total_eff_rain = sum(effective_rain(d["rain_mm"]) for d in days)
    total_irrig = sum(d["irrigation_mm"] for d in days)
    total_etc = sum(r.etc_adj_mm for r in res)
    total_dp = sum(r.deep_percolation_mm for r in res)
    # Full 30-day mass conservation check (light 3 mm rain events excluded)
    assert total_eff_rain == pytest.approx(25.0)
    assert res[-1].depletion_mm == pytest.approx(
        initial_dr + total_etc + total_dp - total_eff_rain - total_irrig
    )
    assert total_dp > 0


def test_rice_low_depletion_fraction():
    rice = CROPS["rice"]
    taw = total_available_water(0.30, 0.15, rice["root_depth_m"])  # 75 mm
    raw = rice["p"] * taw  # 15 mm (p = 0.20)
    assert raw == pytest.approx(15.0)

    # Initial stage Kc=1.05, ET0=5.5 -> ~5.775 mm/day; 3 dry days exceed RAW=15 mm
    days = [{"et0_mm": 5.5, "kc": kc_on_day("rice", d), "rain_mm": 0.0, "irrigation_mm": 0.0}
            for d in range(5)]
    days[4]["irrigation_mm"] = 30.0
    res = run_season(days, taw_mm=taw, p=rice["p"])
    assert not res[1].needs_irrigation
    assert res[2].needs_irrigation           # Dr ~17.3 >= 15
    assert res[3].stress_ks < 1.0            # stressed on day 4 because Dr_prev > RAW
    assert res[4].deep_percolation_mm > 0    # 30 mm refill exceeds prior depletion


def test_kc_curve_endpoints():
    for crop, c in CROPS.items():
        assert kc_on_day(crop, 0) == c["kc_ini"]
        mid_day = c["days"]["initial"] + c["days"]["development"] + 1
        assert kc_on_day(crop, mid_day) == c["kc_mid"]
        assert kc_on_day(crop, 10_000) == c["kc_end"]


def test_kc_development_and_late_are_linear():
    c = CROPS["wheat"]
    half_dev = c["days"]["initial"] + c["days"]["development"] // 2
    assert kc_on_day("wheat", half_dev) == pytest.approx(
        (c["kc_ini"] + c["kc_mid"]) / 2, abs=0.02)
    half_late = c["days"]["initial"] + c["days"]["development"] + c["days"]["mid"] + c["days"]["late"] // 2
    assert kc_on_day("wheat", half_late) == pytest.approx(
        (c["kc_mid"] + c["kc_end"]) / 2, abs=0.02)


def test_crop_data_helpers():
    assert stage_kc("wheat", "initial") == CROPS["wheat"]["kc_ini"]
    with pytest.raises(ValueError):
        kc_on_day("wheat", -1)
    with pytest.raises(ValueError):
        stage_kc("wheat", "unknown")
    rows = stage_water_table({"wheat": 2.5, "rice": 5.5, "sugarcane": 5.0, "cotton": 7.0})
    assert len(rows) == 16
