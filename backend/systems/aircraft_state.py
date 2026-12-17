"""Boeing 787-8 Dreamliner subsystems state machine (Phase 1: Cold & Dark + Ground Ops).

Matches key aircraft definitions from FGMEMBERS/787-8 (787-8-set.xml):
- Engines: 2x Rolls-Royce Trent 1000
- Fuel tanks: Left Wing, Center, Right Wing
- Flaps detents: UP (0.000), 1 (0.033), 5 (0.220), 15 (0.500), 20 (0.666), 25 (0.833), 30 (1.000)
"""

from __future__ import annotations

from dataclasses import asdict, dataclass, field
from typing import Any

FLAP_DETENTS: list[tuple[str, float]] = [
    ("UP", 0.000),
    ("1", 0.033),
    ("5", 0.220),
    ("15", 0.500),
    ("20", 0.666),
    ("25", 0.833),
    ("30", 1.000),
]


def _clamp(value: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, value))


def _approach(current: float, target: float, rate: float, dt: float) -> float:
    diff = target - current
    step = rate * dt
    if abs(diff) <= step:
        return target
    return current + (step if diff > 0 else -step)


@dataclass
class EngineState:
    start_selector: str = "NORM"  # NORM | START
    fuel_control_run: bool = False  # False = CUTOFF, True = RUN
    starter_active: bool = False
    running: bool = False
    n1: float = 0.0  # %
    n2: float = 0.0  # %
    egt: float = 22.0  # deg C
    fuel_flow_pph: float = 0.0  # lb/hr
    oil_psi: float = 0.0
    throttle: float = 0.0  # 0.0 .. 1.0
    reverser: bool = False


@dataclass
class ElectricalState:
    battery_on: bool = False
    ext_pwr_available: bool = True
    ext_pwr_on: bool = False
    apu_gen_on: bool = False
    l_gen_on: bool = True
    r_gen_on: bool = True
    dc_bus_volts: float = 0.0
    ac_bus_volts: float = 0.0
    ac_source: str = "OFF"  # OFF | EXT | APU | ENG


@dataclass
class ApuState:
    selector: str = "OFF"  # OFF | ON | START
    rpm: float = 0.0  # %
    egt: float = 22.0  # deg C
    running: bool = False


@dataclass
class FuelState:
    left_pump_on: bool = False
    center_pump_on: bool = False
    right_pump_on: bool = False
    crossfeed_on: bool = False
    left_tank_lbs: float = 24500.0
    center_tank_lbs: float = 18000.0
    right_tank_lbs: float = 24500.0

    @property
    def total_lbs(self) -> float:
        return self.left_tank_lbs + self.center_tank_lbs + self.right_tank_lbs


@dataclass
class HydraulicsState:
    left_elec_pump: bool = False
    center_elec_pump: bool = False
    right_elec_pump: bool = False
    left_psi: float = 0.0
    center_psi: float = 0.0
    right_psi: float = 0.0


@dataclass
class FlightControlsState:
    flap_detent_index: int = 0
    flap_norm: float = 0.0
    flap_target_norm: float = 0.0
    parking_brake: bool = True
    wheel_chocks: bool = True
    gear_down: bool = True
    speedbrake: float = 0.0
    pitch_deg: float = 0.0
    roll_deg: float = 0.0
    heading_deg: float = 90.0
    altitude_ft: float = 2460.0  # SBGR reference elevation
    ias_kt: float = 0.0
    ground_speed_kt: float = 0.0
    vs_fpm: float = 0.0


@dataclass
class LightingState:
    beacon: bool = False
    nav: bool = False
    strobe: bool = False
    landing: bool = False
    taxi: bool = False
    seatbelts: bool = False


