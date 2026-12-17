/**
 * Exact 3D node mapping, camera presets, clickable cockpit controls, and
 * real-time animations verified directly against `boeing-787-fg-limpo.glb`
 * (glTF 2.0 + Draco, 249 nodes, 111 meshes, B787_FG_Root Y-up Three.js).
 */

export const CAMERA_PRESETS = {
  exterior: {
    label: "Externo",
    pos: [34, 13, -34],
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
 * Clickable 3D nodes present in `boeing-787-fg-limpo.glb` (plus legacy unmerged names).
 */
export const CLICKABLE_MESHES = {
  // Pedestal & Flight Deck moving controls (verified nodes in boeing-787-fg-limpo.glb)
  Lcutoff: { label: "ENG 1 FUEL CONTROL (RUN/CUTOFF)", cmd: "toggle_fuel_control", payload: { engine: 0 } },
  Rcutoff: { label: "ENG 2 FUEL CONTROL (RUN/CUTOFF)", cmd: "toggle_fuel_control", payload: { engine: 1 } },
  "flaps.lever": { label: "FLAPS LEVER (próximo detent)", cmd: "cycle_flaps" },
  gearlever: { label: "LANDING GEAR LEVER", cmd: "toggle_parking_brake" },
  autobrake: { label: "AUTOBRAKE / PARK BRAKE", cmd: "toggle_parking_brake" },
  "throttle.l": { label: "THROTTLE L (avançar/reduzir)", cmd: "nudge_throttle", payload: { engine: 0 } },
  "throttle.r": { label: "THROTTLE R (avançar/reduzir)", cmd: "nudge_throttle", payload: { engine: 1 } },
  "spdbrk.lever": { label: "SPEEDBRAKE LEVER", cmd: "toggle_chocks" },

  // Overhead panel (merged node in optimized GLB — clicking jumps to Overhead or toggles power)
  Battery: { label: "BATTERY", cmd: "toggle_battery" },
  "Battery.001": { label: "BATTERY", cmd: "toggle_battery" },
  FWD_EXT_PWR_L: { label: "FWD EXT PWR L", cmd: "toggle_ext_pwr" },
  FWD_EXT_PWR_R: { label: "FWD EXT PWR R", cmd: "toggle_ext_pwr" },
  AFT_EXT_PWR: { label: "AFT EXT PWR", cmd: "toggle_ext_pwr" },
  "APU.knob": { label: "APU SELECTOR (OFF/START)", cmd: "cycle_apu" },
  "starter.1": { label: "ENG 1 START SELECTOR", cmd: "toggle_engine_start", payload: { engine: 0 } },
  "starter.2": { label: "ENG 2 START SELECTOR", cmd: "toggle_engine_start", payload: { engine: 1 } },
  Beacon: { label: "BEACON LIGHT", cmd: "toggle_light", payload: { light: "beacon" } },
  NAV: { label: "NAV LIGHTS", cmd: "toggle_light", payload: { light: "nav" } },
  SeatbeltSwtch: { label: "SEATBELT SIGNS", cmd: "toggle_light", payload: { light: "seatbelts" } },
};

/**
 * Animated node groups verified directly inside `boeing-787-fg-limpo.glb`.
 */
export const ANIMATION_GROUPS = {
  eng1Fans: ["eng1fan", "eng1fan1", "eng1fanb", "lhfan", "lhfans"],
  eng2Fans: ["eng2fan", "eng2fan1", "eng2fanb", "rhfan", "rhfans"],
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
  flapLever: "flaps.lever",
  windowsBright: "windows-bright",
  windowsDim: "windows-dim",
};

/**
 * Wraps an Object3D in a centered pivot group AND precomputes the local unit vectors
 * corresponding to the aircraft's world longitudinal (Z) and lateral (X) axes, so
 * rotations stay accurate even under B787_FG_Root's -90 deg Y parent rotation.
 */
export function createPivotForObject(THREE, targetObj) {
  if (!targetObj || !targetObj.parent) return null;
  if (targetObj.userData.__pivotEntry) return targetObj.userData.__pivotEntry;

  targetObj.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(targetObj);
  if (box.isEmpty()) return null;

  const worldCenter = box.getCenter(new THREE.Vector3());
  const parent = targetObj.parent;
  parent.updateWorldMatrix(true, false);
  const localCenter = parent.worldToLocal(worldCenter.clone());

  const pivot = new THREE.Group();
  pivot.name = `${targetObj.name}__pivot`;
  pivot.position.copy(localCenter);
  parent.add(pivot);
  pivot.attach(targetObj);

  // Compute parent-local axes matching world X (lateral pitch) and world Z (longitudinal roll/fan spin)
  const parentWorldQuat = new THREE.Quaternion();
  parent.getWorldQuaternion(parentWorldQuat);
  const invParentQuat = parentWorldQuat.clone().invert();

  const lateralAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(invParentQuat).normalize();
  const longitudinalAxis = new THREE.Vector3(0, 0, 1).applyQuaternion(invParentQuat).normalize();

  const entry = {
    pivot,
    baseQuat: pivot.quaternion.clone(),
    lateralAxis,
    longitudinalAxis,
    angle: 0,
  };
  targetObj.userData.__pivotEntry = entry;
  return entry;
}

function setPivotAngle(THREE, entry, axis, radians) {
  if (!entry) return;
  const q = new THREE.Quaternion().setFromAxisAngle(axis, radians);
  entry.pivot.quaternion.copy(entry.baseQuat).multiply(q);
}

/**
 * Indexes all named Object3D nodes (both Mesh and multi-material Group) and prepares animation pivots.
 */
export function bind787Rig(THREE, root) {
  const byName = new Map();
  let clickableCount = 0;

  root.updateMatrixWorld(true);

  root.traverse((obj) => {
    if (!obj.name) return;
    if (!byName.has(obj.name)) byName.set(obj.name, obj);
    const action = CLICKABLE_MESHES[obj.name];
    if (action) {
      clickableCount++;
      obj.traverse((child) => {
        if (child.isMesh) {
          child.userData.b787Action = action;
          child.userData.b787NodeName = obj.name;
        }
      });
    }
  });

  const makePivot = (name) => {
    const obj = byName.get(name);
    return obj ? createPivotForObject(THREE, obj) : null;
  };

  return {
    THREE,
    byName,
    clickableCount,
    eng1FanPivots: ANIMATION_GROUPS.eng1Fans.map(makePivot).filter(Boolean),
    eng2FanPivots: ANIMATION_GROUPS.eng2Fans.map(makePivot).filter(Boolean),
    flapPivots: ANIMATION_GROUPS.flaps.map(makePivot).filter(Boolean),
    throttleLPivot: makePivot(ANIMATION_GROUPS.throttles.left),
    throttleRPivot: makePivot(ANIMATION_GROUPS.throttles.right),
    cutoffLPivot: makePivot(ANIMATION_GROUPS.cutoffs.left),
    cutoffRPivot: makePivot(ANIMATION_GROUPS.cutoffs.right),
    flapLeverPivot: makePivot(ANIMATION_GROUPS.flapLever),
    windowsBright: byName.get(ANIMATION_GROUPS.windowsBright) || null,
    windowsDim: byName.get(ANIMATION_GROUPS.windowsDim) || null,
  };
}

/**
 * Updates 3D animations every frame using live telemetry from the Python backend.
 */
export function update787Rig(rig, state, dt) {
  if (!rig || !state) return;
  const { THREE } = rig;

  // 1. Engine fans spin smoothly around world longitudinal axis proportional to N1%
  const n1L = state.engines?.[0]?.n1 || 0;
  const n1R = state.engines?.[1]?.n1 || 0;
  const spinL = (n1L / 100) * 26.0 * dt;
  const spinR = (n1R / 100) * 26.0 * dt;
  for (const e of rig.eng1FanPivots) {
    e.angle = (e.angle + spinL) % (Math.PI * 2);
    setPivotAngle(THREE, e, e.longitudinalAxis, e.angle);
  }
  for (const e of rig.eng2FanPivots) {
    e.angle = (e.angle + spinR) % (Math.PI * 2);
    setPivotAngle(THREE, e, e.longitudinalAxis, e.angle);
  }

  // 2. Wing flaps pitch downward around world lateral axis
  const flapNorm = state.controls?.flap_norm || 0;
  const flapRad = flapNorm * 0.58;
  for (const e of rig.flapPivots) {
    setPivotAngle(THREE, e, e.lateralAxis, flapRad);
  }

  // 3. Cockpit levers (throttles, fuel cutoff levers, flap lever)
  const thrL = state.engines?.[0]?.throttle || 0;
  const thrR = state.engines?.[1]?.throttle || 0;
  setPivotAngle(THREE, rig.throttleLPivot, rig.throttleLPivot?.lateralAxis, -thrL * 0.72);
  setPivotAngle(THREE, rig.throttleRPivot, rig.throttleRPivot?.lateralAxis, -thrR * 0.72);

  setPivotAngle(
    THREE,
    rig.cutoffLPivot,
    rig.cutoffLPivot?.lateralAxis,
    state.engines?.[0]?.fuel_control_run ? -0.45 : 0.0
  );
  setPivotAngle(
    THREE,
    rig.cutoffRPivot,
    rig.cutoffRPivot?.lateralAxis,
    state.engines?.[1]?.fuel_control_run ? -0.45 : 0.0
  );
  setPivotAngle(THREE, rig.flapLeverPivot, rig.flapLeverPivot?.lateralAxis, flapNorm * 0.65);

  // 4. Cabin windows glow when aircraft AC electrical bus is energized
  const acOn = (state.electrical?.ac_bus_volts || 0) >= 200;
  if (rig.windowsBright) rig.windowsBright.visible = acOn;
  if (rig.windowsDim) rig.windowsDim.visible = !acOn;
}
