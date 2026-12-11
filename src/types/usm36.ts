export type OperatingLevel = 1 | 2;

export type Level1Group =
  | 'RANGE'
  | 'PULSER'
  | 'RECEIVER'
  | 'dB REF'
  | 'CAL'
  | 'AUTOCAL'
  | 'AUTOANG'
  | 'BLOCK'
  | 'GATE A'
  | 'GATE B'
  | 'TRIG'
  | 'DAC/TCG'
  | 'AWS D1.1';

export type Level2Group = 'FILES' | 'EVAL' | 'CONFIG1' | 'CONFIG2' | 'CONFIG3' | 'CONFIG4';

export type FunctionGroup = Level1Group | Level2Group;

export type NavFocus = 'GROUP' | 'FUNCTION' | 'VALUE';

export type RectifyMode = 'FULL' | 'POS HW' | 'NEG HW' | 'RF';
export type TofMode = 'FLANK' | 'PEAK' | 'J-FLANK';
export type GainStep = 0.2 | 1.0 | 2.0 | 6.0 | 10.0;
export type ColorScheme = 'SCHEME 1' | 'CLASSIC' | 'DARK' | 'CONTRAST';
export type AscanColor = 'WHITE' | 'YELLOW' | 'CYAN' | 'GREEN' | 'BLUE';
export type EnvelopeColor = 'BR. YELLOW' | 'ORANGE' | 'CYAN' | 'RED';
export type GridMode = 'GRID 1' | 'GRID 2' | 'OFF';
export type EvalMode = 'dB REF' | 'OFF' | 'DAC' | 'TCG' | 'AWS D1.1';
export type MeasPreset = 'NORMAL' | 'ANGLE' | 'DAC' | 'AWS';
export type DacCurveMode = 'OFF' | 'DAC' | 'TCG';
export type ReadingType =
  | 'SA'
  | 'PA'
  | 'DA'
  | 'RA'
  | 'LA'
  | 'A%A'
  | 'SB'
  | 'A%B'
  | 'SBA'
  | 'dBrA'
  | 'A%rA'
  | 'B REF'
  | 'AWS D'
  | 'N/A';
export type FKeyAction =
  | 'dB STEP'
  | 'MAGNIFY GATE'
  | 'AUTO80'
  | 'RECALL DATASET'
  | 'STORE DATASET'
  | 'ENVELOPE'
  | 'dB REF';
export type CalBlockPreset = 'K1 30-75' | 'K2 30-65' | 'K2 65-75' | 'CUSTOM';

export interface SavedDatasetEntry {
  name: string;
  directory: string;
  savedAt: string;
  snapshot: Partial<USM36State>;
}

export interface GateConfig {
  startMm: number;
  widthMm: number;
  thresholdPct: number;
  tofMode: TofMode;
  enabled: boolean;
}

export interface DacPoint {
  soundPathMm: number;
  gainDb: number; // Gain required to reach 80% FSH
  echoAmpAt0dB: number; // Intrinsic amplitude reference
}

export interface USM36State {
  poweredOn: boolean;
  bootProgress: number; // 0 to 100 during boot

  // Gain
  gainDb: number; // 0.0 to 110.0 dB
  gainStep: GainStep;

  // Navigation (Manual §4.4: GROUP -> FUNCTION -> VALUE)
  level: OperatingLevel;
  navFocus: NavFocus;
  activeGroup: FunctionGroup;
  activeParamIdx: number; // 0..3 inside the active group
  isEditingParam: boolean;
  zoomMode: boolean;
  frozen: boolean;

  // RANGE group
  rangeMm: number; // 10..1000 mm
  probeDelayUs: number; // 0..50 µs
  velocityMs: number; // 1000..15000 m/s
  velocityLabel: string; // e.g., 'ACERO L', 'ACERO S', 'CUSTOM'
  displayDelayMm: number; // 0..500 mm

  // PULSER group
  voltage: 'LOW' | 'HIGH';
  energy: 'LOW' | 'HIGH';
  damping: '50 OHM' | '400 OHM';
  prfMode: 'AUTO LOW' | 'AUTO HIGH';

  // RECEIVER group
  frequency: 'BROADBAND' | '1 MHz' | '2 MHz' | '4 MHz' | '5 MHz';
  rectify: RectifyMode;
  dual: boolean;
  rejectPct: number; // 0..80%

  // dB REF group
  dbRefMode: boolean;
  dbRefBaseGain: number | null;

  // AUTOCAL group (Manual §5.8 Case B)
  autocalSRef1: number;
  autocalSRef2: number;
  autocalStep: 'IDLE' | 'WAIT_REF1' | 'WAIT_REF2' | 'DONE' | 'ERROR';
  autocalT1Us: number | null;
  autocalT2Us: number | null;
  autocalMessage: string;

