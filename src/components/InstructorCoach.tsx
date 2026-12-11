import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Eye,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { DEMO_LESSONS, type DemoCourseLesson } from '../data/demoWalkthroughs';
import type { LessonStep, TrainingModule } from '../data/lessons';

export type CoachMode = 'demo' | 'practice';

interface InstructorCoachProps {
  mode: CoachMode;
  activeLesson: DemoCourseLesson;
  demoStepIdx: number;
  autoPlay: boolean;
  practiceModule: TrainingModule;
  currentPracticeStep: LessonStep | undefined;
  practiceDoneCount: number;
  showSpotlight: boolean;
  onSelectLesson: (lesson: DemoCourseLesson, targetMode: CoachMode) => void;
  onSelectDemoStep: (idx: number) => void;
  onDemoPrev: () => void;
  onDemoNext: () => void;
  onToggleAutoPlay: () => void;
  onStartPractice: () => void;
  onBackToDemo: () => void;
  onResetPractice: () => void;
  onToggleSpotlight: () => void;
  onVoiceEnabledChange?: (enabled: boolean) => void;
  onNarrationFinished?: () => void;
}

export const InstructorCoach: React.FC<InstructorCoachProps> = ({
  mode,
  activeLesson,
  demoStepIdx,
  autoPlay,
  practiceModule,
  currentPracticeStep,
  practiceDoneCount,
  showSpotlight,
  onSelectLesson,
  onSelectDemoStep,
  onDemoPrev,
  onDemoNext,
  onToggleAutoPlay,
  onStartPractice,
  onBackToDemo,
  onResetPractice,
  onToggleSpotlight,
  onVoiceEnabledChange,
  onNarrationFinished,
}) => {
  // Voz Neural ON por defecto!
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState<boolean>(false);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [imgError, setImgError] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastPlayedClipRef = useRef<string>('');
  const onNarrationFinishedRef = useRef(onNarrationFinished);
  onNarrationFinishedRef.current = onNarrationFinished;

  const demoStep = activeLesson.steps[demoStepIdx] ?? activeLesson.steps[0];
  const isLastDemoStep = demoStepIdx >= activeLesson.steps.length - 1;
  const practiceComplete = !currentPracticeStep;

  // Clip ID matching pre-generated human neural MP3 (/audio/<clipId>.mp3 via es-MX-JorgeNeural)
  const activeClipId =
    mode === 'demo'
      ? demoStep.id
      : currentPracticeStep
        ? currentPracticeStep.id
        : 'practice_done';

  // Fallback text if browser blocks or misses MP3
  const activeSpeechText =
    mode === 'demo'
      ? demoStep.speech
      : currentPracticeStep
        ? `Tu turno: ${currentPracticeStep.title}. ${currentPracticeStep.instruction}`
        : `¡Excelente trabajo! Has completado correctamente la práctica de ${practiceModule.title}.`;

  // Reset hint visibility when practice step changes
  useEffect(() => {
    setShowHint(false);
  }, [currentPracticeStep?.id, mode]);

  const stopAllAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const playHumanClip = useCallback(
    (clipId: string, fallbackText: string) => {
      stopAllAudio();
      const audio = new Audio(`/audio/${clipId}.mp3`);
      audioRef.current = audio;

      audio.onplay = () => {
        setNeedsAudioUnlock(false);
        setIsSpeaking(true);
      };
      audio.onended = () => {
        setIsSpeaking(false);
        onNarrationFinishedRef.current?.();
      };
      audio.onpause = () => setIsSpeaking(false);
      audio.onerror = () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const utter = new SpeechSynthesisUtterance(fallbackText);
          utter.lang = 'es-MX';
          utter.onstart = () => setIsSpeaking(true);
          utter.onend = () => {
            setIsSpeaking(false);
            onNarrationFinishedRef.current?.();
          };
          window.speechSynthesis.speak(utter);
        } else {
          setIsSpeaking(false);
        }
      };

      audio.play().catch(() => {
        // Browser blocked autoplay prior to first user interaction — wait for first click/key!
        setIsSpeaking(false);
        setNeedsAudioUnlock(true);
      });
    },
    [stopAllAudio]
  );

  // Sync default voiceEnabled=true to parent on mount
  useEffect(() => {
    onVoiceEnabledChange?.(voiceEnabled);
  }, [voiceEnabled, onVoiceEnabledChange]);

  // Play natural neural human MP3 automatically whenever step changes and voiceEnabled is ON
  useEffect(() => {
    if (!voiceEnabled) {
      stopAllAudio();
      return;
    }
    if (lastPlayedClipRef.current === activeClipId && !needsAudioUnlock) return;
    lastPlayedClipRef.current = activeClipId;
    playHumanClip(activeClipId, activeSpeechText);

    return () => {
      stopAllAudio();
    };
  }, [activeClipId, activeSpeechText, voiceEnabled, playHumanClip, stopAllAudio]);

  // If browser blocked initial autoplay before first click, unlock immediately on first gesture!
  useEffect(() => {
    if (!needsAudioUnlock || !voiceEnabled) return;
    const unlock = () => {
      setNeedsAudioUnlock(false);
      lastPlayedClipRef.current = activeClipId;
      playHumanClip(activeClipId, activeSpeechText);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [needsAudioUnlock, voiceEnabled, activeClipId, activeSpeechText, playHumanClip]);

  const handleToggleVoice = () => {
    if (voiceEnabled && !needsAudioUnlock) {
      stopAllAudio();
      setVoiceEnabled(false);
      setNeedsAudioUnlock(false);
      onVoiceEnabledChange?.(false);
    } else {
      lastPlayedClipRef.current = activeClipId;
      setVoiceEnabled(true);
      setNeedsAudioUnlock(false);
      onVoiceEnabledChange?.(true);
      playHumanClip(activeClipId, activeSpeechText);
    }
  };

  return (
    <section className="bg-gradient-to-r from-slate-900 via-sky-950/75 to-slate-900 border-b border-sky-700/50 px-3 sm:px-4 py-2.5 shadow-lg">
      <div className="max-w-[1600px] mx-auto space-y-2">
        {/* Top Row: Lesson Selector Pills + Mode Switcher (Ver Explicación vs Practicar Ahora) + Voice Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Course Lesson Pills */}
          <div className="flex flex-wrap items-center gap-1">
            {DEMO_LESSONS.map((lesson) => {
              const active = lesson.moduleId === activeLesson.moduleId;
              return (
                <button
                  key={lesson.moduleId}
                  type="button"
                  onClick={() => onSelectLesson(lesson, mode)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold border transition-all ${
                    active
                      ? 'bg-sky-500 text-slate-950 border-sky-300 shadow'
                      : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  {lesson.shortTitle}
                </button>
              );
            })}
          </div>

          {/* Mode Toggle + Class Video Button + Voice Button */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-700">
              <button
                type="button"
                onClick={onBackToDemo}
                className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-colors flex items-center gap-1 ${
                  mode === 'demo'
                    ? 'bg-amber-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Ver Explicación</span>
              </button>
              <button
                type="button"
                onClick={onStartPractice}
                className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-colors flex items-center gap-1 ${
                  mode === 'practice'
                    ? 'bg-emerald-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="w-3 h-3" />
                <span>Practicar Ahora</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleToggleVoice}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition-colors ${
                needsAudioUnlock
                  ? 'bg-amber-400 text-slate-950 border-amber-200 animate-pulse'
                  : voiceEnabled
                    ? 'bg-sky-500/20 text-sky-300 border-sky-400/70'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-sky-400 hover:text-white'
              }`}
              title="Activar o silenciar la voz neural humana del Ing. Carlos (es-MX JorgeNeural)"
            >
              {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {needsAudioUnlock
                  ? 'Clic p/ Audio'
                  : voiceEnabled
                    ? isSpeaking
                      ? 'Hablando...'
                      : 'Voz Neural ON'
                    : 'Escuchar Voz'}
              </span>
            </button>
          </div>
        </div>

        {/* Main Instructor Row: Avatar + Speech Bubble + Live Step Controls */}
        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-3 items-center bg-slate-950/70 rounded-xl border border-slate-700/80 p-2.5">
          {/* Instructor Persona Avatar */}
          <div className="flex items-center gap-2.5">
            <div className="relative shrink-0">
              {!imgError ? (
                <img
                  src="/instructor-carlos.jpg"
                  alt="Ing. Carlos Méndez — Instructor UT Nivel III"
                  onError={() => setImgError(true)}
                  className={`w-14 h-14 rounded-full object-cover border-2 shadow-lg transition-all ${
                    isSpeaking
                      ? 'border-emerald-400 ring-4 ring-emerald-400/30'
                      : mode === 'demo'
                        ? 'border-amber-400'
                        : 'border-emerald-400'
                  }`}
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-sky-500 to-blue-700 border-2 border-amber-400 flex items-center justify-center font-black text-white text-lg shadow-lg">
                  CM
                </div>
              )}
              <span
                className={`absolute -bottom-0.5 -right-0.5 px-1.5 py-0.5 rounded-full text-[8px] font-black border border-slate-950 ${
                  mode === 'demo'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-400 text-slate-950'
                }`}
              >
                UT III
              </span>
            </div>

            <div className="md:w-[138px]">
              <div className="text-xs font-extrabold text-white leading-tight">
                Ing. Carlos Méndez
              </div>
              <div className="text-[10px] text-sky-300 font-semibold leading-tight">
                Instructor UT en Acero
              </div>
              <div className="text-[9px] text-slate-400 font-mono mt-0.5 leading-tight">
                {mode === 'demo'
                  ? `Video Paso ${demoStepIdx + 1}/${activeLesson.steps.length}`
                  : `Práctica ${practiceDoneCount}/${practiceModule.steps.length}`}
              </div>
            </div>
          </div>

          {/* Speech Bubble Explaining Step-by-Step on Steel */}
          <div className="min-w-0 space-y-1.5">
            {mode === 'demo' ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-extrabold ${
                      autoPlay
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                        : 'bg-amber-400/20 text-amber-300 border-amber-400/40'
                    }`}
                  >
                    {autoPlay ? '● VIDEO COMPLETO EN CURSO' : 'DEMOSTRACIÓN GUIADA'}
                  </span>
                  <h2 className="text-xs sm:text-sm font-extrabold text-white">
                    {demoStep.title}
                  </h2>
                  <span className="text-[10px] font-mono text-slate-400 ml-auto hidden xl:inline">
                    {demoStep.manualRef}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">“{demoStep.speech}”</p>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="text-[11px] font-mono text-sky-300 bg-sky-950/50 border border-sky-800/50 rounded px-2 py-0.5 inline-block">
                    📺 En pantalla: {demoStep.caption}
                  </div>
                </div>
                {/* Interactive Video Timeline Bar across ALL steps of the lesson */}
                <div className="flex items-center gap-1 pt-0.5">
                  {activeLesson.steps.map((st, idx) => {
                    const isCurrent = idx === demoStepIdx;
                    const isDone = idx < demoStepIdx;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectDemoStep(idx)}
                        title={`Paso ${idx + 1}: ${st.title}`}
                        className={`h-2 flex-1 rounded-full transition-all ${
                          isCurrent
                            ? 'bg-red-500 ring-2 ring-red-400/60'
                            : isDone
                              ? 'bg-emerald-400 hover:bg-emerald-300'
                              : 'bg-slate-700 hover:bg-slate-500'
                        }`}
                      />
                    );
                  })}
                </div>
              </>
            ) : practiceComplete ? (
              <div className="flex items-center gap-2">
                <Award className="w-6 h-6 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs sm:text-sm font-extrabold text-emerald-300">
                    ¡Felicidades! Completaste la práctica: {practiceModule.title}
                  </div>
                  <p className="text-xs text-slate-300">
                    “Excelente calibración en acero. Puedes repetirla o pasar a la siguiente lección
                    para seguir dominando el USM 36.”
                  </p>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-extrabold">
                    TU TURNO — PASO {practiceDoneCount + 1}/{practiceModule.steps.length}
                  </span>
                  <h2 className="text-xs sm:text-sm font-extrabold text-white">
                    {currentPracticeStep.title}
                  </h2>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  “{currentPracticeStep.instruction}”
                </p>
                {showHint && (
                  <div className="text-[11px] text-amber-200 bg-amber-500/15 border border-amber-500/40 rounded px-2 py-1">
                    💡 {currentPracticeStep.hint}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Action Controls on the Right */}
          <div className="flex flex-wrap md:flex-col items-stretch gap-1.5 shrink-0">
            {mode === 'demo' ? (
              <>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={demoStepIdx === 0}
                    onClick={onDemoPrev}
                    className="px-2 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 border border-slate-600 text-xs font-bold flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Ant.</span>
                  </button>

                  {!isLastDemoStep ? (
                    <button
                      type="button"
                      onClick={onDemoNext}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1 shadow"
                    >
                      <span>Siguiente</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onStartPractice}
                      className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg animate-pulse"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>¡Practicar Ahora!</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleAutoPlay}
                    className={`flex-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 transition-colors ${
                      autoPlay
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-600'
                    }`}
                  >
                    {autoPlay ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    <span>{autoPlay ? 'Pausar Video' : 'Reproducir Completo'}</span>
                  </button>
                  {!isLastDemoStep && (
                    <button
                      type="button"
                      onClick={onStartPractice}
                      className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/50 text-[11px] font-bold"
                    >
                      Practicar
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                {!practiceComplete && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleSpotlight}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                        showSpotlight
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/50'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{showSpotlight ? 'Señalando...' : 'Señalar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-600 text-[11px] font-bold flex items-center gap-1"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Pista</span>
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onResetPractice}
                    className="flex-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-[11px] font-bold flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reiniciar</span>
                  </button>
                  <button
                    type="button"
                    onClick={onBackToDemo}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/50 text-[11px] font-bold"
                  >
                    Ver Explicación
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
