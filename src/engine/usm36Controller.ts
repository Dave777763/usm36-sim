import { createInitialUSM36State, VELOCITY_PRESETS } from '../data/catalog';
import type {
  AscanColor,
  CalBlockPreset,
  ColorScheme,
  DacCurveMode,
  EnvelopeColor,
  EvalMode,
  FKeyAction,
  FunctionGroup,
  GainStep,
  GridMode,
  Level1Group,
  Level2Group,
  ReadingType,
  RectifyMode,
  SavedDatasetEntry,
  SimulationFrame,
  TofMode,
  USM36State,
} from '../types/usm36';

export const CAL_SUBMENU_GROUPS: Level1Group[] = ['CAL', 'AUTOCAL', 'AUTOANG', 'BLOCK', 'TRIG'];

export const LEVEL2_GROUPS: Level2Group[] = [
  'FILES',
  'EVAL',
  'CONFIG1',
  'CONFIG2',
  'CONFIG3',
  'CONFIG4',
];

export const LEVEL1_GROUPS: Level1Group[] = [
  'RANGE',
  'PULSER',
  'RECEIVER',
  'dB REF',
  'CAL',
  'GATE A',
  'GATE B',
];

export function isCalSubGroup(group: FunctionGroup): boolean {
  return group === 'AUTOCAL' || group === 'AUTOANG' || group === 'BLOCK' || group === 'TRIG';
}

/** Returns the active Level 1 evaluation tab based on current evalMode / activeGroup */
export function getActiveEvalTab(state: USM36State): Level1Group {
  if (state.activeGroup === 'DAC/TCG' || state.evalMode === 'DAC' || state.evalMode === 'TCG') {
    return 'DAC/TCG';
  }
  if (state.activeGroup === 'AWS D1.1' || state.evalMode === 'AWS D1.1') {
    return 'AWS D1.1';
  }
  return 'dB REF';
}

/** Returns the bottom tab bar groups for Level 1 (Main 7 tabs OR CAL sub-menu 5 tabs!) */
export function getLevel1VisibleGroups(state: USM36State): Level1Group[] {
  if (state.calSubMenuOpen || isCalSubGroup(state.activeGroup)) {
    return CAL_SUBMENU_GROUPS;
  }
  const evalTab = getActiveEvalTab(state);
  return ['RANGE', 'PULSER', 'RECEIVER', evalTab, 'CAL', 'GATE A', 'GATE B'];
}

export function getGroupDisplayLabel(group: FunctionGroup): string {
  if (group === 'TRIG') return 'TRIGO';
  return group;
}

export interface Level2Cell {
  id: string;
  label: string;
  value: string;
  subLabel?: string;
  empty?: boolean;
  valueAccent?: 'default' | 'blue' | 'amber' | 'red' | 'green';
  onClickAction: (state: USM36State) => USM36State;
}

export interface Level2Column {
  header: string;
  cells: Level2Cell[];
}

