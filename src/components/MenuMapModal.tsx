import React from 'react';
import { LayoutGrid, X } from 'lucide-react';
import type { FunctionGroup, OperatingLevel } from '../types/usm36';

interface MenuCardDef {
  group: FunctionGroup;
  displayLabel?: string;
  level: OperatingLevel;
  accent?: 'pink' | 'green' | 'blue';
  items: [string, string][];
}

const LEVEL1_MAIN_CARDS: MenuCardDef[] = [
  {
    group: 'RANGE',
    level: 1,
    accent: 'green',
    items: [
      ['range', 'Alcance (mm / in)'],
      ['PROBE DELAY', 'Retardo (µs)'],
      ['velocity', 'm/s · in/uS'],
      ['DISPLAY DELAY', 'Inicio pantalla'],
    ],
  },
  {
    group: 'PULSER',
    level: 1,
    accent: 'green',
    items: [
      ['VOLTAGE', 'LOW / HIGH'],
      ['ENERGY', 'LOW / HIGH'],
      ['DAMPING', '50 / 400 OHM'],
      ['PRF MODE', 'AUTO LOW 400 Hz'],
    ],
  },
  {
    group: 'RECEIVER',
    level: 1,
    accent: 'green',
    items: [
      ['FREQUENCY', '5 MHz / BB'],
      ['RECTIFY', 'FULLWAVE / RF'],
      ['DUAL', 'OFF / ON'],
      ['REJECT', '0% – 80%'],
    ],
  },
  {
    group: 'dB REF',
    level: 1,
    accent: 'pink',
    items: [
      ['MODE', 'OFF / ON'],
      ['REFERENCE', '(NO REF)'],
      ['RECORD', '(NO REF)'],
      ['DELETE REF', 'Borrar ref.'],
    ],
  },
  {
    group: 'CAL',
    level: 1,
    accent: 'pink',
    items: [
      ['gate a start', 'Inicio Puerta A'],
      ['s-ref1', 'Espesor ref. 1'],
      ['s-ref2', 'Espesor ref. 2'],
      ['RECORD', 'OFF / S-REF1/2'],
    ],
  },
  {
    group: 'GATE A',
    level: 1,
    accent: 'green',
    items: [
      ['gate a start', 'Inicio Puerta A'],
      ['gate a width', 'Ancho Puerta A'],
      ['A THRESHOLD', '40%'],
      ['TOF MODE', 'FLANK / PEAK'],
    ],
  },
  {
    group: 'GATE B',
    level: 1,
    accent: 'blue',
    items: [
      ['gate b start', 'Inicio Puerta B'],
      ['gate b width', 'Ancho Puerta B'],
      ['B THRESHOLD', '30%'],
      ['TOF MODE', 'FLANK / PEAK'],
    ],
  },
  {
    group: 'DAC/TCG',
    level: 1,
    accent: 'pink',
    items: [
      ['gate a start', 'Ubicar eco SDH'],
      ['AUTO80', 'Llevar a 80%'],
      ['RECORD', 'Grabar punto'],
      ['DAC MODE', 'DAC / TCG / OFF'],
    ],
  },
  {
    group: 'AWS D1.1',
    level: 1,
    accent: 'pink',
    items: [
      ['A INDICATION', 'Eco defecto 50%'],
      ['B REFERENCE', 'Ø1.5mm 50%'],
      ['C ATTENUATION', '2*(S[in] − 1)'],
      ['D D1.1 RATING', 'D = A − B − C'],
    ],
  },
];

