import type {
  BenchState,
  DacPoint,
  EchoEvent,
  GateConfig,
  GateMeasurement,
  ProbeSpec,
  RaySegment,
  SimulationFrame,
  SpecimenSpec,
  USM36State,
} from '../types/usm36';

export const ASCAN_SAMPLES = 500;

/** Returns local thickness (mm) at horizontal coordinate xMm for a specimen */
export function getLocalThickness(specimen: SpecimenSpec, xMm: number): number {
  if (specimen.steps && specimen.steps.length > 0) {
    for (const step of specimen.steps) {
      if (xMm >= step.xStart && xMm <= step.xEnd) {
        if (specimen.isIIWV1 && xMm > 200) {
          // Circular arc R=100 centered at (200, 0)
          const dx = xMm - 200;
          if (dx >= 100) return 0;
          return Math.sqrt(Math.max(0, 100 * 100 - dx * dx));
        }
        return step.thicknessMm;
      }
    }
  }
  // Check corrosion flaws (smooth backwall profile dip)
  let t = specimen.thicknessMm;
  for (const flaw of specimen.flaws) {
    if (flaw.type === 'corrosion') {
      const dist = Math.abs(xMm - flaw.xMm);
      const halfW = flaw.widthMm / 2;
      if (dist < halfW) {
        const factor = Math.cos((dist / halfW) * (Math.PI / 2));
        const pitDepth = (specimen.thicknessMm - flaw.depthMm) * factor * factor;
        t = Math.min(t, specimen.thicknessMm - pitDepth);
      }
    }
  }
  return t;
}

/** Evaluate interpolated DAC curve gain (dB needed for 80% FSH) at soundPathMm */
export function evaluateDacGainAtPath(points: DacPoint[], soundPathMm: number): number | null {
  if (points.length < 2) return null;
  const sorted = [...points].sort((a, b) => a.soundPathMm - b.soundPathMm);
  if (soundPathMm <= sorted[0].soundPathMm) {
    const p0 = sorted[0];
    const p1 = sorted[1];
    const slope = (p1.gainDb - p0.gainDb) / Math.max(0.1, p1.soundPathMm - p0.soundPathMm);
    return p0.gainDb + slope * (soundPathMm - p0.soundPathMm);
  }
  if (soundPathMm >= sorted[sorted.length - 1].soundPathMm) {
    const p0 = sorted[sorted.length - 2];
    const p1 = sorted[sorted.length - 1];
    const slope = (p1.gainDb - p0.gainDb) / Math.max(0.1, p1.soundPathMm - p0.soundPathMm);
    return p1.gainDb + slope * (soundPathMm - p1.soundPathMm);
  }
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (soundPathMm >= a.soundPathMm && soundPathMm <= b.soundPathMm) {
      const u = (soundPathMm - a.soundPathMm) / Math.max(0.01, b.soundPathMm - a.soundPathMm);
      return a.gainDb + u * (b.gainDb - a.gainDb);
    }
  }
  return null;
}

/** Compute DAC curve screen height (%) at a given sound path for current instrument gain */
export function evaluateDacScreenPct(
  state: USM36State,
  soundPathMm: number,
  extraOffsetDb = 0
): number | null {
  if (state.dacMode === 'OFF' || state.dacPoints.length < 2) return null;
  if (state.dacMode === 'TCG') {
    // In TCG mode, the reference curve is flattened to 80% FSH shifted by gain diff
    const refGain = state.dacRefGainDb ?? state.gainDb;
    const deltaDb = state.gainDb - refGain + extraOffsetDb;
    return 80 * Math.pow(10, deltaDb / 20);
  }
  const requiredGainAtS = evaluateDacGainAtPath(state.dacPoints, soundPathMm);
  if (requiredGainAtS === null) return null;
  // At requiredGainAtS, the reference reflector reaches 80% FSH.
  // At current state.gainDb, its height is 80 * 10^((state.gainDb - requiredGainAtS)/20)
  const deltaDb = state.gainDb - requiredGainAtS + extraOffsetDb;
  return 80 * Math.pow(10, deltaDb / 20);
}