  // GATES
  gateA: GateConfig;
  gateB: GateConfig;

  // TRIG (Angle-beam flaw position calculation, Manual §5.12)
  probeAngleDeg: number; // 0 = OFF, else 30..85
  thicknessMm: number;
  xValueMm: number;
  colorLeg: boolean;

  // DAC / TCG (Manual §5.18)
  dacPoints: DacPoint[];
  dacMode: DacCurveMode;
  dacRefGainDb: number | null; // Gain when DAC was finished/referenced
  dacOffsetDb: number; // Sensitivity shift

  // AWS D1.1 (Manual §5.11)
  awsBRefDb: number | null;
  awsAIndDb: number | null;
  awsCAttenDb: number | null;
  awsDRatingDb: number | null;
  awsStatusMsg: string;

  // 2nd Level: DISPLAY / EVAL / CONFIG1-4 / FILES
  colorScheme: ColorScheme;
  ascanColor: AscanColor;
  ascanFill: boolean;
  envelope: boolean;
  envelopeColor: EnvelopeColor;
  gridMode: GridMode;
  brightness: number; // 1..10
  vgaOut: boolean;
  evalMode: EvalMode;
  measPreset: MeasPreset;
  units: 'mm' | 'in';

  // CAL sub-menu (AUTOCAL / AUTOANG / BLOCK / TRIGO)
  calSubMenuOpen: boolean;
  calBlockPreset: CalBlockPreset;
  calBlockDiameterMm: number;
  calBlockDepthMm: number;
  autoangRecording: boolean;
  autoangPeakSPathMm: number | null;
  autoangPeakAmpPct: number;

  // EVAL extras (MAGNIFY GATE, AGT, O-DIAMETER, RESULTS 1 & 2)
  magnifyGate: 'GATE A' | 'GATE B' | 'OFF';
  magnifyActive: boolean;
  agtMode: 'OFF' | 'GATE A' | 'GATE B';
  oDiameterMm: number | null; // null = FLAT
  resultsMode: 'LARGE' | '6 MEAS';
  readingSlots: [ReadingType, ReadingType, ReadingType, ReadingType, ReadingType, ReadingType];
  largeReading: ReadingType;

  // FILES (FILENAME, REPORT 1, REPORT 2, VIDEO)
  fileDirectory: string;
  fileAction: 'STORE DATASET' | 'RECALL DATASET' | 'DELETE DATASET' | 'STORE REPORT';
  fileName: string;
  savedDatasets: SavedDatasetEntry[];
  reportMemoInReport: boolean;
  reportHdrInReport: boolean;
  reportParamInReport: boolean;
  reportImageInReport: boolean;
  reportMemoText: string;
  reportHeaderText: string;
  destLocation: 'SD CARD' | 'USB';
  videoRecordingQuality: 'FINE' | 'NORMAL' | 'OFF';
  videoFilename: string;
  videoRecordingActive: boolean;

  // CONFIG1 (CODE, REGIONAL, STARTUP, DISPLAY)
  serialNumber: string;
  upgradeCode: string;
  language: 'ENGLISH' | 'ESPAÑOL' | 'DEUTSCH';
  decimalSeparator: 'PERIOD' | 'COMMA';
  dateFormat: 'M/D/Y 12H' | 'D/M/Y 24H' | 'Y-M-D 24H';

  // CONFIG2 (ASCAN, GATEMODE 1, GATEMODE 2, PULSER)
  freezeMode: 'STANDARD' | 'PEAK' | 'COMPARE';
  echoMax: boolean;
  gateALogic: 'POSITIVE' | 'NEGATIVE' | 'OFF';
  gateBLogic: 'OFF' | 'POSITIVE' | 'NEGATIVE';
  alarmOutput: 'A(-)' | 'A(+)' | 'B(-)' | 'B(+)' | 'OFF';
  hornMode: 'OFF' | 'GATE A' | 'GATE B' | 'A+B';
  bStartMode: 'IP' | 'GATE A';
  analogOutput: 'A(%)' | 'A(TOF)' | 'B(%)' | 'B(TOF)' | 'OFF';
  pulserType: 'SPIKE' | 'SQUARE';

  // CONFIG3 (SETUP 1, SETUP 2, SETUP 3, YEARLY CAL)
  userGainStep: number;
  fKeyAssignments: [FKeyAction, FKeyAction, FKeyAction, FKeyAction];
  fKeyMode: 'ARROW' | 'FUNCTION';
  calReminder: boolean;
  powerSaver: 'OFF' | '10 MIN' | '30 MIN';
  yearlyCalDate: string;
  yearlyCalReminder: boolean;

