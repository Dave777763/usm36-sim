import React, { useRef } from 'react';
import {
  BatteryCharging,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Home,
  Maximize2,
  Power,
  Snowflake,
} from 'lucide-react';
import {
  fmtNumber,
  getGroupDisplayLabel,
  getGroupParams,
  getLevel1VisibleGroups,
  getLevel2Grid,
  isCalSubGroup,
  LEVEL2_GROUPS,
} from '../engine/usm36Controller';
import type {
  FunctionGroup,
  ReadingType,
  SimulationFrame,
  USM36State,
} from '../types/usm36';
import type { HighlightCellsSpec } from '../data/demoWalkthroughs';
import { AScanCanvas } from './AScanCanvas';

interface USM36InstrumentProps {
  state: USM36State;
  frame: SimulationFrame;
  envelopeBuffer: Float32Array;
  onGainDelta: (dir: 1 | -1) => void;
  onGainStepCycle: () => void;
  onRightKnobDelta: (dir: 1 | -1, coarse?: boolean) => void;
  onSelectConfirm: () => void;
  onToggleZoom: () => void;
  onToggleFreeze: () => void;
  onHomeShort: () => void;
  onHomeLong: () => void;
  onTogglePower: () => void;
  onFreezeOnReset: () => void;
  onSelectGroup: (group: FunctionGroup) => void;
  onSelectParamCell: (idx: number) => void;
  onLevel2CellAction: (updater: (s: USM36State) => USM36State, colIdx: number, rowIdx: number) => void;
  onGateDrag: (gate: 'A' | 'B', newStartMm: number, newThresholdPct: number) => void;
  onQuickAuto80: () => void;
  onFKeyPress: (keyNum: 1 | 2 | 3 | 4) => void;
  highlightTarget?: string | null;
  highlightCells?: HighlightCellsSpec | null;
}

/** Realistic ribbed rotary thumbwheel (supports mouse wheel + vertical drag + buttons) */
const RotaryThumbwheel: React.FC<{
  label: string;
  sublabel: string;
  onStep: (dir: 1 | -1, coarse?: boolean) => void;
  accent?: 'amber' | 'sky';
}> = ({ label, sublabel, onStep, accent = 'sky' }) => {
  const dragStartY = useRef<number | null>(null);
  const accumPx = useRef<number>(0);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const dir: 1 | -1 = e.deltaY < 0 ? 1 : -1;
    onStep(dir, e.shiftKey);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    dragStartY.current = e.clientY;
    accumPx.current = 0;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartY.current === null) return;
    const dy = dragStartY.current - e.clientY;
    dragStartY.current = e.clientY;
    accumPx.current += dy;
    const threshold = 10;
    while (Math.abs(accumPx.current) >= threshold) {
      const dir: 1 | -1 = accumPx.current > 0 ? 1 : -1;
      onStep(dir, e.shiftKey);
      accumPx.current -= dir * threshold;
    }
  };

  const handlePointerUp = () => {
    dragStartY.current = null;
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <button
        type="button"
        onClick={(e) => onStep(1, e.shiftKey)}
        className="w-8 h-6 rounded bg-slate-700 hover:bg-slate-600 active:bg-slate-500 text-slate-200 flex items-center justify-center border border-slate-500 shadow-inner text-xs font-bold"
        title={`Subir ${label} (Shift = paso grueso)`}
      >
        +
      </button>
      <div
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`w-9 h-28 rounded-md border-2 cursor-ns-resize shadow-inner flex flex-col justify-between py-1 px-1 transition-colors ${
          accent === 'amber'
            ? 'bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 border-amber-500/60 hover:border-amber-400'
            : 'bg-gradient-to-b from-slate-300 via-slate-400 to-slate-500 border-sky-500/60 hover:border-sky-400'
        }`}
        title={`Rueda ${label}: arrastra arriba/abajo o usa la rueda del ratón (Shift = ajuste grueso)`}
      >
        {Array.from({ length: 13 }).map((_, idx) => (
          <div
            key={idx}
            className="w-full h-[3px] rounded-full bg-slate-700/80 border-b border-white/40"
          />
        ))}
      </div>
      <button
        type="button"
        onClick={(e) => onStep(-1, e.shiftKey)}
        className="w-8 h-6 rounded bg-slate-700 hover:bg-slate-600 active:bg-slate-500 text-slate-200 flex items-center justify-center border border-slate-500 shadow-inner text-xs font-bold"
        title={`Bajar ${label} (Shift = paso grueso)`}
      >
        −
      </button>
      <div className="text-[9px] font-bold tracking-wider text-slate-300 text-center leading-tight mt-0.5">
        {label}
        <div className="text-[8px] font-normal text-slate-400">{sublabel}</div>
      </div>
    </div>
  );
};

interface MeasCell {
  label: string;
  value: string;
  unit: string;
  triggered: boolean;
  border: 'green' | 'blue' | 'amber' | 'slate';
}

