"""JSBSim Flight Dynamics Model bridge for FGMEMBERS/787-8.

Automatically activates when:
1. `jsbsim` Python package is installed (`pip install jsbsim`), AND
2. `aircraft/787-8/787-8.xml` (from https://github.com/FGMEMBERS/787-8) is placed in the project.

Otherwise runs cleanly in standalone ground/systems simulation mode so Phase 1 works immediately.
"""

from __future__ import annotations

from pathlib import Path

from systems.aircraft_state import Boeing787Systems


class JSBSimBridge:
    def __init__(self, aircraft_root: Path) -> None:
        self.aircraft_root = aircraft_root
        self.fdm = None
        self.enabled = False
        self.status_message = "Standalone mode (place FGMEMBERS/787-8 in aircraft/787-8 and install jsbsim)"
        self._try_init_jsbsim()

    def _try_init_jsbsim(self) -> None:
        xml_path = self.aircraft_root / "787-8" / "787-8.xml"
        if not xml_path.exists():
            self.status_message = f"Aguardando XML do 787-8 em {xml_path}"
            return

        try:
            import jsbsim  # type: ignore
        except ImportError:
            self.status_message = "Pacote Python 'jsbsim' nao instalado (usando simulacao standalone)"
            return

        try:
            fdm = jsbsim.FGFDMExec(str(self.aircraft_root))
            fdm.set_aircraft_path(str(self.aircraft_root))
            fdm.set_engine_path(str(self.aircraft_root / "787-8" / "Engines"))
            fdm.set_systems_path(str(self.aircraft_root / "787-8" / "Systems"))
            if not fdm.load_model("787-8"):
                self.status_message = "Falha ao carregar 787-8.xml no JSBSim (fallback standalone)"
                return

            # Initial position on ground (SBGR - Guarulhos, RWY 09R)
            fdm["ic/lat-gc-deg"] = -23.4356
            fdm["ic/long-gc-deg"] = -46.4731
            fdm["ic/h-sl-ft"] = 2460.0
            fdm["ic/psi-true-deg"] = 90.0
            fdm["ic/vc-kts"] = 0.0
            fdm.run_ic()

            self.fdm = fdm
            self.enabled = True
            self.status_message = "JSBSim ativo com 787-8.xml"
        except Exception as exc:  # pragma: no cover - defensive fallback
            self.fdm = None
            self.enabled = False
            self.status_message = f"JSBSim fallback standalone: {exc}"

    def step(self, state: Boeing787Systems, dt: float) -> None:
        state.fdm_mode = "jsbsim" if self.enabled else "standalone"
        state.step(dt)

        if self.enabled and self.fdm is not None:
            # Push cockpit controls to JSBSim
            self.fdm["fcs/throttle-cmd-norm[0]"] = state.engines[0].throttle if state.engines[0].running else 0.0
            self.fdm["fcs/throttle-cmd-norm[1]"] = state.engines[1].throttle if state.engines[1].running else 0.0
            self.fdm["fcs/flap-cmd-norm"] = state.controls.flap_target_norm
            brake = 1.0 if (state.controls.parking_brake or state.controls.wheel_chocks) else 0.0
            self.fdm["fcs/left-brake-cmd-norm"] = brake
            self.fdm["fcs/right-brake-cmd-norm"] = brake

            self.fdm.run()

            # Read flight telemetry back from JSBSim
            state.controls.altitude_ft = float(self.fdm["position/h-sl-ft"])
            state.controls.ias_kt = float(self.fdm["velocities/vc-kts"])
            state.controls.ground_speed_kt = float(self.fdm["velocities/vg-fps"]) * 0.592484
            state.controls.pitch_deg = float(self.fdm["attitude/theta-deg"])
            state.controls.roll_deg = float(self.fdm["attitude/phi-deg"])
            state.controls.heading_deg = float(self.fdm["attitude/psi-deg"]) % 360.0
            state.controls.vs_fpm = float(self.fdm["velocities/h-dot-fps"]) * 60.0
        else:
            # Simple ground roll preview when brakes & chocks are released with engines running
            avg_n1 = (state.engines[0].n1 + state.engines[1].n1) / 2.0
            if not state.controls.parking_brake and not state.controls.wheel_chocks and avg_n1 > 20.0:
                target_gs = max(0.0, (avg_n1 - 20.0) * 1.9)
                state.controls.ground_speed_kt += (target_gs - state.controls.ground_speed_kt) * min(1.0, dt * 0.35)
                state.controls.ias_kt = state.controls.ground_speed_kt
            else:
                state.controls.ground_speed_kt = max(0.0, state.controls.ground_speed_kt - 18.0 * dt)
                state.controls.ias_kt = state.controls.ground_speed_kt
