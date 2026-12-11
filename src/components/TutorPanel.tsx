import React, { useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  GraduationCap,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { TRAINING_MODULES, type TrainingModule } from '../data/lessons';
import type { BenchState, ProbeSpec, SimulationFrame, SpecimenSpec, USM36State } from '../types/usm36';

interface TutorPanelProps {
  state: USM36State;
  bench: BenchState;
  frame: SimulationFrame;
  probe: ProbeSpec;
  specimen: SpecimenSpec;
  activeModuleId: string;
  completedSteps: Record<string, boolean>;
  onLoadModule: (mod: TrainingModule) => void;
  onQuickCalibrateForSandbox: () => void;
}

export const TutorPanel: React.FC<TutorPanelProps> = ({
  state,
  bench,
  frame,
  probe,
  specimen,
  activeModuleId,
  completedSteps,
  onLoadModule,
  onQuickCalibrateForSandbox,
}) => {
  const [tab, setTab] = useState<'tutor' | 'manual' | 'diag'>('tutor');
  const [openHintId, setOpenHintId] = useState<string | null>(null);

  const activeModule =
    TRAINING_MODULES.find((m) => m.id === activeModuleId) ?? TRAINING_MODULES[0];

  const moduleDoneCount = activeModule.steps.filter((s) => completedSteps[s.id]).length;
  const moduleComplete = moduleDoneCount === activeModule.steps.length;

  // Calibration accuracy calculation vs true physical steel/probe parameters
  const trueVel = probe.waveMode === 'L' ? specimen.velL : specimen.velS;
  const velErrPct = ((state.velocityMs - trueVel) / trueVel) * 100;
  const delayErrUs = state.probeDelayUs - probe.trueDelayUs;
  const isWellCalibrated = Math.abs(velErrPct) < 1.2 && Math.abs(delayErrUs) < 0.12;
  const dualMismatch =
    (probe.type === 'dual' && !state.dual) || (probe.type !== 'dual' && state.dual);

  return (
    <div className="rounded-2xl bg-slate-900 border border-slate-700/90 shadow-2xl flex flex-col h-full overflow-hidden">
      {/* Top Panel Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-950/90 text-xs font-bold">
        <button
          type="button"
          onClick={() => setTab('tutor')}
          className={`py-2.5 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            tab === 'tutor'
              ? 'border-sky-400 text-sky-300 bg-slate-900/70'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <GraduationCap className="w-4 h-4" />
          <span>Prácticas</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('manual')}
          className={`py-2.5 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            tab === 'manual'
              ? 'border-amber-400 text-amber-300 bg-slate-900/70'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Manual</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('diag')}
          className={`py-2.5 px-2 flex items-center justify-center gap-1.5 border-b-2 transition-colors ${
            tab === 'diag'
              ? 'border-emerald-400 text-emerald-300 bg-slate-900/70'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Estado UT</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-slate-200">
        {tab === 'tutor' && (
          <>
            {/* Module Selector Pills */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Módulos de Entrenamiento en Acero
                </span>
                <span className="text-[11px] font-mono text-sky-400">
                  {TRAINING_MODULES.filter((m) =>
                    m.steps.every((st) => completedSteps[st.id])
                  ).length}
                  /{TRAINING_MODULES.length} completados
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1">
                {TRAINING_MODULES.map((m) => {
                  const isAct = m.id === activeModule.id;
                  const allDone = m.steps.every((st) => completedSteps[st.id]);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onLoadModule(m)}
                      className={`py-1.5 rounded-lg text-xs font-black border transition-all ${
                        isAct
                          ? 'bg-sky-500 text-slate-950 border-sky-300 shadow'
                          : allDone
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-500/30'
                            : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                      title={`Módulo ${m.number}: ${m.title}`}
                    >
                      {m.number === 0 ? '★U' : `M${m.number}`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Module Header Card */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-700/80 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        activeModule.level === 'Básico'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : activeModule.level === 'Intermedio'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-purple-500/20 text-purple-300'
                      }`}
                    >
                      {activeModule.level}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      ~{activeModule.duration}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white leading-snug">
                    {activeModule.number}. {activeModule.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">{activeModule.subtitle}</p>
                </div>
              </div>

              {/* Progress bar + Reset Scenario button */}
              <div className="flex items-center gap-2 pt-1">
                <div className="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      moduleComplete ? 'bg-emerald-400' : 'bg-sky-400'
                    }`}
                    style={{ width: `${(moduleDoneCount / activeModule.steps.length) * 100}%` }}
                  />
                </div>
                <span className="text-[11px] font-mono font-bold text-slate-300">
                  {moduleDoneCount}/{activeModule.steps.length}
                </span>
                <button
                  type="button"
                  onClick={() => onLoadModule(activeModule)}
                  className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-600 text-[10px] font-bold flex items-center gap-1"
                  title="Reiniciar el equipo y la probeta al estado inicial de este módulo"
                >
                  <RotateCcw className="w-3 h-3" />
                  Preparar
                </button>
              </div>
            </div>

            {/* Module Complete Banner */}
            {moduleComplete && (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/50 p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="w-6 h-6 text-emerald-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-emerald-300">
                      ¡Módulo {activeModule.number} completado!
                    </div>
                    <div className="text-[11px] text-emerald-200/80">
                      Has ejecutado correctamente el procedimiento oficial del USM 36.
                    </div>
                  </div>
                </div>
                {(() => {
                  const curIdx = TRAINING_MODULES.findIndex((m) => m.id === activeModule.id);
                  const nextMod = curIdx >= 0 ? TRAINING_MODULES[curIdx + 1] : undefined;
                  return (
                    nextMod && (
                      <button
                        type="button"
                        onClick={() => onLoadModule(nextMod)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1 shrink-0"
                      >
                        Siguiente
                        <Play className="w-3 h-3 fill-current" />
                      </button>
                    )
                  );
                })()}
              </div>
            )}

            {/* Step Checklist */}
            <div className="space-y-2">
              {activeModule.steps.map((step, idx) => {
                const done = !!completedSteps[step.id];
                const isFirstPending =
                  !done &&
                  activeModule.steps.slice(0, idx).every((prev) => completedSteps[prev.id]);
                const hintOpen = openHintId === step.id;

                return (
                  <div
                    key={step.id}
                    className={`rounded-xl border p-2.5 transition-all ${
                      done
                        ? 'bg-emerald-950/25 border-emerald-700/50'
                        : isFirstPending
                          ? 'bg-sky-950/35 border-sky-500/70 shadow-md'
                          : 'bg-slate-950/40 border-slate-800 opacity-80'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Circle
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isFirstPending ? 'text-sky-400' : 'text-slate-600'
                          }`}
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4
                            className={`text-xs font-bold leading-snug ${
                              done ? 'text-emerald-300 line-through opacity-85' : 'text-white'
                            }`}
                          >
                            {step.title}
                          </h4>
                        </div>
                        <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                          {step.instruction}
                        </p>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-[10px] font-mono text-slate-500">
                            {step.manualRef}
                          </span>
                          <button
                            type="button"
                            onClick={() => setOpenHintId(hintOpen ? null : step.id)}
                            className="text-[10px] font-semibold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                          >
                            <HelpCircle className="w-3 h-3" />
                            {hintOpen ? 'Ocultar pista' : 'Ver pista'}
                          </button>
                        </div>
                        {hintOpen && (
                          <div className="mt-1.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
                            💡 {step.hint}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'manual' && (
          <div className="space-y-3 text-xs leading-relaxed">
            <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/40 p-3">
              <h4 className="font-bold text-emerald-300 mb-1.5">
                Datos Oficiales de Calibración de la Unidad (in)
              </h4>
              <div className="space-y-1 text-[10.5px] font-mono text-slate-200">
                <div>
                  <span className="text-rose-300 font-bold">0. Reset:</span> FREEZE + ON → reset
                </div>
                <div>
                  <span className="text-sky-300 font-bold">1. EVAL:</span> Reading 1–4 = SA / PA /
                  DA / LA · Mode = LARGE
                </div>
                <div>
                  <span className="text-sky-300 font-bold">2. CONFIG1:</span> Units = <strong>in</strong>
                </div>
                <div>
                  <span className="text-sky-300 font-bold">3. CONFIG2:</span> Gate A Logic ={' '}
                  <strong>POSITIVE</strong> · Gate B Logic = <strong>OFF</strong> → HOME
                </div>
                <div>
                  <span className="text-amber-300 font-bold">4. RANGE:</span> RANGE ={' '}
                  <strong>8.000 in</strong> (doble del máx. 4.0") · Ref1 = 1.0 in, Ref2 = 4.0 in ·
                  Velocity = <strong>0.2323 in/µs</strong> · Probe Delay = 0.733 µs (se calcula) ·
                  Display Delay = 0
                </div>
                <div>
                  <span className="text-amber-300 font-bold">5. PULSER:</span> VOLTAGE = LOW ·
                  ENERGY = LOW · DAMPING = 50 OHM · PRF = AUTO LOW (400 Hz)
                </div>
                <div>
                  <span className="text-amber-300 font-bold">6. RECEIVER:</span> FREQUENCY =
                  BROADBAND · RECTIFY = FULLWAVE · DUAL = OFF · REJECT = 0%
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <h4 className="font-bold text-amber-300 mb-1.5">
                Controles del USM 36 (Manual §4.1–§4.4)
              </h4>
              <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                <li>
                  <strong>Rueda Izquierda (GAIN):</strong> Ajusta la ganancia en dB. Haz clic en la
                  caja <code className="text-amber-300">GAIN</code> para cambiar el paso (0.2 / 1.0
                  / 2.0 / 6.0 dB).
                </li>
                <li>
                  <strong>Rueda Derecha:</strong> Selecciona parámetros o modifica el valor activo
                  (mantén <kbd className="px-1 bg-slate-800 rounded">Shift</kbd> para ajuste
                  grueso).
                </li>
                <li>
                  <strong>Teclas ✓:</strong> Clic corto confirma/edita o ejecuta acciones (RECORD,
                  AUTO80). Mantener pulsado activa <strong>ZOOM</strong>.
                </li>
                <li>
                  <strong>Tecla HOME (⌂):</strong> Clic corto sale de edición. Mantener pulsado
                  alterna entre <strong>Nivel 1</strong> y <strong>Nivel 2</strong> (Display /
                  Reset).
                </li>
              </ul>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <h4 className="font-bold text-sky-300 mb-1.5">
                Velocidades en Acero (ISO 10863 / §5.8)
              </h4>
              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="p-2 rounded bg-slate-900 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">Onda Longitudinal (0°)</div>
                  <div className="text-emerald-400 font-bold text-sm">5920 m/s</div>
                </div>
                <div className="p-2 rounded bg-slate-900 border border-slate-700">
                  <div className="text-slate-400 text-[10px]">Onda Transversal (45°/60°/70°)</div>
                  <div className="text-amber-400 font-bold text-sm">3255 m/s</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                <strong>Fórmula de Trayectoria:</strong> S = (TOF − Probe Delay) × v / 2.
                Calibrar <code>PROBE DELAY</code> compensa el retardo interno del cristal o zapata
                acrílica.
              </p>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <h4 className="font-bold text-emerald-300 mb-1.5">
                Trigonometría Haz Angular (§5.12 — TRIG)
              </h4>
              <ul className="space-y-1 text-[11px] text-slate-300 font-mono">
                <li>• SA = Trayectoria acústica (Sound Path)</li>
                <li>• PA = SA × sin(θ) (Distancia proyectada)</li>
                <li>• RA = PA − X (Desde el frente del palpador)</li>
                <li>• DA = Profundidad real (plegada según espesor T y pierna LA)</li>
                <li>• K = tan(θ): 45°→1.00 | 60°→1.73 | 70°→2.75</li>
              </ul>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <h4 className="font-bold text-rose-300 mb-1.5">
                Evaluación AWS D1.1 (§5.11) y DAC (§5.18)
              </h4>
              <p className="text-[11px] text-slate-300 mb-1.5">
                <strong>AWS D1.1:</strong> Calificación <code>D = A − B − C</code> donde{' '}
                <strong>B</strong> es la ganancia al 50% FSH del barreno Ø1.5 mm (IIW-V1),{' '}
                <strong>A</strong> es la ganancia al 50% FSH del defecto, y{' '}
                <code>C = 2 × (S[pulg] − 1)</code> es el factor de atenuación.
              </p>
              <p className="text-[11px] text-slate-300">
                <strong>DAC/TCG:</strong> Graba ≥ 2 barrenos SDH a distintas profundidades con{' '}
                <code>AUTO80</code> + <code>RECORD</code> para compensar la divergencia y
                atenuación del acero.
              </p>
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <h4 className="font-bold text-slate-200 mb-1">Atajos de Teclado</h4>
              <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-400 font-mono">
                <span>+ / − : Ganancia dB</span>
                <span>↑ / ↓ : Rueda derecha</span>
                <span>← / → : Mover palpador</span>
                <span>Enter : Confirmar ✓</span>
                <span>F : Congelar Freeze</span>
                <span>Z : Zoom A-Scan</span>
              </div>
            </div>
          </div>
        )}

        {tab === 'diag' && (
          <div className="space-y-3 text-xs">
            {/* Calibration Health Check Card */}
            <div
              className={`rounded-xl border p-3 ${
                dualMismatch
                  ? 'bg-rose-950/30 border-rose-500/60'
                  : isWellCalibrated
                    ? 'bg-emerald-950/30 border-emerald-500/50'
                    : 'bg-amber-950/30 border-amber-500/50'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold flex items-center gap-1.5">
                  <Wrench className="w-4 h-4" />
                  Diagnóstico de Calibración
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    dualMismatch
                      ? 'bg-rose-500 text-white'
                      : isWellCalibrated
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  {dualMismatch
                    ? 'ERROR MODO DUAL'
                    : isWellCalibrated
                      ? 'CALIBRADO ✓'
                      : 'DESCALIBRADO'}
                </span>
              </div>

              {dualMismatch && (
                <p className="text-[11px] text-rose-200 mb-2">
                  ⚠️{' '}
                  {probe.type === 'dual'
                    ? 'Estás usando un palpador Doble Cristal (TR), pero DUAL está en OFF en RECEIVER.'
                    : 'Estás usando un palpador monocristal, pero DUAL está en ON en RECEIVER.'}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Velocidad USM 36</div>
                  <div className="font-bold text-white">
                    {state.units === 'in'
                      ? `${(state.velocityMs / 25400).toFixed(4)} in/µs`
                      : `${Math.round(state.velocityMs)} m/s`}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Real acero ({probe.waveMode}):{' '}
                    {state.units === 'in'
                      ? `${(trueVel / 25400).toFixed(4)} in/µs`
                      : `${Math.round(trueVel)} m/s`}{' '}
                    ({velErrPct >= 0 ? '+' : ''}
                    {velErrPct.toFixed(1)}%)
                  </div>
                </div>
                <div className="p-2 rounded bg-slate-950/60 border border-slate-800">
                  <div className="text-[10px] text-slate-400">Probe Delay USM 36</div>
                  <div className="font-bold text-white">{state.probeDelayUs.toFixed(3)} µs</div>
                  <div className="text-[10px] text-slate-400">
                    Real palpador: {probe.trueDelayUs.toFixed(2)} µs ({delayErrUs >= 0 ? '+' : ''}
                    {delayErrUs.toFixed(2)})
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onQuickCalibrateForSandbox}
                className="mt-2.5 w-full py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/50 text-[11px] font-bold flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Auto-ajustar calibración exacta (Modo Laboratorio Libre)
              </button>
            </div>

            {/* Active Specimen & Flaw Table */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-2">
              <h4 className="font-bold text-slate-200">Probeta Activa: {specimen.shortName}</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">{specimen.description}</p>
              {specimen.flaws.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Reflectores / Defectos ({specimen.flaws.length})
                  </div>
                  {specimen.category === 'inspection' && !bench.xrayReveal ? (
                    <div className="p-2 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-400">
                      🔒 Defectos ocultos para práctica a ciegas. Activa <strong>Rayos X</strong> en
                      el banco acústico para ver sus coordenadas reales.
                    </div>
                  ) : (
                    specimen.flaws.map((f) => (
                      <div
                        key={f.id}
                        className="p-2 rounded bg-slate-900 border border-slate-800 text-[11px]"
                      >
                        <div className="flex items-center justify-between font-bold text-amber-300">
                          <span>{f.name}</span>
                          <span className="font-mono text-[10px] text-sky-300">
                            X={f.xMm}mm | Prof={f.depthMm}mm
                          </span>
                        </div>
                        <div className="text-slate-400 text-[10px] mt-0.5">{f.description}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Live Echoes Table */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3">
              <h4 className="font-bold text-slate-200 mb-1.5">
                Ecos Activos en el Haz ({frame.echoes.filter((e) => e.sourceType !== 'main_bang').length})
              </h4>
              <div className="space-y-1 max-h-40 overflow-y-auto font-mono text-[11px]">
                {frame.echoes
                  .filter((e) => e.sourceType !== 'main_bang' && e.amplitudePct >= 3)
                  .slice(0, 8)
                  .map((e, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-2 py-1 rounded bg-slate-900/90 border border-slate-800"
                    >
                      <span className="truncate text-slate-300 mr-2">
                        {specimen.category === 'inspection' && !bench.xrayReveal
                          ? `Eco #${i + 1}`
                          : e.label}
                      </span>
                      <span className="text-sky-300 shrink-0">
                        {e.apparentPathMm.toFixed(1)}mm | {Math.min(110, Math.round(e.amplitudePct))}%
                      </span>
                    </div>
                  ))}
                {frame.echoes.filter((e) => e.sourceType !== 'main_bang' && e.amplitudePct >= 3)
                  .length === 0 && (
                  <div className="text-slate-500 text-[11px]">
                    Sin ecos detectables. Revisa acoplante, ganancia (GAIN) o modo DUAL.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