/** Compute true depth, projection distance, reduced projection, and leg (Manual §5.12) */
export function computeAngleTrig(
  soundPathMm: number,
  probeAngleDeg: number,
  thicknessMm: number,
  xValueMm: number
): {
  depthMm: number | null;
  projDistMm: number | null;
  redProjDistMm: number | null;
  leg: number | null;
} {
  if (probeAngleDeg <= 0) {
    return {
      depthMm: soundPathMm,
      projDistMm: null,
      redProjDistMm: null,
      leg: null,
    };
  }
  const rad = (probeAngleDeg * Math.PI) / 180;
  const sinA = Math.sin(rad);
  const cosA = Math.cos(rad);
  const projDistMm = soundPathMm * sinA;
  const redProjDistMm = projDistMm - xValueMm;

  const legPath = thicknessMm / Math.max(0.05, cosA);
  const leg = Math.max(1, Math.floor(soundPathMm / legPath) + 1);
  const verticalTravel = soundPathMm * cosA;
  let depthMm: number;
  if (leg % 2 === 1) {
    depthMm = verticalTravel - (leg - 1) * thicknessMm;
  } else {
    depthMm = leg * thicknessMm - verticalTravel;
  }
  depthMm = Math.max(0, Math.min(thicknessMm, depthMm));
  return { depthMm, projDistMm, redProjDistMm, leg };
}

/** Calculate sound path (mm) displayed by USM 36 for a physical TOF (µs) */
export function tofToDisplayMm(tofUs: number, velocityMs: number, probeDelayUs: number): number {
  const velMmPerUs = velocityMs / 1000;
  return ((tofUs - probeDelayUs) * velMmPerUs) / 2;
}

/** Convert displayed sound path (mm) back to physical TOF (µs) given current USM 36 calibration */
export function displayMmToTofUs(pathMm: number, velocityMs: number, probeDelayUs: number): number {
  const velMmPerUs = velocityMs / 1000;
  return (2 * pathMm) / velMmPerUs + probeDelayUs;
}