function formatReadingSlot(
  slot: ReadingType,
  state: USM36State,
  frame: SimulationFrame
): MeasCell {
  const u = state.units;
  const sep = state.decimalSeparator;
  const unitL = u === 'in' ? 'in' : 'mm';
  const fmtL = (mm: number | null) => {
    if (mm === null) return '-----';
    return u === 'in' ? fmtNumber(mm / 25.4, 3, sep) : fmtNumber(mm, 2, sep);
  };

  switch (slot) {
    case 'SA':
      return {
        label: 'SA/',
        value: fmtL(frame.gateA.soundPathMm),
        unit: unitL,
        triggered: frame.gateA.triggered,
        border: 'green',
      };
    case 'PA':
      return {
        label: 'PA/',
        value: fmtL(frame.gateA.projDistMm),
        unit: unitL,
        triggered: frame.gateA.projDistMm !== null,
        border: 'green',
      };
    case 'DA':
      return {
        label: 'DA/',
        value: state.probeAngleDeg > 0 ? fmtL(frame.gateA.depthMm) : '-----',
        unit: unitL,
        triggered: state.probeAngleDeg > 0 && frame.gateA.depthMm !== null,
        border: 'green',
      };
    case 'RA':
      return {
        label: 'RA/',
        value: fmtL(frame.gateA.redProjDistMm),
        unit: unitL,
        triggered: frame.gateA.redProjDistMm !== null,
        border: 'green',
      };
    case 'LA':
      return {
        label: 'LA',
        value: frame.gateA.leg !== null ? `${frame.gateA.leg}` : '-----',
        unit: '',
        triggered: frame.gateA.leg !== null,
        border: 'green',
      };
    case 'A%A':
      return {
        label: 'A%A',
        value: frame.gateA.triggered ? `${Math.round(frame.gateA.amplitudePct)}` : '---',
        unit: '%',
        triggered: frame.gateA.triggered,
        border: 'green',
      };
    case 'SB':
      return {
        label: 'SB/',
        value: fmtL(frame.gateB.soundPathMm),
        unit: unitL,
        triggered: frame.gateB.triggered,
        border: 'blue',
      };
    case 'A%B':
      return {
        label: 'A%B',
        value: frame.gateB.triggered ? `${Math.round(frame.gateB.amplitudePct)}` : '---',
        unit: '%',
        triggered: frame.gateB.triggered,
        border: 'blue',
      };
    case 'SBA':
      return {
        label: 'SBA',
        value: fmtL(frame.sbaMm),
        unit: unitL,
        triggered: frame.sbaMm !== null,
        border: 'slate',
      };
    case 'dBrA':
      return {
        label: 'dBrA',
        value:
          frame.gateA.dBrDb !== null
            ? `${frame.gateA.dBrDb >= 0 ? '+' : ''}${fmtNumber(frame.gateA.dBrDb, 1, sep)}`
            : '----',
        unit: 'dB',
        triggered: frame.gateA.dBrDb !== null,
        border: 'amber',
      };
    case 'A%rA':
      return {
        label: 'A%rA',
        value: frame.gateA.aPctRef !== null ? `${Math.round(frame.gateA.aPctRef)}` : '---',
        unit: '%',
        triggered: frame.gateA.aPctRef !== null,
        border: 'amber',
      };
    case 'B REF':
      return {
        label: 'B REF',
        value: state.awsBRefDb !== null ? fmtNumber(state.awsBRefDb, 1, sep) : '---',
        unit: 'dB',
        triggered: state.awsBRefDb !== null,
        border: 'amber',
      };
    case 'AWS D':
      return {
        label: 'AWS D',
        value:
          state.awsDRatingDb !== null
            ? `${state.awsDRatingDb >= 0 ? '+' : ''}${fmtNumber(state.awsDRatingDb, 1, sep)}`
            : '---',
        unit: 'dB',
        triggered: state.awsDRatingDb !== null,
        border: 'amber',
      };
    case 'N/A':
    default:
      return {
        label: '',
        value: '-----',
        unit: '',
        triggered: false,
        border: 'slate',
      };
  }
}

function getEffectiveReadingSlots(state: USM36State): ReadingType[] {
  const count = state.resultsMode === 'LARGE' ? 4 : 6;
  // Use the user's configured readingSlots from EVAL -> RESULTS 1 / RESULTS 2!
  // If an evaluation preset like DAC or AWS is active and the user hasn't customized slots,
  // make sure key evaluation metrics are visible automatically.
  const slots = [...state.readingSlots];
  if (state.measPreset === 'DAC' && !slots.includes('dBrA')) {
    const dacSlots: ReadingType[] = ['SA', 'A%A', 'dBrA', 'A%rA', 'SB', 'A%B'];
    return dacSlots.slice(0, count);
  }
  if (state.measPreset === 'AWS' && !slots.includes('AWS D')) {
    const awsSlots: ReadingType[] = ['SA', 'A%A', 'DA', 'AWS D', 'RA', 'B REF'];
    return awsSlots.slice(0, count);
  }
  return slots.slice(0, count);
}