  // CONFIG4 (OPERATOR, Auto Gain Ctrl, TOF in LAYER)
  operatorMode: 'EXPERT' | 'STANDARD' | 'LOCKED';
  agcMode: 'OFF' | 'GATE A' | 'GATE B';
  agcMaxAmpPct: number;
  agcMinAmpPct: number;
  agcNoiseLevelPct: number;
  tofInLayer: boolean;
  layerType: 'STANDARD' | 'THIN' | 'COATING';

  // Level 2 selected highlight cell (matches real machine neon green active cell)
  level2FocusCell: { col: number; row: number };

  // Toast / instrument status notification
  statusBanner: string | null;
}

export type ProbeType = 'normal' | 'dual' | 'angle';

export interface ProbeSpec {
  id: string;
  name: string;
  code: string;
  type: ProbeType;
  frequencyMHz: number;
  nominalAngleDeg: number; // 0 for normal/dual, 45/60/70 for angle
  trueAngleDeg: number; // Slight real-world manufacturing value e.g. 60.5° or 45.0°
  trueDelayUs: number; // Internal acoustic wedge / wear-plate round-trip delay in µs
  xValueMm: number; // Distance from exit index to front of housing
  housingWidthMm: number;
  housingHeightMm: number;
  elementDiameterMm: number;
  waveMode: 'L' | 'S';
  sensitivityDb: number; // Relative sensitivity
  description: string;
}

export interface FlawDef {
  id: string;
  name: string;
  type: 'sdh' | 'lamination' | 'crack' | 'slag' | 'lack_of_fusion' | 'root_crack' | 'corrosion';
  xMm: number; // Center X from left edge of specimen
  depthMm: number; // Depth from top scanning surface
  widthMm: number; // Horizontal extent (or diameter for SDH)
  heightMm: number; // Vertical extent (or diameter for SDH)
  orientationDeg: number; // 0 = horizontal, 90 = vertical, 60 = weld bevel
  reflectivity: number; // 0.1 .. 1.0
  description: string;
}

export interface StepSegment {
  xStart: number;
  xEnd: number;
  thicknessMm: number;
}

export interface SpecimenSpec {
  id: string;
  name: string;
  shortName: string;
  category: 'calibration' | 'inspection';
  widthMm: number;
  thicknessMm: number;
  material: string;
  velL: number; // Longitudinal velocity m/s
  velS: number; // Shear velocity m/s
  attenuationDbPerMm: number; // Material attenuation
  isIIWV1?: boolean;
  steps?: StepSegment[];
  hasWeld?: {
    centerXMm: number;
    rootWidthMm: number;
    capWidthMm: number;
    capHeightMm: number;
    bevelAngleDeg: number;
  };
  flaws: FlawDef[];
  description: string;
  recommendedProbeIds: string[];
}

export interface BenchState {
  specimenId: string;
  probeId: string;
  probeXMm: number; // Position of probe exit index point along top surface
  probeDirection: 1 | -1; // +1 faces right, -1 faces left
  couplantQuality: number; // 0.0 to 1.0
  xrayReveal: boolean; // Toggle visibility of hidden flaws during inspection
  userMarks: { xMm: number; depthMm: number; label: string }[];
}

export interface EchoEvent {
  tofUs: number; // Total physical round-trip time of flight in µs (including probe delay)
  apparentPathMm: number; // Calculated by USM 36 from current velocity & probeDelay
  amplitudePct: number; // Screen height % at current gain (can exceed 100%)
  intrinsicAmp0dB: number; // Amplitude factor before instrument gain
  label: string;
  sourceType: 'main_bang' | 'backwall' | 'r100' | 'sdh' | 'flaw' | 'geometry';
  flawId?: string;
  leg?: number;
}

export interface RaySegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  leg: number;
  hitLabel?: string;
}

export interface GateMeasurement {
  triggered: boolean;
  amplitudePct: number; // A%A or A%B (capped at 100% display, or >100% overflow)
  soundPathMm: number | null; // SA or SB
  rawTofUs: number | null; // True physical TOF of the measured echo
  depthMm: number | null; // DA or DB
  projDistMm: number | null; // PA or PB
  redProjDistMm: number | null; // RA or RB
  leg: number | null; // LA or LB
  peakScreenXNorm: number | null; // 0..1 position on screen
  dBrDb: number | null; // dB relative to DAC or dB REF
  aPctRef: number | null; // % relative to DAC
}

export interface SimulationFrame {
  ascanSamples: Float32Array; // 500 samples normalized 0..1.2 (or -1.2..1.2 for RF)
  echoes: EchoEvent[];
  gateA: GateMeasurement;
  gateB: GateMeasurement;
  sbaMm: number | null; // SB - SA
  rays: RaySegment[];
  activeThicknessAtProbe: number;
  dacCurveScreenY: (number | null)[]; // Same length as ascanSamples, amplitude % (0..100)
  dacMinus6Y: (number | null)[];
  dacMinus14Y: (number | null)[];
}
