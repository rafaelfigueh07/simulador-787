/**
 * Exact 3D mesh mapping, camera presets, clickable cockpit switches, and
 * real-time animations for `boeing-787-fg-limpo.glb` (1,701 meshes, Y-up Three.js,
 * wheels at Y=0.00, nose toward -Z).
 */

export const CAMERA_PRESETS = {
  exterior: {
    label: "Externo",
    pos: [32, 13, -34],
    target: [0, 5.2, -2],
  },
  pilot: {
    label: "Piloto",
    pos: [-0.58, 6.32, -22.55],
    target: [-0.55, 6.02, -23.65],
  },
  overhead: {
    label: "Overhead",
    pos: [0.0, 6.26, -22.62],
    target: [0.0, 6.80, -22.95],
  },
  pedestal: {
    label: "Pedestal",
    pos: [0.0, 6.18, -22.42],
    target: [0.0, 5.66, -22.95],
  },
  mcp: {
    label: "MCP",
    pos: [0.0, 6.26, -22.82],
    target: [0.0, 6.18, -23.46],
  },
  engines: {
    label: "Motores",
    pos: [-16.5, 4.2, -16.5],
    target: [-9.41, 3.03, -6.8],
  },
};

/**
 * Maps exact mesh names from `relatorio-limpo-787.txt` to backend simulator commands.
 */
export const CLICKABLE_MESHES = {
  // Electrical & APU (Overhead)
  Battery: { label: "BATTERY", cmd: "toggle_battery" },
  "Battery.001": { label: "BATTERY", cmd: "toggle_battery" },
  FWD_EXT_PWR_L: { label: "FWD EXT PWR L", cmd: "toggle_ext_pwr" },
  "FWD_EXT_PWR_L.001": { label: "FWD EXT PWR L", cmd: "toggle_ext_pwr" },
  FWD_EXT_PWR_R: { label: "FWD EXT PWR R", cmd: "toggle_ext_pwr" },
  "FWD_EXT_PWR_R.001": { label: "FWD EXT PWR R", cmd: "toggle_ext_pwr" },
  AFT_EXT_PWR: { label: "AFT EXT PWR", cmd: "toggle_ext_pwr" },
  "AFT_EXT_PWR.001": { label: "AFT EXT PWR", cmd: "toggle_ext_pwr" },
  "APU.knob": { label: "APU SELECTOR (OFF/START)", cmd: "cycle_apu" },

  // Fuel Pumps (Overhead)
  L_Pumps_FWD: { label: "FUEL PUMP L FWD", cmd: "toggle_fuel_pump", payload: { tank: "left" } },
  "L_Pumps_FWD.001": { label: "FUEL PUMP L FWD", cmd: "toggle_fuel_pump", payload: { tank: "left" } },
  L_Pumps_AFT: { label: "FUEL PUMP L AFT", cmd: "toggle_fuel_pump", payload: { tank: "left" } },
  "L_Pumps_AFT.001": { label: "FUEL PUMP L AFT", cmd: "toggle_fuel_pump", payload: { tank: "left" } },
  Center_Pumps_L: { label: "FUEL PUMP CENTER L", cmd: "toggle_fuel_pump", payload: { tank: "center" } },
  "Center_Pumps_L.001": { label: "FUEL PUMP CENTER L", cmd: "toggle_fuel_pump", payload: { tank: "center" } },
  Center_Pumps_R: { label: "FUEL PUMP CENTER R", cmd: "toggle_fuel_pump", payload: { tank: "center" } },
  "Center_Pumps_R.001": { label: "FUEL PUMP CENTER R", cmd: "toggle_fuel_pump", payload: { tank: "center" } },
  R_Pumps_FWD: { label: "FUEL PUMP R FWD", cmd: "toggle_fuel_pump", payload: { tank: "right" } },
  "R_Pumps_FWD.001": { label: "FUEL PUMP R FWD", cmd: "toggle_fuel_pump", payload: { tank: "right" } },
  R_Pumps_AFT: { label: "FUEL PUMP R AFT", cmd: "toggle_fuel_pump", payload: { tank: "right" } },
  "R_Pumps_AFT.001": { label: "FUEL PUMP R AFT", cmd: "toggle_fuel_pump", payload: { tank: "right" } },

  // Hydraulics (Overhead, 5000 PSI)
  "l.elec.knob": { label: "HYD L ELEC PUMP", cmd: "toggle_hyd_pump", payload: { system: "left" } },
  "hyd.c1.knob": { label: "HYD C1 ELEC PUMP", cmd: "toggle_hyd_pump", payload: { system: "center" } },
  "hyd.c2.knob": { label: "HYD C2 ELEC PUMP", cmd: "toggle_hyd_pump", payload: { system: "center" } },
  "r.elec.knob": { label: "HYD R ELEC PUMP", cmd: "toggle_hyd_pump", payload: { system: "right" } },

  // Engine Start & Fuel Control
  "starter.1": { label: "ENG 1 START SELECTOR", cmd: "toggle_engine_start", payload: { engine: 0 } },
  "starter.2": { label: "ENG 2 START SELECTOR", cmd: "toggle_engine_start", payload: { engine: 1 } },
  Lcutoff: { label: "ENG 1 FUEL CONTROL (RUN/CUTOFF)", cmd: "toggle_fuel_control", payload: { engine: 0 } },
  Rcutoff: { label: "ENG 2 FUEL CONTROL (RUN/CUTOFF)", cmd: "toggle_fuel_control", payload: { engine: 1 } },

  // Exterior Lights & Cabin Signs (Overhead)
  Beacon: { label: "BEACON LIGHT", cmd: "toggle_light", payload: { light: "beacon" } },
  "Beacon.001": { label: "BEACON LIGHT", cmd: "toggle_light", payload: { light: "beacon" } },
  NAV: { label: "NAV LIGHTS", cmd: "toggle_light", payload: { light: "nav" } },
  "NAV.001": { label: "NAV LIGHTS", cmd: "toggle_light", payload: { light: "nav" } },
  strobe: { label: "STROBE LIGHTS", cmd: "toggle_light", payload: { light: "strobe" } },
  taxi: { label: "TAXI LIGHT", cmd: "toggle_light", payload: { light: "taxi" } },
  land1: { label: "LANDING LIGHT L", cmd: "toggle_light", payload: { light: "landing" } },
  land2: { label: "LANDING LIGHT R", cmd: "toggle_light", payload: { light: "landing" } },
  landn: { label: "LANDING LIGHT NOSE", cmd: "toggle_light", payload: { light: "landing" } },
  SeatbeltSwtch: { label: "SEATBELT SIGNS", cmd: "toggle_light", payload: { light: "seatbelts" } },

  // Pedestal Levers
  "flaps.lever": { label: "FLAPS LEVER (próximo detent)", cmd: "cycle_flaps" },
};

