import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Bot, CheckCircle2, Play, RotateCcw, Send, Zap } from 'lucide-react';

interface WorkflowNode {
  id: 'trigger' | 'agent' | 'action' | 'result';
  label: string;
  chipClass: string;
  nightChipClass: string;
  summary: string;
  example: string;
  Icon: typeof Zap;
}

const WORKFLOW_NODES: WorkflowNode[] = [
  {
    id: 'trigger',
    label: 'Trigger',
    chipClass: 'bg-[#FFF19E] text-[#29212B]',
    nightChipClass: 'bg-[#FFF19E] text-[#29212B]',
    summary: 'An event starts the workflow',
    example: 'e.g. Form submitted, webhook fired, or scheduled timer',
    Icon: Zap,
  },
  {
    id: 'agent',
    label: 'AI Agent',
    chipClass: 'bg-[#DCCBFF] text-[#29212B]',
    nightChipClass: 'bg-[#DCCBFF] text-[#29212B]',
    summary: 'LLM reasons & structures output',
    example: 'e.g. Gemini API summarizes input into clean JSON fields',
    Icon: Bot,
  },
  {
    id: 'action',
    label: 'Action',
    chipClass: 'bg-[#BFDFFF] text-[#29212B]',
    nightChipClass: 'bg-[#BFDFFF] text-[#29212B]',
    summary: 'APIs connect your tools',
    example: 'e.g. REST API call, email alert, or record update via n8n/Make',
    Icon: Send,
  },
  {
    id: 'result',
    label: 'Result',
    chipClass: 'bg-[#CDEBD7] text-[#29212B]',
    nightChipClass: 'bg-[#CDEBD7] text-[#29212B]',
    summary: 'Repeatable outcome delivered',
    example: 'e.g. Organized reply ready, less manual busywork',
    Icon: CheckCircle2,
  },
];

interface AutomationWorkflowMiniProps {
  isNight: boolean;
  reduceMotion: boolean;
}

export default function AutomationWorkflowMini({
  isNight,
  reduceMotion,
}: AutomationWorkflowMiniProps) {
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, []);

  function stopPlayback() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsPlaying(false);
  }

  function handleRunFlow() {
    if (isPlaying) {
      stopPlayback();
      return;
    }
    setActiveIndex(0);
    if (reduceMotion) {
      setActiveIndex(WORKFLOW_NODES.length - 1);
      return;
    }
    setIsPlaying(true);
    let step = 0;
    timerRef.current = window.setInterval(() => {
      step += 1;
      if (step >= WORKFLOW_NODES.length) {
        stopPlayback();
        return;
      }
      setActiveIndex(step);
    }, 850);
  }

  const activeNode = WORKFLOW_NODES[activeIndex];

  return (
    <div
      aria-label="Interactive AI automation workflow diagram"
      className={`relative w-full rounded-2xl border-2 p-3.5 sm:p-4 transition-colors ${
        isNight
          ? 'border-[#FFF19E]/45 bg-[#2A1F33]/95 text-[#FFF9EE] shadow-[4px_5px_0_rgba(0,0,0,0.45)]'
          : 'border-[#29212B] bg-[#FFF9EE] text-[#29212B] shadow-[4px_5px_0_#29212B]'
      }`}
    >
      <span
        aria-hidden="true"
        className="washi-strip-lilac pointer-events-none absolute -top-2.5 left-8 h-4 w-20 -rotate-2 rounded-xs"
      />

      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
              isNight ? 'text-[#FFF19E]' : 'text-[#842650]'
            }`}
          >
            Mini Automation Lab
          </span>
          <span
            className={`rounded-sm border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
              isNight
                ? 'border-[#F6B7CB]/40 bg-[#3B2C47] text-[#F6B7CB]'
                : 'border-[#29212B]/30 bg-[#F6B7CB]/40 text-[#29212B]'
            }`}
          >
            learning concept
          </span>
        </div>

        <button
          type="button"
          onClick={handleRunFlow}
          aria-pressed={isPlaying}
          className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[10px] font-bold transition-transform hover:-translate-y-0.5 ${
            isNight
              ? 'border-[#FFF19E] bg-[#FFF19E] text-[#29212B] shadow-[2px_2px_0_#842650]'
              : 'border-[#29212B] bg-[#29212B] text-[#FFF19E] shadow-[2px_2px_0_#842650]'
          }`}
        >
          {isPlaying ? (
            <>
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Stop</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>Run flow</span>
            </>
          )}
        </button>
      </div>

      {/* 4-Step Flow Diagram */}
      <div className="mt-3 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-nowrap sm:justify-between sm:gap-1.5">
        {WORKFLOW_NODES.map((node, idx) => {
          const isActive = idx === activeIndex;
          const isPassed = idx < activeIndex;
          const Icon = node.Icon;

          return (
            <div key={node.id} className="flex items-center gap-1.5 sm:flex-1">
              <motion.button
                type="button"
                onClick={() => {
                  stopPlayback();
                  setActiveIndex(idx);
                }}
                aria-pressed={isActive}
                animate={
                  reduceMotion
                    ? undefined
                    : {
                        scale: isActive ? 1.04 : 1,
                        y: isActive ? -2 : 0,
                      }
                }
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className={`flex min-h-[46px] w-full flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#842650] ${
                  isNight ? node.nightChipClass : node.chipClass
                } ${
                  isActive
                    ? 'border-2 border-[#842650] ring-2 ring-[#F6B7CB] shadow-[3px_4px_0_#29212B]'
                    : isPassed
                      ? 'border-[#29212B] opacity-95 shadow-[2px_2px_0_#29212B]'
                      : 'border-[#29212B]/70 opacity-80 hover:opacity-100 shadow-[1px_2px_0_#29212B]'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-[#842650]" aria-hidden="true" />
                <span className="mt-0.5 font-mono text-[10px] font-bold whitespace-nowrap">
                  {node.label}
                </span>
              </motion.button>

              {idx < WORKFLOW_NODES.length - 1 && (
                <ArrowRight
                  aria-hidden="true"
                  className={`hidden h-3.5 w-3.5 shrink-0 sm:block transition-colors ${
                    idx < activeIndex
                      ? isNight
                        ? 'text-[#FFF19E]'
                        : 'text-[#842650]'
                      : isNight
                        ? 'text-[#DCCBFF]/40'
                        : 'text-[#29212B]/35'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Active Step Readout */}
      <div
        aria-live="polite"
        className={`mt-3 flex flex-wrap items-baseline justify-between gap-1.5 rounded-xl border px-3 py-2 text-xs ${
          isNight
            ? 'border-[#FFF19E]/25 bg-[#1F1727] text-[#FFF9EE]'
            : 'border-[#29212B]/20 bg-white text-[#29212B]'
        }`}
      >
        <p className="font-semibold">
          <span className={isNight ? 'text-[#FFF19E]' : 'text-[#842650]'}>
            {activeIndex + 1}. {activeNode.label}:
          </span>{' '}
          {activeNode.summary}
        </p>
        <p className={`text-[11px] ${isNight ? 'text-[#DCCBFF]' : 'text-[#524656]'}`}>
          {activeNode.example}
        </p>
      </div>
    </div>
  );
}
