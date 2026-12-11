import React, { useEffect, useRef } from 'react';
import {
  ArrowLeftRight,
  Droplets,
  Eye,
  EyeOff,
  Layers,
  MoveHorizontal,
  Radio,
} from 'lucide-react';
import { PROBES, SPECIMENS } from '../data/catalog';
import { getLocalThickness } from '../engine/ultrasonicPhysics';
import type { BenchState, ProbeSpec, SimulationFrame, SpecimenSpec } from '../types/usm36';

interface AcousticBenchProps {
  bench: BenchState;
  probe: ProbeSpec;
  specimen: SpecimenSpec;
  frame: SimulationFrame;
  onChangeBench: (patch: Partial<BenchState>) => void;
  onSelectProbe: (probeId: string) => void;
  onSelectSpecimen: (specimenId: string) => void;
}

export const AcousticBench: React.FC<AcousticBenchProps> = ({
  bench,
  probe,
  specimen,
  frame,
  onChangeBench,
  onSelectProbe,
  onSelectSpecimen,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);

  // Coordinate mapping helper shared between drawing and pointer dragging
  const getLayout = (w: number, h: number) => {
    const padX = 28;
    const topY = 58; // Space for probe housing & millimeter ruler
    const availW = w - padX * 2;
    const availH = h - topY - 26;
    const maxDepth = specimen.isIIWV1 ? 102 : Math.max(38, specimen.thicknessMm + 6);
    const scale = Math.min(availW / specimen.widthMm, availH / maxDepth);
    const blockW = specimen.widthMm * scale;
    const offsetX = (w - blockW) / 2;
    return { offsetX, topY, scale, blockW };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(180, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Workbench dark metallic background
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, w, h);

    // Subtle workbench dot pattern
    ctx.fillStyle = '#1e293b';
    for (let x = 12; x < w; x += 20) {
      for (let y = 12; y < h; y += 20) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    const { offsetX, topY, scale } = getLayout(w, h);
    const toPxX = (mm: number) => offsetX + mm * scale;
    const toPxY = (mm: number) => topY + mm * scale;

    // 1. Draw Steel Specimen Cross-Section with metallic gradient
    const steelGrad = ctx.createLinearGradient(0, topY, 0, toPxY(specimen.thicknessMm));
    steelGrad.addColorStop(0, '#64748b');
    steelGrad.addColorStop(0.5, '#475569');
    steelGrad.addColorStop(1, '#334155');

    ctx.fillStyle = steelGrad;
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(toPxX(0), toPxY(0));
    ctx.lineTo(toPxX(specimen.widthMm), toPxY(0));

    if (specimen.isIIWV1) {
      // Right circular quadrant R100 centered at (200, 0) from angle 0 (x=300,y=0) to PI/2 (x=200,y=100)
      ctx.arc(toPxX(200), toPxY(0), 100 * scale, 0, Math.PI / 2, false);
      ctx.lineTo(toPxX(100), toPxY(100));
      ctx.lineTo(toPxX(100), toPxY(25));
      ctx.lineTo(toPxX(0), toPxY(25));
    } else if (specimen.steps && specimen.steps.length > 0) {
      // Stepped bottom profile (right to left)
      const rev = [...specimen.steps].reverse();
      for (const st of rev) {
        ctx.lineTo(toPxX(st.xEnd), toPxY(st.thicknessMm));
        ctx.lineTo(toPxX(st.xStart), toPxY(st.thicknessMm));
      }
    } else {
      // Sample bottom profile smoothly (renders corrosion pit automatically!)
      for (let xMm = specimen.widthMm; xMm >= 0; xMm -= 2) {
        const localT = getLocalThickness(specimen, xMm);
        const visibleT =
          bench.xrayReveal || specimen.category === 'calibration' ? localT : specimen.thicknessMm;
        ctx.lineTo(toPxX(xMm), toPxY(visibleT));
      }
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle steel diagonal hatching texture
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = -h; x < w + h; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x + h, topY + h);
      ctx.stroke();
    }

    // Weld V-groove fusion zone if specimen has a weld
    if (specimen.hasWeld) {
      const { centerXMm, rootWidthMm, capWidthMm, capHeightMm } = specimen.hasWeld;
      const t = specimen.thicknessMm;
      const weldGrad = ctx.createLinearGradient(0, topY, 0, toPxY(t));
      weldGrad.addColorStop(0, '#94a3b8');
      weldGrad.addColorStop(1, '#64748b');
      ctx.fillStyle = weldGrad;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(toPxX(centerXMm - capWidthMm / 2), toPxY(0));
      ctx.lineTo(toPxX(centerXMm + capWidthMm / 2), toPxY(0));
      ctx.lineTo(toPxX(centerXMm + rootWidthMm / 2), toPxY(t));
      ctx.lineTo(toPxX(centerXMm - rootWidthMm / 2), toPxY(t));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Weld centerline dashed
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(toPxX(centerXMm), toPxY(-capHeightMm - 6));
      ctx.lineTo(toPxX(centerXMm), toPxY(t + 4));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. Draw Flaws / SDH Holes (respecting xrayReveal for inspection specimens!)
    for (const flaw of specimen.flaws) {
      if (flaw.type === 'corrosion') continue; // Rendered in backwall profile
      const showFlaw = specimen.category === 'calibration' || bench.xrayReveal;
      if (!showFlaw) continue;

      const fx = toPxX(flaw.xMm);
      const fy = toPxY(flaw.depthMm);

      if (flaw.type === 'sdh') {
        const r = Math.max(2.5, (flaw.widthMm / 2) * scale);
        ctx.fillStyle = flaw.widthMm > 20 ? '#1e293b' : '#020617';
        ctx.strokeStyle = flaw.widthMm > 20 ? '#38bdf8' : '#facc15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Flaw highlight in crimson/amber
        ctx.save();
        ctx.translate(fx, fy);
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.4;
        if (flaw.type === 'lamination') {
          const rw = flaw.widthMm * scale;
          const rh = Math.max(3, flaw.heightMm * scale);
          ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
          ctx.strokeRect(-rw / 2, -rh / 2, rw, rh);
        } else if (flaw.type === 'lack_of_fusion') {
          ctx.rotate((-30 * Math.PI) / 180);
          ctx.fillRect(-1.8, (-flaw.heightMm * scale) / 2, 3.6, flaw.heightMm * scale);
        } else if (flaw.type === 'root_crack') {
          ctx.fillRect(-1.8, (-flaw.heightMm * scale) / 2, 3.6, flaw.heightMm * scale);
        } else {
          ctx.beginPath();
          ctx.ellipse(
            0,
            0,
            Math.max(3, (flaw.widthMm / 2) * scale),
            Math.max(2.5, (flaw.heightMm / 2) * scale),
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 3. Draw Live Ultrasonic Beam Rays (Leg 1 cyan, Leg 2 amber, Leg 3 violet)
    if (bench.couplantQuality > 0.05) {
      const legColors = ['#38bdf8', '#fbbf24', '#c084fc'];
      for (const ray of frame.rays) {
        const col = legColors[(ray.leg - 1) % legColors.length];
        // Soft acoustic beam cone glow
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.22 * bench.couplantQuality;
        ctx.lineWidth = Math.max(6, probe.elementDiameterMm * scale * 0.9);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(toPxX(ray.x1), toPxY(ray.y1));
        ctx.lineTo(toPxX(ray.x2), toPxY(ray.y2));
        ctx.stroke();

        // Central acoustic axis ray
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(toPxX(ray.x1), toPxY(ray.y1));
        ctx.lineTo(toPxX(ray.x2), toPxY(ray.y2));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore(); // End steel clip

    // Weld crown cap drawn above top surface
    if (specimen.hasWeld) {
      const { centerXMm, capWidthMm, capHeightMm } = specimen.hasWeld;
      ctx.fillStyle = '#94a3b8';
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(toPxX(centerXMm - capWidthMm / 2), toPxY(0));
      ctx.quadraticCurveTo(
        toPxX(centerXMm),
        toPxY(-capHeightMm * 2.1),
        toPxX(centerXMm + capWidthMm / 2),
        toPxY(0)
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 4. Specimen Annotations (dimensions, R100 mark, Step labels, Weld CL)
    ctx.fillStyle = '#cbd5e1';
    ctx.font = 'bold 10px monospace';
    if (specimen.isIIWV1) {
      ctx.textAlign = 'center';
      ctx.fillText('25 mm', toPxX(50), toPxY(16));
      ctx.fillStyle = '#facc15';
      ctx.fillText('Ø1.5', toPxX(155), toPxY(28));
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('Index X=200', toPxX(200), toPxY(12));
      ctx.fillText('R100', toPxX(255), toPxY(62));
      // Index mark notch on top surface at X=200
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toPxX(200), toPxY(0));
      ctx.lineTo(toPxX(200), toPxY(7));
      ctx.stroke();
    } else if (specimen.steps) {
      ctx.textAlign = 'center';
      for (const st of specimen.steps) {
        const cx = (st.xStart + st.xEnd) / 2;
        ctx.fillText(`${st.thicknessMm}mm`, toPxX(cx), toPxY(st.thicknessMm) + 13);
      }
    } else if (specimen.id === 'dac_asme') {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText('1/4T (9.5)', toPxX(60), toPxY(34));
      ctx.fillText('1/2T (19)', toPxX(120), toPxY(34));
      ctx.fillText('3/4T (28.5)', toPxX(180), toPxY(34));
    } else if (specimen.hasWeld) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047';
      ctx.fillText('SOLDADURA (X=145)', toPxX(specimen.hasWeld.centerXMm), toPxY(specimen.thicknessMm) + 14);
      if (!bench.xrayReveal) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px sans-serif';
        ctx.fillText('Defectos ocultos (activa Rayos X para comprobar)', w / 2, h - 6);
      }
    }

    // Top millimeter coordinate ruler along the steel surface
    ctx.strokeStyle = '#475569';
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (let xMm = 0; xMm <= specimen.widthMm; xMm += 20) {
      const px = toPxX(xMm);
      ctx.beginPath();
      ctx.moveTo(px, topY - 2);
      ctx.lineTo(px, topY - 7);
      ctx.stroke();
      if (xMm % 40 === 0) {
        ctx.fillText(`${xMm}`, px, topY - 9);
      }
    }

    // 5. Draw Couplant Gel Film under Probe
    const px = toPxX(bench.probeXMm);
    const pw = Math.max(24, probe.housingWidthMm * scale);
    const ph = Math.max(22, probe.housingHeightMm * scale);
    if (bench.couplantQuality > 0.02) {
      ctx.fillStyle = `rgba(56, 189, 248, ${0.25 + 0.55 * bench.couplantQuality})`;
      ctx.beginPath();
      ctx.ellipse(px, topY, pw * 0.62, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Draw Draggable Ultrasonic Probe Housing on top of steel
    ctx.save();
    ctx.translate(px, topY);

    // For angle probes, align exit index point at local x=0, housing shifted by xValueMm
    let leftEdge = -pw / 2;
    if (probe.type === 'angle') {
      const xOffPx = probe.xValueMm * scale;
      leftEdge = bench.probeDirection === 1 ? -(pw - xOffPx) : -xOffPx;
    }

    // Probe metallic body
    const probeGrad = ctx.createLinearGradient(0, -ph, 0, 0);
    probeGrad.addColorStop(0, '#f59e0b');
    probeGrad.addColorStop(0.55, '#d97706');
    probeGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = probeGrad;
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.roundRect(leftEdge, -ph, pw, ph - 1, [5, 5, 2, 2]);
    ctx.fill();
    ctx.stroke();

    // Cable connector on top
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(leftEdge + pw / 2 - 4, -ph - 8, 8, 8);

    // Direction arrow for angle beam probe
    if (probe.type === 'angle') {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        bench.probeDirection === 1 ? `${probe.nominalAngleDeg}° →` : `← ${probe.nominalAngleDeg}°`,
        leftEdge + pw / 2,
        -ph / 2 + 3
      );
      // Red index point marker right at x=0!
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(0, -1);
      ctx.lineTo(-4, -7);
      ctx.lineTo(4, -7);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(probe.type === 'dual' ? 'TR' : '0°', leftEdge + pw / 2, -ph / 2 + 3);
    }

    ctx.restore();

    ctx.restore();
  }, [bench, probe, specimen, frame]);

  const updateProbeFromPointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const { offsetX, scale } = getLayout(rect.width, rect.height);
    const mm = (clientX - rect.left - offsetX) / scale;
    const clamped = Math.max(4, Math.min(specimen.widthMm - 4, Math.round(mm * 2) / 2));
    onChangeBench({ probeXMm: clamped });
  };

  return (
    <div className="rounded-xl bg-slate-900 border border-slate-700/90 shadow-xl overflow-hidden">
      {/* Bench Control Toolbar */}
      <div className="px-3 py-2.5 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Specimen Selector */}
          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-semibold hidden sm:inline">Bloque / Probeta:</span>
            <select
              value={specimen.id}
              onChange={(e) => onSelectSpecimen(e.target.value)}
              className="bg-slate-800 text-slate-100 border border-slate-600 rounded-md px-2 py-1 text-xs font-medium focus:outline-none focus:border-sky-400"
            >
              <optgroup label="Bloques Patrón de Calibración">
                {SPECIMENS.filter((s) => s.category === 'calibration').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Probetas de Acero para Inspección">
                {SPECIMENS.filter((s) => s.category === 'inspection').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortName}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          {/* Probe Selector */}
          <label className="flex items-center gap-1.5 text-xs text-slate-300">
            <Radio className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-semibold hidden sm:inline">Palpador:</span>
            <select
              value={probe.id}
              onChange={(e) => onSelectProbe(e.target.value)}
              className="bg-slate-800 text-slate-100 border border-slate-600 rounded-md px-2 py-1 text-xs font-medium focus:outline-none focus:border-amber-400"
            >
              {PROBES.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.type === 'angle' ? `${p.nominalAngleDeg}° S` : p.type === 'dual' ? 'Dual TR' : '0° L'}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Flip direction for angle probes */}
          {probe.type === 'angle' && (
            <button
              type="button"
              onClick={() =>
                onChangeBench({ probeDirection: bench.probeDirection === 1 ? -1 : 1 })
              }
              className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600 text-xs font-bold flex items-center gap-1"
              title="Invertir dirección del haz angular (Izquierda ↔ Derecha)"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {bench.probeDirection === 1 ? 'Haz →' : '← Haz'}
            </button>
          )}

          {/* X-Ray toggle for inspection specimens */}
          {specimen.category === 'inspection' && (
            <button
              type="button"
              onClick={() => onChangeBench({ xrayReveal: !bench.xrayReveal })}
              className={`px-2.5 py-1 rounded-md border text-xs font-bold flex items-center gap-1.5 transition-colors ${
                bench.xrayReveal
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/60'
                  : 'bg-slate-800 text-slate-300 border-slate-600 hover:border-slate-400'
              }`}
              title="Mostrar u ocultar defectos internos (practica inspección real a ciegas)"
            >
              {bench.xrayReveal ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {bench.xrayReveal ? 'Rayos X: ON' : 'Rayos X: OFF'}
            </button>
          )}
        </div>
      </div>

      {/* Interactive 2D Steel Cross-Section Canvas */}
      <div className="relative h-[165px] sm:h-[178px] w-full">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            draggingRef.current = true;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            updateProbeFromPointer(e.clientX);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            updateProbeFromPointer(e.clientX);
          }}
          onPointerUp={() => {
            draggingRef.current = false;
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
          className="w-full h-full block cursor-ew-resize select-none"
          title="Arrastra el palpador horizontalmente sobre la probeta de acero"
        />

        {/* Floating live telemetry pill */}
        <div className="pointer-events-none absolute top-2 left-2.5 px-2 py-0.5 rounded bg-slate-950/80 border border-slate-700 text-[10px] font-mono text-slate-300">
          X = <span className="text-sky-400 font-bold">{bench.probeXMm.toFixed(1)} mm</span>
          <span className="mx-1.5 text-slate-600">|</span>
          Espesor local:{' '}
          <span className="text-emerald-400 font-bold">
            {frame.activeThicknessAtProbe.toFixed(1)} mm
          </span>
        </div>

        {/* Detected active echo sources helper pill */}
        {frame.echoes.filter((e) => e.sourceType !== 'main_bang' && e.amplitudePct > 10).length >
          0 && (
          <div className="pointer-events-none absolute top-2 right-2.5 px-2 py-0.5 rounded bg-slate-950/85 border border-slate-700 text-[10px] font-mono text-amber-300 max-w-[360px] truncate">
            Eco:{' '}
            {bench.xrayReveal || specimen.category === 'calibration'
              ? frame.echoes
                  .filter((e) => e.sourceType !== 'main_bang' && e.amplitudePct > 10)
                  .sort((a, b) => b.amplitudePct - a.amplitudePct)[0]?.label
              : 'Indicación detectada (Rayos X OFF)'}
          </div>
        )}
      </div>

      {/* Bottom Fine-Scan Slider & Couplant Gel Slider */}
      <div className="px-3 py-2 bg-slate-950/70 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
        {/* Fine Probe Position Slider */}
        <div className="flex items-center gap-2">
          <MoveHorizontal className="w-4 h-4 text-sky-400 shrink-0" />
          <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap">
            Posición X:
          </span>
          <button
            type="button"
            onClick={() =>
              onChangeBench({ probeXMm: Math.max(4, Math.round((bench.probeXMm - 0.5) * 10) / 10) })
            }
            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-[11px] font-mono"
          >
            −0.5
          </button>
          <input
            type="range"
            min={4}
            max={specimen.widthMm - 4}
            step={0.5}
            value={bench.probeXMm}
            onChange={(e) => onChangeBench({ probeXMm: parseFloat(e.target.value) })}
            className="flex-1 accent-sky-400 h-1.5"
          />
          <button
            type="button"
            onClick={() =>
              onChangeBench({
                probeXMm: Math.min(
                  specimen.widthMm - 4,
                  Math.round((bench.probeXMm + 0.5) * 10) / 10
                ),
              })
            }
            className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-[11px] font-mono"
          >
            +0.5
          </button>
        </div>

        {/* Couplant Gel Slider */}
        <div className="flex items-center gap-2">
          <Droplets
            className={`w-4 h-4 shrink-0 ${
              bench.couplantQuality >= 0.7 ? 'text-cyan-400' : 'text-rose-400'
            }`}
          />
          <span className="text-[11px] font-semibold text-slate-300 whitespace-nowrap">
            Gel Acoplante:
          </span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={bench.couplantQuality}
            onChange={(e) => onChangeBench({ couplantQuality: parseFloat(e.target.value) })}
            className="flex-1 accent-cyan-400 h-1.5"
          />
          <span
            className={`text-[11px] font-mono font-bold w-10 text-right ${
              bench.couplantQuality >= 0.7 ? 'text-cyan-300' : 'text-rose-400'
            }`}
          >
            {Math.round(bench.couplantQuality * 100)}%
          </span>
        </div>
      </div>

      {/* Material & Probe Quick Info Strip */}
      <div className="px-3 py-1.5 bg-slate-900/90 border-t border-slate-800/80 text-[11px] text-slate-400 flex flex-wrap justify-between gap-2">
        <span>
          <strong className="text-slate-200">{specimen.name}</strong> — {specimen.material}
        </span>
        <span className="text-amber-300/90 font-mono">
          Palpador: {probe.code} (Delay real: {probe.trueDelayUs.toFixed(2)} µs
          {probe.type === 'angle' ? `, X=${probe.xValueMm}mm` : ''})
        </span>
      </div>
    </div>
  );
};