const GAIN_STEPS: GainStep[] = [0.2, 1.0, 2.0, 6.0, 10.0];
const RECTIFY_MODES: RectifyMode[] = ['FULL', 'POS HW', 'NEG HW', 'RF'];
const FREQ_MODES: USM36State['frequency'][] = ['BROADBAND', '1 MHz', '2 MHz', '4 MHz', '5 MHz'];
const TOF_MODES: TofMode[] = ['FLANK', 'PEAK', 'J-FLANK'];
const COLOR_SCHEMES: ColorScheme[] = ['SCHEME 1', 'CLASSIC', 'DARK', 'CONTRAST'];
const ASCAN_COLORS: AscanColor[] = ['WHITE', 'YELLOW', 'CYAN', 'GREEN', 'BLUE'];
const ENVELOPE_COLORS: EnvelopeColor[] = ['BR. YELLOW', 'ORANGE', 'CYAN', 'RED'];
const GRID_MODES: GridMode[] = ['GRID 1', 'GRID 2', 'OFF'];
const EVAL_MODES: EvalMode[] = ['dB REF', 'DAC', 'TCG', 'AWS D1.1', 'OFF'];
const READING_OPTIONS: ReadingType[] = [
  'SA',
  'PA',
  'DA',
  'RA',
  'LA',
  'A%A',
  'SB',
  'A%B',
  'SBA',
  'dBrA',
  'A%rA',
  'B REF',
  'AWS D',
  'N/A',
];
const FKEY_ACTIONS: FKeyAction[] = [
  'dB STEP',
  'MAGNIFY GATE',
  'AUTO80',
  'RECALL DATASET',
  'STORE DATASET',
  'ENVELOPE',
  'dB REF',
];
const CAL_BLOCKS: { id: CalBlockPreset; diamMm: number; depthMm: number }[] = [
  { id: 'K1 30-75', diamMm: 50.0, depthMm: 30.0 },
  { id: 'K2 30-65', diamMm: 5.0, depthMm: 15.0 },
  { id: 'K2 65-75', diamMm: 5.0, depthMm: 7.68 },
  { id: 'CUSTOM', diamMm: 1.5, depthMm: 15.0 },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function cycleItem<T>(arr: readonly T[], current: T, dir: 1 | -1 = 1): T {
  const idx = arr.indexOf(current);
  return arr[(idx + dir + arr.length) % arr.length];
}

export function fmtNumber(val: number, decimals: number, decimalSep: 'PERIOD' | 'COMMA' = 'PERIOD'): string {
  const str = val.toFixed(decimals);
  return decimalSep === 'COMMA' ? str.replace('.', ',') : str;
}

export function fmtLen(
  mm: number,
  units: 'mm' | 'in',
  decimals = 2,
  decimalSep: 'PERIOD' | 'COMMA' = 'PERIOD'
): string {
  if (units === 'in') {
    return `${fmtNumber(mm / 25.4, 3, decimalSep)} in`;
  }
  return `${fmtNumber(mm, decimals, decimalSep)} mm`;
}

export function fmtVelocity(
  velMs: number,
  units: 'mm' | 'in',
  decimalSep: 'PERIOD' | 'COMMA' = 'PERIOD'
): string {
  if (units === 'in') {
    const inPerUs = velMs / 25400;
    const raw = fmtNumber(inPerUs, 4, decimalSep);
    const trimmed = raw.startsWith('0') ? raw.slice(1) : raw;
    return `${trimmed} in/uS`;
  }
  return `${Math.round(velMs)} m/s`;
}

function getSchemeDisplayName(scheme: ColorScheme): string {
  switch (scheme) {
    case 'SCHEME 1':
      return 'SCHEME 1';
    case 'CLASSIC':
      return 'SCHEME 2';
    case 'DARK':
      return 'SCHEME 3';
    case 'CONTRAST':
      return 'SCHEME 4';
  }
}

function getFormattedNow(dateFormat: USM36State['dateFormat']): { dateStr: string; timeStr: string } {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const y = now.getFullYear();
  const h24 = now.getHours();
  const min = String(now.getMinutes()).padStart(2, '0');
  if (dateFormat === 'M/D/Y 12H') {
    const ampm = h24 >= 12 ? 'P' : 'A';
    const h12 = h24 % 12 || 12;
    return { dateStr: `${m}/${d}/${y}`, timeStr: `${h12}:${min}${ampm}` };
  }
  if (dateFormat === 'D/M/Y 24H') {
    return { dateStr: `${d}/${m}/${y}`, timeStr: `${String(h24).padStart(2, '0')}:${min}` };
  }
  return { dateStr: `${y}-${m}-${d}`, timeStr: `${String(h24).padStart(2, '0')}:${min}` };
}

function createDatasetSnapshot(state: USM36State): Partial<USM36State> {
  return {
    gainDb: state.gainDb,
    gainStep: state.gainStep,
    rangeMm: state.rangeMm,
    probeDelayUs: state.probeDelayUs,
    velocityMs: state.velocityMs,
    velocityLabel: state.velocityLabel,
    displayDelayMm: state.displayDelayMm,
    voltage: state.voltage,
    energy: state.energy,
    damping: state.damping,
    prfMode: state.prfMode,
    frequency: state.frequency,
    rectify: state.rectify,
    dual: state.dual,
    rejectPct: state.rejectPct,
    gateA: { ...state.gateA },
    gateB: { ...state.gateB },
    probeAngleDeg: state.probeAngleDeg,
    thicknessMm: state.thicknessMm,
    xValueMm: state.xValueMm,
    colorLeg: state.colorLeg,
    evalMode: state.evalMode,
    units: state.units,
  };
}

function emptyCell(id: string): Level2Cell {
  return { id, label: '', value: '', empty: true, onClickAction: (s) => s };
}

/** Authentic Krautkrämer USM 36 Second Operating Level 4x4 Menus (FILES, EVAL, CONFIG1-4) */
export function getLevel2Grid(state: USM36State): Level2Column[] {
  const u = state.units;
  const sep = state.decimalSeparator;

  // 1. FILES (Photo: WhatsApp Image 13.19.02.jpeg)
  if (state.activeGroup === 'FILES') {
    const dirs = ['USM', 'CAL', 'WELD', 'INSPECT'];
    const actions: USM36State['fileAction'][] = [
      'STORE DATASET',
      'RECALL DATASET',
      'DELETE DATASET',
      'STORE REPORT',
    ];
    const dirFiles = state.savedDatasets.filter((d) => d.directory === state.fileDirectory);

    return [
      {
        header: 'FILENAME',
        cells: [
          {
            id: 'files_dir',
            label: 'DIRECTORY',
            value: state.fileDirectory,
            onClickAction: (s) => {
              const nextDir = cycleItem(dirs, s.fileDirectory);
              return { ...s, fileDirectory: nextDir, statusBanner: `DIRECTORY → ${nextDir}` };
            },
          },
          {
            id: 'files_action',
            label: 'ACTION',
            value: state.fileAction,
            onClickAction: (s) => {
              const nextAct = cycleItem(actions, s.fileAction);
              const nextName =
                nextAct === 'RECALL DATASET' || nextAct === 'DELETE DATASET'
                  ? s.savedDatasets[0]?.name ?? '<NO FILES>'
                  : '<NEW FILE>';
              return { ...s, fileAction: nextAct, fileName: nextName };
            },
          },
          {
            id: 'files_name',
            label: 'FILENAME',
            value: state.fileName,
            onClickAction: (s) => {
              if (s.fileAction === 'RECALL DATASET' || s.fileAction === 'DELETE DATASET') {
                if (s.savedDatasets.length === 0) {
                  return { ...s, fileName: '<NO FILES>', statusBanner: 'No hay datasets guardados aún' };
                }
                const names = s.savedDatasets.map((d) => d.name);
                return { ...s, fileName: cycleItem(names, s.fileName) };
              }
              const presets = ['<NEW FILE>', 'CAL_0DEG', 'CAL_60DEG', 'WELD_AWS', 'DAC_38MM'];
              return { ...s, fileName: cycleItem(presets, s.fileName) };
            },
          },
          {
            id: 'files_enter',
            label: 'ENTER',
            value: dirFiles.length > 0 ? `(${dirFiles.length})` : '',
            onClickAction: (s) => {
              if (s.fileAction === 'STORE DATASET') {
                const name =
                  s.fileName === '<NEW FILE>' || s.fileName === '<NO FILES>'
                    ? `SET_${String(s.savedDatasets.length + 1).padStart(3, '0')}`
                    : s.fileName;
                const entry: SavedDatasetEntry = {
                  name,
                  directory: s.fileDirectory,
                  savedAt: new Date().toLocaleTimeString(),
                  snapshot: createDatasetSnapshot(s),
                };
                const filtered = s.savedDatasets.filter((d) => d.name !== name);
                return {
                  ...s,
                  savedDatasets: [entry, ...filtered],
                  fileName: name,
                  statusBanner: `DATASET GUARDADO: ${s.fileDirectory}/${name} (${s.destLocation})`,
                };
              }
              if (s.fileAction === 'RECALL DATASET') {
                const found =
                  s.savedDatasets.find((d) => d.name === s.fileName) ?? s.savedDatasets[0];
                if (!found) {
                  return { ...s, statusBanner: 'RECALL: No hay datasets guardados en SD CARD' };
                }
                return {
                  ...s,
                  ...found.snapshot,
                  statusBanner: `DATASET CARGADO: ${found.directory}/${found.name}`,
                };
              }
              if (s.fileAction === 'DELETE DATASET') {
                const filtered = s.savedDatasets.filter((d) => d.name !== s.fileName);
                return {
                  ...s,
                  savedDatasets: filtered,
                  fileName: filtered[0]?.name ?? '<NEW FILE>',
                  statusBanner: `DATASET ELIMINADO: ${s.fileName}`,
                };
              }
              return {
                ...s,
                statusBanner: `REPORTE GENERADO EN ${s.destLocation} (${s.fileDirectory})`,
              };
            },
          },
        ],
      },
      {
        header: 'REPORT 1',
        cells: [
          {
            id: 'rep_memo',
            label: 'MEMO IN REPORT',
            value: state.reportMemoInReport ? 'YES' : 'NO',
            onClickAction: (s) => ({ ...s, reportMemoInReport: !s.reportMemoInReport }),
          },
          {
            id: 'rep_hdr',
            label: 'HDR IN REPORT',
            value: state.reportHdrInReport ? 'YES' : 'NO',
            onClickAction: (s) => ({ ...s, reportHdrInReport: !s.reportHdrInReport }),
          },
          {
            id: 'rep_param',
            label: 'PARAM IN REPOR',
            value: state.reportParamInReport ? 'YES' : 'NO',
            onClickAction: (s) => ({ ...s, reportParamInReport: !s.reportParamInReport }),
          },
          {
            id: 'rep_img',
            label: 'IMAGE IN REPOR',
            value: state.reportImageInReport ? 'YES' : 'NO',
            onClickAction: (s) => ({ ...s, reportImageInReport: !s.reportImageInReport }),
          },
        ],
      },
      {
        header: 'REPORT 2',
        cells: [
          {
            id: 'rep_memo_edit',
            label: 'MEMO EDIT',
            value: state.reportMemoText,
            onClickAction: (s) => {
              const memos = ['<NEW MEMO>', 'ACERO_A36', 'SOLDADURA_V', 'IIW_V1_CAL'];
              return { ...s, reportMemoText: cycleItem(memos, s.reportMemoText) };
            },
          },
          {
            id: 'rep_hdr_edit',
            label: 'HEADER EDIT',
            value: state.reportHeaderText,
            onClickAction: (s) => {
              const hdrs = ['<NEW HEADER>', 'UT_NIVEL_II', 'INSPECCION_AWS', 'PLANTA_SUR'];
              return { ...s, reportHeaderText: cycleItem(hdrs, s.reportHeaderText) };
            },
          },
          {
            id: 'rep_dest',
            label: 'DEST LOCATION',
            value: state.destLocation,
            onClickAction: (s) => ({
              ...s,
              destLocation: s.destLocation === 'SD CARD' ? 'USB' : 'SD CARD',
            }),
          },
          {
            id: 'rep_format',
            label: 'FORMAT SD CARD',
            value: '',
            onClickAction: (s) => ({
              ...s,
              savedDatasets: [],
              fileName: '<NEW FILE>',
              statusBanner: 'SD CARD formateada (datasets de simulación limpiados)',
            }),
          },
        ],
      },
      {
        header: 'VIDEO',
        cells: [
          {
            id: 'vid_rec_q',
            label: 'RECORDING',
            value: state.videoRecordingQuality,
            onClickAction: (s) => {
              const q: USM36State['videoRecordingQuality'][] = ['FINE', 'NORMAL', 'OFF'];
              return { ...s, videoRecordingQuality: cycleItem(q, s.videoRecordingQuality) };
            },
          },
          {
            id: 'vid_file',
            label: 'FILENAME',
            value: state.videoFilename,
            onClickAction: (s) => {
              const f = ['<NEW FILE>', 'SCAN_001.AVI', 'WELD_002.AVI'];
              return { ...s, videoFilename: cycleItem(f, s.videoFilename) };
            },
          },
          {
            id: 'vid_record',
            label: 'RECORD',
            value: state.videoRecordingActive ? 'REC ●' : '',
            valueAccent: state.videoRecordingActive ? 'red' : 'default',
            onClickAction: (s) => ({
              ...s,
              videoRecordingActive: !s.videoRecordingActive,
              statusBanner: !s.videoRecordingActive
                ? `VIDEO RECORDING INICIADO (${s.videoRecordingQuality})`
                : 'VIDEO RECORDING DETENIDO',
            }),
          },
          {
            id: 'vid_replay',
            label: 'REPLAY',
            value: '',
            onClickAction: (s) => ({
              ...s,
              statusBanner: `VIDEO REPLAY: ${s.videoFilename} (${s.destLocation})`,
            }),
          },
        ],
      },
    ];
  }

  // 2. EVAL (Photo: WhatsApp Image 13.19.02 (1).jpeg)
  if (state.activeGroup === 'EVAL') {
    const kVal =
      state.probeAngleDeg > 0
        ? `${fmtNumber(Math.tan((state.probeAngleDeg * Math.PI) / 180), 2, sep)} (K)`
        : '----- (K)';
    const cycleReadingSlot = (slotIdx: number) => (s: USM36State): USM36State => {
      const nextSlots = [...s.readingSlots] as USM36State['readingSlots'];
      nextSlots[slotIdx] = cycleItem(READING_OPTIONS, nextSlots[slotIdx]);
      return { ...s, readingSlots: nextSlots };
    };

    return [
      {
        header: 'EVALMODE',
        cells: [
          {
            id: 'eval_mode',
            label: 'EVAL MODE',
            value: state.evalMode,
            onClickAction: (s) => {
              const nm = cycleItem(EVAL_MODES, s.evalMode);
              return {
                ...s,
                evalMode: nm,
                measPreset:
                  nm === 'AWS D1.1'
                    ? 'AWS'
                    : nm === 'DAC' || nm === 'TCG'
                      ? 'DAC'
                      : s.probeAngleDeg > 0
                        ? 'ANGLE'
                        : 'NORMAL',
                statusBanner: `EVAL MODE → ${nm}`,
              };
            },
          },
          {
            id: 'color_leg',
            label: 'COLOR LEG',
            value: state.colorLeg ? 'ON' : 'OFF',
            onClickAction: (s) => ({ ...s, colorLeg: !s.colorLeg }),
          },
          {
            id: 'magnify_gate',
            label: 'MAGNIFY GATE',
            value: state.magnifyGate,
            onClickAction: (s) => {
              const opts: USM36State['magnifyGate'][] = ['GATE A', 'GATE B', 'OFF'];
              const next = cycleItem(opts, s.magnifyGate);
              return {
                ...s,
                magnifyGate: next,
                magnifyActive: next === 'OFF' ? false : s.magnifyActive,
              };
            },
          },
          {
            id: 'agt_mode',
            label: 'AGT',
            value: state.agtMode,
            onClickAction: (s) => {
              const opts: USM36State['agtMode'][] = ['OFF', 'GATE A', 'GATE B'];
              return { ...s, agtMode: cycleItem(opts, s.agtMode) };
            },
          },
        ],
      },
      {
        header: 'TRIGO',
        cells: [
          {
            id: 'probe_angle',
            label: 'PROBE ANGLE',
            value: state.probeAngleDeg > 0 ? `${fmtNumber(state.probeAngleDeg, 1, sep)}°` : 'OFF',
            subLabel: kVal,
            onClickAction: (s) => {
              const angs = [0, 45, 60, 70];
              const nextA = angs[(angs.indexOf(Math.round(s.probeAngleDeg)) + 1) % angs.length];
              return {
                ...s,
                probeAngleDeg: nextA,
                measPreset: nextA > 0 ? 'ANGLE' : 'NORMAL',
              };
            },
          },
          {
            id: 'thickness',
            label: 'THICKNESS',
            value: fmtLen(state.thicknessMm, u, 2, sep),
            onClickAction: (s) => {
              const presets = [10, 15, 20, 25, 30, 38, 50];
              const nextT = presets.find((x) => x > s.thicknessMm + 0.5) ?? presets[0];
              return { ...s, thicknessMm: nextT };
            },
          },
          {
            id: 'x_value',
            label: 'X VALUE',
            value: fmtLen(state.xValueMm, u, 2, sep),
            onClickAction: (s) => {
              const vals = [0, 8, 11, 12.5, 14];
              const nextX = vals.find((x) => x > s.xValueMm + 0.2) ?? vals[0];
              return { ...s, xValueMm: nextX };
            },
          },
          {
            id: 'o_diam',
            label: 'O-DIAMETER',
            value: state.oDiameterMm === null ? 'FLAT' : fmtLen(state.oDiameterMm, u, 1, sep),
            onClickAction: (s) => {
              const diams: (number | null)[] = [null, 100, 200, 300, 500];
              const nextD = cycleItem(diams, s.oDiameterMm);
              return {
                ...s,
                oDiameterMm: nextD,
                statusBanner:
                  nextD === null ? 'O-DIAMETER → FLAT (Placa plana)' : `O-DIAMETER → Ø${nextD} mm`,
              };
            },
          },
        ],
      },
      {
        header: 'RESULTS 1',
        cells: [
          {
            id: 'reading_1',
            label: 'READING 1',
            value: state.readingSlots[0],
            onClickAction: cycleReadingSlot(0),
          },
          {
            id: 'reading_2',
            label: 'READING 2',
            value: state.readingSlots[1],
            onClickAction: cycleReadingSlot(1),
          },
          {
            id: 'reading_3',
            label: 'READING 3',
            value: state.readingSlots[2],
            onClickAction: cycleReadingSlot(2),
          },
          {
            id: 'reading_4',
            label: 'READING 4',
            value: state.readingSlots[3],
            onClickAction: cycleReadingSlot(3),
          },
        ],
      },
      {
        header: 'RESULTS 2',
        cells: [
          {
            id: 'results_mode',
            label: 'MODE',
            value: state.resultsMode,
            onClickAction: (s) => ({
              ...s,
              resultsMode: s.resultsMode === 'LARGE' ? '6 MEAS' : 'LARGE',
              statusBanner: `RESULTS MODE → ${s.resultsMode === 'LARGE' ? '6 MEAS (6 Lecturas)' : 'LARGE (4 Grandes)'}`,
            }),
          },
          {
            id: 'reading_5',
            label: 'READING 5',
            value: state.readingSlots[4],
            onClickAction: cycleReadingSlot(4),
          },
          {
            id: 'reading_6',
            label: 'READING 6',
            value: state.readingSlots[5],
            onClickAction: cycleReadingSlot(5),
          },
          {
            id: 'reading_large',
            label: 'LARGE',
            value: state.largeReading,
            onClickAction: (s) => ({
              ...s,
              largeReading: cycleItem(READING_OPTIONS, s.largeReading),
            }),
          },
        ],
      },
    ];
  }

  // 3. CONFIG1 (Photo: WhatsApp Image 13.19.02 (2).jpeg)
  if (state.activeGroup === 'CONFIG1') {
    const { dateStr, timeStr } = getFormattedNow(state.dateFormat);
    const langs: USM36State['language'][] = ['ENGLISH', 'ESPAÑOL', 'DEUTSCH'];
    const dateFmts: USM36State['dateFormat'][] = ['M/D/Y 12H', 'D/M/Y 24H', 'Y-M-D 24H'];

    return [
      {
        header: 'CODE',
        cells: [
          {
            id: 'c1_serial',
            label: 'SERIAL NUMBER',
            value: state.serialNumber,
            onClickAction: (s) => ({
              ...s,
              statusBanner: `Waygate Technologies Krautkrämer USM 36 — S/N ${s.serialNumber}`,
            }),
          },
          {
            id: 'c1_code',
            label: 'CODE',
            value: state.upgradeCode,
            onClickAction: (s) => {
              const codes = ['000000', '104829', '250200'];
              return { ...s, upgradeCode: cycleItem(codes, s.upgradeCode) };
            },
          },
          {
            id: 'c1_confirm_code',
            label: 'CONFIRM CODE',
            value: '',
            onClickAction: (s) => ({
              ...s,
              statusBanner: 'Opciones activas: DAC/TCG, AWS D1.1, AUTOCAL, AUTOANG, AGC',
            }),
          },
          {
            id: 'c1_about',
            label: 'ABOUT',
            value: 'SHOW',
            onClickAction: (s) => ({
              ...s,
              statusBanner: `Krautkrämer USM 36 · FW 2.40 · S/N ${s.serialNumber} · Waygate Technologies`,
            }),
          },
        ],
      },
      {
        header: 'REGIONAL',
        cells: [
          {
            id: 'c1_lang',
            label: 'LANGUAGE',
            value: state.language,
            onClickAction: (s) => {
              const next = cycleItem(langs, s.language);
              return { ...s, language: next, statusBanner: `LANGUAGE → ${next}` };
            },
          },
          {
            id: 'c1_units',
            label: 'UNITS',
            value: state.units,
            onClickAction: (s) => {
              const nextU = s.units === 'mm' ? 'in' : 'mm';
              return {
                ...s,
                units: nextU,
                statusBanner: `UNITS → ${nextU === 'in' ? 'PULGADAS (in / in/uS)' : 'MILÍMETROS (mm / m/s)'}`,
              };
            },
          },
          {
            id: 'c1_decimal',
            label: 'DECIMAL',
            value: state.decimalSeparator,
            onClickAction: (s) => ({
              ...s,
              decimalSeparator: s.decimalSeparator === 'PERIOD' ? 'COMMA' : 'PERIOD',
            }),
          },
          {
            id: 'c1_datefmt',
            label: 'DATE FORMAT',
            value: state.dateFormat,
            onClickAction: (s) => ({ ...s, dateFormat: cycleItem(dateFmts, s.dateFormat) }),
          },
        ],
      },
      {
        header: 'STARTUP',
        cells: [
          {
            id: 'c1_date',
            label: 'DATE',
            value: dateStr,
            onClickAction: (s) => ({ ...s, statusBanner: `FECHA DEL SISTEMA: ${dateStr}` }),
          },
          {
            id: 'c1_time',
            label: 'TIME',
            value: timeStr,
            onClickAction: (s) => ({ ...s, statusBanner: `HORA DEL SISTEMA: ${timeStr}` }),
          },
          emptyCell('c1_st_empty1'),
          emptyCell('c1_st_empty2'),
        ],
      },
      {
        header: 'DISPLAY',
        cells: [
          {
            id: 'c1_color',
            label: 'COLOR',
            value: getSchemeDisplayName(state.colorScheme),
            onClickAction: (s) => {
              const next = cycleItem(COLOR_SCHEMES, s.colorScheme);
              return { ...s, colorScheme: next, statusBanner: `COLOR → ${getSchemeDisplayName(next)}` };
            },
          },
          {
            id: 'c1_grid',
            label: 'GRID',
            value: state.gridMode,
            onClickAction: (s) => ({ ...s, gridMode: cycleItem(GRID_MODES, s.gridMode) }),
          },
          {
            id: 'c1_bright',
            label: 'BRIGHTNESS',
            value: `${state.brightness}`,
            onClickAction: (s) => ({
              ...s,
              brightness: s.brightness >= 10 ? 4 : s.brightness + 2,
            }),
          },
          {
            id: 'c1_vga',
            label: 'VGA',
            value: state.vgaOut ? 'ON' : 'OFF',
            onClickAction: (s) => ({
              ...s,
              vgaOut: !s.vgaOut,
              statusBanner: `SALIDA VGA PROYECTOR → ${!s.vgaOut ? 'ON' : 'OFF'}`,
            }),
          },
        ],
      },
    ];
  }

  // 4. CONFIG2 (Photo: WhatsApp Image 13.19.02 (3).jpeg)
  if (state.activeGroup === 'CONFIG2') {
    const freezeModes: USM36State['freezeMode'][] = ['STANDARD', 'PEAK', 'COMPARE'];
    const gateLogics: USM36State['gateALogic'][] = ['POSITIVE', 'NEGATIVE', 'OFF'];
    const gateBLogics: USM36State['gateBLogic'][] = ['OFF', 'POSITIVE', 'NEGATIVE'];
    const alarmOutputs: USM36State['alarmOutput'][] = ['A(-)', 'A(+)', 'B(-)', 'B(+)', 'OFF'];
    const hornModes: USM36State['hornMode'][] = ['OFF', 'GATE A', 'GATE B', 'A+B'];
    const analogOutputs: USM36State['analogOutput'][] = ['A(%)', 'A(TOF)', 'B(%)', 'B(TOF)', 'OFF'];

    const currentGateBLogic: USM36State['gateBLogic'] = state.gateB.enabled
      ? state.gateBLogic === 'OFF'
        ? 'POSITIVE'
        : state.gateBLogic
      : 'OFF';

    return [
      {
        header: 'ASCAN',
        cells: [
          {
            id: 'c2_ascan_color',
            label: 'ASCAN COLOR',
            value: state.ascanColor,
            onClickAction: (s) => ({ ...s, ascanColor: cycleItem(ASCAN_COLORS, s.ascanColor) }),
          },
          {
            id: 'c2_ascan_fill',
            label: 'ASCAN FILL',
            value: state.ascanFill ? 'ON' : 'OFF',
            onClickAction: (s) => ({ ...s, ascanFill: !s.ascanFill }),
          },
          {
            id: 'c2_freeze_mode',
            label: 'FREEZE MODE',
            value: state.freezeMode,
            onClickAction: (s) => ({ ...s, freezeMode: cycleItem(freezeModes, s.freezeMode) }),
          },
          {
            id: 'c2_echo_max',
            label: 'ECHO MAX',
            value: state.echoMax ? 'ON' : 'OFF',
            onClickAction: (s) => ({ ...s, echoMax: !s.echoMax }),
          },
        ],
      },
      {
        header: 'GATEMODE 1',
        cells: [
          {
            id: 'c2_ga_logic',
            label: 'GATE A LOGIC',
            value: state.gateA.enabled ? state.gateALogic : 'OFF',
            onClickAction: (s) => {
              const cur = s.gateA.enabled ? s.gateALogic : 'OFF';
              const next = cycleItem(gateLogics, cur);
              return {
                ...s,
                gateALogic: next,
                gateA: { ...s.gateA, enabled: next !== 'OFF' },
              };
            },
          },
          {
            id: 'c2_gb_logic',
            label: 'GATE B LOGIC',
            value: currentGateBLogic,
            valueAccent: 'blue',
            onClickAction: (s) => {
              const cur: USM36State['gateBLogic'] = s.gateB.enabled
                ? s.gateBLogic === 'OFF'
                  ? 'POSITIVE'
                  : s.gateBLogic
                : 'OFF';
              const next = cycleItem(gateBLogics, cur);
              return {
                ...s,
                gateBLogic: next,
                gateB: { ...s.gateB, enabled: next !== 'OFF' },
              };
            },
          },
          emptyCell('c2_gm1_empty'),
          {
            id: 'c2_alarm_out',
            label: 'ALARM OUTPUT',
            value: state.alarmOutput,
            onClickAction: (s) => ({ ...s, alarmOutput: cycleItem(alarmOutputs, s.alarmOutput) }),
          },
        ],
      },
      {
        header: 'GATEMODE 2',
        cells: [
          {
            id: 'c2_horn',
            label: 'HORN',
            value: state.hornMode,
            onClickAction: (s) => ({ ...s, hornMode: cycleItem(hornModes, s.hornMode) }),
          },
          {
            id: 'c2_b_start',
            label: 'B START MODE',
            value: state.bStartMode,
            onClickAction: (s) => ({
              ...s,
              bStartMode: s.bStartMode === 'IP' ? 'GATE A' : 'IP',
              statusBanner: `GATE B START MODE → ${s.bStartMode === 'IP' ? 'GATE A (Seguimiento Eco-Eco)' : 'IP (Pulso Inicial)'}`,
            }),
          },
          emptyCell('c2_gm2_empty'),
          {
            id: 'c2_analog_out',
            label: 'ANALOG OUTPUT',
            value: state.analogOutput,
            onClickAction: (s) => ({ ...s, analogOutput: cycleItem(analogOutputs, s.analogOutput) }),
          },
        ],
      },
      {
        header: 'PULSER',
        cells: [
          {
            id: 'c2_pulser_type',
            label: 'PULSER TYPE',
            value: state.pulserType,
            onClickAction: (s) => ({
              ...s,
              pulserType: s.pulserType === 'SPIKE' ? 'SQUARE' : 'SPIKE',
            }),
          },
          {
            id: 'c2_prf_mode',
            label: 'PRF MODE',
            value: state.prfMode,
            subLabel: state.prfMode === 'AUTO LOW' ? '400 Hz' : '1000 Hz',
            onClickAction: (s) => ({
              ...s,
              prfMode: s.prfMode === 'AUTO LOW' ? 'AUTO HIGH' : 'AUTO LOW',
            }),
          },
          emptyCell('c2_p_empty1'),
          emptyCell('c2_p_empty2'),
        ],
      },
    ];
  }

  // 5. CONFIG3 (Photo: WhatsApp Image 13.19.02 (4).jpeg & (5).jpeg)
  if (state.activeGroup === 'CONFIG3') {
    const userSteps = [4.0, 6.0, 10.0, 12.0, 20.0];
    const powerOpts: USM36State['powerSaver'][] = ['OFF', '10 MIN', '30 MIN'];
    const cycleFKey = (idx: 0 | 1 | 2 | 3) => (s: USM36State): USM36State => {
      const next = [...s.fKeyAssignments] as USM36State['fKeyAssignments'];
      next[idx] = cycleItem(FKEY_ACTIONS, next[idx]);
      return { ...s, fKeyAssignments: next };
    };

    return [
      {
        header: 'SETUP 1',
        cells: [
          {
            id: 'c3_envelope',
            label: 'ENVELOPE',
            value: state.envelope ? 'ON' : 'OFF',
            onClickAction: (s) => ({ ...s, envelope: !s.envelope }),
          },
          {
            id: 'c3_env_color',
            label: 'ENVELOPE COLOR',
            value: state.envelopeColor,
            onClickAction: (s) => ({
              ...s,
              envelopeColor: cycleItem(ENVELOPE_COLORS, s.envelopeColor),
            }),
          },
          {
            id: 'c3_user_gain',
            label: 'USER GAIN STEP',
            value: `${fmtNumber(state.userGainStep, 1, sep)}dB`,
            onClickAction: (s) => ({
              ...s,
              userGainStep: cycleItem(userSteps, s.userGainStep),
            }),
          },
          {
            id: 'c3_db_step',
            label: 'dB STEP',
            value: fmtNumber(state.gainStep, 1, sep),
            onClickAction: (s) => cycleGainStep(s),
          },
        ],
      },
      {
        header: 'SETUP 2',
        cells: [
          {
            id: 'c3_fn1',
            label: 'FUNCTION 1',
            value: state.fKeyAssignments[0],
            onClickAction: cycleFKey(0),
          },
          {
            id: 'c3_fn2',
            label: 'FUNCTION 2',
            value: state.fKeyAssignments[1],
            onClickAction: cycleFKey(1),
          },
          {
            id: 'c3_fn3',
            label: 'FUNCTION 3',
            value: state.fKeyAssignments[2],
            onClickAction: cycleFKey(2),
          },
          {
            id: 'c3_fn4',
            label: 'FUNCTION 4',
            value: state.fKeyAssignments[3],
            onClickAction: cycleFKey(3),
          },
        ],
      },
      {
        header: 'SETUP 3',
        cells: [
          {
            id: 'c3_cal_rem',
            label: 'CAL REMINDER',
            value: state.calReminder ? 'ON' : 'OFF',
            onClickAction: (s) => ({ ...s, calReminder: !s.calReminder }),
          },
          {
            id: 'c3_cal_reset',
            label: 'CAL RESET',
            value: '',
            onClickAction: () => ({
              ...createInitialUSM36State(),
              level: 2,
              activeGroup: 'CONFIG3',
              statusBanner: 'CAL RESET: Valores de calibración restaurados a fábrica',
            }),
          },
          {
            id: 'c3_pwr_saver',
            label: 'POWER SAVER',
            value: state.powerSaver,
            onClickAction: (s) => ({ ...s, powerSaver: cycleItem(powerOpts, s.powerSaver) }),
          },
          {
            id: 'c3_fkey_mode',
            label: 'F# KEY',
            value: state.fKeyMode,
            onClickAction: (s) => {
              const next = s.fKeyMode === 'ARROW' ? 'FUNCTION' : 'ARROW';
              return {
                ...s,
                fKeyMode: next,
                statusBanner:
                  next === 'FUNCTION'
                    ? 'TECLAS F1–F4 → MODO FUNCIÓN (dB STEP / MAGNIFY / AUTO80 / RECALL)'
                    : 'TECLAS F1–F4 → MODO FLECHAS (▲ ▼ ◄ ►)',
              };
            },
          },
        ],
      },
      {
        header: 'YEARLY CAL',
        cells: [
          {
            id: 'c3_ycal_date',
            label: 'DATE',
            value: state.yearlyCalDate,
            onClickAction: (s) => {
              const dates = ['01/01', '06/15', '12/10'];
              return { ...s, yearlyCalDate: cycleItem(dates, s.yearlyCalDate) };
            },
          },
          {
            id: 'c3_ycal_rem',
            label: 'REMINDER',
            value: state.yearlyCalReminder ? 'ON' : 'OFF',
            onClickAction: (s) => ({ ...s, yearlyCalReminder: !s.yearlyCalReminder }),
          },
          {
            id: 'c3_ycal_reset',
            label: 'Y. CAL RESET',
            value: '',
            onClickAction: (s) => ({
              ...s,
              yearlyCalDate: '01/01',
              yearlyCalReminder: false,
              statusBanner: 'YEARLY CAL RESET ejecutado',
            }),
          },
          emptyCell('c3_ycal_empty'),
        ],
      },
    ];
  }

  // 6. CONFIG4 (Photo: WhatsApp Image 13.19.02 (6).jpeg)
  const opModes: USM36State['operatorMode'][] = ['EXPERT', 'STANDARD', 'LOCKED'];
  const agcModes: USM36State['agcMode'][] = ['OFF', 'GATE A', 'GATE B'];
  const layerTypes: USM36State['layerType'][] = ['STANDARD', 'THIN', 'COATING'];

  return [
    {
      header: 'OPERATOR',
      cells: [
        {
          id: 'c4_op_mode',
          label: 'MODE',
          value: state.operatorMode,
          onClickAction: (s) => ({ ...s, operatorMode: cycleItem(opModes, s.operatorMode) }),
        },
        {
          id: 'c4_fun_select',
          label: 'FUN-SELECT',
          value: 'ENTER',
          onClickAction: (s) => ({
            ...s,
            statusBanner: `OPERATOR FUN-SELECT: Modo ${s.operatorMode} activo`,
          }),
        },
        {
          id: 'c4_password',
          label: 'PASSWORD',
          value: 'ENTER',
          onClickAction: (s) => ({
            ...s,
            statusBanner: 'PASSWORD: Sin bloqueo de contraseña activo',
          }),
        },
        emptyCell('c4_op_empty'),
      ],
    },
    {
      header: 'Auto Gain Ctrl',
      cells: [
        {
          id: 'c4_agc_mode',
          label: 'CTRL MODE',
          value: state.agcMode,
          onClickAction: (s) => {
            const next = cycleItem(agcModes, s.agcMode);
            return {
              ...s,
              agcMode: next,
              statusBanner: `AUTO GAIN CTRL → ${next}`,
            };
          },
        },
        {
          id: 'c4_agc_max',
          label: 'MAX AMP.%',
          value: `${state.agcMaxAmpPct}`,
          onClickAction: (s) => ({
            ...s,
            agcMaxAmpPct: s.agcMaxAmpPct >= 95 ? 60 : s.agcMaxAmpPct + 5,
          }),
        },
        {
          id: 'c4_agc_min',
          label: 'MIN AMP.%',
          value: `${state.agcMinAmpPct}`,
          onClickAction: (s) => ({
            ...s,
            agcMinAmpPct: s.agcMinAmpPct >= 45 ? 5 : s.agcMinAmpPct + 5,
          }),
        },
        {
          id: 'c4_agc_noise',
          label: 'NOISE LEVEL.%',
          value: `${state.agcNoiseLevelPct}`,
          onClickAction: (s) => ({
            ...s,
            agcNoiseLevelPct: s.agcNoiseLevelPct >= 20 ? 0 : s.agcNoiseLevelPct + 5,
          }),
        },
      ],
    },
    {
      header: 'TOF in LAYER',
      cells: [
        {
          id: 'c4_tof_layer',
          label: 'TOF in LAYER',
          value: state.tofInLayer ? 'ON' : 'OFF',
          onClickAction: (s) => ({ ...s, tofInLayer: !s.tofInLayer }),
        },
        {
          id: 'c4_layer_type',
          label: 'LAYER TYPE',
          value: state.layerType,
          onClickAction: (s) => ({ ...s, layerType: cycleItem(layerTypes, s.layerType) }),
        },
        {
          id: 'c4_layer_edit',
          label: 'LAYER EDIT',
          value: 'EDIT',
          onClickAction: (s) => ({
            ...s,
            statusBanner: `TOF IN LAYER (${s.layerType}): Compensación de recubrimiento ${s.tofInLayer ? 'ON' : 'OFF'}`,
          }),
        },
        emptyCell('c4_tof_empty'),
      ],
    },
    {
      header: '',
      cells: [
        emptyCell('c4_e1'),
        emptyCell('c4_e2'),
        emptyCell('c4_e3'),
        emptyCell('c4_e4'),
      ],
    },
  ];
}

export interface ParamDisplayItem {
  label: string;
  value: string;
  subLabel?: string;
  colorClass?: 'green' | 'blue' | 'amber' | 'red' | 'default';
  isAction?: boolean;
  preserveCase?: boolean;
}

function getRectifyLabel(r: RectifyMode): string {
  if (r === 'FULL') return 'FULLWAVE';
  return r;
}

/** Returns the 4 left-sidebar parameter cells for the active Level 1 function group */
export function getGroupParams(state: USM36State): ParamDisplayItem[] {
  const u = state.units;
  const sep = state.decimalSeparator;

  switch (state.activeGroup) {
    case 'RANGE':
      return [
        { label: 'range', value: fmtLen(state.rangeMm, u, 2, sep), preserveCase: true },
        { label: 'PROBE DELAY', value: `${fmtNumber(state.probeDelayUs, 3, sep)} µs` },
        {
          label: 'velocity',
          value: fmtVelocity(state.velocityMs, u, sep),
          subLabel: state.velocityLabel,
          preserveCase: true,
        },
        { label: 'DISPLAY DELAY', value: fmtLen(state.displayDelayMm, u, 2, sep) },
      ];
    case 'PULSER':
      return [
        { label: 'VOLTAGE', value: state.voltage },
        { label: 'ENERGY', value: state.energy },
        { label: 'DAMPING', value: state.damping },
        {
          label: 'PRF MODE',
          value: state.prfMode,
          subLabel: state.prfMode === 'AUTO LOW' ? '400 Hz' : '1000 Hz',
        },
      ];
    case 'RECEIVER':
      return [
        { label: 'FREQUENCY', value: state.frequency },
        { label: 'RECTIFY', value: getRectifyLabel(state.rectify) },
        {
          label: 'DUAL',
          value: state.dual ? 'ON' : 'OFF',
          colorClass: state.dual ? 'amber' : 'default',
        },
        { label: 'REJECT', value: `${state.rejectPct}%` },
      ];
    case 'dB REF':
      return [
        {
          label: 'MODE',
          value: state.dbRefMode ? 'ON' : 'OFF',
          colorClass: state.dbRefMode ? 'green' : 'default',
        },
        {
          label: 'REFERENCE',
          value:
            state.dbRefBaseGain !== null
              ? `${fmtNumber(state.dbRefBaseGain, 1, sep)} dB`
              : '(NO REF)',
        },
        {
          label: 'RECORD',
          value: state.dbRefBaseGain !== null ? 'RECORDED' : '(NO REF)',
          isAction: true,
        },
        {
          label: 'DELETE REF',
          value: '',
          isAction: true,
        },
      ];
    case 'CAL':
    case 'AUTOCAL':
      return [
        {
          label: 'gate a start',
          value: fmtLen(state.gateA.startMm, u, 2, sep),
          colorClass: 'green',
          preserveCase: true,
        },
        { label: 's-ref1', value: fmtLen(state.autocalSRef1, u, 2, sep), preserveCase: true },
        { label: 's-ref2', value: fmtLen(state.autocalSRef2, u, 2, sep), preserveCase: true },
        {
          label: 'RECORD',
          value:
            state.autocalStep === 'IDLE' || state.autocalStep === 'DONE'
              ? 'OFF'
              : state.autocalStep === 'WAIT_REF1'
                ? 'S-REF1?'
                : state.autocalStep === 'WAIT_REF2'
                  ? 'S-REF2?'
                  : 'ERROR',
          subLabel:
            state.autocalStep === 'DONE'
              ? state.autocalMessage
              : state.autocalStep === 'ERROR'
                ? state.autocalMessage
                : undefined,
          colorClass:
            state.autocalStep === 'DONE'
              ? 'green'
              : state.autocalStep === 'ERROR'
                ? 'red'
                : state.autocalStep === 'IDLE'
                  ? 'default'
                  : 'amber',
          isAction: true,
        },
      ];
    case 'AUTOANG':
      return [
        { label: 'BLOCK', value: state.calBlockPreset },
        {
          label: 'gate a start',
          value: fmtLen(state.gateA.startMm, u, 2, sep),
          colorClass: 'green',
          preserveCase: true,
        },
        {
          label: 'A THRESHOLD',
          value: `${state.gateA.thresholdPct}%`,
          colorClass: 'green',
        },
        {
          label: 'RECORD',
          value: state.autoangRecording ? 'ON' : 'OFF',
          subLabel: state.autoangRecording ? 'MAXIMIZAR ECO ✓' : undefined,
          colorClass: state.autoangRecording ? 'amber' : 'default',
          isAction: true,
        },
      ];
    case 'BLOCK':
      return [
        { label: 'BLOCK', value: state.calBlockPreset },
        { label: 'DIAMETER', value: fmtLen(state.calBlockDiameterMm, u, 2, sep) },
        { label: 'DEPTH', value: fmtLen(state.calBlockDepthMm, u, 2, sep) },
        {
          label: 'PROBE ANGLE',
          value: state.probeAngleDeg > 0 ? `${fmtNumber(state.probeAngleDeg, 1, sep)}°` : 'OFF',
        },
      ];
    case 'GATE A':
      return [
        {
          label: 'gate a start',
          value: fmtLen(state.gateA.startMm, u, 2, sep),
          colorClass: 'green',
          preserveCase: true,
        },
        {
          label: 'gate a width',
          value: fmtLen(state.gateA.widthMm, u, 2, sep),
          colorClass: 'green',
          preserveCase: true,
        },
        {
          label: 'A THRESHOLD',
          value: `${state.gateA.thresholdPct}%`,
          colorClass: 'green',
        },
        {
          label: 'TOF MODE',
          value: state.gateA.tofMode,
          colorClass: 'green',
        },
      ];
    case 'GATE B':
      return [
        {
          label: 'gate b start',
          value: fmtLen(state.gateB.startMm, u, 2, sep),
          colorClass: 'blue',
          preserveCase: true,
        },
        {
          label: 'gate b width',
          value: fmtLen(state.gateB.widthMm, u, 2, sep),
          colorClass: 'blue',
          preserveCase: true,
        },
        {
          label: 'B THRESHOLD',
          value: `${state.gateB.thresholdPct}%`,
          colorClass: 'blue',
        },
        {
          label: 'TOF MODE',
          value: state.gateB.enabled ? state.gateB.tofMode : 'FLANK',
          colorClass: 'blue',
        },
      ];
    case 'TRIG': {
      const kVal =
        state.probeAngleDeg > 0
          ? `${fmtNumber(Math.tan((state.probeAngleDeg * Math.PI) / 180), 2, sep)} (K)`
          : '----- (K)';
      return [
        {
          label: 'PROBE ANGLE',
          value: state.probeAngleDeg > 0 ? `${fmtNumber(state.probeAngleDeg, 1, sep)}°` : 'OFF',
          subLabel: kVal,
        },
        { label: 'THICKNESS', value: fmtLen(state.thicknessMm, u, 2, sep) },
        { label: 'X VALUE', value: fmtLen(state.xValueMm, u, 2, sep) },
        {
          label: 'COLOR LEG',
          value: state.colorLeg ? 'ON' : 'OFF',
          colorClass: state.colorLeg ? 'amber' : 'default',
        },
      ];
    }
    case 'DAC/TCG':
      return [
        {
          label: 'gate a start',
          value: fmtLen(state.gateA.startMm, u, 2, sep),
          colorClass: 'green',
          preserveCase: true,
        },
        {
          label: 'AUTO80',
          value: 'AJUSTAR 80% ✓',
          subLabel: 'ECO EN GATE A',
          isAction: true,
        },
        {
          label: 'RECORD',
          value: `${state.dacPoints.length} ${state.dacPoints.length === 1 ? 'POINT' : 'POINTS'}`,
          subLabel: 'GRABAR PUNTO ✓',
          colorClass: state.dacPoints.length >= 2 ? 'green' : 'default',
          isAction: true,
        },
        {
          label: 'DAC MODE',
          value:
            state.dacPoints.length < 2
              ? '(NO CURVE)'
              : state.dacMode === 'OFF'
                ? 'OFF (✓ ACT.)'
                : state.dacMode,
          subLabel: state.dacPoints.length >= 2 ? '✓ DAC/TCG/OFF' : 'MIN 2 PTS',
          colorClass: state.dacMode !== 'OFF' ? 'amber' : 'default',
          isAction: true,
        },
      ];
    case 'AWS D1.1':
      return [
        {
          label: 'A INDICATION',
          value:
            state.awsAIndDb !== null ? `${fmtNumber(state.awsAIndDb, 1, sep)} dB` : '*****',
          subLabel: 'PULSAR ✓ (50%)',
          isAction: true,
        },
        {
          label: 'B REFERENCE',
          value:
            state.awsBRefDb !== null ? `${fmtNumber(state.awsBRefDb, 1, sep)} dB` : '*****',
          subLabel: 'Ø1.5mm ✓ (50%)',
          isAction: true,
        },
        {
          label: 'C ATTENUATION',
          value:
            state.awsCAttenDb !== null ? `${fmtNumber(state.awsCAttenDb, 1, sep)} dB` : '*****',
          subLabel: '2*(S[in] - 1)',
        },
        {
          label: 'D D1.1 RATING',
          value:
            state.awsDRatingDb !== null
              ? `${state.awsDRatingDb >= 0 ? '+' : ''}${fmtNumber(state.awsDRatingDb, 1, sep)} dB`
              : '*****',
          subLabel: state.awsStatusMsg,
          colorClass:
            state.awsDRatingDb !== null
              ? state.awsDRatingDb <= 8
                ? 'red'
                : 'green'
              : 'default',
        },
      ];
    default:
      return [
        { label: 'MENÚ NIVEL 2', value: state.activeGroup },
        { label: 'PULSA HOME', value: 'VOLVER A-SCAN' },
        { label: '', value: '' },
        { label: '', value: '' },
      ];
  }
}

/** Cycle gain step size (0.2 -> 1.0 -> 2.0 -> 6.0 -> USER dB) */
export function cycleGainStep(state: USM36State): USM36State {
  const idx = GAIN_STEPS.indexOf(state.gainStep);
  const next = GAIN_STEPS[(idx + 1) % GAIN_STEPS.length];
  return { ...state, gainStep: next, statusBanner: `dB STEP → ${next.toFixed(1)} dB` };
}

/** Adjust gain by delta steps (+1 or -1) */
export function adjustGain(state: USM36State, dir: 1 | -1): USM36State {
  if (!state.poweredOn) return state;
  if (state.frozen) {
    return { ...state, statusBanner: 'NOT AVAILABLE IN FREEZE MODE' };
  }
  const step = state.gainStep === 10.0 ? state.userGainStep : state.gainStep;
  const next = Math.round((state.gainDb + dir * step) * 10) / 10;
  return { ...state, gainDb: clamp(next, 0, 110) };
}

/** Execute assignable F1–F4 function when CONFIG3 -> F# KEY = FUNCTION */
export function executeFKeyAction(
  state: USM36State,
  frame: SimulationFrame,
  action: FKeyAction
): USM36State {
  if (!state.poweredOn) return state;
  switch (action) {
    case 'dB STEP':
      return cycleGainStep(state);
    case 'MAGNIFY GATE':
      if (state.magnifyGate === 'OFF') {
        return { ...state, magnifyActive: false, statusBanner: 'MAGNIFY GATE está en OFF (ver EVAL)' };
      }
      return {
        ...state,
        magnifyActive: !state.magnifyActive,
        statusBanner: !state.magnifyActive
          ? `MAGNIFY GATE ON (${state.magnifyGate})`
          : 'MAGNIFY GATE OFF',
      };
    case 'AUTO80': {
      if (!frame.gateA.triggered || frame.gateA.amplitudePct < 2) {
        return { ...state, statusBanner: 'AUTO80: NO ECHO DETECTED IN GATE A' };
      }
      const deltaDb = 20 * Math.log10(80 / frame.gateA.amplitudePct);
      const nextGain = Math.round(clamp(state.gainDb + deltaDb, 0, 110) * 10) / 10;
      return {
        ...state,
        gainDb: nextGain,
        statusBanner: `AUTO80 → ${nextGain.toFixed(1)} dB (80% FSH)`,
      };
    }
    case 'RECALL DATASET': {
      const latest = state.savedDatasets[0];
      if (!latest) {
        return { ...state, statusBanner: 'RECALL DATASET: No hay datasets guardados en FILES' };
      }
      return {
        ...state,
        ...latest.snapshot,
        statusBanner: `RECALL DATASET: ${latest.directory}/${latest.name}`,
      };
    }
    case 'STORE DATASET': {
      const name = `SET_${String(state.savedDatasets.length + 1).padStart(3, '0')}`;
      const entry: SavedDatasetEntry = {
        name,
        directory: state.fileDirectory,
        savedAt: new Date().toLocaleTimeString(),
        snapshot: createDatasetSnapshot(state),
      };
      return {
        ...state,
        savedDatasets: [entry, ...state.savedDatasets],
        statusBanner: `STORE DATASET: ${state.fileDirectory}/${name}`,
      };
    }
    case 'ENVELOPE':
      return {
        ...state,
        envelope: !state.envelope,
        statusBanner: `ENVELOPE → ${!state.envelope ? 'ON' : 'OFF'}`,
      };
    case 'dB REF':
      return {
        ...state,
        dbRefBaseGain: state.gainDb,
        dbRefMode: !state.dbRefMode,
        statusBanner: `dB REF → ${!state.dbRefMode ? `ON (${state.gainDb.toFixed(1)} dB)` : 'OFF'}`,
      };
  }
}

/** Adjust currently edited parameter using the right rotary knob */
export function adjustActiveParam(
  state: USM36State,
  dir: 1 | -1,
  coarse = false
): USM36State {
  if (!state.poweredOn) return state;
  if (state.frozen) {
    return { ...state, statusBanner: 'NOT AVAILABLE IN FREEZE MODE' };
  }
  const mult = coarse ? 5 : 1;
  const p = state.activeParamIdx;

  switch (state.activeGroup) {
    case 'RANGE': {
      if (p === 0) {
        if (state.units === 'in') {
          const stepIn = coarse ? 2.0 : 0.5;
          const curIn = state.rangeMm / 25.4;
          const nextIn = clamp(Math.round((curIn + dir * stepIn) / stepIn) * stepIn, 0.5, 40);
          return { ...state, rangeMm: Math.round(nextIn * 25.4 * 100) / 100 };
        }
        const step = state.rangeMm >= 200 ? 10 : state.rangeMm >= 50 ? 5 : 2.5;
        return { ...state, rangeMm: clamp(state.rangeMm + dir * step * mult, 10, 1000) };
      }
      if (p === 1) {
        const step = coarse ? 0.25 : 0.02;
        return {
          ...state,
          probeDelayUs: Math.round(clamp(state.probeDelayUs + dir * step, 0, 50) * 1000) / 1000,
        };
      }
      if (p === 2) {
        if (coarse) {
          const curIdx = VELOCITY_PRESETS.findIndex((v) => v.label === state.velocityLabel);
          const nextPreset =
            VELOCITY_PRESETS[(curIdx + dir + VELOCITY_PRESETS.length) % VELOCITY_PRESETS.length];
          return {
            ...state,
            velocityMs: nextPreset.vel,
            velocityLabel: nextPreset.label,
          };
        }
        if (state.units === 'in') {
          const curInUs = state.velocityMs / 25400;
          const nextInUs = clamp(Math.round((curInUs + dir * 0.0001) * 10000) / 10000, 0.04, 0.59);
          const nextVel = Math.round(nextInUs * 25400 * 100) / 100;
          const match = VELOCITY_PRESETS.find(
            (v) => Math.abs(v.vel - nextVel) < 1.5 && v.label !== 'CUSTOM'
          );
          return {
            ...state,
            velocityMs: nextVel,
            velocityLabel: match ? match.label : 'CUSTOM',
          };
        }
        const nextVel = clamp(state.velocityMs + dir * 10, 1000, 15000);
        const match = VELOCITY_PRESETS.find(
          (v) => Math.abs(v.vel - nextVel) < 2 && v.label !== 'CUSTOM'
        );
        return {
          ...state,
          velocityMs: nextVel,
          velocityLabel: match ? match.label : 'CUSTOM',
        };
      }
      if (p === 3) {
        if (state.units === 'in') {
          const stepIn = coarse ? 0.5 : 0.1;
          const nextIn = clamp(Math.round((state.displayDelayMm / 25.4 + dir * stepIn) * 10) / 10, 0, 20);
          return { ...state, displayDelayMm: Math.round(nextIn * 25.4 * 100) / 100 };
        }
        return {
          ...state,
          displayDelayMm: clamp(state.displayDelayMm + dir * (coarse ? 10 : 1), 0, 500),
        };
      }
      return state;
    }

    case 'PULSER': {
      if (p === 0) return { ...state, voltage: state.voltage === 'HIGH' ? 'LOW' : 'HIGH' };
      if (p === 1) return { ...state, energy: state.energy === 'HIGH' ? 'LOW' : 'HIGH' };
      if (p === 2)
        return { ...state, damping: state.damping === '50 OHM' ? '400 OHM' : '50 OHM' };
      if (p === 3)
        return {
          ...state,
          prfMode: state.prfMode === 'AUTO LOW' ? 'AUTO HIGH' : 'AUTO LOW',
        };
      return state;
    }

    case 'RECEIVER': {
      if (p === 0) {
        const idx = FREQ_MODES.indexOf(state.frequency);
        return {
          ...state,
          frequency: FREQ_MODES[(idx + dir + FREQ_MODES.length) % FREQ_MODES.length],
        };
      }
      if (p === 1) {
        const idx = RECTIFY_MODES.indexOf(state.rectify);
        return {
          ...state,
          rectify: RECTIFY_MODES[(idx + dir + RECTIFY_MODES.length) % RECTIFY_MODES.length],
        };
      }
      if (p === 2) return { ...state, dual: !state.dual };
      if (p === 3) return { ...state, rejectPct: clamp(state.rejectPct + dir * 2 * mult, 0, 80) };
      return state;
    }

    case 'dB REF': {
      if (p === 0 && state.dbRefBaseGain !== null) {
        return { ...state, dbRefMode: !state.dbRefMode };
      }
      return state;
    }

    case 'CAL':
    case 'AUTOCAL': {
      if (p === 0) {
        const step = state.rangeMm * 0.01 * mult;
        return {
          ...state,
          gateA: {
            ...state.gateA,
            startMm:
              Math.round(clamp(state.gateA.startMm + dir * step, 0, state.rangeMm * 0.95) * 100) /
              100,
          },
        };
      }
      if (p === 1) {
        if (state.units === 'in') {
          const stepIn = coarse ? 1.0 : 0.25;
          const nextIn = clamp(
            Math.round((state.autocalSRef1 / 25.4 + dir * stepIn) / stepIn) * stepIn,
            0.25,
            20
          );
          return { ...state, autocalSRef1: Math.round(nextIn * 25.4 * 100) / 100 };
        }
        const step = coarse ? 5.0 : 0.5;
        return {
          ...state,
          autocalSRef1: Math.round(clamp(state.autocalSRef1 + dir * step, 1, 500) * 100) / 100,
        };
      }
      if (p === 2) {
        if (state.units === 'in') {
          const stepIn = coarse ? 1.0 : 0.25;
          const nextIn = clamp(
            Math.round((state.autocalSRef2 / 25.4 + dir * stepIn) / stepIn) * stepIn,
            0.5,
            40
          );
          return { ...state, autocalSRef2: Math.round(nextIn * 25.4 * 100) / 100 };
        }
        const step = coarse ? 5.0 : 0.5;
        return {
          ...state,
          autocalSRef2: Math.round(clamp(state.autocalSRef2 + dir * step, 2, 1000) * 100) / 100,
        };
      }
      return state;
    }

    case 'AUTOANG': {
      if (p === 0) {
        const ids = CAL_BLOCKS.map((b) => b.id);
        const nextId = cycleItem(ids, state.calBlockPreset, dir);
        const spec = CAL_BLOCKS.find((b) => b.id === nextId) ?? CAL_BLOCKS[0];
        return {
          ...state,
          calBlockPreset: nextId,
          calBlockDiameterMm: spec.diamMm,
          calBlockDepthMm: spec.depthMm,
        };
      }
      if (p === 1) {
        const step = Math.max(0.5, state.rangeMm * 0.01) * mult;
        return {
          ...state,
          gateA: {
            ...state.gateA,
            startMm:
              Math.round(clamp(state.gateA.startMm + dir * step, 0, state.rangeMm * 0.95) * 100) /
              100,
          },
        };
      }
      if (p === 2) {
        return {
          ...state,
          gateA: {
            ...state.gateA,
            thresholdPct: clamp(state.gateA.thresholdPct + dir * (coarse ? 5 : 2), 5, 95),
          },
        };
      }
      return state;
    }

    case 'BLOCK': {
      if (p === 0) {
        const ids = CAL_BLOCKS.map((b) => b.id);
        const nextId = cycleItem(ids, state.calBlockPreset, dir);
        const spec = CAL_BLOCKS.find((b) => b.id === nextId) ?? CAL_BLOCKS[0];
        return {
          ...state,
          calBlockPreset: nextId,
          calBlockDiameterMm: spec.diamMm,
          calBlockDepthMm: spec.depthMm,
        };
      }
      if (p === 1) {
        return {
          ...state,
          calBlockPreset: 'CUSTOM',
          calBlockDiameterMm:
            Math.round(clamp(state.calBlockDiameterMm + dir * (coarse ? 5 : 0.5), 0.5, 100) * 100) /
            100,
        };
      }
      if (p === 2) {
        return {
          ...state,
          calBlockPreset: 'CUSTOM',
          calBlockDepthMm:
            Math.round(clamp(state.calBlockDepthMm + dir * (coarse ? 5 : 0.5), 2, 150) * 100) / 100,
        };
      }
      return state;
    }

    case 'GATE A': {
      const step = Math.max(0.5, state.rangeMm * 0.01) * mult;
      if (p === 0) {
        return {
          ...state,
          gateA: {
            ...state.gateA,
            startMm:
              Math.round(clamp(state.gateA.startMm + dir * step, 0, state.rangeMm * 0.95) * 100) /
              100,
          },
        };
      }
      if (p === 1) {
        return {
          ...state,
          gateA: {
            ...state.gateA,
            widthMm: Math.round(clamp(state.gateA.widthMm + dir * step, 2, state.rangeMm) * 100) / 100,
          },
        };
      }
      if (p === 2) {
        return {
          ...state,
          gateA: {
            ...state.gateA,
            thresholdPct: clamp(state.gateA.thresholdPct + dir * (coarse ? 5 : 2), 5, 95),
          },
        };
      }
      if (p === 3) {
        const idx = TOF_MODES.indexOf(state.gateA.tofMode);
        return {
          ...state,
          gateA: {
            ...state.gateA,
            tofMode: TOF_MODES[(idx + dir + TOF_MODES.length) % TOF_MODES.length],
          },
        };
      }
      return state;
    }

    case 'GATE B': {
      const step = Math.max(0.5, state.rangeMm * 0.01) * mult;
      if (p === 0) {
        return {
          ...state,
          gateBLogic: state.gateBLogic === 'OFF' ? 'POSITIVE' : state.gateBLogic,
          gateB: {
            ...state.gateB,
            enabled: true,
            startMm:
              Math.round(clamp(state.gateB.startMm + dir * step, 0, state.rangeMm * 0.95) * 100) /
              100,
          },
        };
      }
      if (p === 1) {
        return {
          ...state,
          gateBLogic: state.gateBLogic === 'OFF' ? 'POSITIVE' : state.gateBLogic,
          gateB: {
            ...state.gateB,
            enabled: true,
            widthMm: Math.round(clamp(state.gateB.widthMm + dir * step, 2, state.rangeMm) * 100) / 100,
          },
        };
      }
      if (p === 2) {
        return {
          ...state,
          gateB: {
            ...state.gateB,
            thresholdPct: clamp(state.gateB.thresholdPct + dir * (coarse ? 5 : 2), 5, 95),
          },
        };
      }
      if (p === 3) {
        if (!state.gateB.enabled) {
          return {
            ...state,
            gateBLogic: 'POSITIVE',
            gateB: { ...state.gateB, enabled: true, tofMode: 'FLANK' },
          };
        }
        const idx = TOF_MODES.indexOf(state.gateB.tofMode);
        if (idx === TOF_MODES.length - 1 && dir === 1) {
          return { ...state, gateBLogic: 'OFF', gateB: { ...state.gateB, enabled: false } };
        }
        return {
          ...state,
          gateB: {
            ...state.gateB,
            tofMode: TOF_MODES[(idx + dir + TOF_MODES.length) % TOF_MODES.length],
          },
        };
      }
      return state;
    }

    case 'TRIG': {
      if (p === 0) {
        const standardAngles = [0, 45, 60, 70];
        if (coarse) {
          const nearestIdx = standardAngles.reduce(
            (best, a, i) =>
              Math.abs(a - state.probeAngleDeg) < Math.abs(standardAngles[best] - state.probeAngleDeg)
                ? i
                : best,
            0
          );
          const next =
            standardAngles[(nearestIdx + dir + standardAngles.length) % standardAngles.length];
          return {
            ...state,
            probeAngleDeg: next,
            measPreset: next > 0 ? 'ANGLE' : 'NORMAL',
          };
        }
        let nextAngle = state.probeAngleDeg;
        if (nextAngle === 0 && dir > 0) nextAngle = 45;
        else if (nextAngle <= 30 && dir < 0) nextAngle = 0;
        else nextAngle = Math.round(clamp(nextAngle + dir * 0.5, 30, 85) * 10) / 10;
        return {
          ...state,
          probeAngleDeg: nextAngle,
          measPreset: nextAngle > 0 ? 'ANGLE' : state.measPreset,
        };
      }
      if (p === 1) {
        return {
          ...state,
          thicknessMm: Math.round(clamp(state.thicknessMm + dir * (coarse ? 5 : 0.5), 2, 300) * 10) / 10,
        };
      }
      if (p === 2) {
        return {
          ...state,
          xValueMm: Math.round(clamp(state.xValueMm + dir * (coarse ? 2 : 0.5), 0, 50) * 10) / 10,
        };
      }
      if (p === 3) {
        return { ...state, colorLeg: !state.colorLeg };
      }
      return state;
    }

    case 'DAC/TCG': {
      if (p === 0) {
        const step = Math.max(0.5, state.rangeMm * 0.01) * mult;
        return {
          ...state,
          gateA: {
            ...state.gateA,
            startMm:
              Math.round(clamp(state.gateA.startMm + dir * step, 0, state.rangeMm * 0.95) * 100) /
              100,
          },
        };
      }
      if (p === 3 && state.dacPoints.length >= 2) {
        const modes: DacCurveMode[] = ['OFF', 'DAC', 'TCG'];
        const idx = modes.indexOf(state.dacMode);
        const nextMode = modes[(idx + dir + modes.length) % modes.length];
        return {
          ...state,
          dacMode: nextMode,
          dacRefGainDb: state.dacRefGainDb ?? state.gainDb,
          measPreset: nextMode !== 'OFF' ? 'DAC' : state.measPreset,
        };
      }
      return state;
    }

    default:
      return state;
  }
}

/** Execute action or toggle edit mode when the user presses one of the Checkmark (✓) selector keys */
export function handleSelectorConfirm(
  state: USM36State,
  frame: SimulationFrame
): USM36State {
  if (!state.poweredOn) return state;

  // In Level 2: pressing ✓ triggers the currently focused 4x4 cell!
  if (state.level === 2) {
    const grid = getLevel2Grid(state);
    const col = grid[state.level2FocusCell.col];
    const cell = col?.cells[state.level2FocusCell.row];
    if (cell && !cell.empty) {
      return cell.onClickAction(state);
    }
    return state;
  }

  // Pressing ✓ on CAL while on the GROUP bar opens the authentic CAL sub-menu (AUTOCAL / AUTOANG / BLOCK / TRIGO)!
  if (state.activeGroup === 'CAL' && state.navFocus === 'GROUP' && !state.calSubMenuOpen) {
    return {
      ...state,
      calSubMenuOpen: true,
      activeGroup: 'AUTOCAL',
      navFocus: 'FUNCTION',
      activeParamIdx: 0,
      isEditingParam: false,
      statusBanner: 'Submenú CAL abierto: AUTOCAL · AUTOANG · BLOCK · TRIGO',
    };
  }

  const p = state.activeParamIdx;

  // Action parameters execute immediately on ✓ press!
  if (state.activeGroup === 'dB REF') {
    if (p === 2) {
      return {
        ...state,
        dbRefBaseGain: state.gainDb,
        dbRefMode: true,
        isEditingParam: false,
        statusBanner: `dB REF grabada en ${state.gainDb.toFixed(1)} dB`,
      };
    }
    if (p === 3) {
      return {
        ...state,
        dbRefBaseGain: null,
        dbRefMode: false,
        isEditingParam: false,
        statusBanner: 'Referencia dB REF eliminada',
      };
    }
  }

  if ((state.activeGroup === 'CAL' || state.activeGroup === 'AUTOCAL') && p === 3) {
    return executeAutocalStep(state, frame);
  }

  if (state.activeGroup === 'AUTOANG' && p === 3) {
    if (!state.autoangRecording) {
      if (!frame.gateA.triggered || frame.gateA.soundPathMm === null) {
        return {
          ...state,
          statusBanner: 'AUTOANG: Ubica el eco del barreno de referencia en GATE A',
        };
      }
      return {
        ...state,
        autoangRecording: true,
        autoangPeakSPathMm: frame.gateA.soundPathMm,
        autoangPeakAmpPct: frame.gateA.amplitudePct,
        isEditingParam: false,
        statusBanner: 'AUTOANG RECORD ON: Maximiza el eco del barreno y pulsa ✓ para calcular ángulo',
      };
    } else {
      const sMeasured = frame.gateA.soundPathMm ?? state.autoangPeakSPathMm;
      if (sMeasured === null || sMeasured <= 1) {
        return {
          ...state,
          autoangRecording: false,
          statusBanner: 'AUTOANG: MEASUREMENT ERROR',
        };
      }
      const centerS = sMeasured + state.calBlockDiameterMm / 2;
      const cosA = clamp(state.calBlockDepthMm / Math.max(centerS, state.calBlockDepthMm), 0.08, 0.99);
      const calcDeg = Math.round(((Math.acos(cosA) * 180) / Math.PI) * 10) / 10;
      const finalDeg = clamp(calcDeg, 30, 85);
      return {
        ...state,
        autoangRecording: false,
        probeAngleDeg: finalDeg,
        measPreset: 'ANGLE',
        statusBanner: `AUTOANG COMPLETE: PROBE ANGLE = ${finalDeg.toFixed(1)}° (TRIGO actualizado)`,
      };
    }
  }

  if (state.activeGroup === 'DAC/TCG') {
    if (p === 1) {
      if (!frame.gateA.triggered || frame.gateA.amplitudePct < 2) {
        return {
          ...state,
          statusBanner: 'AUTO80: No hay eco válido dentro de GATE A',
        };
      }
      const deltaDb = 20 * Math.log10(80 / frame.gateA.amplitudePct);
      const newGain = Math.round(clamp(state.gainDb + deltaDb, 0, 110) * 10) / 10;
      return {
        ...state,
        gainDb: newGain,
        isEditingParam: false,
        statusBanner: `AUTO80 ejecutado → ${newGain.toFixed(1)} dB (80% FSH)`,
      };
    }
    if (p === 2) {
      if (!frame.gateA.triggered || frame.gateA.soundPathMm === null || frame.gateA.amplitudePct < 5) {
        return {
          ...state,
          statusBanner: 'DAC RECORD: Ubica un eco de referencia dentro de GATE A',
        };
      }
      const gainFor80 =
        state.gainDb + 20 * Math.log10(80 / Math.max(1, frame.gateA.amplitudePct));
      const newPt = {
        soundPathMm: Math.round(frame.gateA.soundPathMm * 100) / 100,
        gainDb: Math.round(gainFor80 * 10) / 10,
        echoAmpAt0dB: 1,
      };
      const filtered = state.dacPoints.filter(
        (pt) => Math.abs(pt.soundPathMm - newPt.soundPathMm) > 2.5
      );
      const nextPoints = [...filtered, newPt].sort((a, b) => a.soundPathMm - b.soundPathMm);
      return {
        ...state,
        dacPoints: nextPoints,
        dacMode: nextPoints.length >= 2 ? 'DAC' : state.dacMode,
        dacRefGainDb: state.gainDb,
        measPreset: nextPoints.length >= 2 ? 'DAC' : state.measPreset,
        activeParamIdx: 0,
        isEditingParam: true,
        statusBanner: `Punto DAC #${nextPoints.length} grabado a ${newPt.soundPathMm.toFixed(1)} mm (${newPt.gainDb.toFixed(1)} dB)`,
      };
    }
    if (p === 3) {
      if (state.dacPoints.length < 2) {
        return { ...state, statusBanner: 'Graba al menos 2 puntos SDH para activar curva DAC' };
      }
      const nextMode: DacCurveMode =
        state.dacMode === 'OFF' ? 'DAC' : state.dacMode === 'DAC' ? 'TCG' : 'OFF';
      return {
        ...state,
        dacMode: nextMode,
        dacRefGainDb: state.dacRefGainDb ?? state.gainDb,
        measPreset: nextMode !== 'OFF' ? 'DAC' : state.measPreset,
        isEditingParam: false,
        statusBanner: `Modo DAC/TCG cambiado a ${nextMode}`,
      };
    }
  }

  if (state.activeGroup === 'AWS D1.1') {
    if (p === 1) {
      if (!frame.gateA.triggered) {
        return { ...state, statusBanner: 'AWS B REF: Ubica el eco del barreno Ø1.5mm en GATE A' };
      }
      if (frame.gateA.amplitudePct < 45 || frame.gateA.amplitudePct > 55) {
        return {
          ...state,
          awsStatusMsg: `AJUSTAR A 50% (${frame.gateA.amplitudePct.toFixed(0)}%)`,
          statusBanner: `AWS D1.1 requiere 45%–55% FSH (actual: ${frame.gateA.amplitudePct.toFixed(0)}%)`,
        };
      }
      const nextState: USM36State = {
        ...state,
        awsBRefDb: state.gainDb,
        awsStatusMsg: 'REF B GUARDADA',
        measPreset: 'AWS',
        isEditingParam: false,
        statusBanner: `AWS B REFERENCE guardada: ${state.gainDb.toFixed(1)} dB`,
      };
      return recomputeAwsD(nextState);
    }
    if (p === 0) {
      if (!frame.gateA.triggered || frame.gateA.soundPathMm === null) {
        return { ...state, statusBanner: 'AWS A IND: Ubica el eco del defecto en GATE A' };
      }
      if (frame.gateA.amplitudePct < 45 || frame.gateA.amplitudePct > 55) {
        return {
          ...state,
          awsStatusMsg: `AJUSTAR A 50% (${frame.gateA.amplitudePct.toFixed(0)}%)`,
          statusBanner: `AWS D1.1 requiere 45%–55% FSH (actual: ${frame.gateA.amplitudePct.toFixed(0)}%)`,
        };
      }
      const soundPathInch = frame.gateA.soundPathMm / 25.4;
      const cAtten = Math.max(0, Math.round(2 * (soundPathInch - 1) * 10) / 10);
      const nextState: USM36State = {
        ...state,
        awsAIndDb: state.gainDb,
        awsCAttenDb: cAtten,
        measPreset: 'AWS',
        isEditingParam: false,
        statusBanner: `AWS A INDICATION: ${state.gainDb.toFixed(1)} dB | C: ${cAtten.toFixed(1)} dB`,
      };
      return recomputeAwsD(nextState);
    }
  }

  if (state.level === 1 && state.navFocus === 'GROUP') {
    return {
      ...state,
      navFocus: 'FUNCTION',
      isEditingParam: false,
      statusBanner: `Grupo ${getGroupDisplayLabel(state.activeGroup)}: elige parámetro con la rueda derecha y pulsa ✓`,
    };
  }

  const nextEdit = !state.isEditingParam;
  return {
    ...state,
    isEditingParam: nextEdit,
    navFocus: nextEdit ? 'VALUE' : 'FUNCTION',
  };
}

function recomputeAwsD(state: USM36State): USM36State {
  if (state.awsAIndDb !== null && state.awsBRefDb !== null && state.awsCAttenDb !== null) {
    const d = Math.round((state.awsAIndDb - state.awsBRefDb - state.awsCAttenDb) * 10) / 10;
    const verdict =
      d <= 5
        ? 'CLASE A (RECHAZO)'
        : d <= 10
          ? 'CLASE B (EVALUAR)'
          : d <= 15
            ? 'CLASE C (MENOR)'
            : 'CLASE D (ACEPT.)';
    return {
      ...state,
      awsDRatingDb: d,
      awsStatusMsg: verdict,
    };
  }
  return state;
}

/** Semi-automatic 2-point AUTOCAL workflow faithful to Manual §5.8 & real video */
function executeAutocalStep(state: USM36State, frame: SimulationFrame): USM36State {
  if (state.frozen) {
    return { ...state, statusBanner: 'NOT AVAILABLE IN FREEZE MODE' };
  }
  const u = state.units;
  const sep = state.decimalSeparator;

  if (state.autocalStep === 'IDLE' || state.autocalStep === 'DONE' || state.autocalStep === 'ERROR') {
    return {
      ...state,
      autocalStep: 'WAIT_REF1',
      autocalT1Us: null,
      autocalT2Us: null,
      autocalMessage: `S-REF1? (${fmtLen(state.autocalSRef1, u, 2, sep)})`,
      isEditingParam: false,
      statusBanner: `S-REF1?: Coloca GATE A sobre el 1er eco (${fmtLen(state.autocalSRef1, u, 2, sep)}) y pulsa ✓ en RECORD`,
    };
  }

  if (state.autocalStep === 'WAIT_REF1') {
    if (!frame.gateA.triggered || frame.gateA.rawTofUs === null) {
      return {
        ...state,
        autocalMessage: 'MEASUREMENT ERROR',
        statusBanner: 'MEASUREMENT ERROR: No se detecta eco dentro de GATE A',
      };
    }
    return {
      ...state,
      autocalStep: 'WAIT_REF2',
      autocalT1Us: frame.gateA.rawTofUs,
      autocalMessage: `S-REF2? (${fmtLen(state.autocalSRef2, u, 2, sep)})`,
      activeParamIdx: 0,
      isEditingParam: true,
      statusBanner: `S-REF2?: Eco 1 grabado. Mueve GATE A al 2º eco (${fmtLen(state.autocalSRef2, u, 2, sep)}) y pulsa ✓ en RECORD.`,
    };
  }

  if (state.autocalStep === 'WAIT_REF2') {
    if (!frame.gateA.triggered || frame.gateA.rawTofUs === null || state.autocalT1Us === null) {
      return {
        ...state,
        autocalMessage: 'MEASUREMENT ERROR',
        statusBanner: 'MEASUREMENT ERROR: No se detecta el 2º eco dentro de GATE A',
      };
    }
    const t1 = state.autocalT1Us;
    const t2 = frame.gateA.rawTofUs;
    const s1 = state.autocalSRef1;
    const s2 = state.autocalSRef2;
    const dt = t2 - t1;
    const ds = s2 - s1;

    if (Math.abs(dt) < 0.3 || Math.abs(ds) < 1.0 || dt * ds <= 0) {
      return {
        ...state,
        autocalStep: 'ERROR',
        autocalMessage: 'MEASUREMENT ERROR',
        statusBanner: 'MEASUREMENT ERROR: Verifica que Eco 2 > Eco 1 y que S-REF 1 / S-REF 2 coincidan.',
      };
    }

    const calcVelMs = Math.round(((2 * ds) / dt) * 1000);
    const calcDelayUs = Math.round((t1 - (2 * s1) / (calcVelMs / 1000)) * 1000) / 1000;

    if (calcVelMs < 1000 || calcVelMs > 15000 || calcDelayUs < -1 || calcDelayUs > 50) {
      return {
        ...state,
        autocalStep: 'ERROR',
        autocalMessage: 'MEASUREMENT ERROR',
        statusBanner: `MEASUREMENT ERROR: Velocidad calculada (${calcVelMs} m/s) fuera de rango físico.`,
      };
    }

    const finalDelay = Math.max(0, calcDelayUs);
    const velTxt = fmtVelocity(calcVelMs, u, sep);
    return {
      ...state,
      velocityMs: calcVelMs,
      velocityLabel: 'AUTOCAL',
      probeDelayUs: finalDelay,
      autocalStep: 'DONE',
      autocalT2Us: t2,
      autocalMessage: `${velTxt} | ${finalDelay.toFixed(3)} µs`,
      isEditingParam: false,
      statusBanner: `COMPLETE: VELOCITY = ${velTxt}  PROBE DELAY = ${finalDelay.toFixed(3)} uS`,
    };
  }

  return state;
}

/** Navigate function group left/right */
export function shiftFunctionGroup(state: USM36State, dir: 1 | -1): USM36State {
  if (!state.poweredOn) return state;
  const list: FunctionGroup[] = state.level === 1 ? getLevel1VisibleGroups(state) : LEVEL2_GROUPS;
  const idx = list.indexOf(state.activeGroup);
  const safeIdx = idx === -1 ? 0 : idx;
  const next = list[(safeIdx + dir + list.length) % list.length];
  return {
    ...state,
    activeGroup: next,
    activeParamIdx: 0,
    isEditingParam: false,
    level2FocusCell: { col: 0, row: 0 },
  };
}

/** Short press of HOME key (Manual §4.4) */
export function handleHomeShort(state: USM36State): USM36State {
  if (!state.poweredOn) return state;
  if (state.level === 2) {
    return {
      ...state,
      level: 1,
      calSubMenuOpen: false,
      activeGroup: 'RANGE',
      navFocus: 'GROUP',
      isEditingParam: false,
      statusBanner: 'Nivel 1 (A-Scan)',
    };
  }
  if (state.isEditingParam || state.navFocus === 'VALUE') {
    return {
      ...state,
      isEditingParam: false,
      navFocus: 'FUNCTION',
    };
  }
  if (state.calSubMenuOpen || isCalSubGroup(state.activeGroup)) {
    return {
      ...state,
      calSubMenuOpen: false,
      activeGroup: 'CAL',
      navFocus: 'GROUP',
      isEditingParam: false,
      statusBanner: 'Menú principal Nivel 1',
    };
  }
  if (state.navFocus === 'FUNCTION') {
    return {
      ...state,
      isEditingParam: false,
      navFocus: 'GROUP',
      statusBanner: 'Barra de menús activa (pulsa HOME otra vez para Nivel 2)',
    };
  }
  return toggleOperatingLevel(state);
}

/** Perform authentic FREEZE + ON Reset (reboots to factory defaults) */
export function performFreezeOnReset(): USM36State {
  return {
    ...createInitialUSM36State(),
    poweredOn: true,
    level: 1,
    activeGroup: 'RANGE',
    navFocus: 'GROUP',
    statusBanner: 'FREEZE + ON → RESET DE FÁBRICA COMPLETADO',
  };
}

/** Toggle 1st and 2nd operating level (HOME long-press, Manual §4.4) */
export function toggleOperatingLevel(state: USM36State): USM36State {
  if (!state.poweredOn) return state;
  const nextLevel = state.level === 1 ? 2 : 1;
  const nextGroup: FunctionGroup = nextLevel === 1 ? 'RANGE' : 'EVAL';
  return {
    ...state,
    level: nextLevel,
    calSubMenuOpen: false,
    navFocus: 'GROUP',
    activeGroup: nextGroup,
    activeParamIdx: 0,
    isEditingParam: false,
    zoomMode: false,
    level2FocusCell: { col: 0, row: 0 },
    statusBanner:
      nextLevel === 2
        ? 'Nivel 2: FILES · EVAL · CONFIG1 · CONFIG2 · CONFIG3 · CONFIG4 (pulsa HOME para A-Scan)'
        : 'Nivel 1 (A-Scan)',
  };
}