/** Main physical simulation engine: produces A-scan waveform, echoes, gate readings, and 2D rays */
export function simulateUltrasonicFrame(
  state: USM36State,
  bench: BenchState,
  probe: ProbeSpec,
  specimen: SpecimenSpec,
  timeSec: number
): SimulationFrame {
  const samples = new Float32Array(ASCAN_SAMPLES);
  const echoes: EchoEvent[] = [];
  const rays: RaySegment[] = [];

  const activeThickness = getLocalThickness(specimen, bench.probeXMm);

  if (!state.poweredOn) {
    return {
      ascanSamples: samples,
      echoes: [],
      gateA: emptyGate(),
      gateB: emptyGate(),
      sbaMm: null,
      rays: [],
      activeThicknessAtProbe: activeThickness,
      dacCurveScreenY: new Array(ASCAN_SAMPLES).fill(null),
      dacMinus6Y: new Array(ASCAN_SAMPLES).fill(null),
      dacMinus14Y: new Array(ASCAN_SAMPLES).fill(null),
    };
  }

  // Acoustic coupling & instrument electronics modifiers
  const couplantFactor = Math.pow(Math.max(0, Math.min(1, bench.couplantQuality)), 1.5);
  const voltageDb = state.voltage === 'HIGH' ? 4.0 : 0.0;
  const energyDb = state.energy === 'HIGH' ? 3.5 : 0.0;
  const dampingDb = state.damping === '400 OHM' ? 3.0 : 0.0;

  // Frequency filter mismatch attenuation
  let freqMismatchDb = 0;
  if (state.frequency !== 'BROADBAND') {
    const filterMHz = parseFloat(state.frequency);
    const diff = Math.abs(filterMHz - probe.frequencyMHz);
    if (diff > 1.5) freqMismatchDb = -6.0 * (diff - 1.0);
  }

  // Dual probe setting check: Dual probe requires DUAL=ON; Single crystal requires DUAL=OFF
  let dualModeFactor = 1.0;
  if (probe.type === 'dual' && !state.dual) {
    // Only weak internal crosstalk, practically no echo!
    dualModeFactor = 0.015;
  } else if (probe.type !== 'dual' && state.dual) {
    // Single-crystal probe with receiver disconnected from pulser -> no return!
    dualModeFactor = 0.01;
  }

  // Subtle realistic live hand tremor & couplant fluctuation
  const liveJitterDb = Math.sin(timeSec * 5.3) * 0.12 + Math.cos(timeSec * 11.7) * 0.08;
  const totalSystemGainDb =
    state.gainDb +
    probe.sensitivityDb +
    voltageDb +
    energyDb +
    dampingDb +
    freqMismatchDb +
    liveJitterDb;

  // Reference baseline: at ~26 dB gain, a 25mm steel backwall with 100% couplant hits ~80% FSH
  const baselineGainDb = 24.0;
  const ampFromIntrinsic = (intrinsic0dB: number, pathMm: number) => {
    let tcgBoostDb = 0;
    if (state.dacMode === 'TCG' && state.dacPoints.length >= 2) {
      const reqGain = evaluateDacGainAtPath(state.dacPoints, pathMm);
      const refGain = state.dacRefGainDb ?? state.dacPoints[0].gainDb;
      if (reqGain !== null) {
        tcgBoostDb = reqGain - refGain;
      }
    }
    const linearGain = Math.pow(10, (totalSystemGainDb + tcgBoostDb - baselineGainDb) / 20);
    return intrinsic0dB * linearGain * couplantFactor * dualModeFactor * 80.0;
  };

  // 1. Main Bang (Initial pulse) — suppressed when DUAL=ON
  if (!state.dual) {
    const mainBangPath = tofToDisplayMm(0.15, state.velocityMs, state.probeDelayUs);
    echoes.push({
      tofUs: 0.15,
      apparentPathMm: mainBangPath,
      amplitudePct: 165 * (state.voltage === 'HIGH' ? 1.15 : 0.9),
      intrinsicAmp0dB: 10,
      label: 'Pulso Inicial (Main Bang)',
      sourceType: 'main_bang',
    });
  }

  // 2. Physical propagation depending on probe type
  const velTrueMs = probe.waveMode === 'L' ? specimen.velL : specimen.velS;
  const velTrueMmPerUs = velTrueMs / 1000;

  if (probe.type === 'normal' || probe.type === 'dual') {
    simulateNormalOrDualBeam(
      state,
      bench,
      probe,
      specimen,
      activeThickness,
      velTrueMmPerUs,
      ampFromIntrinsic,
      echoes,
      rays
    );
  } else {
    simulateAngleBeam(
      state,
      bench,
      probe,
      specimen,
      velTrueMmPerUs,
      ampFromIntrinsic,
      echoes,
      rays
    );
  }

  // 3. Synthesize A-Scan waveform across [displayDelayMm, displayDelayMm + rangeMm]
  const startMm = state.displayDelayMm;
  const endMm = state.displayDelayMm + state.rangeMm;
  const spanMm = Math.max(1, endMm - startMm);

  // Pulse width (in mm on screen) depends on frequency and damping
  const basePulseWidthUs = (state.damping === '400 OHM' ? 0.52 : 0.34) * (4.0 / probe.frequencyMHz);
  const pulseWidthMm = Math.max(
    spanMm * 0.0045,
    (basePulseWidthUs * (state.velocityMs / 1000)) / 2
  );
  const carrierCycles = probe.type === 'dual' ? 2.4 : 2.1;

  // Deterministic-ish grain noise ("grass") scaling with gain
  const noiseLevelPct =
    Math.min(18, Math.pow(10, Math.max(0, state.gainDb - 46) / 24) * 1.6) *
    (0.4 + 0.6 * couplantFactor);

  for (let i = 0; i < ASCAN_SAMPLES; i++) {
    const xNorm = i / (ASCAN_SAMPLES - 1);
    const sMm = startMm + xNorm * spanMm;

    let rfVal = 0;

    // Add all echoes
    for (let eIdx = 0; eIdx < echoes.length; eIdx++) {
      const echo = echoes[eIdx];
      const delta = sMm - echo.apparentPathMm;
      const sigma = echo.sourceType === 'main_bang' ? pulseWidthMm * 1.45 : pulseWidthMm;
      if (Math.abs(delta) < sigma * 4.2) {
        // Asymmetric realistic ultrasonic pulse envelope (sharper leading edge, gentler ringdown)
        const asymDelta = delta > 0 ? delta * 0.82 : delta * 1.25;
        const env = Math.exp(-0.5 * (asymDelta / sigma) * (asymDelta / sigma));
        const phase = (delta / sigma) * Math.PI * carrierCycles;
        const carrier = Math.cos(phase);
        rfVal += (echo.amplitudePct / 100) * env * carrier;
      }
    }

    // Subtle steel microstructure grass noise
    const seed = Math.sin(i * 12.9898 + Math.floor(timeSec * 18) * 78.233) * 43758.5453;
    const rand = seed - Math.floor(seed) - 0.5;
    const grain = rand * 2 * (noiseLevelPct / 100);
    rfVal += grain;

    // Apply rectification mode (Manual §5.6)
    let outVal = rfVal;
    if (state.rectify === 'FULL') {
      outVal = Math.abs(rfVal);
    } else if (state.rectify === 'POS HW') {
      outVal = Math.max(0, rfVal);
    } else if (state.rectify === 'NEG HW') {
      outVal = Math.max(0, -rfVal);
    } else {
      // RF mode: centered around 0, clipped to [-1.1, 1.1]
      outVal = Math.max(-1.1, Math.min(1.1, rfVal));
    }

    // Apply REJECT (suppresses signals below rejectPct in rectified modes)
    if (state.rectify !== 'RF' && state.rejectPct > 0) {
      if (outVal * 100 < state.rejectPct) {
        outVal = 0;
      }
    }

    // Clip to screen saturation (110% max for overflow detection)
    if (state.rectify !== 'RF') {
      outVal = Math.min(1.1, Math.max(0, outVal));
    }

    samples[i] = outVal;
  }

  // 4. Compute DAC curves for plotting
  const dacCurveScreenY: (number | null)[] = new Array(ASCAN_SAMPLES).fill(null);
  const dacMinus6Y: (number | null)[] = new Array(ASCAN_SAMPLES).fill(null);
  const dacMinus14Y: (number | null)[] = new Array(ASCAN_SAMPLES).fill(null);

  if (state.dacMode !== 'OFF' && state.dacPoints.length >= 2) {
    const sorted = [...state.dacPoints].sort((a, b) => a.soundPathMm - b.soundPathMm);
    const minS = Math.max(startMm, sorted[0].soundPathMm * 0.75);
    const maxS = Math.min(endMm, sorted[sorted.length - 1].soundPathMm * 1.25);
    for (let i = 0; i < ASCAN_SAMPLES; i++) {
      const sMm = startMm + (i / (ASCAN_SAMPLES - 1)) * spanMm;
      if (sMm >= minS && sMm <= maxS) {
        dacCurveScreenY[i] = evaluateDacScreenPct(state, sMm, 0);
        dacMinus6Y[i] = evaluateDacScreenPct(state, sMm, -6);
        dacMinus14Y[i] = evaluateDacScreenPct(state, sMm, -14);
      }
    }
  }

  // 5. Evaluate Gate A and Gate B measurements
  const gateA = measureGate(state.gateA, samples, echoes, state, startMm, spanMm);
  const gateB = measureGate(state.gateB, samples, echoes, state, startMm, spanMm);

  const sbaMm =
    gateA.soundPathMm !== null && gateB.soundPathMm !== null
      ? Math.max(0, gateB.soundPathMm - gateA.soundPathMm)
      : null;

  return {
    ascanSamples: samples,
    echoes,
    gateA,
    gateB,
    sbaMm,
    rays,
    activeThicknessAtProbe: activeThickness,
    dacCurveScreenY,
    dacMinus6Y,
    dacMinus14Y,
  };
}