@dataclass
class Boeing787Systems:
    electrical: ElectricalState = field(default_factory=ElectricalState)
    apu: ApuState = field(default_factory=ApuState)
    fuel: FuelState = field(default_factory=FuelState)
    hydraulics: HydraulicsState = field(default_factory=HydraulicsState)
    engines: list[EngineState] = field(default_factory=lambda: [EngineState(), EngineState()])
    controls: FlightControlsState = field(default_factory=FlightControlsState)
    lights: LightingState = field(default_factory=LightingState)
    fdm_mode: str = "standalone"  # jsbsim | standalone
    sim_time: float = 0.0

    def reset_cold_and_dark(self) -> None:
        self.electrical = ElectricalState()
        self.apu = ApuState()
        self.fuel = FuelState()
        self.hydraulics = HydraulicsState()
        self.engines = [EngineState(), EngineState()]
        self.controls = FlightControlsState()
        self.lights = LightingState()

    def apply_ready_for_taxi(self) -> None:
        self.electrical.battery_on = True
        self.electrical.ext_pwr_on = False
        self.electrical.apu_gen_on = True
        self.apu.selector = "ON"
        self.apu.rpm = 100.0
        self.apu.egt = 410.0
        self.apu.running = True
        self.fuel.left_pump_on = True
        self.fuel.right_pump_on = True
        self.hydraulics.left_elec_pump = True
        self.hydraulics.center_elec_pump = True
        self.hydraulics.right_elec_pump = True
        self.lights.nav = True
        self.lights.beacon = True
        self.lights.seatbelts = True
        self.controls.wheel_chocks = False
        for eng in self.engines:
            eng.fuel_control_run = True
            eng.start_selector = "NORM"
            eng.running = True
            eng.n1 = 21.5
            eng.n2 = 62.0
            eng.egt = 435.0
            eng.oil_psi = 48.0
            eng.fuel_flow_pph = 1150.0

    def handle_command(self, cmd: str, payload: dict[str, Any] | None = None) -> None:
        payload = payload or {}
        if cmd == "toggle_battery":
            self.electrical.battery_on = not self.electrical.battery_on
        elif cmd == "toggle_ext_pwr":
            if self.electrical.ext_pwr_available:
                self.electrical.ext_pwr_on = not self.electrical.ext_pwr_on
        elif cmd == "set_apu":
            mode = str(payload.get("mode", "OFF")).upper()
            if mode in {"OFF", "ON", "START"}:
                self.apu.selector = mode
                if mode == "START" and self.electrical.battery_on:
                    self.electrical.apu_gen_on = True
        elif cmd == "toggle_fuel_pump":
            tank = str(payload.get("tank", "left"))
            if tank == "left":
                self.fuel.left_pump_on = not self.fuel.left_pump_on
            elif tank == "center":
                self.fuel.center_pump_on = not self.fuel.center_pump_on
            elif tank == "right":
                self.fuel.right_pump_on = not self.fuel.right_pump_on
        elif cmd == "toggle_hyd_pump":
            sys_name = str(payload.get("system", "left"))
            if sys_name == "left":
                self.hydraulics.left_elec_pump = not self.hydraulics.left_elec_pump
            elif sys_name == "center":
                self.hydraulics.center_elec_pump = not self.hydraulics.center_elec_pump
            elif sys_name == "right":
                self.hydraulics.right_elec_pump = not self.hydraulics.right_elec_pump
        elif cmd == "set_engine_start":
            idx = int(payload.get("engine", 0))
            if idx in (0, 1):
                mode = str(payload.get("mode", "START")).upper()
                self.engines[idx].start_selector = "START" if mode == "START" else "NORM"
        elif cmd == "toggle_fuel_control":
            idx = int(payload.get("engine", 0))
            if idx in (0, 1):
                self.engines[idx].fuel_control_run = not self.engines[idx].fuel_control_run
        elif cmd == "set_throttle":
            val = _clamp(float(payload.get("value", 0.0)), 0.0, 1.0)
            idx = payload.get("engine")
            if idx in (0, 1):
                self.engines[int(idx)].throttle = val
            else:
                for eng in self.engines:
                    eng.throttle = val
        elif cmd == "set_flaps":
            detent = int(_clamp(int(payload.get("detent", 0)), 0, len(FLAP_DETENTS) - 1))
            self.controls.flap_detent_index = detent
            self.controls.flap_target_norm = FLAP_DETENTS[detent][1]
        elif cmd == "toggle_parking_brake":
            self.controls.parking_brake = not self.controls.parking_brake
        elif cmd == "toggle_chocks":
            self.controls.wheel_chocks = not self.controls.wheel_chocks
        elif cmd == "toggle_light":
            name = str(payload.get("light", ""))
            if hasattr(self.lights, name):
                setattr(self.lights, name, not getattr(self.lights, name))
        elif cmd == "reset_cold_and_dark":
            self.reset_cold_and_dark()
        elif cmd == "quick_start":
            self.apply_ready_for_taxi()

    def _has_fuel_pressure(self, engine_idx: int) -> bool:
        if self.fuel.center_pump_on and self.fuel.center_tank_lbs > 10.0:
            return True
        if engine_idx == 0:
            return (self.fuel.left_pump_on and self.fuel.left_tank_lbs > 10.0) or (
                self.fuel.crossfeed_on and self.fuel.right_pump_on and self.fuel.right_tank_lbs > 10.0
            )
        return (self.fuel.right_pump_on and self.fuel.right_tank_lbs > 10.0) or (
            self.fuel.crossfeed_on and self.fuel.left_pump_on and self.fuel.left_tank_lbs > 10.0
        )

    def step(self, dt: float) -> None:
        self.sim_time += dt

        # 1. Electrical DC bus
        self.electrical.dc_bus_volts = 28.0 if self.electrical.battery_on else 0.0

        # 2. APU state (787 uses electric start from battery/external power)
        apu_has_power = self.electrical.battery_on or self.electrical.ext_pwr_on
        apu_has_fuel = self.fuel.left_tank_lbs > 50.0
        if self.apu.selector in ("ON", "START") and apu_has_power and apu_has_fuel:
            if self.apu.selector == "START" or self.apu.rpm > 15.0:
                self.apu.rpm = _approach(self.apu.rpm, 100.0, 22.0, dt)
                target_egt = 420.0 + (180.0 if 20.0 < self.apu.rpm < 85.0 else 0.0)
                self.apu.egt = _approach(self.apu.egt, target_egt, 110.0, dt)
                if self.apu.rpm >= 95.0:
                    self.apu.running = True
                    self.apu.selector = "ON"
        else:
            self.apu.running = False
            self.apu.rpm = _approach(self.apu.rpm, 0.0, 28.0, dt)
            self.apu.egt = _approach(self.apu.egt, 22.0, 65.0, dt)

        # 3. Electrical AC bus (787 uses 235V variable-frequency AC buses)
        engines_generating = any(e.running for e in self.engines) and (
            self.electrical.l_gen_on or self.electrical.r_gen_on
        )
        if engines_generating:
            self.electrical.ac_source = "ENG"
            self.electrical.ac_bus_volts = 235.0
        elif self.apu.running:
            self.electrical.ac_source = "APU"
            self.electrical.ac_bus_volts = 235.0
        elif self.electrical.ext_pwr_on and self.electrical.ext_pwr_available:
            self.electrical.ac_source = "EXT"
            self.electrical.ac_bus_volts = 235.0
        else:
            self.electrical.ac_source = "OFF"
            self.electrical.ac_bus_volts = 0.0

        has_ac = self.electrical.ac_bus_volts >= 200.0

        # 4. Trent 1000 electric engine start & spool dynamics
        for idx, eng in enumerate(self.engines):
            fuel_ok = self._has_fuel_pressure(idx)
            can_crank = has_ac and eng.start_selector == "START" and not eng.running

            if can_crank:
                eng.starter_active = True
                eng.n2 = _approach(eng.n2, 26.0, 7.5, dt)
                eng.n1 = _approach(eng.n1, 6.5, 2.5, dt)
                if eng.n2 >= 20.0 and eng.fuel_control_run and fuel_ok:
                    eng.running = True
                    eng.start_selector = "NORM"
                    eng.starter_active = False
            elif eng.running:
                if not eng.fuel_control_run or not fuel_ok:
                    eng.running = False
                else:
                    target_n1 = 21.5 + eng.throttle * 76.5  # Idle 21.5% -> TOGA 98%
                    target_n2 = 62.0 + eng.throttle * 38.0  # Idle 62% -> 100%
                    target_egt = 430.0 + eng.throttle * 440.0
                    target_ff = 1120.0 + (eng.throttle ** 1.6) * 11800.0
                    eng.n1 = _approach(eng.n1, target_n1, 16.0, dt)
                    eng.n2 = _approach(eng.n2, target_n2, 18.0, dt)
                    eng.egt = _approach(eng.egt, target_egt, 95.0, dt)
                    eng.fuel_flow_pph = _approach(eng.fuel_flow_pph, target_ff, 3500.0, dt)
                    eng.oil_psi = _approach(eng.oil_psi, 46.0 + eng.throttle * 26.0, 18.0, dt)

                    # Burn fuel from active tank
                    burn_lbs = (eng.fuel_flow_pph / 3600.0) * dt
                    if self.fuel.center_pump_on and self.fuel.center_tank_lbs > 0:
                        self.fuel.center_tank_lbs = max(0.0, self.fuel.center_tank_lbs - burn_lbs)
                    elif idx == 0:
                        self.fuel.left_tank_lbs = max(0.0, self.fuel.left_tank_lbs - burn_lbs)
                    else:
                        self.fuel.right_tank_lbs = max(0.0, self.fuel.right_tank_lbs - burn_lbs)
            else:
                eng.starter_active = False
                eng.n1 = _approach(eng.n1, 0.0, 10.0, dt)
                eng.n2 = _approach(eng.n2, 0.0, 14.0, dt)
                eng.egt = _approach(eng.egt, 22.0, 45.0, dt)
                eng.fuel_flow_pph = _approach(eng.fuel_flow_pph, 0.0, 4000.0, dt)
                eng.oil_psi = _approach(eng.oil_psi, 0.0, 20.0, dt)

        # 5. Hydraulics (787 runs at 5000 PSI!)
        l_target = 5000.0 if (self.engines[0].running or (has_ac and self.hydraulics.left_elec_pump)) else 0.0
        c_target = 5000.0 if (has_ac and self.hydraulics.center_elec_pump) else 0.0
        r_target = 5000.0 if (self.engines[1].running or (has_ac and self.hydraulics.right_elec_pump)) else 0.0
        self.hydraulics.left_psi = _approach(self.hydraulics.left_psi, l_target, 1800.0, dt)
        self.hydraulics.center_psi = _approach(self.hydraulics.center_psi, c_target, 1800.0, dt)
        self.hydraulics.right_psi = _approach(self.hydraulics.right_psi, r_target, 1800.0, dt)

        # 6. Flaps actuation (requires hydraulic/electric power)
        if self.hydraulics.center_psi > 2000.0 or has_ac:
            self.controls.flap_norm = _approach(self.controls.flap_norm, self.controls.flap_target_norm, 0.14, dt)

    def get_cas_messages(self) -> list[dict[str, str]]:
        if not self.electrical.battery_on and self.electrical.ac_bus_volts < 200.0:
            return []
        messages: list[dict[str, str]] = []
        if self.controls.parking_brake:
            messages.append({"level": "MEMO", "text": "PARKING BRAKE SET"})
        if self.controls.wheel_chocks:
            messages.append({"level": "ADVISORY", "text": "WHEEL CHOCKS IN PLACE"})
        if self.apu.running:
            messages.append({"level": "MEMO", "text": "APU RUNNING"})
        if not self.engines[0].running:
            messages.append({"level": "CAUTION", "text": "ENG SHUTDOWN L"})
        if not self.engines[1].running:
            messages.append({"level": "CAUTION", "text": "ENG SHUTDOWN R"})
        if self.hydraulics.left_psi < 2500.0 or self.hydraulics.right_psi < 2500.0:
            messages.append({"level": "CAUTION", "text": "HYD PRESS SYS L/R"})
        if not self.fuel.left_pump_on or not self.fuel.right_pump_on:
            messages.append({"level": "ADVISORY", "text": "FUEL PUMP L/R OFF"})
        if self.lights.seatbelts:
            messages.append({"level": "MEMO", "text": "SEATBELTS ON"})
        return messages

    def to_dict(self) -> dict[str, Any]:
        flap_label = FLAP_DETENTS[self.controls.flap_detent_index][0]
        return {
            "aircraft": "Boeing 787-8 Dreamliner",
            "fdm_mode": self.fdm_mode,
            "sim_time": round(self.sim_time, 2),
            "powered_displays": self.electrical.battery_on or self.electrical.ac_bus_volts >= 200.0,
            "electrical": asdict(self.electrical),
            "apu": asdict(self.apu),
            "fuel": {**asdict(self.fuel), "total_lbs": round(self.fuel.total_lbs, 1)},
            "hydraulics": asdict(self.hydraulics),
            "engines": [asdict(e) for e in self.engines],
            "controls": {**asdict(self.controls), "flap_label": flap_label},
            "lights": asdict(self.lights),
            "cas": self.get_cas_messages(),
        }