const LEVEL1_CAL_SUB_CARDS: MenuCardDef[] = [
  {
    group: 'AUTOCAL',
    level: 1,
    accent: 'green',
    items: [
      ['gate a start', 'Posicionar puerta'],
      ['s-ref1', '1.000 in / 25 mm'],
      ['s-ref2', '5.000 in / 100 mm'],
      ['RECORD', 'OFF → S-REF1/2'],
    ],
  },
  {
    group: 'AUTOANG',
    level: 1,
    accent: 'green',
    items: [
      ['BLOCK', 'K1 / K2 / CUSTOM'],
      ['gate a start', 'Capturar SDH'],
      ['A THRESHOLD', 'Umbral %'],
      ['RECORD', 'Calcular ángulo'],
    ],
  },
  {
    group: 'BLOCK',
    level: 1,
    accent: 'green',
    items: [
      ['BLOCK', 'Bloque patrón'],
      ['DIAMETER', 'Diámetro SDH'],
      ['DEPTH', 'Profundidad SDH'],
      ['PROBE ANGLE', 'Ángulo medido'],
    ],
  },
  {
    group: 'TRIG',
    displayLabel: 'TRIGO',
    level: 1,
    accent: 'green',
    items: [
      ['PROBE ANGLE', 'OFF / 45°/60°/70°'],
      ['THICKNESS', 'Espesor pieza'],
      ['X VALUE', 'Distancia X'],
      ['COLOR LEG', 'Bandas piernas'],
    ],
  },
];

const LEVEL2_CARDS: MenuCardDef[] = [
  {
    group: 'FILES',
    level: 2,
    items: [
      ['FILENAME', 'DIR / STORE / RECALL'],
      ['REPORT 1', 'MEMO / HDR / PARAM / IMG'],
      ['REPORT 2', 'EDIT / SD CARD / FORMAT'],
      ['VIDEO', 'FINE / RECORD / REPLAY'],
    ],
  },
  {
    group: 'EVAL',
    level: 2,
    items: [
      ['EVALMODE', 'dB REF / COLOR LEG / MAG / AGT'],
      ['TRIGO', 'ANGLE / THICK / X / O-DIAM'],
      ['RESULTS 1', 'READING 1–4 (SA/PA/DA/LA)'],
      ['RESULTS 2', 'MODE LARGE / READING 5–6'],
    ],
  },
  {
    group: 'CONFIG1',
    level: 2,
    items: [
      ['CODE', 'S/N 25020004 / CODE / ABOUT'],
      ['REGIONAL', 'LANG / UNITS (in/mm) / DEC'],
      ['STARTUP', 'DATE / TIME'],
      ['DISPLAY', 'SCHEME 1 / GRID 1 / BRIGHT / VGA'],
    ],
  },
  {
    group: 'CONFIG2',
    level: 2,
    items: [
      ['ASCAN', 'WHITE / FILL / FREEZE / ECHO MAX'],
      ['GATEMODE 1', 'A LOGIC / B LOGIC / ALARM'],
      ['GATEMODE 2', 'HORN / B START IP / ANALOG'],
      ['PULSER', 'SPIKE / PRF AUTO LOW 400 Hz'],
    ],
  },
  {
    group: 'CONFIG3',
    level: 2,
    items: [
      ['SETUP 1', 'ENV / BR. YELLOW / GAIN / dB STEP'],
      ['SETUP 2', 'FUNCTION 1–4 (F1–F4)'],
      ['SETUP 3', 'CAL REM / RESET / PWR / F# KEY'],
      ['YEARLY CAL', 'DATE / REMINDER / Y. RESET'],
    ],
  },
  {
    group: 'CONFIG4',
    level: 2,
    items: [
      ['OPERATOR', 'EXPERT / FUN-SELECT / PASS'],
      ['Auto Gain Ctrl', 'CTRL MODE / MAX / MIN / NOISE'],
      ['TOF in LAYER', 'ON-OFF / STANDARD / EDIT'],
      ['—', 'Configuración avanzada'],
    ],
  },
];

interface MenuMapModalProps {
  open: boolean;
  onClose: () => void;
  onJumpToMenu: (level: OperatingLevel, group: FunctionGroup) => void;
}