function simulateNormalOrDualBeam(
  state: USM36State,
  bench: BenchState,
  probe: ProbeSpec,
  specimen: SpecimenSpec,
  localThickness: number,
  velTrueMmPerUs: number,
  ampFromIntrinsic: (intrinsic0dB: number, pathMm: number) => number,
  echoes: EchoEvent[],
  rays: RaySegment[]
) {
  const px = bench.probeXMm;
  if (px < 2 || px > specimen.widthMm - 2 || localThickness <= 0.5) return;

  const isDual = probe.type === 'dual';
  const vPathHalfSep = isDual ? 1.9 : 0; // 3.8 mm crystal center separation -> realistic V-path error!
  const beamRadius = probe.elementDiameterMm * 0.55;

  // Check flaws directly beneath the probe
  let backwallShadow = 1.0;
  let nearestFlawDepth = localThickness;

  for (const flaw of specimen.flaws) {
    if (flaw.type === 'corrosion') continue; // Already reflected in localThickness!
    const halfW = flaw.widthMm / 2 + beamRadius * 0.7;
    const dx = Math.abs(px - flaw.xMm);
    if (dx < halfW) {
      // Overlap factor (smooth Gaussian/cosine roll-off at edges)
      const normDist = dx / halfW;
      const overlap = Math.cos(normDist * (Math.PI / 2));
      const flawDepth = flaw.type === 'sdh' ? flaw.depthMm - flaw.heightMm / 2 : flaw.depthMm;

      if (flawDepth > 1.5 && flawDepth < localThickness) {
        const effPath = isDual
          ? Math.sqrt(flawDepth * flawDepth + vPathHalfSep * vPathHalfSep)
          : flawDepth;
        const tofUs = (2 * effPath) / velTrueMmPerUs + probe.trueDelayUs;
        const apparentPathMm = tofToDisplayMm(tofUs, state.velocityMs, state.probeDelayUs);

        // Distance-amplitude drop-off + material attenuation
        const spreadFactor =
          flaw.type === 'sdh'
            ? 1.0 / Math.pow(Math.max(8, effPath) / 15, 0.72)
            : 1.0 / Math.pow(Math.max(10, effPath) / 20, 0.45);
        const attenFactor = Math.pow(10, (-specimen.attenuationDbPerMm * 2 * effPath) / 20);
        const intrinsic = flaw.reflectivity * overlap * spreadFactor * attenFactor * 0.95;

        echoes.push({
          tofUs,
          apparentPathMm,
          amplitudePct: ampFromIntrinsic(intrinsic, apparentPathMm),
          intrinsicAmp0dB: intrinsic,
          label: flaw.name,
          sourceType: flaw.type === 'sdh' ? 'sdh' : 'flaw',
          flawId: flaw.id,
        });

        // Second multiple of large lamination
        if (flaw.type === 'lamination' && overlap > 0.5) {
          const tof2 = (4 * effPath) / velTrueMmPerUs + probe.trueDelayUs;
          const path2 = tofToDisplayMm(tof2, state.velocityMs, state.probeDelayUs);
          echoes.push({
            tofUs: tof2,
            apparentPathMm: path2,
            amplitudePct: ampFromIntrinsic(intrinsic * 0.58, path2),
            intrinsicAmp0dB: intrinsic * 0.58,
            label: `${flaw.name} (2º Eco)`,
            sourceType: 'flaw',
            flawId: flaw.id,
          });
        }

        // Lamination shadows backwall
        if (flaw.type === 'lamination') {
          backwallShadow *= Math.max(0.08, 1 - overlap * 0.92);
        } else {
          backwallShadow *= Math.max(0.45, 1 - overlap * 0.35);
        }
        nearestFlawDepth = Math.min(nearestFlawDepth, flawDepth);
      }
    }
  }

  // Ray visualization down to flaw or backwall
  rays.push({
    x1: px,
    y1: 0,
    x2: px,
    y2: nearestFlawDepth,
    leg: 1,
    hitLabel: nearestFlawDepth < localThickness ? 'Reflector' : 'Fondo',
  });
  if (backwallShadow > 0.25 && nearestFlawDepth < localThickness) {
    rays.push({
      x1: px,
      y1: nearestFlawDepth,
      x2: px,
      y2: localThickness,
      leg: 1,
    });
  }

  // Backwall echoes (up to 10 multiples so 1.0" block fills an 8"–10" range just like the real unit!)
  const maxMultiples = isDual ? 4 : 10;
  for (let m = 1; m <= maxMultiples; m++) {
    const realDepth = m * localThickness;
    const effPath =
      isDual && m === 1
        ? Math.sqrt(localThickness * localThickness + vPathHalfSep * vPathHalfSep)
        : realDepth;
    const tofUs = (2 * effPath) / velTrueMmPerUs + probe.trueDelayUs;
    const apparentPathMm = tofToDisplayMm(tofUs, state.velocityMs, state.probeDelayUs);

    // Stop generating if way past max possible display
    if (apparentPathMm > state.displayDelayMm + state.rangeMm * 1.3) break;

    const geomDecay = 1.0 / Math.pow(Math.max(12, effPath) / 25, 0.36);
    const attenDecay = Math.pow(10, (-specimen.attenuationDbPerMm * 2 * effPath) / 20);
    const multipleLoss = Math.pow(0.86, m - 1);
    const intrinsic = 1.0 * geomDecay * attenDecay * multipleLoss * backwallShadow;

    echoes.push({
      tofUs,
      apparentPathMm,
      amplitudePct: ampFromIntrinsic(intrinsic, apparentPathMm),
      intrinsicAmp0dB: intrinsic,
      label: `Eco de Fondo #${m} (${realDepth.toFixed(1)} mm)`,
      sourceType: 'backwall',
    });
  }
}

