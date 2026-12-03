"""Cost (PKR) of running a tubewell for one hour: diesel, electric, solar.

ALL DEFAULT NUMBERS IN `PumpSpec` AND `Prices` ARE PLACEHOLDERS.
Update prices and efficiencies from current local sources (diesel pump price,
WAPDA/DISCO agricultural tariff, solar quotes, and measured pump discharge).
"""
from dataclasses import dataclass


@dataclass
class PumpSpec:
    shaft_kw: float = 7.5                   # PLACEHOLDER ~10 hp tubewell shaft load
    flow_m3_per_h: float = 60.0             # PLACEHOLDER pump discharge for cost per m3
    diesel_l_per_kwh_shaft: float = 0.30    # PLACEHOLDER diesel specific fuel consumption (L/shaft kWh)
    electric_motor_efficiency: float = 0.85 # PLACEHOLDER electric motor efficiency (0, 1]
    solar_oversize_factor: float = 1.25     # PLACEHOLDER array kW / shaft kW sizing factor
    solar_life_years: float = 20.0          # PLACEHOLDER solar array + inverter service life
    solar_run_hours_per_year: float = 1200.0  # PLACEHOLDER annual operating hours


@dataclass
class Prices:
    diesel_pkr_per_l: float = 260.0            # PLACEHOLDER diesel fuel price (PKR/L)
    diesel_maint_pkr_per_h: float = 150.0      # PLACEHOLDER diesel oil/repairs (PKR/h)
    electricity_pkr_per_kwh: float = 40.0      # PLACEHOLDER agricultural grid tariff (PKR/kWh)
    electric_maint_pkr_per_h: float = 30.0     # PLACEHOLDER electric motor maintenance (PKR/h)
    solar_capex_pkr_per_kw: float = 150_000.0  # PLACEHOLDER installed solar array + inverter (PKR/kW)
    solar_om_pct_per_year: float = 1.5         # PLACEHOLDER annual solar O&M (% of capex)


def diesel_cost_per_hour(pump: PumpSpec, prices: Prices,
                         l_per_kwh_shaft: float | None = None,
                         maint_pkr_per_h: float | None = None) -> float:
    """Fuel + oil/repairs. Small diesel engines burn ~0.25-0.35 L per shaft kWh."""
    sfc = pump.diesel_l_per_kwh_shaft if l_per_kwh_shaft is None else l_per_kwh_shaft
    maint = prices.diesel_maint_pkr_per_h if maint_pkr_per_h is None else maint_pkr_per_h
    if pump.shaft_kw <= 0 or sfc <= 0 or prices.diesel_pkr_per_l < 0 or maint < 0:
        raise ValueError("shaft_kw and fuel rate must be > 0; prices cannot be negative")
    return pump.shaft_kw * sfc * prices.diesel_pkr_per_l + maint


def electric_cost_per_hour(pump: PumpSpec, prices: Prices,
                           motor_efficiency: float | None = None,
                           maint_pkr_per_h: float | None = None) -> float:
    """Grid electricity + motor maintenance."""
    eff = pump.electric_motor_efficiency if motor_efficiency is None else motor_efficiency
    maint = prices.electric_maint_pkr_per_h if maint_pkr_per_h is None else maint_pkr_per_h
    if not 0 < eff <= 1:
        raise ValueError("motor_efficiency must be in (0, 1]")
    if pump.shaft_kw <= 0 or prices.electricity_pkr_per_kwh < 0 or maint < 0:
        raise ValueError("shaft_kw must be > 0; prices cannot be negative")
    return (pump.shaft_kw / eff) * prices.electricity_pkr_per_kwh + maint


def solar_cost_per_hour(pump: PumpSpec, prices: Prices,
                        oversize: float | None = None,
                        life_years: float | None = None,
                        run_hours_per_year: float | None = None) -> float:
    """No fuel: capex spread over the pump hours it actually runs, plus O&M."""
    ov = pump.solar_oversize_factor if oversize is None else oversize
    life = pump.solar_life_years if life_years is None else life_years
    hrs = pump.solar_run_hours_per_year if run_hours_per_year is None else run_hours_per_year
    if pump.shaft_kw <= 0 or ov <= 0 or hrs <= 0 or life <= 0:
        raise ValueError("shaft_kw, oversize, run_hours_per_year and life_years must be positive")
    if prices.solar_capex_pkr_per_kw < 0 or prices.solar_om_pct_per_year < 0:
        raise ValueError("solar prices cannot be negative")
    array_kw = pump.shaft_kw * ov
    capex = array_kw * prices.solar_capex_pkr_per_kw
    per_year = capex / life + capex * prices.solar_om_pct_per_year / 100
    return per_year / hrs


def compare(pump: PumpSpec = PumpSpec(), prices: Prices = Prices()) -> dict:
    """Compare hourly and volumetric (PKR/m3) pumping costs across energy sources."""
    if pump.flow_m3_per_h <= 0:
        raise ValueError("flow_m3_per_h must be positive")
    out = {
        "diesel": diesel_cost_per_hour(pump, prices),
        "electric": electric_cost_per_hour(pump, prices),
        "solar": solar_cost_per_hour(pump, prices),
    }
    return {k: {"pkr_per_hour": round(v), "pkr_per_m3": round(v / pump.flow_m3_per_h, 2)}
            for k, v in out.items()}


if __name__ == "__main__":
    for k, v in compare().items():
        print(k, v)