export const MenuMapModal: React.FC<MenuMapModalProps> = ({ open, onClose, onJumpToMenu }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-[#22ff55]/40 rounded-2xl max-w-6xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-4 py-3 bg-[#07214c] border-b border-[#22ff55]/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutGrid className="w-5 h-5 text-[#22ff55]" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-white">
                Mapa Completo de Menús — Waygate Krautkrämer USM 36
              </h2>
              <p className="text-[11px] text-[#22ff55]/90">
                Todos los menús reales de Nivel 1, Submenú CAL y Nivel 2 (FILES, EVAL, CONFIG1–4). Haz clic en cualquiera para abrirlo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-5">
          {/* Level 1 Main */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#22ff55]">
                Nivel 1 — Menú Principal A-Scan (RANGE · PULSER · RECEIVER · dB REF · CAL · GATE A · GATE B)
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
              {LEVEL1_MAIN_CARDS.map((card) => (
                <button
                  key={card.group}
                  type="button"
                  onClick={() => {
                    onJumpToMenu(card.level, card.group);
                    onClose();
                  }}
                  className="text-left rounded-lg bg-[#082555] text-[#22ff55] border border-[#22ff55]/70 hover:border-white hover:scale-[1.02] transition-all overflow-hidden shadow flex flex-col"
                >
                  <div className="flex-1 divide-y divide-[#22ff55]/35">
                    {card.items.map(([k, v], i) => (
                      <div key={i} className="px-2 py-1">
                        <div className="text-[9px] font-bold leading-tight">{k}</div>
                        <div
                          className={`text-[10px] font-mono font-bold text-right leading-tight ${
                            card.accent === 'blue' ? 'text-[#60a5fa]' : 'text-[#22ff55]'
                          }`}
                        >
                          {v}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div
                    className={`text-[10px] font-black text-center py-1 tracking-wide ${
                      card.accent === 'pink'
                        ? 'bg-[#f43f5e] text-white'
                        : 'bg-[#22ff55] text-[#052042]'
                    }`}
                  >
                    {card.displayLabel ?? card.group}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Level 1 CAL Sub-menu */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-400">
                Nivel 1 — Submenú CAL (AUTOCAL · AUTOANG · BLOCK · TRIGO)
              </h3>
              <span className="text-[11px] text-slate-400">
                Se accede pulsando dos veces en CAL o pulsando ✓ sobre la pestaña CAL
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {LEVEL1_CAL_SUB_CARDS.map((card) => (
                <button
                  key={card.group}
                  type="button"
                  onClick={() => {
                    onJumpToMenu(card.level, card.group);
                    onClose();
                  }}
                  className="text-left rounded-lg bg-[#082555] text-[#22ff55] border border-rose-400/70 hover:border-white hover:scale-[1.02] transition-all overflow-hidden shadow flex flex-col"
                >
                  <div className="flex-1 divide-y divide-[#22ff55]/35">
                    {card.items.map(([k, v], i) => (
                      <div key={i} className="px-2 py-1">
                        <div className="text-[9px] font-bold leading-tight">{k}</div>
                        <div className="text-[10px] font-mono font-bold text-right leading-tight">
                          {v}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-[#22ff55] text-[#052042] text-[10px] font-black text-center py-1 tracking-wide">
                    CAL → {card.displayLabel ?? card.group}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Level 2 All 6 Tabs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                Nivel 2 — Pantalla Completa 4×4 (FILES · EVAL · CONFIG1 · CONFIG2 · CONFIG3 · CONFIG4)
              </h3>
              <span className="text-[11px] text-slate-400">
                Mantén pulsado HOME (o botón MENÚ NIVEL 2)
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {LEVEL2_CARDS.map((card) => (
                <button
                  key={card.group}
                  type="button"
                  onClick={() => {
                    onJumpToMenu(card.level, card.group);
                    onClose();
                  }}
                  className="text-left rounded-lg bg-[#082555] text-[#22ff55] border-2 border-[#22ff55]/60 hover:border-amber-300 hover:scale-[1.02] transition-all overflow-hidden shadow flex flex-col"
                >
                  <div className="flex-1 divide-y divide-[#22ff55]/30">
                    {card.items.map(([k, v], i) => (
                      <div key={i} className="px-2.5 py-1.5 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold shrink-0">{k}</span>
                        <span className="text-[9.5px] font-mono text-[#22ff55]/85 truncate text-right">
                          {v}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="bg-[#22ff55] text-[#052042] text-[11px] font-black text-center py-1 tracking-wide">
                    NIVEL 2 → {card.group}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
