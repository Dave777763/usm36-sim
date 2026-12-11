import React, { useEffect, useRef } from 'react';
import { ASCAN_SAMPLES } from '../engine/ultrasonicPhysics';
import type { SimulationFrame, USM36State } from '../types/usm36';

interface AScanCanvasProps {
  state: USM36State;
  frame: SimulationFrame;
  envelopeBuffer: Float32Array;
  onGateDrag?: (gate: 'A' | 'B', newStartMm: number, newThresholdPct: number) => void;
}

function resolveTraceColor(state: USM36State, defaultColor: string): string {
  if (state.colorScheme === 'CLASSIC' && state.ascanColor === 'WHITE') {
    return '#1d4ed8';
  }
  switch (state.ascanColor) {
    case 'WHITE':
      return '#f8fafc';
    case 'YELLOW':
      return '#fde047';
    case 'CYAN':
      return '#38bdf8';
    case 'GREEN':
      return '#22ff55';
    case 'BLUE':
      return '#3b82f6';
    default:
      return defaultColor;
  }
}

function resolveEnvelopeColor(state: USM36State): string {
  switch (state.envelopeColor) {
    case 'BR. YELLOW':
      return '#fef08a';
    case 'ORANGE':
      return '#fb923c';
    case 'CYAN':
      return '#22d3ee';
    case 'RED':
      return '#f87171';
  }
}