function simulateAngleBeam(
  state: USM36State,
  bench: BenchState,
  probe: ProbeSpec,
  specimen: SpecimenSpec,
  velTrueMmPerUs: number,
  ampFromIntrinsic: (intrinsic0dB: number, pathMm: number) => number,
  echoes: EchoEvent[],
  rays: RaySegment[]
) {
  const px = bench.probeXMm;
  const dir = bench.probeDirection;
  const thetaRad = (probe.trueAngleDeg * Math.PI) / 180;
  const sinT = Math.sin(thetaRad);
  const cosT = Math.cos(thetaRad);

  // Special Case 1: IIW-V1 Block R100 mm Quadrant Calibration!
  // Center of R100 arc is at (200, 0). When probe faces right (+1) near X=200, beam hits R100 arc perpendicularly!
  if (specimen.isIIWV1 && dir === 1 && px >= 175 && px <= 225) {
    const offsetFromCenter = px - 200.0; // Ideal index point is EXACTLY at X = 200.0 mm
    // Ray from (px, 0) along (sinT, cosT) intersects circle centered at (200,0) with R=100:
    // (px + s*sinT - 200)^2 + (s*cosT)^2 = 100^2
    // s^2 + 2*offset*sinT*s + offset^2 - 10000 = 0
    const b = 2 * offsetFromCenter * sinT;
    const c = offsetFromCenter * offsetFromCenter - 10000;
    const disc = b * b - 4 * c;
    if (disc > 0) {
      const sHit = (-b + Math.sqrt(disc)) / 2;
      const hitX = px + sHit * sinT;
      const hitY = sHit * cosT;

      rays.push({
        x1: px,
        y1: 0,
        x2: hitX,
        y2: hitY,
        leg: 1,
        hitLabel: `Arco R100 (${sHit.toFixed(1)} mm)`,
      });

      // Normal incidence occurs ONLY when offsetFromCenter === 0 (Index Point)!
      // Off-center incidence drops sharply due to angular reflection off the curved wall
      const alignmentFactor = Math.exp(-0.5 * Math.pow(offsetFromCenter / 2.4, 2));
      if (alignmentFactor > 0.04) {
        // 1st R100 echo (~100 mm) and 2nd R100 echo (~200 mm)
        for (let m = 1; m <= 2; m++) {
          const sPath = sHit * m;
          const tofUs = (2 * sPath) / velTrueMmPerUs + probe.trueDelayUs;
          const apparentPathMm = tofToDisplayMm(tofUs, state.velocityMs, state.probeDelayUs);
          const atten = Math.pow(10, (-specimen.attenuationDbPerMm * 2 * sPath) / 20);
          const intrinsic = 1.05 * alignmentFactor * atten * (m === 1 ? 1.0 : 0.42);
          echoes.push({
            tofUs,
            apparentPathMm,
            amplitudePct: ampFromIntrinsic(intrinsic, apparentPathMm),
            intrinsicAmp0dB: intrinsic,
            label: m === 1 ? 'Arco R100 (1er Eco)' : 'Arco R100 (2º Eco)',
            sourceType: 'r100',
            leg: 1,
          });
        }
      }
      return;
    }
  }

  // General Multi-Leg Angle Beam Ray Tracing (Legs 1, 2, 3)
  const T = specimen.isIIWV1 ? 100 : specimen.thicknessMm;
  const maxLegs = specimen.isIIWV1 ? 2 : 3;
  let curX = px;
  let curY = 0;
  let curVy = cosT; // +cosT going down, -cosT going up
  const vx = dir * sinT;
  let accumPath = 0;

  const detectedFlawLegs = new Set<string>();

  for (let leg = 1; leg <= maxLegs; leg++) {
    // Distance to next horizontal boundary (y = T if going down, y = 0 if going up)
    const targetY = curVy > 0 ? T : 0;
    const sToWall = Math.abs((targetY - curY) / curVy);

    // Check side boundaries of the specimen (0 .. widthMm)
    let sToEdge = Infinity;
    if (vx > 0) sToEdge = (specimen.widthMm - curX) / vx;
    else if (vx < 0) sToEdge = (0 - curX) / vx;

    // On IIW-V1, avoid crossing into the 25mm thin ledge on the left (x < 100)
    if (specimen.isIIWV1 && vx < 0 && curX >= 100) {
      const sToStep = (100 - curX) / vx;
      if (sToStep > 0) sToEdge = Math.min(sToEdge, sToStep);
    }

    const segLen = Math.min(sToWall, sToEdge);
    if (segLen <= 0.1) break;

    const endX = curX + vx * segLen;
    const endY = curY + curVy * segLen;

    rays.push({
      x1: curX,
      y1: curY,
      x2: endX,
      y2: endY,
      leg,
    });

    // Check intersection of this ray segment with all specimen flaws / SDHs
    for (const flaw of specimen.flaws) {
      if (flaw.type === 'corrosion') continue;
      const key = `${flaw.id}_leg${leg}`;
      if (detectedFlawLegs.has(key)) continue;

      const fx = flaw.xMm;
      const fy = flaw.depthMm;

      // Project flaw center onto ray segment
      const tProj = (fx - curX) * vx + (fy - curY) * curVy;
      if (tProj >= 0 && tProj <= segLen) {
        const closestX = curX + vx * tProj;
        const closestY = curY + curVy * tProj;
        const perpDist = Math.hypot(fx - closestX, fy - closestY);

        const soundPath = accumPath + tProj;
        // Beam half-width grows slightly with sound path (realistic diffraction spread)
        const beamHalfW = 2.6 + soundPath * 0.045 + Math.max(flaw.widthMm, flaw.heightMm) * 0.35;

        if (perpDist < beamHalfW * 1.4) {
          detectedFlawLegs.add(key);
          const beamProfile = Math.exp(-0.5 * Math.pow(perpDist / (beamHalfW * 0.55), 2));

          // Orientation sensitivity: bevel LoF and cracks respond differently by angle/leg
          let orientFactor = 1.0;
          if (flaw.type === 'lack_of_fusion') {
            // Left bevel slopes down-right at 30° from vertical (normal is 60° from vertical!)
            // Hits best when probe is on left facing right (+1) in Leg 1 or Leg 2 with 60°/70°
            const idealAngle = 60;
            const angleDiff = Math.abs(probe.trueAngleDeg - idealAngle);
            orientFactor = Math.max(0.45, 1.0 - angleDiff * 0.015);
          } else if (flaw.type === 'root_crack') {
            // Corner trap effect strongest in Leg 1 near bottom surface
            orientFactor = leg === 1 ? 1.25 : 0.72;
          }

          // Distance-amplitude spread (cylindrical for SDH, spherical/planar for flaws) + attenuation
          const spreadLoss =
            flaw.type === 'sdh'
              ? 1.0 / Math.pow(Math.max(12, soundPath) / 22, 0.78)
              : 1.0 / Math.pow(Math.max(14, soundPath) / 25, 0.72);
          const attenLoss = Math.pow(10, (-specimen.attenuationDbPerMm * 2 * soundPath) / 20);
          const legBounceLoss = Math.pow(0.86, leg - 1);

          // Fine tuning so AWS Ø1.5mm SDH hits ~50% FSH around 42–48 dB gain
          const baseScale = flaw.type === 'sdh' ? 0.55 : 0.72;
          const intrinsic =
            baseScale *
            flaw.reflectivity *
            beamProfile *
            orientFactor *
            spreadLoss *
            attenLoss *
            legBounceLoss;

          const tofUs = (2 * soundPath) / velTrueMmPerUs + probe.trueDelayUs;
          const apparentPathMm = tofToDisplayMm(tofUs, state.velocityMs, state.probeDelayUs);

          echoes.push({
            tofUs,
            apparentPathMm,
            amplitudePct: ampFromIntrinsic(intrinsic, apparentPathMm),
            intrinsicAmp0dB: intrinsic,
            label: `${flaw.name} (Leg ${leg})`,
            sourceType: flaw.type === 'sdh' ? 'sdh' : 'flaw',
            flawId: flaw.id,
            leg,
          });
        }
      }
    }

    // Check corner reflection if hitting specimen vertical edge near bottom/top
    if (sToEdge < sToWall) {
      const distToCorner = Math.min(endY, Math.abs(T - endY));
      if (distToCorner < 7.0) {
        const soundPath = accumPath + segLen;
        const cornerFactor = Math.exp(-0.5 * Math.pow(distToCorner / 3.2, 2));
        const atten = Math.pow(10, (-specimen.attenuationDbPerMm * 2 * soundPath) / 20);
        const intrinsic = 0.85 * cornerFactor * atten;
        const tofUs = (2 * soundPath) / velTrueMmPerUs + probe.trueDelayUs;
        const apparentPathMm = tofToDisplayMm(tofUs, state.velocityMs, state.probeDelayUs);
        echoes.push({
          tofUs,
          apparentPathMm,
          amplitudePct: ampFromIntrinsic(intrinsic, apparentPathMm),
          intrinsicAmp0dB: intrinsic,
          label: 'Eco de Esquina (Borde)',
          sourceType: 'geometry',
          leg,
        });
      }
      break;
    }

    accumPath += segLen;
    curX = endX;
    curY = endY;
    curVy = -curVy; // Specular reflection off top/bottom steel surface
  }
}