/**
 * Animated mesh groups driven by live telemetry from the Python backend.
 */
export const ANIMATION_GROUPS = {
  eng1Fans: ["eng1fan", "eng1fan1", "eng1fanb", "lhfan"],
  eng2Fans: ["eng2fan", "eng2fan1", "eng2fanb", "rhfan"],
  flaps: [
    "lhibflap",
    "lhibflapa",
    "lhobflapa",
    "lhobflapb",
    "rhibflap",
    "rhibflapa",
    "rhobflapa",
    "rhobflapb",
  ],
  throttles: { left: "throttle.l", right: "throttle.r" },
  cutoffs: { left: "Lcutoff", right: "Rcutoff" },
  starters: { left: "starter.1", right: "starter.2", apu: "APU.knob" },
  flapLever: "flaps.lever",
  beacons: ["lbeacon", "ubeacon"],
  navLights: ["lhnavlite", "rhnavlite"],
  landingLights: ["llandlt", "llandlt.001", "rlandlt", "rlandlt.001"],
};

/**
 * Wraps a mesh in a centered pivot group so local rotations happen around the
 * mesh's actual bounding-box center rather than the aircraft origin (0,0,0).
 */
export function createPivotForMesh(THREE, mesh) {
  if (!mesh || !mesh.parent) return null;
  if (mesh.userData.__pivot) return mesh.userData.__pivot;

  mesh.updateWorldMatrix(true, false);
  const box = new THREE.Box3().setFromObject(mesh);
  const worldCenter = box.getCenter(new THREE.Vector3());
  const parent = mesh.parent;
  const localCenter = parent.worldToLocal(worldCenter.clone());

  const pivot = new THREE.Group();
  pivot.name = `${mesh.name}__pivot`;
  pivot.position.copy(localCenter);
  parent.add(pivot);

  pivot.attach(mesh);
  mesh.userData.__pivot = pivot;
  return pivot;
}

/**
 * Indexes all named meshes of a loaded GLB scene and prepares animation pivots.
 */