export const USM36Instrument: React.FC<USM36InstrumentProps> = ({
  state,
  frame,
  envelopeBuffer,
  onGainDelta,
  onGainStepCycle,
  onRightKnobDelta,
  onSelectConfirm,
  onToggleZoom,
  onToggleFreeze,
  onHomeShort,
  onHomeLong,
  onTogglePower,
  onFreezeOnReset,
  onSelectGroup,
  onSelectParamCell,
  onLevel2CellAction,
  onGateDrag,
  onQuickAuto80,
  onFKeyPress,
  highlightTarget,
  highlightCells,
}) => {
  const selectorHoldTimer = useRef<number | null>(null);
  const homeHoldTimer = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);

  const params = getGroupParams(state);
  const level2Cols = state.level === 2 ? getLevel2Grid(state) : [];
  const effectiveSlots = getEffectiveReadingSlots(state);
  const measCells = effectiveSlots.map((slot) => formatReadingSlot(slot, state, frame));
  const groups: FunctionGroup[] =
    state.level === 1 ? getLevel1VisibleGroups(state) : LEVEL2_GROUPS;

  const pulseRing = 'ring-4 ring-red-500 animate-pulse shadow-[0_0_18px_rgba(239,68,68,0.85)]';
  const redConfigBox =
    'ring-[2.5px] ring-inset ring-red-500 shadow-[inset_0_0_12px_rgba(239,68,68,0.45),0_0_10px_rgba(239,68,68,0.75)] z-10';

  const isScheme1 = state.colorScheme === 'SCHEME 1';
  const isLightLcd = state.colorScheme === 'CLASSIC';
  const inCalSubMenu = state.calSubMenuOpen || isCalSubGroup(state.activeGroup);

  const handleSelectorDown = () => {
    holdTriggeredRef.current = false;
    selectorHoldTimer.current = window.setTimeout(() => {
      holdTriggeredRef.current = true;
      onToggleZoom();
    }, 480);
  };
  const handleSelectorUp = () => {
    if (selectorHoldTimer.current) {
      clearTimeout(selectorHoldTimer.current);
      selectorHoldTimer.current = null;
    }
    if (!holdTriggeredRef.current) {
      onSelectConfirm();
    }
  };

  const handleHomeDown = () => {
    holdTriggeredRef.current = false;
    homeHoldTimer.current = window.setTimeout(() => {
      holdTriggeredRef.current = true;
      onHomeLong();
    }, 480);
  };
  const handleHomeUp = () => {
    if (homeHoldTimer.current) {
      clearTimeout(homeHoldTimer.current);
      homeHoldTimer.current = null;
    }
    if (!holdTriggeredRef.current) {
      onHomeShort();
    }
  };

  const borderClass = (b: MeasCell['border']) => {
    if (isScheme1) return 'border-[#22ff55]/80';
    if (b === 'green') return 'border-emerald-600/80';
    if (b === 'blue') return 'border-blue-600/80';
    if (b === 'amber') return 'border-amber-500/80';
    return isLightLcd ? 'border-slate-400' : 'border-slate-600';
  };

  const isPinkTab = (grp: FunctionGroup) =>
    grp === 'dB REF' || grp === 'CAL' || grp === 'DAC/TCG' || grp === 'AWS D1.1';

  // Highlight mapping: if a lesson spotlights AUTOCAL/TRIG while on main bar, spotlight CAL!
  const isTabHighlighted = (grp: FunctionGroup) => {
    if (!highlightTarget) return false;
    if (highlightTarget === grp) return true;
    if (!inCalSubMenu && grp === 'CAL' && (highlightTarget === 'AUTOCAL' || highlightTarget === 'TRIG')) {
      return true;
    }
    return false;
  };

  const brightnessFilter = `brightness(${0.6 + (state.brightness / 10) * 0.45})`;

  return (
    <div className="relative rounded-2xl bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-3 sm:p-4 shadow-2xl border-2 border-slate-600 select-none">
      {/* Rugged rubber corner bumpers */}
      <div className="pointer-events-none absolute -top-1 -left-1 w-8 h-8 rounded-tl-2xl border-t-4 border-l-4 border-slate-950/90" />
      <div className="pointer-events-none absolute -top-1 -right-1 w-8 h-8 rounded-tr-2xl border-t-4 border-r-4 border-slate-950/90" />
      <div className="pointer-events-none absolute -bottom-1 -left-1 w-8 h-8 rounded-bl-2xl border-b-4 border-l-4 border-slate-950/90" />
      <div className="pointer-events-none absolute -bottom-1 -right-1 w-8 h-8 rounded-br-2xl border-b-4 border-r-4 border-slate-950/90" />

      {/* Top instrument brand plate (Authentic Waygate Technologies / Krautkrämer USM 36!) */}
      <div className="flex items-center justify-between px-2 pb-2 mb-1.5 border-b border-orange-500/40">
        <div className="flex items-center gap-2">
          {/* Waygate hexagonal mark */}
          <div className="w-6 h-6 rounded bg-slate-200 text-slate-900 font-black text-[10px] flex items-center justify-center shadow border border-slate-400">
            <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-slate-900 stroke-[2.2]">
              <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" />
              <polyline points="12,2 12,12 21,7" />
              <line x1="12" y1="12" x2="3" y2="17" />
            </svg>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-slate-100">
              Waygate <span className="font-normal text-slate-300">Technologies</span>
            </span>
            <span className="hidden sm:inline text-slate-500">·</span>
            <span className="hidden sm:inline text-xs sm:text-sm font-bold tracking-wide">
              <span className="text-orange-400">Krautkrämer</span>{' '}
              <span className="text-slate-100">USM 36</span>
            </span>
            <span className="ml-1 hidden md:inline text-[10px] px-1.5 py-0.5 rounded bg-slate-900/90 text-emerald-300 border border-emerald-500/40 font-mono">
              NIVEL {state.level}
              {state.level === 1 && inCalSubMenu ? ' · CAL' : ''}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Alarm LED */}
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-300">
            <span
              className={`w-2.5 h-2.5 rounded-full border ${
                state.poweredOn && frame.gateA.triggered
                  ? 'bg-red-500 border-red-300 shadow-[0_0_8px_#ef4444]'
                  : 'bg-slate-950 border-slate-600'
              }`}
            />
            <span className="hidden md:inline">ALARM A</span>
          </div>
          <button
            type="button"
            onClick={onToggleZoom}
            className={`text-[10px] px-2 py-0.5 rounded border font-semibold flex items-center gap-1 transition-colors ${
              state.zoomMode
                ? 'bg-sky-500 text-slate-950 border-sky-300'
                : 'bg-slate-900 text-slate-300 border-slate-600 hover:border-slate-400'
            }`}
            title="Zoom A-Scan (equivale a mantener pulsado ✓)"
          >
            <Maximize2 className="w-3 h-3" />
            ZOOM
          </button>
          <button
            type="button"
            onClick={onFreezeOnReset}
            className="text-[10px] px-2 py-0.5 rounded border bg-slate-900 text-rose-300 border-rose-500/50 hover:border-rose-400 hover:bg-rose-950/50 font-semibold transition-colors"
            title="FREEZE + ON: Reinicio de fábrica del USM 36 (paso 1 de calibración)"
          >
            FREEZE+ON RESET
          </button>
          <button
            type="button"
            onClick={onHomeLong}
            className={`text-[10px] px-2 py-0.5 rounded border font-semibold transition-colors ${
              state.level === 2
                ? 'bg-emerald-400 text-slate-950 border-emerald-200 font-extrabold'
                : 'bg-slate-900 text-slate-300 border-slate-600 hover:border-amber-400 hover:text-amber-300'
            }`}
            title="Alternar Nivel Operativo 1 (A-Scan) ↔ Nivel 2 (FILES / EVAL / CONFIG1-4)"
          >
            {state.level === 2 ? 'VOLVER A-SCAN' : 'MENÚ NIVEL 2'}
          </button>
        </div>
      </div>

      {/* Main Body: Left Rotary + Left ✓ | LCD Screen | Right ✓ + Right Rotary */}
      <div className="grid grid-cols-[auto_1fr_auto] gap-2 sm:gap-3 items-center">
        {/* Left side controls: GAIN rotary wheel + Left Selector ✓ */}
        <div
          className={`flex items-center gap-1.5 rounded-xl p-0.5 transition-all ${
            highlightTarget === 'GAIN' ? pulseRing : ''
          }`}
        >
          <RotaryThumbwheel
            label="GAIN"
            sublabel={`${(state.gainStep === 10 ? state.userGainStep : state.gainStep).toFixed(1)} dB`}
            onStep={(dir) => onGainDelta(dir)}
            accent="amber"
          />
          <button
            type="button"
            onMouseDown={handleSelectorDown}
            onMouseUp={handleSelectorUp}
            className="w-8 h-14 rounded-lg bg-gradient-to-b from-slate-200 to-slate-300 hover:from-white hover:to-slate-200 active:scale-95 text-slate-900 border-2 border-slate-500 shadow flex flex-col items-center justify-center"
            title="Tecla Selectora ✓ (Clic = Seleccionar/Confirmar | Mantener = Zoom)"
          >
            <Check className="w-4 h-4 stroke-[3]" />
          </button>
        </div>

        {/* Central USM 36 High-Res LCD Display */}
        <div
          style={{ filter: state.poweredOn ? brightnessFilter : undefined }}
          className={`min-w-0 rounded-lg border-[3px] border-slate-950 shadow-inner overflow-hidden flex flex-col ${
            isScheme1
              ? 'bg-[#082555] text-[#22ff55]'
              : isLightLcd
                ? 'bg-slate-100 text-slate-900'
                : 'bg-slate-950 text-slate-100'
          }`}
        >
          {/* Top Measurement Bar — shown ONLY in Level 1 (in Level 2 real machine uses full screen for 4x4 grid!) */}
          {state.level === 1 && (
            <div
              className={`grid grid-cols-[106px_1fr_32px] border-b ${
                isScheme1
                  ? 'bg-[#07214c] border-[#22ff55]/85'
                  : isLightLcd
                    ? 'bg-white border-slate-400'
                    : 'bg-slate-900 border-slate-700'
              }`}
            >
              {/* GAIN box */}
              <button
                type="button"
                onClick={onGainStepCycle}
                className={`px-2 py-1 text-left border-r transition-colors relative ${
                  isScheme1
                    ? 'border-[#22ff55]/85 hover:bg-[#0e3674]'
                    : isLightLcd
                      ? 'border-slate-400 hover:bg-amber-50'
                      : 'border-slate-700 hover:bg-slate-800'
                } ${highlightCells?.gain || highlightTarget === 'GAIN' ? redConfigBox : ''}`}
                title="Haz clic para cambiar el incremento de dB (0.2 / 1.0 / 2.0 / 6.0 / USER dB)"
              >
                <div className="flex items-center justify-between text-[10px] font-bold leading-none">
                  <span>GAIN</span>
                  <span
                    className={`px-1 rounded font-mono font-extrabold ${
                      isScheme1
                        ? 'text-[#22ff55]'
                        : isLightLcd
                          ? 'bg-amber-200 text-amber-950 border border-amber-400/70'
                          : 'bg-amber-500/25 text-amber-300'
                    }`}
                  >
                    {fmtNumber(
                      state.gainStep === 10 ? state.userGainStep : state.gainStep,
                      1,
                      state.decimalSeparator
                    )}
                  </span>
                </div>
                <div className="text-[15px] font-black font-mono leading-tight tracking-tight text-right">
                  {state.poweredOn
                    ? fmtNumber(state.gainDb, 1, state.decimalSeparator)
                    : '--.-'}
                  <span className="text-[10px] font-bold ml-0.5">dB</span>
                </div>
                {state.dbRefMode && state.dbRefBaseGain !== null && (
                  <div className="text-[8.5px] font-mono text-amber-300 font-bold leading-none text-right">
                    REF {state.gainDb - state.dbRefBaseGain >= 0 ? '+' : ''}
                    {fmtNumber(state.gainDb - state.dbRefBaseGain, 1, state.decimalSeparator)}
                  </div>
                )}
              </button>

              {/* Measurement Bar: 4 LARGE boxes (exact real photo layout!) OR 6 MEAS 2x3 grid */}
              {state.resultsMode === 'LARGE' ? (
                <div className="grid grid-cols-4 gap-[2px] p-[2px]">
                  {measCells.map((cell, idx) => {
                    const isPrimaryFilled = isScheme1 && idx === 0 && cell.triggered && state.poweredOn;
                    return (
                      <div
                        key={idx}
                        className={`flex items-stretch justify-between px-1.5 py-0.5 rounded-[2px] border font-mono leading-none overflow-hidden ${borderClass(
                          cell.border
                        )} ${isScheme1 ? 'bg-[#07224d]' : isLightLcd ? 'bg-slate-50' : 'bg-slate-950/90'}`}
                      >
                        <div className="flex flex-col justify-between text-[9px] font-bold opacity-90 pr-1 shrink-0">
                          <span>{cell.label}</span>
                          <span className="text-[8px] opacity-80">{cell.unit}</span>
                        </div>
                        <div
                          className={`flex-1 flex items-center justify-end px-1 rounded-[1px] text-[15px] sm:text-[17px] font-black tracking-tight ${
                            isPrimaryFilled
                              ? 'bg-[#22ff55] text-[#052042]'
                              : isScheme1
                                ? 'text-[#22ff55]'
                                : ''
                          }`}
                        >
                          {state.poweredOn ? cell.value : '-----'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-3 grid-rows-2 gap-[2px] p-[2px]">
                  {measCells.map((cell, idx) => (
                    <div
                      key={idx}
                      className={`flex items-baseline justify-between px-1.5 py-0.5 rounded-[2px] border font-mono leading-none ${borderClass(
                        cell.border
                      )} ${isScheme1 ? 'bg-[#07224d]' : isLightLcd ? 'bg-slate-50' : 'bg-slate-950/90'}`}
                    >
                      <span className="text-[9px] font-bold opacity-80 truncate">{cell.label}</span>
                      <span className="text-[12px] sm:text-[13px] font-extrabold tracking-tight ml-1">
                        {state.poweredOn ? cell.value : '----'}
                        <span className="text-[8px] font-semibold opacity-75 ml-0.5">
                          {cell.unit}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* Battery / Status icon */}
              <div
                className={`flex flex-col items-center justify-center border-l px-1 text-[9px] font-mono ${
                  isScheme1
                    ? 'border-[#22ff55]/85 text-[#22ff55]'
                    : isLightLcd
                      ? 'border-slate-400 text-slate-700'
                      : 'border-slate-700 text-slate-300'
                }`}
              >
                <BatteryCharging
                  className={`w-4 h-4 ${isScheme1 ? 'text-[#22ff55]' : 'text-emerald-500'}`}
                />
                <span>16h</span>
              </div>
            </div>
          )}

          {/* Middle Screen Area: Level 1 (Left Menu + A-Scan) OR Level 2 (Full-Screen 4x4 Table matching real photos!) */}
          <div
            className={`flex relative ${
              state.level === 2 ? 'h-[304px] sm:h-[324px]' : 'h-[258px] sm:h-[278px]'
            }`}
          >
            {state.level === 2 && state.poweredOn ? (
              <div
                className={`flex-1 grid grid-cols-4 h-full overflow-hidden ${
                  isScheme1
                    ? 'bg-gradient-to-b from-[#07214c] via-[#0b316d] to-[#071f46] text-[#22ff55]'
                    : isLightLcd
                      ? 'bg-white text-slate-900'
                      : 'bg-slate-950 text-slate-100'
                }`}
              >
                {level2Cols.map((col, cIdx) => (
                  <div
                    key={cIdx}
                    className={`flex flex-col border-r last:border-r-0 ${
                      isScheme1
                        ? 'border-[#22ff55]/80'
                        : isLightLcd
                          ? 'border-slate-400'
                          : 'border-slate-700'
                    }`}
                  >
                    <div
                      className={`px-1.5 py-1 text-[10px] font-extrabold text-center tracking-wider border-b min-h-[24px] ${
                        isScheme1
                          ? 'bg-[#061d42]/80 border-[#22ff55]/80 text-[#22ff55]'
                          : isLightLcd
                            ? 'bg-slate-200 border-slate-400 text-slate-800'
                            : 'bg-slate-900 border-slate-700 text-sky-300'
                      }`}
                    >
                      {col.header}
                    </div>
                    <div className="flex-1 grid grid-rows-4">
                      {col.cells.map((cell, rIdx) => {
                        const isFocused =
                          !cell.empty &&
                          state.level2FocusCell.col === cIdx &&
                          state.level2FocusCell.row === rIdx;
                        const isConfigHighlighted =
                          !cell.empty &&
                          Boolean(
                            highlightCells?.l2?.some(
                              (hc) =>
                                hc.group === state.activeGroup &&
                                hc.col === cIdx &&
                                hc.row === rIdx
                            )
                          );
                        if (cell.empty) {
                          return (
                            <div
                              key={cell.id}
                              className={`border-b last:border-b-0 ${
                                isScheme1
                                  ? 'border-[#22ff55]/60'
                                  : isLightLcd
                                    ? 'border-slate-300'
                                    : 'border-slate-800'
                              }`}
                            />
                          );
                        }
                        const valColorClass =
                          cell.valueAccent === 'blue'
                            ? 'text-[#3b82f6]'
                            : cell.valueAccent === 'red'
                              ? 'text-rose-400'
                              : isScheme1
                                ? 'text-[#22ff55]'
                                : isLightLcd
                                  ? 'text-slate-900'
                                  : 'text-amber-300';

                        return (
                          <button
                            key={cell.id}
                            type="button"
                            onClick={() => onLevel2CellAction(cell.onClickAction, cIdx, rIdx)}
                            className={`text-left border-b last:border-b-0 flex flex-col justify-between transition-colors overflow-hidden relative ${
                              isScheme1
                                ? 'border-[#22ff55]/75 hover:bg-[#113d82]/70 active:bg-[#164b9c]'
                                : isLightLcd
                                  ? 'border-slate-300 hover:bg-sky-100 active:bg-sky-200'
                                  : 'border-slate-800 hover:bg-slate-800 active:bg-slate-700'
                            } ${isConfigHighlighted || isFocused ? redConfigBox : ''}`}
                          >
                            {/* Authentic top label strip: solid neon green highlight when active cell! */}
                            <div
                              className={`px-1.5 py-0.5 text-[9.5px] sm:text-[10px] font-bold leading-tight truncate w-full ${
                                isFocused
                                  ? isScheme1
                                    ? 'bg-[#22ff55] text-[#052042] font-black'
                                    : 'bg-sky-500 text-slate-950 font-black'
                                  : 'opacity-95'
                              }`}
                            >
                              {cell.label}
                            </div>
                            <div className="px-1.5 pb-1.5 text-right w-full">
                              <div
                                className={`text-[11px] sm:text-[12.5px] font-extrabold font-mono leading-tight truncate ${valColorClass}`}
                              >
                                {cell.value}
                              </div>
                              {cell.subLabel && (
                                <div className="text-[9px] font-mono opacity-85 leading-tight truncate">
                                  {cell.subLabel}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                {/* Status Banner Toast inside Level 2 LCD (top-aligned so bottom tabs & row 4 are never obscured) */}
                {state.statusBanner && (
                  <div className="pointer-events-none absolute top-1 left-2 right-2 z-20 flex justify-center">
                    <div className="px-2.5 py-0.5 rounded bg-slate-950/95 text-[#22ff55] border border-[#22ff55]/70 text-[10px] font-mono shadow-lg max-w-full truncate">
                      {state.statusBanner}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Left Parameter Menu (Hidden in Zoom Mode, §4.2) */}
                {!state.zoomMode && (
                  <div
                    className={`w-[126px] sm:w-[140px] shrink-0 border-r flex flex-col ${
                      isScheme1
                        ? 'bg-[#07214c] border-[#22ff55]/85'
                        : isLightLcd
                          ? 'bg-white border-slate-400'
                          : 'bg-slate-900 border-slate-700'
                    }`}
                  >
                    {/* Mini status icons row (Rectify waveform symbol, Dual, DAC, Env, AGC) */}
                    <div
                      className={`px-1.5 py-0.5 border-b text-[9px] font-mono flex items-center justify-between ${
                        isScheme1
                          ? 'border-[#22ff55]/60 bg-[#061b3e] text-[#22ff55]'
                          : isLightLcd
                            ? 'border-slate-300 bg-slate-50 text-slate-600'
                            : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      <span title="Modo de rectificación">
                        {state.rectify === 'FULL' ? '∧∧' : state.rectify}
                      </span>
                      <span className="flex items-center gap-1">
                        {state.dual && (
                          <span className="px-1 rounded bg-amber-500/25 text-amber-300 font-bold">
                            TR
                          </span>
                        )}
                        {state.dacMode !== 'OFF' && (
                          <span className="px-1 rounded bg-rose-500/25 text-rose-300 font-bold">
                            {state.dacMode}
                          </span>
                        )}
                        {state.envelope && (
                          <span className="px-1 rounded bg-yellow-400/25 text-yellow-200 font-bold">
                            ENV
                          </span>
                        )}
                        {state.agcMode !== 'OFF' && (
                          <span className="px-1 rounded bg-emerald-400/25 text-emerald-200 font-bold">
                            AGC
                          </span>
                        )}
                      </span>
                    </div>

                    {/* 4 stacked parameter cells */}
                    <div className="flex-1 grid grid-rows-4">
                      {params.map((item, idx) => {
                        const isSelected =
                          state.navFocus !== 'GROUP' && state.activeParamIdx === idx;
                        const isEditing = isSelected && state.isEditingParam;
                        const isStepHighlighted = Boolean(highlightCells?.l1?.includes(idx));
                        const showRedFrame = isEditing || isSelected || isStepHighlighted;
                        const valueColor =
                          item.colorClass === 'blue'
                            ? 'text-[#3b82f6]'
                            : item.colorClass === 'red'
                              ? 'text-rose-400'
                              : item.colorClass === 'amber'
                                ? isScheme1
                                  ? 'text-amber-300'
                                  : 'text-amber-600'
                                : isScheme1
                                  ? 'text-[#22ff55]'
                                  : item.colorClass === 'green'
                                    ? 'text-emerald-600'
                                    : isLightLcd
                                      ? 'text-slate-900'
                                      : 'text-sky-300';

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => onSelectParamCell(idx)}
                            className={`text-left border-b last:border-b-0 flex flex-col justify-between transition-all relative overflow-hidden ${
                              isScheme1
                                ? 'border-[#22ff55]/75'
                                : isLightLcd
                                  ? 'border-slate-300'
                                  : 'border-slate-800'
                            } ${
                              showRedFrame
                                ? `${redConfigBox} ${
                                    isScheme1
                                      ? 'bg-[#12458f]/75'
                                      : isLightLcd
                                        ? 'bg-red-50/80'
                                        : 'bg-red-950/35'
                                  }`
                                : isScheme1
                                  ? 'hover:bg-[#0d336d]/70'
                                  : isLightLcd
                                    ? 'hover:bg-slate-100'
                                    : 'hover:bg-slate-800/70'
                            }`}
                          >
                            <div
                              className={`flex items-center justify-between w-full px-1.5 pt-0.5 ${
                                isEditing && isScheme1
                                  ? 'bg-[#22ff55] text-[#052042]'
                                  : ''
                              }`}
                            >
                              <span
                                className={`text-[10px] font-bold tracking-tight truncate ${
                                  item.preserveCase ? '' : 'uppercase'
                                } ${isEditing && isScheme1 ? 'font-black' : 'opacity-95'}`}
                              >
                                {item.label}
                              </span>
                              {isEditing && (
                                <span
                                  className={`text-[7.5px] px-1 rounded font-black ${
                                    isScheme1
                                      ? 'bg-[#052042] text-[#22ff55]'
                                      : 'bg-amber-500 text-slate-950'
                                  }`}
                                >
                                  EDIT
                                </span>
                              )}
                            </div>
                            <div className="px-1.5 pb-1 text-right w-full">
                              <div
                                className={`text-[12.5px] sm:text-[13px] font-extrabold font-mono leading-tight truncate ${valueColor}`}
                              >
                                {state.poweredOn ? item.value : '---'}
                              </div>
                              {item.subLabel && (
                                <div
                                  className={`text-[8.5px] font-mono leading-tight truncate ${
                                    isScheme1 ? 'text-[#22ff55]/85' : 'opacity-70'
                                  }`}
                                >
                                  {item.subLabel}
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Live A-Scan Canvas */}
                <div className="flex-1 min-w-0 relative">
                  <AScanCanvas
                    state={state}
                    frame={frame}
                    envelopeBuffer={envelopeBuffer}
                    onGateDrag={onGateDrag}
                  />

                  {/* Authentic Bottom LCD Status Bar (like COMPLETE: VELOCITY = ... or NOT AVAILABLE IN FREEZE MODE in the video!) */}
                  {state.poweredOn && state.statusBanner && (
                    <div className="pointer-events-none absolute bottom-5 left-1 right-1 flex justify-center">
                      <div
                        className={`px-2 py-0.5 rounded-sm text-[10.5px] font-mono font-bold shadow-lg max-w-full truncate ${
                          isScheme1
                            ? 'bg-[#22ff55] text-[#052042] border border-[#052042]'
                            : 'bg-slate-900/95 text-amber-300 border border-amber-400/50'
                        }`}
                      >
                        {state.statusBanner}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Bottom Function Group Tab Bar (Level 1 Main / Level 1 CAL Sub-menu / Level 2 6-Tab Bar!) */}
          <div
            className={`grid grid-flow-col auto-cols-fr border-t text-[9.5px] sm:text-[10.5px] font-extrabold tracking-tight ${
              isScheme1
                ? 'bg-[#061d42] border-[#22ff55]/85'
                : isLightLcd
                  ? 'bg-slate-200 border-slate-400'
                  : 'bg-slate-900 border-slate-700'
            } ${state.navFocus === 'GROUP' ? 'ring-1 ring-inset ring-[#22ff55]' : ''}`}
          >
            {groups.map((grp) => {
              const active = state.activeGroup === grp;
              const isCalBackBtn = state.level === 1 && inCalSubMenu && grp === 'CAL';
              const isHighlighted = isTabHighlighted(grp);
              const pinkStyle = isScheme1 && (isCalBackBtn || (active && isPinkTab(grp)));

              return (
                <button
                  key={grp}
                  type="button"
                  onClick={() => onSelectGroup(grp)}
                  className={`min-w-0 px-1 py-1.5 text-center border-r last:border-r-0 transition-all truncate ${
                    isScheme1
                      ? 'border-[#22ff55]/30'
                      : isLightLcd
                        ? 'border-slate-300'
                        : 'border-slate-800'
                  } ${
                    pinkStyle
                      ? 'bg-[#f43f5e] text-white shadow-inner'
                      : active
                        ? isScheme1
                          ? 'bg-[#22ff55] text-[#052042] shadow-inner'
                          : 'bg-slate-900 text-white shadow-inner'
                        : isScheme1
                          ? 'text-[#22ff55] hover:bg-[#0e3674]'
                          : isLightLcd
                            ? 'text-slate-700 hover:bg-slate-300'
                            : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                  } ${isHighlighted ? 'ring-2 ring-inset ring-red-500 shadow-[0_0_10px_rgba(239,68,68,0.85)]' : ''}`}
                  title={
                    isCalBackBtn
                      ? 'Volver a la barra principal de Nivel 1'
                      : grp === 'CAL'
                        ? 'Clic para abrir CAL / doble clic para submenú (AUTOCAL, AUTOANG, BLOCK, TRIGO)'
                        : undefined
                  }
                >
                  {getGroupDisplayLabel(grp)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right side controls: Right Selector ✓ + Right NAV/ADJUST rotary wheel */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onMouseDown={handleSelectorDown}
            onMouseUp={handleSelectorUp}
            className="w-8 h-14 rounded-lg bg-gradient-to-b from-slate-200 to-slate-300 hover:from-white hover:to-slate-200 active:scale-95 text-slate-900 border-2 border-slate-500 shadow flex flex-col items-center justify-center"
            title="Tecla Selectora ✓ (Clic = Seleccionar/Confirmar | Mantener = Zoom)"
          >
            <Check className="w-4 h-4 stroke-[3]" />
          </button>
          <RotaryThumbwheel
            label={state.isEditingParam ? 'AJUSTE' : 'MENÚ'}
            sublabel={state.isEditingParam ? 'Shift=Grueso' : 'Navegar'}
            onStep={(dir, coarse) => onRightKnobDelta(dir, coarse)}
            accent="sky"
          />
        </div>
      </div>

      {/* Bottom 7 Physical Keys Row (Freeze, F1▲, F2▼, F3◄, F4►, Home, Power) */}
      <div className="mt-3 pt-2 border-t border-slate-700/80 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
        {/* Freeze key */}
        <button
          type="button"
          onClick={onToggleFreeze}
          className={`h-9 px-3 rounded-lg border-2 font-bold text-xs flex items-center gap-1.5 shadow active:scale-95 transition-colors ${
            state.frozen
              ? 'bg-sky-500 text-slate-950 border-sky-300'
              : 'bg-slate-200 hover:bg-white text-slate-900 border-slate-500'
          } ${highlightTarget === 'FREEZE' ? pulseRing : ''}`}
          title={`FREEZE (${state.freezeMode}): Congela la imagen del A-Scan`}
        >
          <Snowflake className="w-4 h-4" />
          <span className="hidden sm:inline">FREEZE</span>
        </button>

        {/* F1..F4 navigation / assignable function keys (CONFIG3 -> F# KEY: ARROW / FUNCTION!) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onFKeyPress(1)}
            className={`h-9 px-2.5 rounded-lg active:scale-95 border-2 shadow flex items-center gap-1 text-xs font-bold transition-colors ${
              state.fKeyMode === 'FUNCTION'
                ? 'bg-emerald-200 hover:bg-emerald-100 text-slate-950 border-emerald-500'
                : 'bg-slate-200 hover:bg-white text-slate-900 border-slate-500'
            }`}
            title={
              state.fKeyMode === 'FUNCTION'
                ? `F1 → ${state.fKeyAssignments[0]} (CONFIG3)`
                : 'F1 (▲): Parámetro anterior / Bajar valor'
            }
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>F1</span>
          </button>
          <button
            type="button"
            onClick={() => onFKeyPress(2)}
            className={`h-9 px-2.5 rounded-lg active:scale-95 border-2 shadow flex items-center gap-1 text-xs font-bold transition-colors ${
              state.fKeyMode === 'FUNCTION'
                ? 'bg-emerald-200 hover:bg-emerald-100 text-slate-950 border-emerald-500'
                : 'bg-slate-200 hover:bg-white text-slate-900 border-slate-500'
            }`}
            title={
              state.fKeyMode === 'FUNCTION'
                ? `F2 → ${state.fKeyAssignments[1]} (CONFIG3)`
                : 'F2 (▼): Parámetro siguiente / Subir valor'
            }
          >
            <ChevronDown className="w-3.5 h-3.5" />
            <span>F2</span>
          </button>
          <button
            type="button"
            onClick={() => onFKeyPress(3)}
            className={`h-9 px-2.5 rounded-lg active:scale-95 border-2 shadow flex items-center gap-1 text-xs font-bold transition-colors ${
              state.fKeyMode === 'FUNCTION'
                ? 'bg-emerald-200 hover:bg-emerald-100 text-slate-950 border-emerald-500'
                : 'bg-slate-200 hover:bg-white text-slate-900 border-slate-500'
            }`}
            title={
              state.fKeyMode === 'FUNCTION'
                ? `F3 → ${state.fKeyAssignments[2]} (CONFIG3)`
                : 'F3 (◄): Grupo de funciones anterior'
            }
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>F3</span>
          </button>
          <button
            type="button"
            onClick={() => onFKeyPress(4)}
            className={`h-9 px-2.5 rounded-lg active:scale-95 border-2 shadow flex items-center gap-1 text-xs font-bold transition-colors ${
              state.fKeyMode === 'FUNCTION'
                ? 'bg-emerald-200 hover:bg-emerald-100 text-slate-950 border-emerald-500'
                : 'bg-slate-200 hover:bg-white text-slate-900 border-slate-500'
            }`}
            title={
              state.fKeyMode === 'FUNCTION'
                ? `F4 → ${state.fKeyAssignments[3]} (CONFIG3)`
                : 'F4 (►): Grupo de funciones siguiente'
            }
          >
            <ChevronRight className="w-3.5 h-3.5" />
            <span>F4</span>
          </button>
        </div>

        {/* Quick AUTO80 shortcut button */}
        <button
          type="button"
          onClick={onQuickAuto80}
          className="h-9 px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 active:scale-95 text-amber-300 border border-amber-500/60 shadow text-[11px] font-bold font-mono"
          title="Acceso rápido AUTO 80%: ajusta automáticamente la ganancia para llevar el eco de Gate A al 80% FSH"
        >
          AUTO 80%
        </button>

        {/* Home key */}
        <button
          type="button"
          onMouseDown={handleHomeDown}
          onMouseUp={handleHomeUp}
          className={`h-9 px-3 rounded-lg border-2 shadow active:scale-95 flex items-center gap-1 text-xs font-bold transition-colors ${
            state.level === 2
              ? 'bg-amber-400 text-slate-950 border-amber-200'
              : 'bg-slate-200 hover:bg-white text-slate-900 border-slate-500'
          }`}
          title="HOME: Clic corto = Salir / Nivel 2 | Mantener = Alternar Nivel 1 ↔ Nivel 2"
        >
          <Home className="w-4 h-4" />
          <span className="hidden sm:inline">HOME</span>
        </button>

        {/* Power key */}
        <button
          type="button"
          onClick={onTogglePower}
          className={`h-9 px-2.5 rounded-lg border-2 shadow active:scale-95 flex items-center gap-1 text-xs font-bold transition-colors ${
            state.poweredOn
              ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/70'
              : 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border-rose-500/70'
          }`}
          title="Encender / Apagar USM 36"
        >
          <Power className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
