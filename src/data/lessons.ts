import type { BenchState, ProbeSpec, SimulationFrame, SpecimenSpec, USM36State } from '../types/usm36';

export interface LessonStep {
  id: string;
  title: string;
  instruction: string;
  hint: string;
  manualRef: string;
  check: (
    state: USM36State,
    bench: BenchState,
    frame: SimulationFrame,
    probe: ProbeSpec,
    specimen: SpecimenSpec
  ) => boolean;
}

export interface TrainingModule {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  level: 'Básico' | 'Intermedio' | 'Avanzado';
  duration: string;
  recommendedSpecimenId: string;
  recommendedProbeId: string;
  initialProbeXMm: number;
  initialProbeDir: 1 | -1;
  initialXrayReveal: boolean;
  initialStatePatch: Partial<USM36State>;
  steps: LessonStep[];
}

export const TRAINING_MODULES: TrainingModule[] = [
  {
    id: 'mod0_unit_cal',
    number: 0,
    title: 'Calibración Oficial de la Unidad (in: 1.0" – 4.0")',
    subtitle: 'Procedimiento exacto de clase: EVAL · CONFIG1/2 · RANGE 8" · PULSER · RECEIVER · AUTOCAL',
    level: 'Básico',
    duration: '6 min',
    recommendedSpecimenId: 'cal_in_1_4',
    recommendedProbeId: 'cl5mhz',
    initialProbeXMm: 55,
    initialProbeDir: 1,
    initialXrayReveal: true,
    initialStatePatch: {
      level: 1,
      activeGroup: 'RANGE',
      units: 'mm', // Must change to 'in' in CONFIG1!
      resultsMode: '6 MEAS', // Must set LARGE + SA/PA/DA/LA in EVAL!
      readingSlots: ['A%A', 'SA', 'SB', 'SBA', 'N/A', 'N/A'],
      gateALogic: 'POSITIVE',
      gateBLogic: 'POSITIVE',
      gateA: { startMm: 22, widthMm: 14, thresholdPct: 30, tofMode: 'FLANK', enabled: true },
      gateB: { startMm: 50, widthMm: 20, thresholdPct: 30, tofMode: 'FLANK', enabled: true },
      gainDb: 22.0,
      gainStep: 0.2,
      rangeMm: 100.0,
      probeDelayUs: 0.0,
      velocityMs: 5600,
      velocityLabel: 'CUSTOM',
      displayDelayMm: 0.0,
      voltage: 'HIGH', // Must set LOW
      energy: 'HIGH', // Must set LOW
      damping: '400 OHM', // Must set 50 OHM
      prfMode: 'AUTO LOW',
      frequency: '5 MHz', // Must set BROADBAND
      rectify: 'POS HW', // Must set FULLWAVE
      dual: true, // Must set OFF
      rejectPct: 10, // Must set 0%
      autocalSRef1: 25.4,
      autocalSRef2: 127.0, // Starts at 5.000 in, user sets 4.000 in
      autocalStep: 'IDLE',
      probeAngleDeg: 0,
      colorLeg: false,
      dacMode: 'OFF',
      measPreset: 'NORMAL',
    },
    steps: [
      {
        id: 'm0_s1',
        title: 'Nivel 2 → EVAL: Reading 1–4 (SA, PA, DA, LA) y Mode = LARGE',
        instruction:
          'Entra a Nivel 2 (MENÚ NIVEL 2 o HOME largo). En EVAL configura RESULTS 1 con SA, PA, DA, LA y RESULTS 2 → MODE en LARGE.',
        hint: 'Haz clic en MENÚ NIVEL 2 → pestaña EVAL. Ajusta READING 1=SA, READING 2=PA, READING 3=DA, READING 4=LA y MODE=LARGE.',
        manualRef: 'Hoja Unidad · EVAL',
        check: (state) =>
          state.resultsMode === 'LARGE' &&
          state.readingSlots[0] === 'SA' &&
          state.readingSlots[1] === 'PA' &&
          state.readingSlots[2] === 'DA' &&
          state.readingSlots[3] === 'LA',
      },
      {
        id: 'm0_s2',
        title: 'CONFIG1 (UNITS = in) y CONFIG2 (Gate A Positive, Gate B OFF)',
        instruction:
          'En CONFIG1 cambia UNITS a in. Luego ve a CONFIG2 → GATEMODE 1, deja GATE A LOGIC en POSITIVE y cambia GATE B LOGIC a OFF. Pulsa HOME para volver al A-Scan.',
        hint: 'En Nivel 2 abre CONFIG1 y haz clic en UNITS hasta ver "in". Luego en CONFIG2 haz clic en GATE B LOGIC hasta ver "OFF" en azul, y pulsa HOME.',
        manualRef: 'Hoja Unidad · CONFIG1 & CONFIG2',
        check: (state) =>
          state.units === 'in' &&
          state.gateA.enabled &&
          state.gateALogic === 'POSITIVE' &&
          !state.gateB.enabled,
      },
      {
        id: 'm0_s3',
        title: 'RANGE: 8.000 in (2 × máx. 4.0") y Velocity = 0.2323 in/µs',
        instruction:
          'En Nivel 1 → RANGE, ajusta range a 8.000 in (doble de Ref2 = 4.0 in), velocity a .2323 in/uS (5900 m/s), Probe Delay en 0.000 µs y Display Delay en 0.000 in.',
        hint: 'En RANGE haz clic en range y gira la rueda derecha hasta 8.000 in (usa Shift para pasos de 2 in). Luego en velocity usa Shift para elegir STEEL L (in) = .2323 in/uS.',
        manualRef: 'Hoja Unidad · RANGE',
        check: (state) =>
          state.units === 'in' &&
          state.rangeMm >= 198 &&
          state.rangeMm <= 260 &&
          Math.abs(state.velocityMs / 25400 - 0.2323) <= 0.001 &&
          state.displayDelayMm < 0.5,
      },
      {
        id: 'm0_s4',
        title: 'PULSER: VOLTAGE LOW · ENERGY LOW · DAMPING 50 OHM · AUTO LOW',
        instruction:
          'Abre la pestaña PULSER y configura VOLTAGE = LOW, ENERGY = LOW, DAMPING = 50 OHM y PRF MODE = AUTO LOW (400 Hz).',
        hint: 'Haz clic en cada parámetro de PULSER y ajusta con la rueda derecha o teclas F1/F2.',
        manualRef: 'Hoja Unidad · PULSER',
        check: (state) =>
          state.voltage === 'LOW' &&
          state.energy === 'LOW' &&
          state.damping === '50 OHM' &&
          state.prfMode === 'AUTO LOW',
      },
      {
        id: 'm0_s5',
        title: 'RECEIVER: BROADBAND · FULLWAVE · DUAL OFF · REJECT 0%',
        instruction:
          'Abre RECEIVER y configura FREQUENCY = BROADBAND, RECTIFY = FULLWAVE, DUAL = OFF y REJECT = 0%. ¡Al apagar DUAL aparecerán todos los ecos del bloque de 1.0"!',
        hint: 'En RECEIVER selecciona cada parámetro y ajústalo a BROADBAND, FULLWAVE, OFF y 0%.',
        manualRef: 'Hoja Unidad · RECEIVER',
        check: (state) =>
          state.frequency === 'BROADBAND' &&
          state.rectify === 'FULL' &&
          state.dual === false &&
          state.rejectPct === 0,
      },
      {
        id: 'm0_s6',
        title: 'GATE A: Configurar TOF MODE = PEAK y A THRESHOLD = 40%',
        instruction:
          'Antes de calibrar, entra a GATE A y cambia TOF MODE a PEAK con A THRESHOLD en 40% (cierre de CONFIGURACIÓN).',
        hint: 'Haz clic en la pestaña GATE A, selecciona TOF MODE hasta PEAK y ajusta A THRESHOLD a 40%.',
        manualRef: 'Video de Clase · GATE A',
        check: (state) =>
          state.gateA.tofMode === 'PEAK' &&
          state.gateA.thresholdPct >= 38 &&
          state.gateA.thresholdPct <= 42,
      },
      {
        id: 'm0_s7',
        title: 'CAL → AUTOCAL (Ref 1): Fijar 1.0" / 4.0" y capturar 1er eco (S-REF1?)',
        instruction:
          'Abre CAL → AUTOCAL, fija s-ref1 = 1.000 in y s-ref2 = 4.000 in. Coloca GATE A sobre el 1er eco (1.0", ~70% FSH) y pulsa ✓ en RECORD para iniciar (S-REF1?) y otra vez ✓ para confirmar.',
        hint: 'Haz clic dos veces en CAL para abrir AUTOCAL. Asegúrate de que el 1er eco cruce GATE A, pulsa ✓ en RECORD dos veces hasta ver S-REF2?.',
        manualRef: 'Video de Clase · AUTOCAL Ref 1',
        check: (state) =>
          Math.abs(state.autocalSRef1 - 25.4) <= 1.0 &&
          Math.abs(state.autocalSRef2 - 101.6) <= 1.0 &&
          (state.autocalStep === 'WAIT_REF2' || state.autocalStep === 'DONE'),
      },
      {
        id: 'm0_s8',
        title: 'CAL → AUTOCAL (Ref 2): Mover GATE A al 4º eco (4.0") y confirmar S-REF2?',
        instruction:
          'Sube la ganancia (GAIN) si hace falta para llevar el 4º eco (4.0") al ~70% FSH, desplaza gate a start sobre ese 4º eco (~4.085 in) y pulsa ✓ en RECORD para obtener AUTOCAL COMPLETE.',
        hint: 'En AUTOCAL, ajusta gate a start alrededor de 3.80 in (o arrastra la barra verde sobre el 4º eco), sube GAIN cerca de 31 dB y pulsa ✓ en RECORD.',
        manualRef: 'Video de Clase · AUTOCAL Complete',
        check: (state) =>
          state.autocalStep === 'DONE' &&
          Math.abs(state.probeDelayUs - 0.733) <= 0.08 &&
          Math.abs(state.velocityMs / 25400 - 0.2323) <= 0.002,
      },
    ],
  },
  {
    id: 'mod1_basics',
    number: 1,
    title: 'Primer Contacto con el USM 36 y Eco en Acero',
    subtitle: 'Acoplamiento, Ganancia (dB), Rectificación y Congelado (Freeze)',
    level: 'Básico',
    duration: '3 min',
    recommendedSpecimenId: 'iiw_v1',
    recommendedProbeId: 'mb4s',
    initialProbeXMm: 45,
    initialProbeDir: 1,
    initialXrayReveal: true,
    initialStatePatch: {
      gainDb: 16.5,
      rangeMm: 100,
      velocityMs: 5920,
      velocityLabel: 'ACERO L',
      probeDelayUs: 1.45,
      probeAngleDeg: 0,
      dual: false,
      rectify: 'FULL',
      activeGroup: 'RANGE',
      measPreset: 'NORMAL',
      readingSlots: ['A%A', 'SA', 'SB', 'SBA', 'N/A', 'N/A'],
      gateA: { startMm: 18, widthMm: 16, thresholdPct: 35, tofMode: 'FLANK', enabled: true },
    },
    steps: [
      {
        id: 'm1_s1',
        title: 'Acoplar el palpador sobre la zona de 25 mm del bloque IIW-V1',
        instruction:
          'Asegúrate de que el palpador Haz Normal (MB4S 4MHz) esté sobre la sección izquierda (25 mm) del bloque IIW-V1 y con acoplante (gel) al menos al 80%.',
        hint: 'En el Banco Acústico inferior, desliza el palpador entre X = 15 y 85 mm y sube el control de Gel Acoplante a ≥ 80%.',
        manualRef: 'Manual §3.3 / §5.8',
        check: (_s, bench, _f, probe, specimen) =>
          specimen.id === 'iiw_v1' &&
          probe.id === 'mb4s' &&
          bench.probeXMm >= 10 &&
          bench.probeXMm <= 90 &&
          bench.couplantQuality >= 0.8,
      },
      {
        id: 'm1_s2',
        title: 'Llevar el 1er eco de fondo al ~80% de altura de pantalla (FSH)',
        instruction:
          'Gira la rueda izquierda de GANANCIA (GAIN) hasta que el eco de 25 mm dentro de la Puerta A alcance entre 75% y 85% FSH (mira el indicador A%A arriba).',
        hint: 'Usa la rueda giratoria izquierda del USM 36 (o las teclas +/-) para subir la ganancia alrededor de 24–26 dB.',
        manualRef: 'Manual §5.2',
        check: (_s, _b, frame) =>
          frame.gateA.triggered &&
          frame.gateA.amplitudePct >= 75 &&
          frame.gateA.amplitudePct <= 86,
      },
      {
        id: 'm1_s3',
        title: 'Probar el modo de Rectificación RF y volver a FULL',
        instruction:
          'Navega al grupo RECEIVER, selecciona RECTIFY y cámbialo a RF para observar la onda ultrasónica sin rectificar (radiofrecuencia bipolar).',
        hint: 'Haz clic en la pestaña RECEIVER (o usa la rueda derecha / teclas F3–F4), selecciona RECTIFY con ✓ y gíralo hasta RF.',
        manualRef: 'Manual §5.6 (p.95)',
        check: (state) => state.rectify === 'RF',
      },
      {
        id: 'm1_s4',
        title: 'Congelar el A-Scan con la tecla FREEZE (❄)',
        instruction:
          'Vuelve RECTIFY a FULL (opcional) y pulsa la tecla física FREEZE (❄) en la esquina inferior izquierda del equipo para congelar la señal.',
        hint: 'Haz clic en el botón con el ícono de copo de nieve ❄ debajo de la pantalla.',
        manualRef: 'Manual §4.1 / §5.15',
        check: (state) => state.frozen === true,
      },
    ],
  },
  {
    id: 'mod2_normal_cal',
    number: 2,
    title: 'Calibración Haz Normal — Velocidad Conocida',
    subtitle: 'Procedimiento oficial USM 36 Caso A en bloque IIW-V1 (25 mm)',
    level: 'Básico',
    duration: '5 min',
    recommendedSpecimenId: 'iiw_v1',
    recommendedProbeId: 'mb4s',
    initialProbeXMm: 50,
    initialProbeDir: 1,
    initialXrayReveal: true,
    initialStatePatch: {
      gainDb: 25.0,
      rangeMm: 150,
      velocityMs: 5600, // Deliberately slightly off!
      velocityLabel: 'CUSTOM',
      probeDelayUs: 0.0, // Uncalibrated!
      probeAngleDeg: 0,
      dual: false,
      rectify: 'FULL',
      frozen: false,
      activeGroup: 'RANGE',
      measPreset: 'NORMAL',
      gateA: { startMm: 45, widthMm: 15, thresholdPct: 35, tofMode: 'FLANK', enabled: true },
    },
    steps: [
      {
        id: 'm2_s1',
        title: 'Establecer el Rango (RANGE) en 100 mm',
        instruction:
          'En el grupo RANGE, selecciona RANGE y ajústalo a exactamente 100.00 mm para visualizar 4 ecos múltiples del espesor de 25 mm (25, 50, 75, 100 mm).',
        hint: 'Haz clic en RANGE en la barra izquierda (o pulsa ✓) y gira la rueda derecha hasta 100.00 mm.',
        manualRef: 'Manual §5.8 Caso A (p.105)',
        check: (state) => Math.abs(state.rangeMm - 100) < 0.5,
      },
      {
        id: 'm2_s2',
        title: 'Configurar Velocidad del Acero Longitudinal (5920 m/s)',
        instruction:
          'Selecciona VELOCITY en el grupo RANGE y ajústalo a 5920 m/s (velocidad longitudinal estándar del acero según ISO 10863).',
        hint: 'Selecciona VELOCITY y gira la rueda derecha hasta 5920 m/s (o usa clic/paso grueso para elegir ACERO L).',
        manualRef: 'Manual §5.8 (p.105)',
        check: (state) => Math.abs(state.velocityMs - 5920) <= 15,
      },
      {
        id: 'm2_s3',
        title: 'Posicionar la Puerta A (GATE A) sobre el 1er eco de calibración',
        instruction:
          'Ve al grupo GATE A y mueve gate a start para capturar el primer eco de fondo (que aparecerá cerca de ~29.3 mm antes de ajustar el delay).',
        hint: 'En GATE A, ajusta gate a start alrededor de 20–26 mm para que la barra verde cruce el primer eco grande.',
        manualRef: 'Manual §5.7 / §5.8',
        check: (_s, _b, frame) =>
          frame.gateA.triggered &&
          frame.gateA.soundPathMm !== null &&
          frame.gateA.soundPathMm >= 22 &&
          frame.gateA.soundPathMm <= 33,
      },
      {
        id: 'm2_s4',
        title: 'Ajustar PROBE DELAY hasta leer SA = 25.00 mm exactos',
        instruction:
          'Regresa al grupo RANGE, selecciona PROBE DELAY y auméntalo gradualmente (aprox. 1.45 µs) hasta que la lectura superior SA/ marque 25.00 mm (±0.15 mm).',
        hint: 'Con PROBE DELAY seleccionado, gira la rueda derecha en pasos finos (0.02 µs) mirando SA/ arriba hasta llegar a 25.00 mm. ¡Verás los ecos alinearse exactamente en 25, 50, 75 y 100 mm!',
        manualRef: 'Manual §5.8 Ejemplo K1 (p.105)',
        check: (_s, _b, frame) =>
          frame.gateA.triggered &&
          frame.gateA.soundPathMm !== null &&
          Math.abs(frame.gateA.soundPathMm - 25.0) <= 0.18,
      },
    ],
  },
  {
    id: 'mod3_autocal',
    number: 3,
    title: 'Calibración Semiautomática 2 Puntos (AUTOCAL)',
    subtitle: 'Velocidad desconocida en acero + Palpador Dual en Bloque Escalonado',
    level: 'Intermedio',
    duration: '5 min',
    recommendedSpecimenId: 'step_wedge',
    recommendedProbeId: 'da301',
    initialProbeXMm: 20, // On 5mm step!
    initialProbeDir: 1,
    initialXrayReveal: true,
    initialStatePatch: {
      gainDb: 30.0,
      rangeMm: 50,
      velocityMs: 5200, // Unknown/wrong velocity!
      velocityLabel: 'CUSTOM',
      probeDelayUs: 0.5, // Wrong delay!
      probeAngleDeg: 0,
      dual: false, // Deliberately OFF so user learns DUAL=ON!
      rectify: 'FULL',
      frozen: false,
      activeGroup: 'RECEIVER',
      measPreset: 'NORMAL',
      autocalSRef1: 5.0,
      autocalSRef2: 25.0,
      autocalStep: 'IDLE',
      gateA: { startMm: 10, widthMm: 12, thresholdPct: 35, tofMode: 'FLANK', enabled: true },
    },
    steps: [
      {
        id: 'm3_s1',
        title: 'Activar modo Doble Cristal (DUAL = ON) en RECEIVER',
        instruction:
          'Estamos usando el palpador Dual DA301 (5 MHz TR) en el bloque escalonado. Sin DUAL = ON casi no hay eco. Ve a RECEIVER y activa DUAL (TR) en ON.',
        hint: 'En el grupo RECEIVER, selecciona DUAL (TR) y cámbialo a ON. ¡De inmediato aparecerá el eco del escalón!',
        manualRef: 'Manual §5.6 / §5.8 (p.95, 109)',
        check: (state, _b, _f, probe) => probe.id === 'da301' && state.dual === true,
      },
      {
        id: 'm3_s2',
        title: 'Configurar S-REF 1 = 5.00 mm y S-REF 2 = 25.00 mm en AUTOCAL',
        instruction:
          'Cambia al grupo AUTOCAL y verifica que s-ref1 esté en 5.00 mm y s-ref2 esté en 25.00 mm (los dos extremos del bloque escalonado).',
        hint: 'Haz clic en la pestaña AUTOCAL y ajusta s-ref1 = 5.00 mm y s-ref2 = 25.00 mm.',
        manualRef: 'Manual §5.8 Caso B (p.106)',
        check: (state) =>
          state.activeGroup === 'AUTOCAL' &&
          Math.abs(state.autocalSRef1 - 5.0) <= 0.1 &&
          Math.abs(state.autocalSRef2 - 25.0) <= 0.1,
      },
      {
        id: 'm3_s3',
        title: 'Capturar Eco 1 en el escalón de 5 mm',
        instruction:
          'Coloca el palpador sobre el escalón de 5 mm (X = 5..35 mm), ajusta gate a start sobre ese primer eco, pulsa ✓ en RECORD para iniciar y otra vez ✓ en RECORD para grabar Eco 1.',
        hint: 'Asegúrate de que el eco del escalón de 5 mm cruce la barra verde de GATE A (sube ganancia si hace falta), luego pulsa ✓ en RECORD hasta que indique "ECO 1 OK".',
        manualRef: 'Manual §5.8 (p.107)',
        check: (state) =>
          state.autocalStep === 'WAIT_REF2' || state.autocalStep === 'DONE',
      },
      {
        id: 'm3_s4',
        title: 'Mover al escalón de 25 mm y completar AUTOCAL',
        instruction:
          'Mueve el palpador al escalón derecho de 25 mm (X = 165..195 mm), desplaza gate a start sobre el eco de 25 mm y pulsa ✓ en RECORD para que el USM 36 calcule velocidad y delay automáticamente.',
        hint: 'Cuando el eco de 25 mm esté dentro de GATE A, selecciona RECORD y pulsa ✓. Aparecerá "AUTOCAL COMPLETE" y compensará automáticamente el error V-path del palpador dual.',
        manualRef: 'Manual §5.8 (p.108-111)',
        check: (state) => state.autocalStep === 'DONE',
      },
    ],
  },
  {
    id: 'mod4_angle_cal',
    number: 4,
    title: 'Calibración Haz Angular 60° en Bloque IIW-V1',
    subtitle: 'Punto de salida (Index Point), Arco R100, Onda Transversal y TRIG',
    level: 'Intermedio',
    duration: '6 min',
    recommendedSpecimenId: 'iiw_v1',
    recommendedProbeId: 'mwb60',
    initialProbeXMm: 185, // Slightly off index point (200mm)!
    initialProbeDir: 1,
    initialXrayReveal: true,
    initialStatePatch: {
      gainDb: 34.0,
      rangeMm: 250,
      velocityMs: 5920, // Still on longitudinal! Must change to 3255 m/s!
      velocityLabel: 'ACERO L',
      probeDelayUs: 0.0, // Uncalibrated wedge delay!
      probeAngleDeg: 0,
      thicknessMm: 20,
      xValueMm: 12.5,
      colorLeg: false,
      dual: false,
      rectify: 'FULL',
      frozen: false,
      activeGroup: 'RANGE',
      measPreset: 'ANGLE',
      gateA: { startMm: 85, widthMm: 35, thresholdPct: 30, tofMode: 'PEAK', enabled: true },
    },
    steps: [
      {
        id: 'm4_s1',
        title: 'Cambiar VELOCITY a Onda Transversal en Acero (3255 m/s)',
        instruction:
          'Los palpadores angulares propagan ondas transversales (corte) en acero. En el grupo RANGE, cambia VELOCITY a 3255 m/s (ACERO S).',
        hint: 'Selecciona VELOCITY en RANGE y ajústalo a 3255 m/s (o selecciona el preset ACERO S).',
        manualRef: 'Manual §5.4 / §5.8',
        check: (state) => Math.abs(state.velocityMs - 3255) <= 25,
      },
      {
        id: 'm4_s2',
        title: 'Hallar el Punto de Salida (Index Point) maximizando el eco R100',
        instruction:
          'Desliza el palpador MWB 60-4 suavemente cerca de X = 200 mm mirando hacia la derecha (→) hasta MAXIMIZAR la amplitud del eco reflejado por el arco R100 mm.',
        hint: 'El centro del cuadrante R100 del bloque IIW-V1 está exactamente en X = 200.0 mm. Mueve el palpador en el banco hasta que el rayo incida perpendicular al arco y la señal alcance su pico máximo.',
        manualRef: 'Manual §5.12 / ISO 2400',
        check: (_s, bench, frame, probe, specimen) =>
          specimen.id === 'iiw_v1' &&
          probe.type === 'angle' &&
          bench.probeDirection === 1 &&
          Math.abs(bench.probeXMm - 200) <= 1.8 &&
          frame.echoes.some((e) => e.sourceType === 'r100' && e.amplitudePct >= 30),
      },
      {
        id: 'm4_s3',
        title: 'Calibrar PROBE DELAY (zapata acrílica) a SA = 100.00 mm',
        instruction:
          'Con GATE A sobre el 1er eco del arco R100, ajusta PROBE DELAY en RANGE (aprox. 7.18 µs para MWB 60-4) hasta que la lectura SA/ sea 100.00 mm (±0.35 mm).',
        hint: 'Mueve GATE A si el eco se sale de la puerta, y sube PROBE DELAY (puedes usar paso grueso con Shift o botones rápidos) hasta que SA/ = 100.00 mm exactos.',
        manualRef: 'Manual §5.8 (p.105)',
        check: (_s, _b, frame) =>
          frame.gateA.triggered &&
          frame.gateA.soundPathMm !== null &&
          Math.abs(frame.gateA.soundPathMm - 100.0) <= 0.4,
      },
      {
        id: 'm4_s4',
        title: 'Configurar trigonometría en grupo TRIG (60°, T=20mm, COLOR LEG ON)',
        instruction:
          'Ve al grupo TRIG, establece PROBE ANGLE en 60.0° (K = 1.73), THICKNESS en 20.00 mm y activa COLOR LEG = ON para visualizar las piernas (Legs 1, 2, 3) en pantalla.',
        hint: 'En la pestaña TRIG, ajusta los parámetros para que el USM 36 calcule automáticamente Profundidad (DA), Distancia Proyectada Reducida (RA) y Pierna (LA).',
        manualRef: 'Manual §5.12 (p.120-124)',
        check: (state) =>
          Math.abs(state.probeAngleDeg - 60) <= 0.5 &&
          Math.abs(state.thicknessMm - 20) <= 0.5 &&
          state.colorLeg === true,
      },
    ],
  },
  {
    id: 'mod5_dac',
    number: 5,
    title: 'Construcción de Curva DAC / TCG en Acero',
    subtitle: 'Registro de 3 barrenos laterales SDH (1/4T, 1/2T, 3/4T) con AUTO80',
    level: 'Avanzado',
    duration: '6 min',
    recommendedSpecimenId: 'dac_asme',
    recommendedProbeId: 'mb4s',
    initialProbeXMm: 60, // Directly over SDH 1/4T!
    initialProbeDir: 1,
    initialXrayReveal: true,
    initialStatePatch: {
      gainDb: 28.0,
      rangeMm: 50,
      velocityMs: 5920,
      velocityLabel: 'ACERO L',
      probeDelayUs: 1.45, // Already calibrated for MB4S!
      probeAngleDeg: 0,
      dual: false,
      rectify: 'FULL',
      frozen: false,
      activeGroup: 'DAC/TCG',
      measPreset: 'DAC',
      dacPoints: [],
      dacMode: 'OFF',
      gateA: { startMm: 5, widthMm: 10, thresholdPct: 25, tofMode: 'PEAK', enabled: true },
    },
    steps: [
      {
        id: 'm5_s1',
        title: 'Registrar Punto 1 sobre el SDH 1/4T (9.5 mm) usando AUTO80 + RECORD',
        instruction:
          'Con el palpador en X = 60 mm (sobre el barreno 1/4T) y GATE A cubriendo su eco (~8 mm), selecciona AUTO80 y pulsa ✓ (lleva el eco a 80%), luego pulsa ✓ en RECORD.',
        hint: 'Asegúrate de que el eco del SDH (no el de fondo de 38 mm) esté dentro de GATE A. Pulsa ✓ en AUTO80 y después ✓ en RECORD.',
        manualRef: 'Manual §5.18 (p.170-171)',
        check: (state) => state.dacPoints.length >= 1,
      },
      {
        id: 'm5_s2',
        title: 'Registrar Punto 2 sobre el SDH 1/2T (19.0 mm)',
        instruction:
          'Mueve el palpador al barreno central en X = 120 mm, desplaza gate a start (~14 mm) para capturar su eco, pulsa ✓ en AUTO80 y luego ✓ en RECORD.',
        hint: 'Observa cómo se requiere más ganancia (dB) para llevar el segundo barreno al 80% debido a la divergencia del haz y atenuación del acero.',
        manualRef: 'Manual §5.18 (p.171)',
        check: (state) => state.dacPoints.length >= 2,
      },
      {
        id: 'm5_s3',
        title: 'Registrar Punto 3 sobre el SDH 3/4T (28.5 mm) y activar la curva DAC',
        instruction:
          'Mueve el palpador al tercer barreno en X = 180 mm, mueve gate a start (~24 mm), ejecuta AUTO80 y RECORD. ¡La curva DAC (0 dB, -6 dB, -14 dB) se trazará en el A-Scan!',
        hint: 'Con 3 puntos registrados, también puedes pulsar ✓ en DAC MODE para alternar entre curva DAC y compensación electrónica TCG (curva plana al 80%).',
        manualRef: 'Manual §5.18 (p.172-178)',
        check: (state) => state.dacPoints.length >= 3 && state.dacMode !== 'OFF',
      },
    ],
  },
  {
    id: 'mod6_weld_aws',
    number: 6,
    title: 'Inspección de Soldadura en Acero y Evaluación AWS D1.1',
    subtitle: 'Barrido a ciegas en 1ª/2ª pierna + Cálculo de clase D = A − B − C',
    level: 'Avanzado',
    duration: '8 min',
    recommendedSpecimenId: 'iiw_v1',
    recommendedProbeId: 'mwb60',
    initialProbeXMm: 129, // Aiming right at Ø1.5mm SDH in V1!
    initialProbeDir: 1,
    initialXrayReveal: false, // Blind inspection mode for weld!
    initialStatePatch: {
      gainDb: 44.0,
      rangeMm: 100,
      velocityMs: 3255,
      velocityLabel: 'ACERO S',
      probeDelayUs: 7.18, // Pre-calibrated for MWB 60-4
      probeAngleDeg: 60.0,
      thicknessMm: 20.0,
      xValueMm: 12.5,
      colorLeg: true,
      dual: false,
      rectify: 'FULL',
      frozen: false,
      activeGroup: 'AWS D1.1',
      measPreset: 'AWS',
      awsBRefDb: null,
      awsAIndDb: null,
      awsCAttenDb: null,
      awsDRatingDb: null,
      gateA: { startMm: 22, widthMm: 20, thresholdPct: 25, tofMode: 'PEAK', enabled: true },
    },
    steps: [
      {
        id: 'm6_s1',
        title: 'Establecer Ganancia de Referencia (B) en el barreno Ø1.5 mm del IIW-V1',
        instruction:
          'Con el bloque IIW-V1 y palpador 60°, maximiza el eco del barreno Ø1.5 mm (cerca de X = 129 mm →), ajústalo entre 45% y 55% FSH con GAIN, y pulsa ✓ en B REFERENCE (menú AWS D1.1).',
        hint: 'Según el Manual §5.11, AWS D1.1 solo permite grabar B cuando el eco está entre 45% y 55% de altura. Mueve el palpador ~129 mm hasta ver el eco a ~30 mm, lleva A%A a 50% y pulsa ✓ en B REFERENCE.',
        manualRef: 'Manual §5.11 (p.118)',
        check: (state) => state.awsBRefDb !== null,
      },
      {
        id: 'm6_s2',
        title: 'Cambiar a la Probeta de Soldadura en V (20 mm) y detectar un defecto',
        instruction:
          'En el selector de Probetas, elige "Soldadura V 20 mm". Barre el palpador 60° desde X = 75 mm hacia la soldadura (centro en X = 145 mm) hasta capturar un eco de defecto en GATE A.',
        hint: 'Observa las bandas COLOR LEG: zona azul = 1ª pierna (raíz/bisel), zona ámbar = 2ª pierna (parte superior del bisel/corona). Revisa DA (profundidad) y RA (distancia desde el frente del palpador).',
        manualRef: 'Manual §5.11 / §5.12',
        check: (_s, _b, frame, _p, specimen) =>
          specimen.id === 'steel_weld' &&
          frame.gateA.triggered &&
          frame.echoes.some((e) => e.sourceType === 'flaw' && e.amplitudePct >= 25),
      },
      {
        id: 'm6_s3',
        title: 'Evaluar el defecto con A INDICATION y obtener la calificación D (AWS D1.1)',
        instruction:
          'Maximiza el eco del defecto encontrado, ajusta GAIN para llevarlo al 50% FSH (45%–55%), selecciona A INDICATION en AWS D1.1 y pulsa ✓. El equipo calculará C y el índice D = A − B − C.',
        hint: 'Una vez calculado D, puedes activar el botón "Rayos X" en el banco acústico para comprobar qué defecto encontraste y verificar tu lectura de profundidad DA y posición.',
        manualRef: 'Manual §5.11 (p.117-119)',
        check: (state) => state.awsDRatingDb !== null,
      },
    ],
  },
];
