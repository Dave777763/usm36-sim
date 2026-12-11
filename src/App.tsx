import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GraduationCap, LayoutGrid, Waves } from 'lucide-react';
import { AcousticBench } from './components/AcousticBench';
import { type CoachMode, InstructorCoach } from './components/InstructorCoach';
import { MenuMapModal } from './components/MenuMapModal';
import { TutorPanel } from './components/TutorPanel';
import { USM36Instrument } from './components/USM36Instrument';
import { createInitialUSM36State, PROBES, SPECIMENS } from './data/catalog';
import { DEMO_LESSONS, type DemoCourseLesson, type HighlightCellsSpec } from './data/demoWalkthroughs';
import { TRAINING_MODULES, type TrainingModule } from './data/lessons';
import { ASCAN_SAMPLES, simulateUltrasonicFrame } from './engine/ultrasonicPhysics';
import {
  adjustActiveParam,
  adjustGain,
  cycleGainStep,
  executeFKeyAction,
  getGroupParams,
  getLevel1VisibleGroups,
  getLevel2Grid,
  handleHomeShort,
  handleSelectorConfirm,
  isCalSubGroup,
  LEVEL2_GROUPS,
  performFreezeOnReset,
  shiftFunctionGroup,
  toggleOperatingLevel,
} from './engine/usm36Controller';
import type {
  BenchState,
  FunctionGroup,
  OperatingLevel,
  SimulationFrame,
  USM36State,
} from './types/usm36';

/** Maps a lesson step ID to the exact USM 36 control/tab to spotlight */
function getStepHighlightTarget(stepId: string | undefined, state: USM36State): string | null {
  if (!stepId) return null;
  if (stepId === 'm0_s1') return 'EVAL';
  if (stepId === 'm0_s2') return state.units !== 'in' ? 'CONFIG1' : 'CONFIG2';
  if (stepId === 'm0_s3') return 'RANGE';
  if (stepId === 'm0_s4') return 'PULSER';
  if (stepId === 'm0_s5') return 'RECEIVER';
  if (stepId === 'm0_s6') return 'GATE A';
  if (stepId === 'm0_s7' || stepId === 'm0_s8') return 'AUTOCAL';
  if (stepId === 'm1_s2') return 'GAIN';
  if (stepId === 'm1_s3') return 'RECEIVER';
  if (stepId === 'm1_s4') return 'FREEZE';
  if (stepId === 'm2_s1' || stepId === 'm2_s2' || stepId === 'm2_s4') return 'RANGE';
  if (stepId === 'm2_s3') return 'GATE A';
  if (stepId === 'm3_s1') return 'RECEIVER';
  if (stepId === 'm3_s2' || stepId === 'm3_s3' || stepId === 'm3_s4') return 'AUTOCAL';
  if (stepId === 'm4_s1' || stepId === 'm4_s3') return 'RANGE';
  if (stepId === 'm4_s4') return 'TRIG';
  if (stepId.startsWith('m5_')) return 'DAC/TCG';
  if (stepId.startsWith('m6_')) return 'AWS D1.1';
  return null;
}