export function bind787Rig(THREE, root) {
  const byName = new Map();
  let clickableCount = 0;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.name) return;
    byName.set(obj.name, obj);
    if (CLICKABLE_MESHES[obj.name]) {
      obj.userData.b787Action = CLICKABLE_MESHES[obj.name];
      clickableCount++;
    }
  });

  const makePivot = (name) => {
    const m = byName.get(name);
    return m ? createPivotForMesh(THREE, m) : null;
  };

  const rig = {
    byName,
    clickableCount,
    eng1FanPivots: ANIMATION_GROUPS.eng1Fans.map(makePivot).filter(Boolean),
    eng2FanPivots: ANIMATION_GROUPS.eng2Fans.map(makePivot).filter(Boolean),
    flapPivots: ANIMATION_GROUPS.flaps.map(makePivot).filter(Boolean),
    throttleLPivot: makePivot(ANIMATION_GROUPS.throttles.left),
    throttleRPivot: makePivot(ANIMATION_GROUPS.throttles.right),
    cutoffLPivot: makePivot(ANIMATION_GROUPS.cutoffs.left),
    cutoffRPivot: makePivot(ANIMATION_GROUPS.cutoffs.right),
    starterLPivot: makePivot(ANIMATION_GROUPS.starters.left),
    starterRPivot: makePivot(ANIMATION_GROUPS.starters.right),
    apuKnobPivot: makePivot(ANIMATION_GROUPS.starters.apu),
    flapLeverPivot: makePivot(ANIMATION_GROUPS.flapLever),
    beacons: ANIMATION_GROUPS.beacons.map((n) => byName.get(n)).filter(Boolean),
    navLights: ANIMATION_GROUPS.navLights.map((n) => byName.get(n)).filter(Boolean),
    landingLights: ANIMATION_GROUPS.landingLights.map((n) => byName.get(n)).filter(Boolean),
  };

  return rig;
}

/**
 * Updates 3D animations every frame using live telemetry state.
 */
export function update787Rig(rig, state, dt, elapsedSec) {
  if (!rig || !state) return;

  // 1. Trent 1000 fan rotation around local Z axis proportional to N1%
  const n1L = state.engines?.[0]?.n1 || 0;
  const n1R = state.engines?.[1]?.n1 || 0;
  const spinL = (n1L / 100) * 28.0 * dt;
  const spinR = (n1R / 100) * 28.0 * dt;
  for (const p of rig.eng1FanPivots) p.rotation.z += spinL;
  for (const p of rig.eng2FanPivots) p.rotation.z += spinR;

  // 2. Wing flaps deflection (0 .. ~35 deg pitch downward)
  const flapNorm = state.controls?.flap_norm || 0;
  const flapRad = flapNorm * 0.62;
  for (const p of rig.flapPivots) p.rotation.x = flapRad;

  // 3. Cockpit levers & rotary knobs
  const thrL = state.engines?.[0]?.throttle || 0;
  const thrR = state.engines?.[1]?.throttle || 0;
  if (rig.throttleLPivot) rig.throttleLPivot.rotation.x = -thrL * 0.72;
  if (rig.throttleRPivot) rig.throttleRPivot.rotation.x = -thrR * 0.72;

  if (rig.cutoffLPivot) rig.cutoffLPivot.rotation.x = state.engines?.[0]?.fuel_control_run ? -0.45 : 0.0;
  if (rig.cutoffRPivot) rig.cutoffRPivot.rotation.x = state.engines?.[1]?.fuel_control_run ? -0.45 : 0.0;

  if (rig.starterLPivot) rig.starterLPivot.rotation.y = state.engines?.[0]?.start_selector === "START" ? -0.75 : 0.0;
  if (rig.starterRPivot) rig.starterRPivot.rotation.y = state.engines?.[1]?.start_selector === "START" ? -0.75 : 0.0;

  if (rig.apuKnobPivot) {
    const sel = state.apu?.selector || "OFF";
    rig.apuKnobPivot.rotation.y = sel === "START" ? 0.9 : sel === "ON" ? 0.45 : 0.0;
  }

  if (rig.flapLeverPivot) rig.flapLeverPivot.rotation.x = flapNorm * 0.65;

  // 4. Exterior lights emissive feedback
  const beaconPulse = state.lights?.beacon && Math.sin(elapsedSec * 7.5) > 0.45;
  for (const m of rig.beacons) {
    if (m.material && "emissive" in m.material) {
      m.material.emissive.setHex(beaconPulse ? 0xff1e1e : 0x000000);
      m.material.emissiveIntensity = beaconPulse ? 3.0 : 0.0;
    }
  }
  const navOn = Boolean(state.lights?.nav);
  for (const m of rig.navLights) {
    if (m.material && "emissive" in m.material) {
      const isLeft = m.name.startsWith("lh");
      m.material.emissive.setHex(navOn ? (isLeft ? 0xff2222 : 0x22ff44) : 0x000000);
      m.material.emissiveIntensity = navOn ? 2.5 : 0.0;
    }
  }
  const landOn = Boolean(state.lights?.landing);
  for (const m of rig.landingLights) {
    if (m.material && "emissive" in m.material) {
      m.material.emissive.setHex(landOn ? 0xfff8dc : 0x000000);
      m.material.emissiveIntensity = landOn ? 2.8 : 0.0;
    }
  }
}