export const AScanCanvas: React.FC<AScanCanvasProps> = ({
  state,
  frame,
  envelopeBuffer,
  onGateDrag,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingGateRef = useRef<'A' | 'B' | null>(null);

  // Determine active horizontal view window (supports MAGNIFY GATE!)
  const getViewWindow = () => {
    if (state.magnifyActive && state.magnifyGate !== 'OFF') {
      const g = state.magnifyGate === 'GATE A' ? state.gateA : state.gateB;
      if (g.enabled && g.widthMm > 0.5) {
        return { startMm: g.startMm, spanMm: g.widthMm };
      }
    }
    return { startMm: state.displayDelayMm, spanMm: Math.max(1, state.rangeMm) };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.floor(rect.width));
    const h = Math.max(150, Math.floor(rect.height));

    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Color palettes matching real USM 36 SCHEME 1 (navy blue & neon green from photos) + Schemes 2-4
    const isScheme1 = state.colorScheme === 'SCHEME 1';
    const palette = isScheme1
      ? {
          bgTop: '#071f4a',
          bgMid: '#0d3470',
          bgBot: '#071d44',
          grid: '#22ff55',
          gridSub: 'rgba(34, 255, 85, 0.45)',
          trace: resolveTraceColor(state, '#f8fafc'),
          traceFill: 'rgba(248, 250, 252, 0.20)',
          envelope: resolveEnvelopeColor(state),
          text: '#052042',
          rulerBg: '#7dd3fc',
          rulerTick: '#082f49',
          rejectFill: 'rgba(244, 63, 94, 0.22)',
          rejectLine: '#fb7185',
          gateA: '#22ff55',
          gateB: '#3b82f6',
          leg1: 'rgba(56, 189, 248, 0.10)',
          leg2: 'rgba(250, 204, 21, 0.12)',
          leg3: 'rgba(192, 132, 252, 0.10)',
        }
      : state.colorScheme === 'CLASSIC'
        ? {
            bgTop: '#f8fafc',
            bgMid: '#f8fafc',
            bgBot: '#f8fafc',
            grid: '#94a3b8',
            gridSub: '#cbd5e1',
            trace: resolveTraceColor(state, '#1d4ed8'),
            traceFill: 'rgba(29, 78, 216, 0.22)',
            envelope: resolveEnvelopeColor(state),
            text: '#0f172a',
            rulerBg: '#e2e8f0',
            rulerTick: '#475569',
            rejectFill: 'rgba(220, 38, 38, 0.16)',
            rejectLine: '#dc2626',
            gateA: '#16a34a',
            gateB: '#2563eb',
            leg1: 'rgba(56, 189, 248, 0.08)',
            leg2: 'rgba(251, 191, 36, 0.11)',
            leg3: 'rgba(168, 85, 247, 0.09)',
          }
        : state.colorScheme === 'DARK'
          ? {
              bgTop: '#090e1a',
              bgMid: '#090e1a',
              bgBot: '#090e1a',
              grid: '#334155',
              gridSub: '#1e293b',
              trace: resolveTraceColor(state, '#38bdf8'),
              traceFill: 'rgba(56, 189, 248, 0.22)',
              envelope: resolveEnvelopeColor(state),
              text: '#e2e8f0',
              rulerBg: '#0f172a',
              rulerTick: '#64748b',
              rejectFill: 'rgba(239, 68, 68, 0.2)',
              rejectLine: '#ef4444',
              gateA: '#22c55e',
              gateB: '#60a5fa',
              leg1: 'rgba(56, 189, 248, 0.09)',
              leg2: 'rgba(245, 158, 11, 0.1)',
              leg3: 'rgba(192, 132, 252, 0.09)',
            }
          : {
              bgTop: '#000000',
              bgMid: '#000000',
              bgBot: '#000000',
              grid: '#52525b',
              gridSub: '#27272a',
              trace: resolveTraceColor(state, '#facc15'),
              traceFill: 'rgba(250, 204, 21, 0.25)',
              envelope: resolveEnvelopeColor(state),
              text: '#ffffff',
              rulerBg: '#18181b',
              rulerTick: '#71717a',
              rejectFill: 'rgba(239, 68, 68, 0.24)',
              rejectLine: '#ef4444',
              gateA: '#4ade80',
              gateB: '#38bdf8',
              leg1: 'rgba(34, 211, 238, 0.12)',
              leg2: 'rgba(250, 204, 21, 0.12)',
              leg3: 'rgba(216, 180, 254, 0.12)',
            };

    const rulerH = 20;
    const plotTop = 8;
    const plotH = h - rulerH - plotTop;
    const plotW = w;

    // Background (authentic deep navy gradient for SCHEME 1)
    if (isScheme1) {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, palette.bgTop);
      grad.addColorStop(0.5, palette.bgMid);
      grad.addColorStop(1, palette.bgBot);
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = palette.bgTop;
    }
    ctx.fillRect(0, 0, w, h);

    if (!state.poweredOn) {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#475569';
      ctx.font = '600 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('USM 36 APAGADO — PULSA ⏻ PARA ENCENDER', w / 2, h / 2);
      ctx.restore();
      return;
    }

    let startMm = state.displayDelayMm;
    let spanMm = Math.max(1, state.rangeMm);
    if (state.magnifyActive && state.magnifyGate !== 'OFF') {
      const g = state.magnifyGate === 'GATE A' ? state.gateA : state.gateB;
      if (g.enabled && g.widthMm > 0.5) {
        startMm = g.startMm;
        spanMm = g.widthMm;
      }
    }
    const fullStartMm = state.displayDelayMm;
    const fullSpanMm = Math.max(1, state.rangeMm);

    const mmToX = (mm: number) => ((mm - startMm) / spanMm) * plotW;
    const pctToY = (pct: number) => {
      if (state.rectify === 'RF') {
        const mid = plotTop + plotH / 2;
        return mid - (pct / 100) * (plotH / 2);
      }
      return plotTop + plotH - (pct / 100) * plotH;
    };

    // 1. COLOR LEG background regions (Manual §5.12)
    if (state.colorLeg && state.probeAngleDeg > 0 && state.thicknessMm > 1) {
      const cosA = Math.cos((state.probeAngleDeg * Math.PI) / 180);
      const legPath = state.thicknessMm / Math.max(0.08, cosA);
      const legColors = [palette.leg1, palette.leg2, palette.leg3];
      for (let leg = 0; leg < 3; leg++) {
        const x1 = Math.max(0, mmToX(leg * legPath));
        const x2 = Math.min(plotW, mmToX((leg + 1) * legPath));
        if (x2 > x1) {
          ctx.fillStyle = legColors[leg];
          ctx.fillRect(x1, plotTop, x2 - x1, plotH);
          ctx.fillStyle = palette.grid;
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'left';
          if (x2 - x1 > 28) {
            ctx.fillText(`LEG ${leg + 1}`, x1 + 4, plotTop + 11);
          }
        }
      }
    }

    // 2. Graticule (GRID 1 = authentic USM 36 cross-dots + dotted center axes, GRID 2 = lines, OFF = none)
    if (state.gridMode === 'GRID 1') {
      ctx.fillStyle = palette.grid;
      for (let gx = 1; gx < 10; gx++) {
        const x = (gx / 10) * plotW;
        for (let gy = 1; gy < 10; gy++) {
          const y = plotTop + (gy / 10) * plotH;
          // Crisp tiny '+' markers like on the real Krautkrämer USM 36 screen
          ctx.fillRect(x - 1.5, y - 0.5, 3, 1);
          ctx.fillRect(x - 0.5, y - 1.5, 1, 3);
        }
      }
      // Center vertical & horizontal dotted axes + dotted right frame (exact match to photos!)
      ctx.strokeStyle = palette.grid;
      ctx.setLineDash([1.5, 4.5]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(plotW / 2, plotTop);
      ctx.lineTo(plotW / 2, plotTop + plotH);
      ctx.moveTo(0, plotTop + plotH / 2);
      ctx.lineTo(plotW, plotTop + plotH / 2);
      ctx.moveTo(plotW - 2, plotTop);
      ctx.lineTo(plotW - 2, plotTop + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (state.gridMode === 'GRID 2') {
      ctx.strokeStyle = palette.gridSub;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 1; gx < 10; gx++) {
        const x = (gx / 10) * plotW;
        ctx.moveTo(x, plotTop);
        ctx.lineTo(x, plotTop + plotH);
      }
      for (let gy = 1; gy < 10; gy++) {
        const y = plotTop + (gy / 10) * plotH;
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
      }
      ctx.stroke();
    }

    // 80% FSH reference hairline
    if (state.rectify !== 'RF' && state.gridMode !== 'OFF') {
      const y80 = pctToY(80);
      ctx.strokeStyle = isScheme1 ? 'rgba(34, 255, 85, 0.22)' : palette.gridSub;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y80);
      ctx.lineTo(plotW, y80);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Reject band at bottom
    if (state.rejectPct > 0 && state.rectify !== 'RF') {
      const yRej = pctToY(state.rejectPct);
      ctx.fillStyle = palette.rejectFill;
      ctx.fillRect(0, yRej, plotW, plotTop + plotH - yRej);
      ctx.strokeStyle = palette.rejectLine;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, yRej);
      ctx.lineTo(plotW, yRej);
      ctx.stroke();
    }

    // 4. DAC / TCG Curves (0 dB, -6 dB, -14 dB)
    if (state.dacMode !== 'OFF' && state.dacPoints.length >= 2 && state.rectify !== 'RF') {
      const drawCurve = (
        arr: (number | null)[],
        color: string,
        dash: number[],
        width: number,
        label: string
      ) => {
        ctx.strokeStyle = color;
        ctx.setLineDash(dash);
        ctx.lineWidth = width;
        ctx.beginPath();
        let started = false;
        let lastX = 0;
        let lastY = 0;
        for (let i = 0; i < arr.length; i++) {
          const val = arr[i];
          if (val === null || val > 105) {
            started = false;
            continue;
          }
          const sMm = fullStartMm + (i / (arr.length - 1)) * fullSpanMm;
          const x = mmToX(sMm);
          if (x < -10 || x > plotW + 10) {
            started = false;
            continue;
          }
          const y = Math.max(plotTop, Math.min(plotTop + plotH, pctToY(val)));
          if (!started) {
            ctx.moveTo(x, y);
            started = true;
          } else {
            ctx.lineTo(x, y);
          }
          lastX = x;
          lastY = y;
        }
        ctx.stroke();
        ctx.setLineDash([]);
        if (lastX > 0) {
          ctx.fillStyle = color;
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'right';
          ctx.fillText(label, Math.min(plotW - 4, lastX), Math.max(plotTop + 10, lastY - 3));
        }
      };

      drawCurve(frame.dacCurveScreenY, '#f43f5e', [], 1.8, state.dacMode === 'TCG' ? 'TCG 80%' : 'DAC 0dB');
      drawCurve(frame.dacMinus6Y, '#fb923c', [5, 3], 1.2, '-6dB');
      drawCurve(frame.dacMinus14Y, '#c084fc', [2, 3], 1.1, '-14dB');

      for (const pt of state.dacPoints) {
        const px = mmToX(pt.soundPathMm);
        const idx = Math.round(((pt.soundPathMm - fullStartMm) / fullSpanMm) * (ASCAN_SAMPLES - 1));
        const yPct = idx >= 0 && idx < ASCAN_SAMPLES ? frame.dacCurveScreenY[idx] : null;
        if (px >= 0 && px <= plotW && yPct !== null && yPct <= 105) {
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.arc(px, pctToY(yPct), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 5. Envelope Peak-Hold Curve
    if (state.envelope && state.rectify !== 'RF') {
      ctx.strokeStyle = palette.envelope;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < ASCAN_SAMPLES; i++) {
        const sMm = fullStartMm + (i / (ASCAN_SAMPLES - 1)) * fullSpanMm;
        const x = mmToX(sMm);
        if (x < -4 || x > plotW + 4) continue;
        const y = pctToY(Math.min(100, envelopeBuffer[i] * 100));
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }

    // 6. Live A-Scan Trace
    const samples = frame.ascanSamples;
    const baseY = state.rectify === 'RF' ? plotTop + plotH / 2 : plotTop + plotH;

    if (state.ascanFill && state.rectify !== 'RF') {
      ctx.fillStyle = palette.traceFill;
      ctx.beginPath();
      let started = false;
      let firstX = 0;
      let lastX = plotW;
      for (let i = 0; i < ASCAN_SAMPLES; i++) {
        const sMm = fullStartMm + (i / (ASCAN_SAMPLES - 1)) * fullSpanMm;
        const x = mmToX(sMm);
        if (x < -4 || x > plotW + 4) continue;
        const y = Math.max(plotTop, pctToY(samples[i] * 100));
        if (!started) {
          firstX = x;
          ctx.moveTo(firstX, baseY);
          ctx.lineTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
        lastX = x;
      }
      if (started) {
        ctx.lineTo(lastX, baseY);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.strokeStyle = palette.trace;
    ctx.lineWidth = isScheme1 ? 1.5 : 1.65;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    let traceStarted = false;
    for (let i = 0; i < ASCAN_SAMPLES; i++) {
      const sMm = fullStartMm + (i / (ASCAN_SAMPLES - 1)) * fullSpanMm;
      const x = mmToX(sMm);
      if (x < -4 || x > plotW + 4) continue;
      const valPct = Math.max(-100, Math.min(100, samples[i] * 100));
      const y = pctToY(valPct);
      if (!traceStarted) {
        ctx.moveTo(x, y);
        traceStarted = true;
      } else {
        ctx.lineTo(x, y);
      }
    }
    ctx.stroke();

    // 7. Gate A (bright green) and Gate B (bright blue) horizontal bars
    const drawGate = (
      startG: number,
      widthG: number,
      threshG: number,
      color: string,
      label: string,
      peakNorm: number | null,
      triggered: boolean
    ) => {
      const gx1 = mmToX(startG);
      const gx2 = mmToX(startG + widthG);
      const gy = pctToY(threshG);
      if (gx2 < 0 || gx1 > plotW) return;
      const cx1 = Math.max(0, gx1);
      const cx2 = Math.min(plotW, gx2);

      // Thick authentic USM 36 gate bar
      ctx.strokeStyle = color;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(cx1, gy);
      ctx.lineTo(cx2, gy);
      ctx.stroke();

      // End ticks
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx1, gy - 4);
      ctx.lineTo(cx1, gy + 4);
      ctx.moveTo(cx2, gy - 4);
      ctx.lineTo(cx2, gy + 4);
      ctx.stroke();

      // Gate label
      ctx.fillStyle = color;
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(label, cx1 + 2, gy - 5);

      // Peak marker diamond at top of A-scan
      if (triggered && peakNorm !== null) {
        const peakMm = fullStartMm + peakNorm * fullSpanMm;
        const px = mmToX(peakMm);
        if (px >= 0 && px <= plotW) {
          const py = plotTop + 5;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(px, py - 4);
          ctx.lineTo(px + 4, py);
          ctx.lineTo(px, py + 4);
          ctx.lineTo(px - 4, py);
          ctx.closePath();
          ctx.fill();
        }
      }
    };

    if (state.gateA.enabled) {
      drawGate(
        state.gateA.startMm,
        state.gateA.widthMm,
        state.gateA.thresholdPct,
        palette.gateA,
        'A',
        frame.gateA.peakScreenXNorm,
        frame.gateA.triggered
      );
    }
    if (state.gateB.enabled) {
      drawGate(
        state.gateB.startMm,
        state.gateB.widthMm,
        state.gateB.thresholdPct,
        palette.gateB,
        'B',
        frame.gateB.peakScreenXNorm,
        frame.gateB.triggered
      );
    }

    // 8. Bottom Distance Scale Ruler (matching light-cyan USM 36 bar in photos!)
    const rulerY = plotTop + plotH;
    ctx.fillStyle = palette.rulerBg;
    ctx.fillRect(0, rulerY, plotW, rulerH);
    ctx.strokeStyle = palette.rulerTick;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, rulerY);
    ctx.lineTo(plotW, rulerY);
    ctx.stroke();

    ctx.fillStyle = palette.text;
    ctx.font = '700 9.5px monospace';
    for (let i = 0; i <= 10; i++) {
      const x = (i / 10) * plotW;
      const isMajor = i % 2 === 0;
      ctx.beginPath();
      ctx.moveTo(x, rulerY);
      ctx.lineTo(x, rulerY + (isMajor ? 7 : 3.5));
      ctx.stroke();

      if (isMajor) {
        const valMm = startMm + (i / 10) * spanMm;
        let txt =
          state.units === 'in'
            ? (valMm / 25.4).toFixed(2)
            : spanMm >= 100
              ? Math.round(valMm).toString()
              : valMm.toFixed(1);
        if (state.decimalSeparator === 'COMMA') {
          txt = txt.replace('.', ',');
        }
        ctx.textAlign = i === 0 ? 'left' : i === 10 ? 'right' : 'center';
        ctx.fillText(txt, i === 0 ? 3 : i === 10 ? plotW - 3 : x, rulerY + 16);
      }
    }

    // Top-right badges (FREEZE / MAGNIFY / REC)
    let badgeRight = plotW - 6;
    if (state.frozen) {
      const bw = 68;
      ctx.fillStyle = 'rgba(2, 132, 199, 0.92)';
      ctx.fillRect(badgeRight - bw, plotTop + 3, bw, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('❄ FREEZE', badgeRight - bw / 2, plotTop + 14);
      badgeRight -= bw + 5;
    }
    if (state.magnifyActive && state.magnifyGate !== 'OFF') {
      const bw = 74;
      ctx.fillStyle = 'rgba(34, 255, 85, 0.9)';
      ctx.fillRect(badgeRight - bw, plotTop + 3, bw, 16);
      ctx.fillStyle = '#052042';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`MAG ${state.magnifyGate === 'GATE A' ? 'A' : 'B'}`, badgeRight - bw / 2, plotTop + 14);
      badgeRight -= bw + 5;
    }
    if (state.videoRecordingActive) {
      const bw = 54;
      ctx.fillStyle = 'rgba(225, 29, 72, 0.92)';
      ctx.fillRect(badgeRight - bw, plotTop + 3, bw, 16);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9.5px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('● REC', badgeRight - bw / 2, plotTop + 14);
    }

    ctx.restore();
  }, [state, frame, envelopeBuffer]);

  // Interactive mouse drag directly on Gate A or Gate B bars
  const pointerToCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const plotTop = 8;
    const plotH = rect.height - 20 - plotTop;
    const { startMm, spanMm } = getViewWindow();
    const mm = startMm + (x / rect.width) * spanMm;
    const pct = Math.max(5, Math.min(95, ((plotTop + plotH - y) / plotH) * 100));
    return { mm, pct };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onGateDrag || !state.poweredOn || state.rectify === 'RF' || state.frozen) return;
    const pos = pointerToCoords(e);
    if (!pos) return;

    const nearA =
      state.gateA.enabled &&
      pos.mm >= state.gateA.startMm - state.rangeMm * 0.03 &&
      pos.mm <= state.gateA.startMm + state.gateA.widthMm + state.rangeMm * 0.03 &&
      Math.abs(pos.pct - state.gateA.thresholdPct) < 12;

    const nearB =
      state.gateB.enabled &&
      pos.mm >= state.gateB.startMm - state.rangeMm * 0.03 &&
      pos.mm <= state.gateB.startMm + state.gateB.widthMm + state.rangeMm * 0.03 &&
      Math.abs(pos.pct - state.gateB.thresholdPct) < 12;

    if (nearA) {
      draggingGateRef.current = 'A';
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } else if (nearB) {
      draggingGateRef.current = 'B';
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingGateRef.current || !onGateDrag) return;
    const pos = pointerToCoords(e);
    if (!pos) return;
    const gate = draggingGateRef.current;
    const w = gate === 'A' ? state.gateA.widthMm : state.gateB.widthMm;
    const newStart = Math.max(0, Math.min(state.rangeMm - 2, pos.mm - w / 2));
    onGateDrag(gate, Math.round(newStart * 10) / 10, Math.round(pos.pct));
  };

  const handlePointerUp = () => {
    draggingGateRef.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="w-full h-full block cursor-crosshair select-none"
      title="Pantalla A-Scan USM 36 (puedes arrastrar las puertas A/B directamente o usar la rueda derecha)"
    />
  );
};