/** Dynamically returns the exact LCD cells still needing configuration in Practice Mode */
function getPracticeHighlightCells(
  stepId: string | undefined,
  state: USM36State
): HighlightCellsSpec | null {
  if (!stepId) return null;
  if (stepId === 'm0_s1') {
    const l2: { group: FunctionGroup; col: number; row: number }[] = [];
    if (state.readingSlots[0] !== 'SA') l2.push({ group: 'EVAL', col: 2, row: 0 });
    if (state.readingSlots[1] !== 'PA') l2.push({ group: 'EVAL', col: 2, row: 1 });
    if (state.readingSlots[2] !== 'DA') l2.push({ group: 'EVAL', col: 2, row: 2 });
    if (state.readingSlots[3] !== 'LA') l2.push({ group: 'EVAL', col: 2, row: 3 });
    if (state.resultsMode !== 'LARGE') l2.push({ group: 'EVAL', col: 3, row: 0 });
    return { l2 };
  }
  if (stepId === 'm0_s2') {
    const l2: { group: FunctionGroup; col: number; row: number }[] = [];
    if (state.units !== 'in') l2.push({ group: 'CONFIG1', col: 1, row: 1 });
    if (!state.gateA.enabled || state.gateALogic !== 'POSITIVE')
      l2.push({ group: 'CONFIG2', col: 1, row: 0 });
    if (state.gateB.enabled) l2.push({ group: 'CONFIG2', col: 1, row: 1 });
    return { l2 };
  }
  if (stepId === 'm0_s3' && state.activeGroup === 'RANGE') {
    const l1: number[] = [];
    if (state.rangeMm < 198 || state.rangeMm > 260) l1.push(0);
    if (Math.abs(state.velocityMs / 25400 - 0.2323) > 0.001) l1.push(2);
    if (state.displayDelayMm >= 0.5) l1.push(3);
    return { l1 };
  }
  if (stepId === 'm0_s4' && state.activeGroup === 'PULSER') {
    const l1: number[] = [];
    if (state.voltage !== 'LOW') l1.push(0);
    if (state.energy !== 'LOW') l1.push(1);
    if (state.damping !== '50 OHM') l1.push(2);
    if (state.prfMode !== 'AUTO LOW') l1.push(3);
    return { l1 };
  }
  if (stepId === 'm0_s5' && state.activeGroup === 'RECEIVER') {
    const l1: number[] = [];
    if (state.frequency !== 'BROADBAND') l1.push(0);
    if (state.rectify !== 'FULL') l1.push(1);
    if (state.dual) l1.push(2);
    if (state.rejectPct !== 0) l1.push(3);
    return { l1 };
  }
  if (stepId === 'm0_s6' && state.activeGroup === 'GATE A') {
    const l1: number[] = [];
    if (state.gateA.thresholdPct < 38 || state.gateA.thresholdPct > 42) l1.push(2);
    if (state.gateA.tofMode !== 'PEAK') l1.push(3);
    return { l1 };
  }
  if (stepId === 'm0_s7' && (state.activeGroup === 'AUTOCAL' || state.activeGroup === 'CAL')) {
    const l1: number[] = [0, 3];
    if (Math.abs(state.autocalSRef1 - 25.4) > 1.0) l1.push(1);
    if (Math.abs(state.autocalSRef2 - 101.6) > 1.0) l1.push(2);
    return { l1, gain: true };
  }
  if (stepId === 'm0_s8' && (state.activeGroup === 'AUTOCAL' || state.activeGroup === 'CAL')) {
    return { l1: [0, 3], gain: true };
  }
  if (stepId === 'm1_s2') return { gain: true };
  if (stepId === 'm1_s3' && state.activeGroup === 'RECEIVER') return { l1: [1] };
  if (stepId === 'm2_s1' && state.activeGroup === 'RANGE') return { l1: [0] };
  if (stepId === 'm2_s2' && state.activeGroup === 'RANGE') return { l1: [2] };
  if (stepId === 'm2_s3' && state.activeGroup === 'GATE A') return { l1: [0] };
  if (stepId === 'm2_s4' && state.activeGroup === 'RANGE') return { l1: [1] };
  if (stepId === 'm3_s1' && state.activeGroup === 'RECEIVER') return { l1: [2] };
  if (stepId === 'm3_s2' && (state.activeGroup === 'AUTOCAL' || state.activeGroup === 'CAL'))
    return { l1: [1, 2] };
  if ((stepId === 'm3_s3' || stepId === 'm3_s4') && (state.activeGroup === 'AUTOCAL' || state.activeGroup === 'CAL'))
    return { l1: [0, 3] };
  if (stepId === 'm4_s1' && state.activeGroup === 'RANGE') return { l1: [2] };
  if (stepId === 'm4_s3' && state.activeGroup === 'RANGE') return { l1: [1] };
  if (stepId === 'm4_s4' && state.activeGroup === 'TRIG') return { l1: [0, 1, 3] };
  if (stepId.startsWith('m5_') && state.activeGroup === 'DAC/TCG') return { l1: [0, 1, 2] };
  if (stepId === 'm6_s1' && state.activeGroup === 'AWS D1.1') return { l1: [1], gain: true };
  if (stepId === 'm6_s3' && state.activeGroup === 'AWS D1.1') return { l1: [0], gain: true };
  return null;
}