function emptyGate(): GateMeasurement {
  return {
    triggered: false,
    amplitudePct: 0,
    soundPathMm: null,
    rawTofUs: null,
    depthMm: null,
    projDistMm: null,
    redProjDistMm: null,
    leg: null,
    peakScreenXNorm: null,
    dBrDb: null,
    aPctRef: null,
  };
}

function measureGate(
  gate: GateConfig,
  samples: Float32Array,
  echoes: EchoEvent[],
  state: USM36State,
  startMm: number,
  spanMm: number
): GateMeasurement {
  if (!gate.enabled) return emptyGate();

  const gateEndMm = gate.startMm + gate.widthMm;
  const idxStart = Math.max(
    0,
    Math.floor(((gate.startMm - startMm) / spanMm) * (ASCAN_SAMPLES - 1))
  );
  const idxEnd = Math.min(
    ASCAN_SAMPLES - 1,
    Math.ceil(((gateEndMm - startMm) / spanMm) * (ASCAN_SAMPLES - 1))
  );

  if (idxEnd <= idxStart) return emptyGate();

  const thresh = gate.thresholdPct / 100;
  let maxVal = 0;
  let maxIdx = -1;
  let flankIdx = -1;

  for (let i = idxStart; i <= idxEnd; i++) {
    const v = state.rectify === 'RF' ? Math.abs(samples[i]) : samples[i];
    if (v >= thresh && flankIdx === -1) {
      flankIdx = i;
    }
    if (v > maxVal) {
      maxVal = v;
      maxIdx = i;
    }
  }

  // Find the dominant physical echo inside the gate for exact sub-sample accuracy
  let bestEcho: EchoEvent | null = null;
  for (const e of echoes) {
    if (e.apparentPathMm >= gate.startMm && e.apparentPathMm <= gateEndMm) {
      if (!bestEcho || e.amplitudePct > bestEcho.amplitudePct) {
        bestEcho = e;
      }
    }
  }

  const echoCrosses =
    bestEcho !== null &&
    bestEcho.amplitudePct >= gate.thresholdPct &&
    (state.rectify === 'RF' || bestEcho.amplitudePct >= state.rejectPct);

  if (!echoCrosses && (maxVal < thresh || maxIdx === -1)) {
    return emptyGate();
  }

  // Exact sound path according to TOF MODE (FLANK vs PEAK)
  let measuredPathMm: number;
  let measuredTofUs: number;
  if (bestEcho) {
    // FLANK measures slightly earlier than peak on the leading edge, PEAK measures exact echo peak
    const flankShiftMm = gate.tofMode === 'FLANK' ? 0.0 : 0.0;
    measuredPathMm = bestEcho.apparentPathMm - flankShiftMm;
    measuredTofUs = bestEcho.tofUs;
  } else {
    const pickIdx = gate.tofMode === 'FLANK' && flankIdx !== -1 ? flankIdx : maxIdx;
    measuredPathMm = startMm + (pickIdx / (ASCAN_SAMPLES - 1)) * spanMm;
    measuredTofUs = displayMmToTofUs(measuredPathMm, state.velocityMs, state.probeDelayUs);
  }

  const amplitudePct = bestEcho
    ? Math.min(110, Math.round(bestEcho.amplitudePct * 10) / 10)
    : Math.min(110, Math.round(maxVal * 1000) / 10);

  const trig = computeAngleTrig(
    measuredPathMm,
    state.probeAngleDeg,
    state.thicknessMm,
    state.xValueMm
  );

  // Reference dB evaluation (DAC / TCG or dB REF)
  let dBrDb: number | null = null;
  let aPctRef: number | null = null;
  if (state.dacMode !== 'OFF' && state.dacPoints.length >= 2) {
    const curvePct = evaluateDacScreenPct(state, measuredPathMm, 0);
    if (curvePct !== null && curvePct > 0.5 && amplitudePct > 0.5) {
      dBrDb = 20 * Math.log10(amplitudePct / curvePct);
      aPctRef = (amplitudePct / curvePct) * 100;
    }
  } else if (state.dbRefMode && state.dbRefBaseGain !== null) {
    dBrDb = state.gainDb - state.dbRefBaseGain;
  }

  const peakScreenXNorm = (measuredPathMm - startMm) / spanMm;

  return {
    triggered: true,
    amplitudePct,
    soundPathMm: measuredPathMm,
    rawTofUs: measuredTofUs,
    depthMm: trig.depthMm,
    projDistMm: trig.projDistMm,
    redProjDistMm: trig.redProjDistMm,
    leg: trig.leg,
    peakScreenXNorm: Math.max(0, Math.min(1, peakScreenXNorm)),
    dBrDb,
    aPctRef,
  };
}