export function App() {
  // Start directly from Lesson 1: Calibración en Acero (Haz Normal 25 mm) in Live Demo Mode!
  const initialLesson = DEMO_LESSONS[0];
  const initialDemoStep = initialLesson.steps[0];

  const [coachMode, setCoachMode] = useState<CoachMode>('demo');
  const [activeLessonId, setActiveLessonId] = useState<string>(initialLesson.moduleId);
  const [demoStepIdx, setDemoStepIdx] = useState<number>(0);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);
  const [voiceActive, setVoiceActive] = useState<boolean>(true);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const [state, setState] = useState<USM36State>(() => ({
    ...createInitialUSM36State(),
    ...initialDemoStep.statePatch,
  }));

  const [bench, setBench] = useState<BenchState>({
    specimenId: initialDemoStep.benchPatch?.specimenId ?? 'iiw_v1',
    probeId: initialDemoStep.benchPatch?.probeId ?? 'mb4s',
    probeXMm: initialDemoStep.benchPatch?.probeXMm ?? 50,
    probeDirection: initialDemoStep.benchPatch?.probeDirection ?? 1,
    couplantQuality: initialDemoStep.benchPatch?.couplantQuality ?? 0.95,
    xrayReveal: initialDemoStep.benchPatch?.xrayReveal ?? true,
    userMarks: [],
  });

  const [activeModuleId, setActiveModuleId] = useState<string>(initialLesson.moduleId);
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});
  const [tickTime, setTickTime] = useState<number>(0);
  const [menuMapOpen, setMenuMapOpen] = useState<boolean>(false);
  const [showSpotlight, setShowSpotlight] = useState<boolean>(false);
  const [showMobileTutor, setShowMobileTutor] = useState<boolean>(false);

  const envelopeRef = useRef<Float32Array>(new Float32Array(ASCAN_SAMPLES));
  const frozenFrameRef = useRef<SimulationFrame | null>(null);

  const probe = useMemo(
    () => PROBES.find((p) => p.id === bench.probeId) ?? PROBES[0],
    [bench.probeId]
  );

  const specimen = useMemo(
    () => SPECIMENS.find((s) => s.id === bench.specimenId) ?? SPECIMENS[0],
    [bench.specimenId]
  );

  const activeLesson = useMemo(
    () => DEMO_LESSONS.find((l) => l.moduleId === activeLessonId) ?? DEMO_LESSONS[0],
    [activeLessonId]
  );

  const activeModule = useMemo(
    () => TRAINING_MODULES.find((m) => m.id === activeModuleId) ?? TRAINING_MODULES[1],
    [activeModuleId]
  );

  const currentPracticeStep = useMemo(
    () => activeModule.steps.find((s) => !completedSteps[s.id]),
    [activeModule, completedSteps]
  );

  const currentDemoStep = activeLesson.steps[demoStepIdx] ?? activeLesson.steps[0];

  // Highlight active control both during Live Demo AND when user enables "Señalar" in Practice!
  const activeHighlight =
    coachMode === 'demo'
      ? currentDemoStep.highlightTarget ?? null
      : showSpotlight
        ? getStepHighlightTarget(currentPracticeStep?.id, state)
        : null;

  // Red frames over the exact LCD boxes being configured in Demo Mode & Practice Mode!
  const activeHighlightCells: HighlightCellsSpec | null = useMemo(() => {
    if (coachMode === 'demo') {
      if (currentDemoStep.highlightCells) return currentDemoStep.highlightCells;
      const l1 =
        typeof currentDemoStep.statePatch.activeParamIdx === 'number'
          ? [currentDemoStep.statePatch.activeParamIdx]
          : undefined;
      return {
        l1,
        gain: currentDemoStep.highlightTarget === 'GAIN',
      };
    }
    return getPracticeHighlightCells(currentPracticeStep?.id, state);
  }, [coachMode, currentDemoStep, currentPracticeStep?.id, state]);

  // Apply a Demo Step onto the live USM 36 + steel bench so the learner watches every change on screen!
  const applyDemoStep = useCallback((lesson: DemoCourseLesson, idx: number) => {
    const step = lesson.steps[idx];
    if (!step) return;
    setDemoStepIdx(idx);
    envelopeRef.current.fill(0);
    frozenFrameRef.current = null;
    setState((prev) => {
      const nextGroup = step.statePatch.activeGroup ?? prev.activeGroup;
      return {
        ...prev,
        ...step.statePatch,
        calSubMenuOpen: isCalSubGroup(nextGroup),
      };
    });
    if (step.benchPatch) {
      setBench((prev) => ({
        ...prev,
        ...step.benchPatch,
      }));
    }
  }, []);

  // Auto-play timer when voice is OFF (when voice is ON, we advance smoothly after narration ends!)
  useEffect(() => {
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    if (!autoPlay || coachMode !== 'demo' || voiceActive) return;
    const timer = window.setInterval(() => {
      setDemoStepIdx((prevIdx) => {
        if (prevIdx >= activeLesson.steps.length - 1) {
          setAutoPlay(false);
          return prevIdx;
        }
        const nextIdx = prevIdx + 1;
        const step = activeLesson.steps[nextIdx];
        if (step) {
          setState((s) => {
            const nextGroup = step.statePatch.activeGroup ?? s.activeGroup;
            return { ...s, ...step.statePatch, calSubMenuOpen: isCalSubGroup(nextGroup) };
          });
          if (step.benchPatch) {
            setBench((b) => ({ ...b, ...step.benchPatch }));
          }
        }
        return nextIdx;
      });
    }, 7500);
    return () => clearInterval(timer);
  }, [autoPlay, coachMode, activeLesson, voiceActive]);

  const handleNarrationFinished = useCallback(() => {
    if (!autoPlay || coachMode !== 'demo') return;
    if (demoStepIdx >= activeLesson.steps.length - 1) {
      setAutoPlay(false);
      return;
    }
    if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      applyDemoStep(activeLesson, demoStepIdx + 1);
    }, 1100);
  }, [autoPlay, coachMode, demoStepIdx, activeLesson, applyDemoStep]);

  // Live animation heartbeat (~24 fps)
  useEffect(() => {
    if (!state.poweredOn || state.frozen) return;
    let rafId = 0;
    let lastUpdate = 0;
    const loop = (now: number) => {
      if (now - lastUpdate > 45) {
        lastUpdate = now;
        setTickTime(now / 1000);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [state.poweredOn, state.frozen]);

  // Clear envelope when toggled off or specimen/range changes
  useEffect(() => {
    if (!state.envelope) {
      envelopeRef.current.fill(0);
    }
  }, [state.envelope, bench.specimenId, bench.probeId, state.rangeMm]);

  // Compute live or frozen ultrasonic frame
  const liveFrame = useMemo(() => {
    const computed = simulateUltrasonicFrame(state, bench, probe, specimen, tickTime);
    if (state.frozen && frozenFrameRef.current) {
      return frozenFrameRef.current;
    }
    if (!state.frozen) {
      frozenFrameRef.current = computed;
      if (state.envelope && state.rectify !== 'RF') {
        const env = envelopeRef.current;
        for (let i = 0; i < ASCAN_SAMPLES; i++) {
          if (computed.ascanSamples[i] > env[i]) {
            env[i] = computed.ascanSamples[i];
          }
        }
      }
    }
    return computed;
  }, [state, bench, probe, specimen, tickTime]);

  // Auto Gain Control (CONFIG4 -> Auto Gain Ctrl)
  useEffect(() => {
    if (!state.poweredOn || state.frozen || state.agcMode === 'OFF') return;
    const triggered = state.agcMode === 'GATE A' ? liveFrame.gateA.triggered : liveFrame.gateB.triggered;
    const amp = state.agcMode === 'GATE A' ? liveFrame.gateA.amplitudePct : liveFrame.gateB.amplitudePct;
    if (!triggered || amp < Math.max(2, state.agcNoiseLevelPct)) return;
    if (amp <= state.agcMaxAmpPct && amp >= state.agcMinAmpPct) return;
    const t = window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        gainDb:
          amp > prev.agcMaxAmpPct
            ? Math.max(0, Math.round((prev.gainDb - 1.0) * 10) / 10)
            : Math.min(110, Math.round((prev.gainDb + 1.0) * 10) / 10),
      }));
    }, 120);
    return () => clearTimeout(t);
  }, [
    state.poweredOn,
    state.frozen,
    state.agcMode,
    state.agcMaxAmpPct,
    state.agcMinAmpPct,
    state.agcNoiseLevelPct,
    liveFrame.gateA.triggered,
    liveFrame.gateA.amplitudePct,
    liveFrame.gateB.triggered,
    liveFrame.gateB.amplitudePct,
  ]);

  // Auto-dismiss LCD status banner after 4.5s
  useEffect(() => {
    if (!state.statusBanner) return;
    const t = window.setTimeout(() => {
      setState((prev) => ({ ...prev, statusBanner: null }));
    }, 4500);
    return () => clearTimeout(t);
  }, [state.statusBanner]);

  // Evaluate Practice steps ONLY when in Practice Mode (so Demo doesn't auto-complete the user's practice!)
  useEffect(() => {
    if (coachMode !== 'practice') return;
    setCompletedSteps((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const step of activeModule.steps) {
        if (!next[step.id] && step.check(state, bench, liveFrame, probe, specimen)) {
          next[step.id] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [coachMode, activeModule, state, bench, liveFrame, probe, specimen]);

  // Load a training module in Practice Mode (deliberately uncalibrated for hands-on practice!)
  const handleLoadPracticeModule = useCallback((mod: TrainingModule) => {
    setAutoPlay(false);
    setCoachMode('practice');
    setActiveModuleId(mod.id);
    const matchingLesson = DEMO_LESSONS.find((l) => l.moduleId === mod.id);
    if (matchingLesson) setActiveLessonId(matchingLesson.moduleId);
    setShowSpotlight(false);
    envelopeRef.current.fill(0);
    frozenFrameRef.current = null;

    // Clear completion of THIS module's steps when restarting practice
    setCompletedSteps((prev) => {
      const next = { ...prev };
      for (const s of mod.steps) delete next[s.id];
      return next;
    });

    setState({
      ...createInitialUSM36State(),
      ...mod.initialStatePatch,
      level: 1,
      navFocus: 'FUNCTION',
      statusBanner: `Práctica iniciada: ${mod.title} — ¡Tu turno!`,
    });
    setBench({
      specimenId: mod.recommendedSpecimenId,
      probeId: mod.recommendedProbeId,
      probeXMm: mod.initialProbeXMm,
      probeDirection: mod.initialProbeDir,
      couplantQuality: 0.95,
      xrayReveal: mod.initialXrayReveal,
      userMarks: [],
    });
  }, []);

  // Select a lesson from the top Instructor bar (in either Demo or Practice mode)
  const handleSelectLesson = useCallback(
    (lesson: DemoCourseLesson, targetMode: CoachMode) => {
      setActiveLessonId(lesson.moduleId);
      setActiveModuleId(lesson.moduleId);
      if (targetMode === 'demo') {
        setCoachMode('demo');
        applyDemoStep(lesson, 0);
        setAutoPlay(true); // Play full video explanation automatically!
      } else {
        setAutoPlay(false);
        const mod = TRAINING_MODULES.find((m) => m.id === lesson.moduleId);
        if (mod) handleLoadPracticeModule(mod);
      }
    },
    [applyDemoStep, handleLoadPracticeModule]
  );

  const handleStartPracticeForCurrentLesson = useCallback(() => {
    const mod = TRAINING_MODULES.find((m) => m.id === activeLesson.moduleId) ?? activeModule;
    handleLoadPracticeModule(mod);
  }, [activeLesson.moduleId, activeModule, handleLoadPracticeModule]);

  const handleBackToDemo = useCallback(() => {
    setCoachMode('demo');
    applyDemoStep(activeLesson, 0);
    setAutoPlay(true); // Play full explanation from Step 1 to end!
  }, [activeLesson, applyDemoStep]);

  // Instrument handlers
  const handleGainDelta = useCallback((dir: 1 | -1) => {
    setState((prev) => adjustGain(prev, dir));
  }, []);

  const handleGainStepCycle = useCallback(() => {
    setState((prev) => cycleGainStep(prev));
  }, []);

  const handleRightKnobDelta = useCallback((dir: 1 | -1, coarse = false) => {
    setState((prev) => {
      if (!prev.poweredOn) return prev;
      if (prev.level === 2 || prev.navFocus === 'GROUP') {
        return shiftFunctionGroup(prev, dir);
      }
      if (prev.isEditingParam) {
        return adjustActiveParam(prev, dir, coarse);
      }
      const nextIdx = (prev.activeParamIdx + dir + 4) % 4;
      return { ...prev, activeParamIdx: nextIdx, navFocus: 'FUNCTION' };
    });
  }, []);

  const handleSelectConfirm = useCallback(() => {
    setState((prev) => handleSelectorConfirm(prev, liveFrame));
  }, [liveFrame]);

  const handleSelectParamCell = useCallback(
    (idx: number) => {
      setState((prev) => {
        if (!prev.poweredOn) return prev;
        const params = getGroupParams(prev);
        const item = params[idx];
        if (item?.isAction) {
          return handleSelectorConfirm(
            { ...prev, activeParamIdx: idx, navFocus: 'FUNCTION' },
            liveFrame
          );
        }
        if (prev.activeParamIdx === idx && prev.navFocus !== 'GROUP') {
          const nextEdit = !prev.isEditingParam;
          return { ...prev, isEditingParam: nextEdit, navFocus: nextEdit ? 'VALUE' : 'FUNCTION' };
        }
        return { ...prev, activeParamIdx: idx, isEditingParam: true, navFocus: 'VALUE' };
      });
    },
    [liveFrame]
  );

  const handleSelectGroup = useCallback((grp: FunctionGroup) => {
    setState((prev) => {
      if (!prev.poweredOn) return prev;
      if (prev.level === 2) {
        return {
          ...prev,
          activeGroup: grp,
          activeParamIdx: 0,
          isEditingParam: false,
          navFocus: 'GROUP',
          level2FocusCell: { col: 0, row: 0 },
        };
      }
      const inCalSub = prev.calSubMenuOpen || isCalSubGroup(prev.activeGroup);
      // Clicking CAL while inside CAL sub-menu returns to Main Level 1 bar!
      if (grp === 'CAL' && inCalSub) {
        return {
          ...prev,
          calSubMenuOpen: false,
          activeGroup: 'CAL',
          activeParamIdx: 0,
          isEditingParam: false,
          navFocus: 'GROUP',
          statusBanner: 'Barra principal Nivel 1',
        };
      }
      // Clicking CAL a second time (when already on CAL) enters CAL sub-menu (AUTOCAL/AUTOANG/BLOCK/TRIGO)!
      if (grp === 'CAL' && prev.activeGroup === 'CAL' && !inCalSub) {
        return {
          ...prev,
          calSubMenuOpen: true,
          activeGroup: 'AUTOCAL',
          activeParamIdx: 0,
          isEditingParam: false,
          navFocus: 'FUNCTION',
          statusBanner: 'Submenú CAL: AUTOCAL · AUTOANG · BLOCK · TRIGO',
        };
      }
      const nextCalSub = isCalSubGroup(grp);
      return {
        ...prev,
        calSubMenuOpen: nextCalSub,
        activeGroup: grp,
        activeParamIdx: 0,
        isEditingParam: false,
        navFocus: 'FUNCTION',
      };
    });
  }, []);

  const handleJumpToMenu = useCallback((level: OperatingLevel, group: FunctionGroup) => {
    setState((prev) => ({
      ...prev,
      poweredOn: true,
      level,
      calSubMenuOpen: level === 1 && isCalSubGroup(group),
      activeGroup: group,
      activeParamIdx: 0,
      isEditingParam: false,
      zoomMode: false,
      level2FocusCell: { col: 0, row: 0 },
      navFocus: level === 1 ? 'FUNCTION' : 'GROUP',
      statusBanner:
        level === 2
          ? `Nivel 2 → ${group} (pulsa HOME para volver al A-Scan)`
          : `Menú abierto: ${group === 'TRIG' ? 'TRIGO' : group}`,
    }));
  }, []);

  const handleFKeyPress = useCallback(
    (keyNum: 1 | 2 | 3 | 4) => {
      setState((prev) => {
        if (!prev.poweredOn) return prev;
        if (prev.fKeyMode === 'FUNCTION') {
          const action = prev.fKeyAssignments[keyNum - 1];
          return executeFKeyAction(prev, liveFrame, action);
        }
        // ARROW mode: F1=▲, F2=▼, F3=◄, F4=►
        if (prev.level === 2) {
          const grid = getLevel2Grid(prev);
          let { col, row } = prev.level2FocusCell;
          if (keyNum === 1) {
            row = (row + 3) % 4;
          } else if (keyNum === 2) {
            row = (row + 1) % 4;
          } else if (keyNum === 3) {
            if (col === 0) {
              const gIdx = LEVEL2_GROUPS.indexOf(prev.activeGroup as (typeof LEVEL2_GROUPS)[number]);
              const nextG = LEVEL2_GROUPS[(gIdx - 1 + LEVEL2_GROUPS.length) % LEVEL2_GROUPS.length];
              return { ...prev, activeGroup: nextG, level2FocusCell: { col: 0, row: 0 } };
            }
            col = Math.max(0, col - 1);
          } else if (keyNum === 4) {
            if (col >= grid.length - 1 || grid[col + 1]?.cells.every((c) => c.empty)) {
              const gIdx = LEVEL2_GROUPS.indexOf(prev.activeGroup as (typeof LEVEL2_GROUPS)[number]);
              const nextG = LEVEL2_GROUPS[(gIdx + 1) % LEVEL2_GROUPS.length];
              return { ...prev, activeGroup: nextG, level2FocusCell: { col: 0, row: 0 } };
            }
            col = Math.min(grid.length - 1, col + 1);
          }
          return { ...prev, level2FocusCell: { col, row } };
        }
        // Level 1 ARROW navigation
        if (keyNum === 1) {
          if (prev.isEditingParam) return adjustActiveParam(prev, -1, false);
          return { ...prev, activeParamIdx: (prev.activeParamIdx + 3) % 4, navFocus: 'FUNCTION' };
        }
        if (keyNum === 2) {
          if (prev.isEditingParam) return adjustActiveParam(prev, 1, false);
          return { ...prev, activeParamIdx: (prev.activeParamIdx + 1) % 4, navFocus: 'FUNCTION' };
        }
        const groups = getLevel1VisibleGroups(prev);
        const curIdx = Math.max(0, groups.indexOf(prev.activeGroup as (typeof groups)[number]));
        const nextGrp =
          keyNum === 3
            ? groups[(curIdx - 1 + groups.length) % groups.length]
            : groups[(curIdx + 1) % groups.length];
        return {
          ...prev,
          activeGroup: nextGrp,
          activeParamIdx: 0,
          isEditingParam: false,
          navFocus: 'FUNCTION',
        };
      });
    },
    [liveFrame]
  );

  const handleGateDrag = useCallback(
    (gate: 'A' | 'B', newStartMm: number, newThresholdPct: number) => {
      setState((prev) =>
        gate === 'A'
          ? {
              ...prev,
              gateA: { ...prev.gateA, startMm: newStartMm, thresholdPct: newThresholdPct },
            }
          : {
              ...prev,
              gateB: {
                ...prev.gateB,
                enabled: true,
                startMm: newStartMm,
                thresholdPct: newThresholdPct,
              },
            }
      );
    },
    []
  );

  const handleQuickAuto80 = useCallback(() => {
    setState((prev) => {
      if (!prev.poweredOn) return prev;
      if (!liveFrame.gateA.triggered || liveFrame.gateA.amplitudePct < 2) {
        return { ...prev, statusBanner: 'AUTO 80%: Sin eco en GATE A' };
      }
      const deltaDb = 20 * Math.log10(80 / liveFrame.gateA.amplitudePct);
      const nextGain = Math.max(0, Math.min(110, Math.round((prev.gainDb + deltaDb) * 10) / 10));
      return {
        ...prev,
        gainDb: nextGain,
        statusBanner: `AUTO 80% → Ganancia ajustada a ${nextGain.toFixed(1)} dB`,
      };
    });
  }, [liveFrame]);

  const handleSelectProbe = useCallback((probeId: string) => {
    setBench((prev) => ({ ...prev, probeId }));
    const p = PROBES.find((x) => x.id === probeId);
    if (p) {
      setState((prev) => ({
        ...prev,
        statusBanner: `Palpador conectado: ${p.name}`,
      }));
    }
  }, []);

  const handleSelectSpecimen = useCallback((specimenId: string) => {
    const spec = SPECIMENS.find((s) => s.id === specimenId);
    if (!spec) return;
    envelopeRef.current.fill(0);
    setBench((prev) => ({
      ...prev,
      specimenId,
      probeXMm: Math.min(spec.widthMm - 15, Math.max(20, Math.round(spec.widthMm * 0.35))),
      xrayReveal: spec.category === 'calibration' ? true : prev.xrayReveal,
    }));
    setState((prev) => ({
      ...prev,
      thicknessMm: spec.isIIWV1 ? 25 : spec.thicknessMm,
      statusBanner: `Probeta cargada: ${spec.shortName}`,
    }));
  }, []);

  const handleQuickCalibrateForSandbox = useCallback(() => {
    const trueVel = probe.waveMode === 'L' ? specimen.velL : specimen.velS;
    setState((prev) => ({
      ...prev,
      velocityMs: trueVel,
      velocityLabel: probe.waveMode === 'L' ? 'ACERO L' : 'ACERO S',
      probeDelayUs: probe.trueDelayUs,
      dual: probe.type === 'dual',
      probeAngleDeg: probe.type === 'angle' ? probe.nominalAngleDeg : 0,
      xValueMm: probe.xValueMm,
      thicknessMm: specimen.isIIWV1 ? 25 : specimen.thicknessMm,
      colorLeg: probe.type === 'angle',
      measPreset: probe.type === 'angle' ? 'ANGLE' : 'NORMAL',
      statusBanner: `Calibración exacta aplicada (${trueVel} m/s, Delay ${probe.trueDelayUs.toFixed(2)} µs)`,
    }));
  }, [probe, specimen]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleGainDelta(1);
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleGainDelta(-1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        handleRightKnobDelta(1, e.shiftKey);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        handleRightKnobDelta(-1, e.shiftKey);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setBench((prev) => ({
          ...prev,
          probeXMm: Math.max(4, Math.round((prev.probeXMm - (e.shiftKey ? 5 : 1)) * 10) / 10),
        }));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setBench((prev) => ({
          ...prev,
          probeXMm: Math.min(
            specimen.widthMm - 4,
            Math.round((prev.probeXMm + (e.shiftKey ? 5 : 1)) * 10) / 10
          ),
        }));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSelectConfirm();
      } else if (e.key === 'Escape') {
        setMenuMapOpen(false);
        setState((prev) => handleHomeShort(prev));
      } else if (e.key.toLowerCase() === 'f') {
        setState((prev) => ({ ...prev, frozen: !prev.frozen }));
      } else if (e.key.toLowerCase() === 'z') {
        setState((prev) => ({ ...prev, zoomMode: !prev.zoomMode }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGainDelta, handleRightKnobDelta, handleSelectConfirm, specimen.widthMm]);

  const practiceDoneCount = activeModule.steps.filter((s) => completedSteps[s.id]).length;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Slim Industrial Header */}
      <header className="px-3 sm:px-4 py-2 bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-700 flex items-center justify-center shadow-lg">
            <Waves className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white leading-tight">
              Simulador <span className="text-sky-400">Krautkrämer USM 36</span>
            </h1>
            <p className="text-[11px] text-slate-400 leading-tight hidden sm:block">
              Capacitación Guiada de Calibración y Ultrasonido (UT) en Acero
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMenuMapOpen(true)}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/60 text-xs font-bold flex items-center gap-1.5 transition-colors"
            title="Ver todos los menús de Nivel 1 y Nivel 2 del USM 36 y saltar directamente a cualquiera"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Mapa de Menús</span>
          </button>

          <button
            type="button"
            onClick={() => setShowMobileTutor((v) => !v)}
            className="lg:hidden px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow"
          >
            <GraduationCap className="w-4 h-4" />
            <span>{showMobileTutor ? 'Ocultar Checklist' : 'Checklist / Manual'}</span>
          </button>

          <span className="hidden md:inline-block px-2 py-1 rounded bg-slate-800 border border-slate-700 text-[11px] font-mono text-slate-300">
            ISO 2400 · ASME DAC · AWS D1.1
          </span>
        </div>
      </header>

      {/* Live UT Level III Instructor (Ing. Carlos): Explains Calibration Step-by-Step on Screen + Switch to Practice! */}
      <InstructorCoach
        mode={coachMode}
        activeLesson={activeLesson}
        demoStepIdx={demoStepIdx}
        autoPlay={autoPlay}
        practiceModule={activeModule}
        currentPracticeStep={currentPracticeStep}
        practiceDoneCount={practiceDoneCount}
        showSpotlight={showSpotlight}
        onSelectLesson={handleSelectLesson}
        onSelectDemoStep={(idx) => {
          applyDemoStep(activeLesson, idx);
        }}
        onDemoPrev={() => {
          setAutoPlay(false);
          applyDemoStep(activeLesson, Math.max(0, demoStepIdx - 1));
        }}
        onDemoNext={() => {
          setAutoPlay(false);
          applyDemoStep(activeLesson, Math.min(activeLesson.steps.length - 1, demoStepIdx + 1));
        }}
        onToggleAutoPlay={() => {
          setAutoPlay((v) => {
            if (!v && demoStepIdx >= activeLesson.steps.length - 1) {
              applyDemoStep(activeLesson, 0);
            }
            return !v;
          });
        }}
        onStartPractice={handleStartPracticeForCurrentLesson}
        onBackToDemo={handleBackToDemo}
        onResetPractice={() => handleLoadPracticeModule(activeModule)}
        onToggleSpotlight={() => setShowSpotlight((v) => !v)}
        onVoiceEnabledChange={setVoiceActive}
        onNarrationFinished={handleNarrationFinished}
      />

      {/* Main Responsive Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_385px] gap-3 items-start">
        {showMobileTutor && (
          <div className="lg:hidden">
            <TutorPanel
              state={state}
              bench={bench}
              frame={liveFrame}
              probe={probe}
              specimen={specimen}
              activeModuleId={activeModuleId}
              completedSteps={completedSteps}
              onLoadModule={handleLoadPracticeModule}
              onQuickCalibrateForSandbox={handleQuickCalibrateForSandbox}
            />
          </div>
        )}

        {/* Left Column: Virtual USM 36 Instrument + Interactive Steel Bench */}
        <div className="space-y-3 min-w-0">
          <USM36Instrument
            state={state}
            frame={liveFrame}
            envelopeBuffer={envelopeRef.current}
            onGainDelta={handleGainDelta}
            onGainStepCycle={handleGainStepCycle}
            onRightKnobDelta={handleRightKnobDelta}
            onSelectConfirm={handleSelectConfirm}
            onToggleZoom={() => setState((prev) => ({ ...prev, zoomMode: !prev.zoomMode }))}
            onToggleFreeze={() => setState((prev) => ({ ...prev, frozen: !prev.frozen }))}
            onHomeShort={() => setState((prev) => handleHomeShort(prev))}
            onHomeLong={() => setState((prev) => toggleOperatingLevel(prev))}
            onTogglePower={() =>
              setState((prev) => {
                // Authentic FREEZE + ON Reset if powering back on while Freeze was engaged
                if (!prev.poweredOn && prev.frozen) {
                  return performFreezeOnReset();
                }
                return {
                  ...prev,
                  poweredOn: !prev.poweredOn,
                  frozen: !prev.poweredOn ? false : prev.frozen,
                  statusBanner: !prev.poweredOn ? 'USM 36 Iniciado' : null,
                };
              })
            }
            onFreezeOnReset={() => {
              envelopeRef.current.fill(0);
              frozenFrameRef.current = null;
              setState(performFreezeOnReset());
            }}
            onSelectGroup={handleSelectGroup}
            onSelectParamCell={handleSelectParamCell}
            onLevel2CellAction={(updater, colIdx, rowIdx) =>
              setState((prev) => ({
                ...updater(prev),
                level2FocusCell: { col: colIdx, row: rowIdx },
              }))
            }
            onGateDrag={handleGateDrag}
            onQuickAuto80={handleQuickAuto80}
            onFKeyPress={handleFKeyPress}
            highlightTarget={activeHighlight}
            highlightCells={activeHighlightCells}
          />

          <AcousticBench
            bench={bench}
            probe={probe}
            specimen={specimen}
            frame={liveFrame}
            onChangeBench={(patch) => setBench((prev) => ({ ...prev, ...patch }))}
            onSelectProbe={handleSelectProbe}
            onSelectSpecimen={handleSelectSpecimen}
          />
        </div>

        {/* Right Column: Practice Checklist, Manual Reference & UT Diagnostics */}
        <div className="hidden lg:block lg:sticky lg:top-3 lg:h-[calc(100vh-140px)]">
          <TutorPanel
            state={state}
            bench={bench}
            frame={liveFrame}
            probe={probe}
            specimen={specimen}
            activeModuleId={activeModuleId}
            completedSteps={completedSteps}
            onLoadModule={handleLoadPracticeModule}
            onQuickCalibrateForSandbox={handleQuickCalibrateForSandbox}
          />
        </div>
      </main>

      {/* Interactive Level 1 & Level 2 USM 36 Menu Map Modal */}
      <MenuMapModal
        open={menuMapOpen}
        onClose={() => setMenuMapOpen(false)}
        onJumpToMenu={handleJumpToMenu}
      />
    </div>
  );
}

export default App;
