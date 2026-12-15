'use client';

import React, { useState, useCallback, useEffect, useRef, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, Loader2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { getWidget, hasWidget } from '@/lib/widget-registry';
import { useLiveSession } from '@/components/session/session-context';
import { useClientMirror } from '@/components/session/mirror-context';
import type { ContentBlock, InteractiveBlock } from '@/types/blocks';

interface BlockStepperProps {
  blocks: ContentBlock[];
  moduleTitle: string;
  topicSlug: string;
  moduleSlug: string;
  /** Current block index (from progress) */
  initialBlockIndex?: number;
  /** Externally controlled block index (from live session) */
  externalBlockIndex?: number;
  /** Whether consultant locked navigation */
  isLocked?: boolean;
  /** Callback when block changes */
  onBlockChange?: (blockIndex: number, blockId: string) => void;
  /** Callback when module completed */
  onComplete?: () => void;
}

const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 200 : -200,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -200 : 200,
    opacity: 0,
  }),
};

export function BlockStepper({
  blocks,
  moduleTitle,
  topicSlug,
  moduleSlug,
  initialBlockIndex = 0,
  externalBlockIndex,
  isLocked = false,
  onBlockChange,
  onComplete,
}: BlockStepperProps) {
  const [currentIndex, setCurrentIndex] = useState(initialBlockIndex);
  const [direction, setDirection] = useState(0);
  const [furthestIndex, setFurthestIndex] = useState(initialBlockIndex);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const totalBlocks = blocks.length;
  const currentBlock = blocks[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === totalBlocks - 1;
  const progressPct = Math.round(((currentIndex + 1) / totalBlocks) * 100);

  const goTo = useCallback((index: number, force = false) => {
    if (!force && isLocked) return;
    if (index < 0 || index >= totalBlocks) return;
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
    if (index > furthestIndex) setFurthestIndex(index);
    onBlockChange?.(index, blocks[index].id);
    // Scroll to top of block content
    containerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [isLocked, currentIndex, totalBlocks, furthestIndex, blocks, onBlockChange]);

  const goNext = useCallback(() => {
    if (isLocked) return;
    if (isLast) {
      onComplete?.();
      return;
    }
    goTo(currentIndex + 1);
  }, [isLocked, currentIndex, isLast, goTo, onComplete]);

  const goPrev = useCallback(() => {
    if (isLocked) return;
    goTo(currentIndex - 1);
  }, [isLocked, currentIndex, goTo]);

  // External navigation (from live session host)
  useEffect(() => {
    if (externalBlockIndex !== undefined && externalBlockIndex !== currentIndex) {
      goTo(externalBlockIndex, true);
    }
  }, [externalBlockIndex]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keyboard navigation
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      // Don't capture if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        goPrev();
      }
    }

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [goNext, goPrev]);

  return (
    <div className="flex flex-col h-full">
      {/* Progress bar */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-slate-500 mb-1.5">
          <span>Блок {currentIndex + 1} из {totalBlocks}</span>
          <span>{progressPct}%</span>
        </div>
        <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-emerald-500 rounded-full"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
          />
        </div>
        {/* Block dots */}
        <div className="flex gap-1 mt-2 justify-center">
          {blocks.map((block, idx) => (
            <button
              key={block.id}
              onClick={() => idx <= furthestIndex && goTo(idx)}
              disabled={idx > furthestIndex}
              className={cn(
                'w-2 h-2 rounded-full transition-all duration-200',
                idx === currentIndex
                  ? 'bg-emerald-400 scale-125'
                  : idx <= furthestIndex
                    ? 'bg-slate-600 hover:bg-slate-400 cursor-pointer'
                    : 'bg-slate-800 cursor-not-allowed'
              )}
              title={block.title || `Блок ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Block content */}
      <div ref={containerRef} className="flex-1 overflow-y-auto min-h-0">
        <AnimatePresence mode="wait" custom={direction}>
          <motion.div
            key={currentBlock.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <BlockRenderer block={currentBlock} />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between gap-4 mt-6 pt-4 border-t border-slate-800">
        <Button
          variant="outline"
          size="sm"
          onClick={goPrev}
          disabled={isFirst || isLocked}
          className="gap-1.5"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Назад
        </Button>

        {isLocked ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/20">
            <Lock className="h-3 w-3" />
            Управление на экране консультанта
          </span>
        ) : (
          <span className="text-xs text-slate-600 hidden sm:block">
            ← → для навигации
          </span>
        )}

        <Button
          size="sm"
          onClick={goNext}
          disabled={isLocked}
          className="gap-1.5"
        >
          {isLast ? 'Завершить модуль' : 'Далее'}
          {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </div>
  );
}

// ============================================================
// Block renderers
// ============================================================

export function BlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case 'theory':
      return <TheoryRenderer block={block} />;
    case 'comparison':
      return <ComparisonRenderer block={block} />;
    case 'quiz':
      return <QuizRenderer block={block} />;
    case 'callout':
      return <CalloutRenderer block={block} />;
    case 'summary':
      return <SummaryRenderer block={block} />;
    case 'reflection':
      return <ReflectionRenderer block={block} />;
    case 'table':
      return <TableRenderer block={block} />;
    case 'interactive':
      return <InteractiveRenderer block={block as InteractiveBlock} />;
    case 'exercise':
    case 'chart':
      return <PlaceholderRenderer block={block} />;
    default:
      return <PlaceholderRenderer block={block} />;
  }
}

// Theory block
import type { TheoryBlock, ComparisonBlock, QuizBlock, CalloutBlock, SummaryBlock, ReflectionBlock, TableBlock } from '@/types/blocks';

// Helper function to format markdown to clean typography without raw asterisks
function formatFormulaLatex(formula: string): string {
  let clean = formula.trim();
  clean = clean.replace(/\\\\/g, '\\');
  // Replace \text{...} with its inner text
  clean = clean.replace(/\\text\{([^}]*)\}/g, '$1');
  // Replace \times with × and \rightarrow with →
  clean = clean.replace(/\\times/g, '×').replace(/\\rightarrow/g, '→');
  // Replace subscripts like IV_{текущая} with HTML <sub>
  clean = clean.replace(/_\{([^}]*)\}/g, '<sub class="text-[10px] text-cyan-300">$1</sub>');

  // Handle \frac{A}{B} -> vertical styled fraction
  const fracMatch = clean.match(/^(.*?)=\s*\\frac\{([^}]*)\}\{([^}]*)\}(.*)$/);
  if (fracMatch) {
    const [, lhs, num, den, rhs] = fracMatch;
    return `<div class="my-3 p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/30 flex items-center justify-center gap-3 font-mono text-xs sm:text-sm text-white shadow-inner">
      <span class="font-bold text-cyan-300">${lhs.trim()} =</span>
      <div class="inline-flex flex-col items-center text-center">
        <span class="px-2 pb-1 border-b border-slate-600 text-slate-100">${num.trim()}</span>
        <span class="px-2 pt-1 text-slate-300">${den.trim()}</span>
      </div>
      ${rhs.trim() ? `<span class="text-emerald-400 font-bold">${rhs.trim()}</span>` : ''}
    </div>`;
  }

  return `<div class="my-3 p-3.5 rounded-xl bg-slate-950/90 border border-cyan-500/30 text-center font-mono text-xs sm:text-sm text-cyan-300 font-semibold shadow-inner">${clean}</div>`;
}

function formatMarkdownToHtml(md: string): string {
  if (!md) return '';

  // Topic 1 modules contain rich HTML blocks — preserve them directly
  if (md.includes('<p>') || md.includes('<div') || md.includes('<ul>')) {
    return md;
  }

  let text = md.replace(/\r\n/g, '\n');

  // Replace inline LaTeX arrows like $\rightarrow$ with Unicode →
  text = text.replace(/\$\\rightarrow\$/g, '→').replace(/\\rightarrow/g, '→');

  // Convert display math $$...$$ into styled formula cards
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, formula) => formatFormulaLatex(formula));

  // Convert bold: **text** across multi-lines or single lines
  text = text.replace(/\*\*([\s\S]*?)\*\*/g, '<strong class="text-slate-100 font-bold">$1</strong>');

  // Parse line by line to properly separate lists, tables, headers, blockquotes, and paragraphs
  const rawLines = text.split('\n');
  const processed: string[] = [];
  let currentListType: 'ul' | 'ol' | null = null;
  let currentPara: string[] = [];
  let currentTableRows: string[] = [];

  const flushPara = () => {
    if (currentPara.length > 0) {
      processed.push(`<p class="mb-3 text-xs sm:text-sm leading-relaxed text-slate-300">${currentPara.join('<br />')}</p>`);
      currentPara = [];
    }
  };

  const flushList = () => {
    if (currentListType === 'ul') {
      processed.push('</ul>');
    } else if (currentListType === 'ol') {
      processed.push('</ol>');
    }
    currentListType = null;
  };

  const flushTable = () => {
    if (currentTableRows.length === 0) return;
    const parseCells = (row: string) =>
      row
        .trim()
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim());

    const headerCells = parseCells(currentTableRows[0]);
    const bodyRows = currentTableRows.slice(1).filter((r) => !/^\|?[\s\-:|]+\|?$/.test(r.trim()));

    const thead = `<thead class="bg-slate-900/80 border-b border-slate-800"><tr>${headerCells
      .map((h) => `<th class="text-left p-2.5 text-[11px] font-bold text-slate-300 uppercase tracking-wider">${h}</th>`)
      .join('')}</tr></thead>`;
    const tbody = `<tbody>${bodyRows
      .map(
        (row) =>
          `<tr class="border-b border-slate-800/60 last:border-0 hover:bg-slate-900/40">${parseCells(row)
            .map((cell) => `<td class="p-2.5 text-xs text-slate-300 leading-relaxed align-top">${cell}</td>`)
            .join('')}</tr>`
      )
      .join('')}</tbody>`;

    processed.push(`<div class="my-4 overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60"><table class="w-full text-left border-collapse">${thead}${tbody}</table></div>`);
    currentTableRows = [];
  };

  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();

    if (!trimmed) {
      flushPara();
      flushList();
      flushTable();
      continue;
    }

    // Markdown table row
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      flushPara();
      flushList();
      currentTableRows.push(trimmed);
      continue;
    } else {
      flushTable();
    }

    if (trimmed.startsWith('<div class="my-3')) {
      flushPara();
      flushList();
      processed.push(trimmed);
      continue;
    }

    if (trimmed.startsWith('### ')) {
      flushPara();
      flushList();
      const hText = trimmed.substring(4);
      processed.push(`<h3 class="text-sm font-bold text-emerald-400 mt-4 mb-2 tracking-wide uppercase flex items-center gap-2"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>${hText}</h3>`);
      continue;
    }

    if (trimmed.startsWith('## ')) {
      flushPara();
      flushList();
      const hText = trimmed.substring(3);
      processed.push(`<h2 class="text-base font-bold text-white mt-5 mb-2.5 pb-1 border-b border-slate-800">${hText}</h2>`);
      continue;
    }

    if (trimmed.startsWith('> ') || trimmed.startsWith('>')) {
      flushPara();
      flushList();
      const bqText = trimmed.replace(/^>\s*/, '');
      processed.push(`<blockquote class="border-l-2 border-amber-400 bg-amber-500/10 px-4 py-2.5 my-3 rounded-r-xl text-amber-200 text-xs leading-relaxed">${bqText}</blockquote>`);
      continue;
    }

    if (trimmed === '---') {
      flushPara();
      flushList();
      processed.push('<hr class="border-slate-800 my-4" />');
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      flushPara();
      if (currentListType !== 'ul') {
        flushList();
        processed.push('<ul class="space-y-2.5 my-3 pl-1">');
        currentListType = 'ul';
      }
      const itemContent = trimmed.substring(2);
      processed.push(`<li class="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed"><span class="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-[0_0_6px_#34d399]"></span><span>${itemContent}</span></li>`);
      continue;
    }

    if (/^\d+\.\s/.test(trimmed)) {
      flushPara();
      if (currentListType !== 'ol') {
        flushList();
        processed.push('<ol class="space-y-2.5 my-3 pl-1">');
        currentListType = 'ol';
      }
      const num = trimmed.match(/^(\d+)\.\s/)?.[1] || '•';
      const itemContent = trimmed.replace(/^\d+\.\s/, '');
      processed.push(`<li class="flex items-start gap-2.5 text-xs text-slate-300 leading-relaxed"><span class="font-mono text-emerald-400 font-bold shrink-0 bg-emerald-500/10 w-4 h-4 rounded flex items-center justify-center text-[10px]">${num}</span><span>${itemContent}</span></li>`);
      continue;
    }

    // Normal text inside a paragraph
    flushList();
    currentPara.push(trimmed);
  }

  flushPara();
  flushList();
  flushTable();

  return processed.join('\n');
}

// Right-hand visual illustration sidebar for theory slides
function TheoryVisualSidebar({ block }: { block: TheoryBlock }) {
  const title = (block.title || '').toLowerCase();
  const content = (block.content || '').toLowerCase();
  const id = (block.id || '').toLowerCase();

  // 1. ITM / OTM / ATM Option Board (Exact Webull Layout)
  if (title.includes('itm') || title.includes('otm') || title.includes('atm') || id.includes('itm') || content.includes('в деньгах') || content.includes('itm')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_#3b82f6]" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Webull Option Chain</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-500/30">
            NVDA: $152.64 (-7.52%)
          </span>
        </div>

        <p className="text-[11px] text-slate-400 leading-snug">
          Реальный вид опционной доски в Webull: синяя подсветка обозначает зону <strong>ITM (В деньгах)</strong>.
        </p>

        {/* Mini Webull Board */}
        <div className="rounded-lg border border-slate-800 overflow-hidden text-[11px] font-mono select-none">
          <div className="grid grid-cols-7 bg-slate-900/90 text-[10px] text-slate-400 p-1.5 text-center font-sans font-bold border-b border-slate-800">
            <span className="col-span-3 text-emerald-400">CALLS (Long)</span>
            <span className="text-white">Strike</span>
            <span className="col-span-3 text-rose-400">PUTS (Short)</span>
          </div>

          {/* Call ITM Rows (Strikes 148, 150) */}
          <div className="grid grid-cols-7 p-1.5 bg-blue-950/50 text-slate-300 border-b border-slate-900/80 items-center">
            <span className="col-span-3 text-left pl-2 text-emerald-300 font-bold">$7.35 <span className="text-[9px] text-blue-400 bg-blue-900/40 px-1 py-0.2 rounded ml-1">▲ ITM</span></span>
            <span className="text-center font-bold text-slate-300">148.0</span>
            <span className="col-span-3 text-right pr-2 text-slate-400">$2.58 <span className="text-[9px] text-slate-600">OTM</span></span>
          </div>
          <div className="grid grid-cols-7 p-1.5 bg-blue-950/50 text-slate-300 border-b border-slate-900/80 items-center">
            <span className="col-span-3 text-left pl-2 text-emerald-300 font-bold">$6.05 <span className="text-[9px] text-blue-400 bg-blue-900/40 px-1 py-0.2 rounded ml-1">▲ ITM</span></span>
            <span className="text-center font-bold text-slate-300">150.0</span>
            <span className="col-span-3 text-right pr-2 text-slate-400">$3.28 <span className="text-[9px] text-slate-600">OTM</span></span>
          </div>

          {/* Current Stock Price / ATM Divider Banner */}
          <div className="bg-gradient-to-r from-blue-900/80 via-cyan-900/90 to-blue-900/80 py-1.5 px-2 text-center text-[10px] font-sans font-black text-cyan-200 border-y-2 border-cyan-400 flex items-center justify-between">
            <span className="text-cyan-400 font-mono text-[9px]">▲ ITM (Calls)</span>
            <span>NVDA: 152.64 (Текущая цена)</span>
            <span className="text-purple-400 font-mono text-[9px]">ITM (Puts) ▼</span>
          </div>

          {/* ATM Strike (152.5) */}
          <div className="grid grid-cols-7 p-1.5 bg-amber-500/15 text-slate-200 border-b border-slate-900/80 items-center ring-1 ring-amber-400/30">
            <span className="col-span-3 text-left pl-2 text-emerald-400 font-bold">$4.65</span>
            <span className="text-center font-bold text-amber-300 bg-amber-500/30 rounded py-0.5">152.5 <span className="text-[8px] block font-black">ATM</span></span>
            <span className="col-span-3 text-right pr-2 text-rose-400 font-bold">$4.38</span>
          </div>

          {/* Put ITM Rows (Strikes 155, 157.5) */}
          <div className="grid grid-cols-7 p-1.5 bg-blue-950/50 text-slate-300 border-b border-slate-900/80 items-center">
            <span className="col-span-3 text-left pl-2 text-slate-400">$3.48 <span className="text-[9px] text-slate-600">OTM</span></span>
            <span className="text-center font-bold text-slate-300">155.0</span>
            <span className="col-span-3 text-right pr-2 text-rose-300 font-bold"><span className="text-[9px] text-blue-400 bg-blue-900/40 px-1 py-0.2 rounded mr-1">ITM ▼</span> $5.72</span>
          </div>
          <div className="grid grid-cols-7 p-1.5 bg-blue-950/50 text-slate-300 items-center">
            <span className="col-span-3 text-left pl-2 text-slate-400">$2.54 <span className="text-[9px] text-slate-600">OTM</span></span>
            <span className="text-center font-bold text-slate-300">157.5</span>
            <span className="col-span-3 text-right pr-2 text-rose-300 font-bold"><span className="text-[9px] text-blue-400 bg-blue-900/40 px-1 py-0.2 rounded mr-1">ITM ▼</span> $7.28</span>
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-[10px] text-slate-300 space-y-1">
          <div className="flex items-center gap-1 font-bold text-cyan-300">
            <span>💡 Как читать доску:</span>
          </div>
          <p>
            • Для <strong>CALL</strong>: В деньгах (ITM) страйки <strong>НИЖЕ</strong> рынка ($148, $150).<br />
            • Для <strong>PUT</strong>: В деньгах (ITM) страйки <strong>ВЫШЕ</strong> рынка ($155, $157.5).<br />
            • Около денег (ATM): страйк $152.5, максимально близкий к цене $152.64.
          </p>
        </div>
      </div>
    );
  }

  // 2. Real Practical Trades from Slide 11 (All 4 trades including Call 692)
  if (title.includes('слайд 11') || title.includes('практик') || id.includes('real-cases') || content.includes('слайде 11')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Слайд 11: Факты сделок</span>
          </div>
          <span className="text-[10px] text-emerald-400 font-mono font-bold bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/30">
            4 сделки
          </span>
        </div>

        <div className="space-y-2">
          {/* Card 1 */}
          <div className="p-2 rounded-xl bg-slate-900 border border-emerald-500/30 space-y-0.5">
            <div className="flex justify-between items-center text-xs">
              <strong className="text-white font-mono">QQQ Put $704 (Пробой)</strong>
              <span className="font-mono font-black text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                +210.19%
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>$0.78 → $2.41</span>
              <span>30 мин (6 баров 5M)</span>
            </div>
          </div>

          {/* Card 2 */}
          <div className="p-2 rounded-xl bg-slate-900 border border-emerald-500/30 space-y-0.5">
            <div className="flex justify-between items-center text-xs">
              <strong className="text-white font-mono">QQQ Put $717 (Отскок)</strong>
              <span className="font-mono font-black text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                +346.36%
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>$1.03 → $4.58</span>
              <span>30 мин (6 баров 5M)</span>
            </div>
          </div>

          {/* Card 3 */}
          <div className="p-2 rounded-xl bg-slate-900 border border-emerald-500/30 space-y-0.5">
            <div className="flex justify-between items-center text-xs">
              <strong className="text-white font-mono">TSLA Put $325 (Пробой)</strong>
              <span className="font-mono font-black text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                +60.31%
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>$2.85 → $4.57</span>
              <span>30 мин (15 баров 2M)</span>
            </div>
          </div>

          {/* Card 4 */}
          <div className="p-2 rounded-xl bg-slate-900 border border-emerald-500/30 space-y-0.5">
            <div className="flex justify-between items-center text-xs">
              <strong className="text-white font-mono">QQQ Call $692 (Отскок вверх)</strong>
              <span className="font-mono font-black text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[11px]">
                +62.29%
              </span>
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
              <span>$1.63 → $2.65</span>
              <span>10 мин (2 бара 5M)</span>
            </div>
          </div>
        </div>

        <p className="text-[10px] text-slate-400 leading-snug">
          🔥 За счёт высокой Гаммы на 0 DTE при импульсе базового актива от 1H уровня прибыль достигает +60%...+346%.
        </p>
      </div>
    );
  }

  // 3. Two Setups Visual (Slide 10: Breakout+Retest vs Bounce)
  if (id.includes('setups-overview') || title.includes('сетап')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Схемы входов (5M / 2M)</span>
          <span className="text-[10px] text-emerald-400 font-mono">Слайд 10</span>
        </div>

        <div className="space-y-2.5">
          <div className="p-2.5 rounded-xl bg-slate-900 border border-cyan-500/30 space-y-1.5">
            <strong className="text-xs text-cyan-300 block">1. Пробой и ретест (По тренду)</strong>
            <svg width="260" height="72" viewBox="0 0 260 72" className="w-full">
              <line x1="5" y1="28" x2="255" y2="28" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="3 2" />
              <text x="8" y="23" fill="#60a5fa" fontSize="8" fontWeight="bold">1H Уровень</text>
              <line x1="75" y1="16" x2="75" y2="54" stroke="#f43f5e" strokeWidth="1.5" />
              <rect x="69" y="20" width="12" height="30" fill="#f43f5e" rx="1" />
              <line x1="115" y1="28" x2="115" y2="52" stroke="#10b981" strokeWidth="1.5" />
              <rect x="109" y="34" width="12" height="14" fill="#10b981" rx="1" />
              <text x="115" y="14" fill="#fbbf24" fontSize="8" textAnchor="middle" fontWeight="bold">Ретест → Вход</text>
              <line x1="155" y1="33" x2="155" y2="66" stroke="#f43f5e" strokeWidth="1.5" />
              <rect x="149" y="36" width="12" height="26" fill="#f43f5e" rx="1" />
            </svg>
          </div>

          <div className="p-2.5 rounded-xl bg-slate-900 border border-rose-500/30 space-y-1.5">
            <strong className="text-xs text-rose-300 block">2. Отскок от уровня (2–3 хвоста)</strong>
            <svg width="260" height="72" viewBox="0 0 260 72" className="w-full">
              <line x1="5" y1="28" x2="255" y2="28" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="3 2" />
              <text x="8" y="23" fill="#f87171" fontSize="8" fontWeight="bold">1H Сопротивление</text>
              <line x1="80" y1="12" x2="80" y2="52" stroke="#f43f5e" strokeWidth="1.5" />
              <rect x="74" y="31" width="12" height="18" fill="#f43f5e" rx="1" />
              <line x1="110" y1="10" x2="110" y2="50" stroke="#f43f5e" strokeWidth="1.5" />
              <rect x="104" y="31" width="12" height="16" fill="#f43f5e" rx="1" />
              <line x1="140" y1="12" x2="140" y2="52" stroke="#f43f5e" strokeWidth="1.5" />
              <rect x="134" y="32" width="12" height="18" fill="#f43f5e" rx="1" />
              <text x="110" y="9" fill="#fbbf24" fontSize="8" textAnchor="middle" fontWeight="bold">3 хвоста (тела ниже!)</text>
              <line x1="175" y1="32" x2="175" y2="68" stroke="#ef4444" strokeWidth="1.8" />
              <rect x="169" y="34" width="12" height="28" fill="#ef4444" rx="1" />
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // 4. IV Rank & Volatility (Slide 4 & 5)
  if (id.includes('ivr') || id.includes('iv-theory') || title.includes('волатильность') || title.includes('iv rank')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Шкала IV Rank (0–100)</span>
          <span className="text-[10px] text-cyan-300 font-mono">Слайд 4</span>
        </div>

        <div className="space-y-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40">
            <div className="flex justify-between font-bold text-emerald-300">
              <span>IVR &lt; 30 (Дёшево)</span>
              <span>Покупка</span>
            </div>
            <p className="text-[10px] text-slate-300 mt-1">Опционы недооценены. Покупайте Call/Put — рост волатильности ускорит прибыль.</p>
          </div>

          <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-500/30">
            <div className="flex justify-between font-bold text-amber-300">
              <span>IVR 30–50 (Норма)</span>
              <span>Сетапы от 1H</span>
            </div>
            <p className="text-[10px] text-slate-300 mt-1">Сбалансированный рынок. Работайте по пробою и ретесту ключевых уровней.</p>
          </div>

          <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/40">
            <div className="flex justify-between font-bold text-rose-300">
              <span>IVR &gt; 50 (Дорого)</span>
              <span>Продажа / Осторожность</span>
            </div>
            <p className="text-[10px] text-slate-300 mt-1">Опасность IV Crush после новостей! Премии раздуты — время для продажи опционов.</p>
          </div>
        </div>
      </div>
    );
  }

  // 5. Macro Events Calendar (Slide 5)
  if (id.includes('events') || title.includes('события')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Тайминг драйверов (ET)</span>
          <span className="text-[10px] text-amber-300 font-mono">Слайд 5</span>
        </div>

        <div className="space-y-1.5 text-[11px] font-mono">
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
            <span className="text-rose-400 font-bold">FOMC (Ставка ФРС)</span>
            <span className="text-slate-300">14:00 ET</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
            <span className="text-cyan-400 font-bold">CPI / PCE (Инфляция)</span>
            <span className="text-slate-300">08:30 ET</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
            <span className="text-emerald-400 font-bold">NFP (Рынок труда)</span>
            <span className="text-slate-300">1-я пт, 08:30</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
            <span className="text-purple-400 font-bold">Earnings (Отчёты)</span>
            <span className="text-slate-300">Гэпы & IV Crush</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
            <span className="text-amber-300 font-bold">Речи главы ФРС</span>
            <span className="text-slate-300">Внепланово</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex justify-between">
            <span className="text-slate-200 font-bold">Opex / Quad Witching</span>
            <span className="text-slate-300">3-я пт, 15:00+</span>
          </div>
        </div>
      </div>
    );
  }

  // 6. Option Chain Overview (Slide 8)
  if (id.includes('option-chain') || title.includes('option chain')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Структура Option Chain</span>
          <span className="text-[10px] text-emerald-400 font-mono">Слайд 8</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
          <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30">
            <strong className="text-emerald-400 block mb-1">ЛЕВО</strong>
            <span className="text-slate-300 font-bold block">CALLS</span>
            <span className="text-slate-400">Рост цены</span>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-500/20 border border-amber-500/40">
            <strong className="text-amber-300 block mb-1">ЦЕНТР</strong>
            <span className="text-white font-bold block">STRIKE</span>
            <span className="text-amber-200">Зона ATM</span>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/30">
            <strong className="text-rose-400 block mb-1">ПРАВО</strong>
            <span className="text-slate-300 font-bold block">PUTS</span>
            <span className="text-slate-400">Падение</span>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 leading-snug">
          Проверяйте спред между <strong>Bid</strong> и <strong>Ask</strong> (в ликвидных SPY/QQQ/NVDA он всего $0.01–$0.05) и выбирайте дельту <strong>0.30–0.50</strong>.
        </p>
      </div>
    );
  }

  // 7. Theta Decay Curve (Slide 7)
  if (id.includes('theta') || title.includes('теты')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Кривая распада Теты</span>
          <span className="text-[10px] text-rose-400 font-mono">Слайд 7</span>
        </div>

        <div className="p-2 bg-slate-900/70 rounded-xl border border-slate-800">
          <svg width="280" height="130" viewBox="0 0 280 130" className="w-full">
            {/* Axes */}
            <line x1="30" y1="15" x2="30" y2="105" stroke="#475569" strokeWidth="1.5" />
            <line x1="30" y1="105" x2="260" y2="105" stroke="#475569" strokeWidth="1.5" />
            {/* Non-linear Decay Curve */}
            <path
              d="M 40 24 Q 140 28, 190 48 T 250 105"
              fill="none"
              stroke="#f43f5e"
              strokeWidth="2.5"
            />
            {/* Highlight 30->0 DTE */}
            <circle cx="195" cy="52" r="3.5" fill="#fbbf24" />
            <circle cx="250" cy="105" r="4" fill="#ef4444" />
            <text x="42" y="118" fill="#94a3b8" fontSize="8" fontFamily="monospace">120d</text>
            <text x="105" y="118" fill="#94a3b8" fontSize="8" fontFamily="monospace">60d</text>
            <text x="188" y="118" fill="#fbbf24" fontSize="8" fontFamily="monospace">30d</text>
            <text x="235" y="118" fill="#ef4444" fontSize="8" fontFamily="monospace" fontWeight="bold">0 DTE</text>
            <text x="198" y="45" fill="#fbbf24" fontSize="8" fontWeight="bold">Обрыв &lt;30d</text>
            <text x="188" y="88" fill="#f87171" fontSize="8" fontWeight="bold">Обвал 0 DTE!</text>
          </svg>
        </div>

        <p className="text-[10px] text-rose-200 leading-snug bg-rose-950/30 p-2 rounded-lg border border-rose-500/20">
          ⚠ В день экспирации (0 DTE) премия сгорает с каждым часом. Нельзя ждать «отыгрыша» во флэте!
        </p>
      </div>
    );
  }

  // 8. Greeks Navigator (Slide 6)
  if (id.includes('greeks') || title.includes('греки')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Навигатор греков</span>
          <span className="text-[10px] text-emerald-400 font-mono">Слайд 6</span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="p-2 rounded-lg bg-emerald-950/30 border border-emerald-500/30">
            <strong className="text-emerald-400 block">Δ Дельта (0.30–0.50)</strong>
            <span className="text-slate-300 text-[10px]">Сколько прибавит опцион при шаге акции +$1</span>
          </div>
          <div className="p-2 rounded-lg bg-amber-950/20 border border-amber-500/30">
            <strong className="text-amber-300 block">Γ Гамма (МАКС в 0 DTE)</strong>
            <span className="text-slate-300 text-[10px]">Ускоритель прибыли до +350% на импульсе</span>
          </div>
          <div className="p-2 rounded-lg bg-rose-950/30 border border-rose-500/30">
            <strong className="text-rose-400 block">Θ Тета (Враг №1)</strong>
            <span className="text-slate-300 text-[10px]">Ежечасный распад стоимости во флэте</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
            <strong className="text-cyan-300 block">V Вега (Мин. в 0 DTE)</strong>
            <span className="text-slate-400 text-[10px]">Влияние IV минимально — решает импульс цены</span>
          </div>
        </div>
      </div>
    );
  }

  // 9. ADD / VOLD Market Context (Slide 12)
  if (id.includes('context') || id.includes('add') || id.includes('vold') || title.includes('add') || title.includes('vold')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Фильтр ADD / VOLD</span>
          <span className="text-[10px] text-cyan-300 font-mono">Слайд 12</span>
        </div>
        <div className="space-y-2 text-[11px]">
          <div className="p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/40">
            <strong className="text-emerald-400 block">Сделка A+ (CALL вверх)</strong>
            <span className="text-slate-300 text-[10px]">Пробой вверх + ADD &gt; +1000 + VOLD &gt; 2.5x</span>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-950/30 border border-rose-500/40">
            <strong className="text-rose-400 block">Сделка A+ (PUT вниз)</strong>
            <span className="text-slate-300 text-[10px]">Пробой вниз + ADD &lt; -1000 + VOLD &lt; 0.4x</span>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-950/20 border border-amber-500/30">
            <strong className="text-amber-300 block">🚫 Запрет на вход</strong>
            <span className="text-slate-300 text-[10px]">Дивергенция: график вверх, а широкий рынок (ADD/VOLD) падает</span>
          </div>
        </div>
      </div>
    );
  }

  // 10. Exit Discipline / Hedging / Bonus Scenarios (Slides 13-15)
  if (id.includes('m7-')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <span className="text-xs font-bold text-white uppercase tracking-wider">Управление и Страховка</span>
          <span className="text-[10px] text-purple-300 font-mono">Слайды 13–15</span>
        </div>
        <div className="space-y-2 text-[11px]">
          <div className="p-2 rounded-lg bg-slate-900 border border-emerald-500/30 flex justify-between items-center">
            <span className="text-slate-300">Шаг 1: Фиксация 50% лота</span>
            <strong className="text-emerald-400 font-mono">+50% → СТОП в б/у</strong>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-cyan-500/30 flex justify-between items-center">
            <span className="text-slate-300">Шаг 2: Фиксация 25% лота</span>
            <strong className="text-cyan-400 font-mono">+100% Тейк</strong>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-purple-500/30 flex justify-between items-center">
            <span className="text-slate-300">Шаг 3: «Беглецы» (25%)</span>
            <strong className="text-purple-400 font-mono">Трейлинг до +350%</strong>
          </div>
        </div>
        <p className="text-[10px] text-slate-400 leading-snug">
          🛡 Вне дейтрейдинга: <strong>Protective Put</strong> страхует портфель в кризис, а <strong>Covered Call</strong> приносит доп. доход 1.5–3% в мес.
        </p>
      </div>
    );
  }

  // 11. Level Construction Rules (Open of 1H candle)
  if (title.includes('уровн') || id.includes('level') || content.includes('часовых свечах') || content.includes('уровень')) {
    return (
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">Правило уровней (1H)</span>
          </div>
          <span className="text-[10px] text-cyan-300 font-mono">Слайд 9</span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-center">
          {/* Red Candle */}
          <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30 space-y-2">
            <strong className="text-rose-300 text-xs block">Красная свеча</strong>
            <div className="h-16 flex items-center justify-center">
              <svg width="70" height="60" viewBox="0 0 70 60">
                <line x1="35" y1="5" x2="35" y2="55" stroke="#f43f5e" strokeWidth="1.5" />
                <rect x="23" y="15" width="24" height="30" fill="#f43f5e" rx="1.5" />
                <line x1="5" y1="15" x2="65" y2="15" stroke="#34d399" strokeWidth="2" strokeDasharray="3 2" />
                <circle cx="35" cy="15" r="3" fill="#ffffff" />
              </svg>
            </div>
            <span className="text-[10px] text-rose-200 block font-mono">
              Open (верх тела) = <strong className="text-emerald-300">Сопротивление</strong>
            </span>
          </div>

          {/* Green Candle */}
          <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30 space-y-2">
            <strong className="text-emerald-300 text-xs block">Зелёная свеча</strong>
            <div className="h-16 flex items-center justify-center">
              <svg width="70" height="60" viewBox="0 0 70 60">
                <line x1="35" y1="5" x2="35" y2="55" stroke="#10b981" strokeWidth="1.5" />
                <rect x="23" y="15" width="24" height="30" fill="#10b981" rx="1.5" />
                <line x1="5" y1="45" x2="65" y2="45" stroke="#34d399" strokeWidth="2" strokeDasharray="3 2" />
                <circle cx="35" cy="45" r="3" fill="#ffffff" />
              </svg>
            </div>
            <span className="text-[10px] text-emerald-200 block font-mono">
              Open (низ тела) = <strong className="text-emerald-300">Поддержка</strong>
            </span>
          </div>
        </div>

        <div className="p-2 rounded-lg bg-cyan-950/40 border border-cyan-500/30 text-[10px] text-cyan-200 leading-snug">
          ✨ <strong>Смена цвета:</strong> Уровень ставится ТОЛЬКО на свече, сменившей цвет (зелёная после красной или наоборот). На свечах того же цвета уровень не ставится!
        </div>
        <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-200 leading-snug">
          ⚠️ <strong>Правило пробоя:</strong> Пробитым считается только пробой <strong>телом</strong> свечи. Касание фитилём (хвостом) — это ретест!
        </div>
      </div>
    );
  }

  // 12. Default for Module 1 (Intro & Definition of 0-1 DTE Options)
  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3 shadow-2xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_8px_#c084fc]" />
          <span className="text-xs font-bold text-white uppercase tracking-wider">Анатомия 0–1 DTE</span>
        </div>
        <span className="text-[10px] text-purple-300 font-mono">Слайды 1–2</span>
      </div>

      <div className="space-y-2 text-xs">
        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-slate-400 text-[11px]">Рабочая дельта (Δ):</span>
          <strong className="text-emerald-400 font-mono">0.30 – 0.50</strong>
        </div>
        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-slate-400 text-[11px]">Рыночный леверидж:</span>
          <strong className="text-cyan-400 font-mono">до +350%</strong>
        </div>
        <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between">
          <span className="text-slate-400 text-[11px]">Ночной риск гэпа:</span>
          <strong className="text-emerald-400 font-mono">0% (закрыт в 16:00)</strong>
        </div>
      </div>

      <p className="text-[10px] text-slate-400 leading-snug">
        Дейтрейдер не держит позиции на ночь: быстрый вход по сетапу 1H уровня → фиксация прибыли при импульсе → полный кэш до конца дня.
      </p>
    </div>
  );
}

function TheoryRenderer({ block }: { block: TheoryBlock }) {
  const formattedHtml = React.useMemo(() => formatMarkdownToHtml(block.content), [block.content]);
  const isTopic2 = block.id.startsWith('t2-');

  if (!isTopic2) {
    return (
      <div className="space-y-4">
        {block.title && (
          <h2 className="text-xl font-bold text-slate-100">{block.title}</h2>
        )}
        <div
          className="text-slate-300 leading-relaxed space-y-3 prose-invert prose-sm max-w-none [&_p]:mb-3 [&_ul]:space-y-2 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:text-slate-300 [&_strong]:text-slate-100"
          dangerouslySetInnerHTML={{ __html: formattedHtml }}
        />
        {block.highlight && (
          <div className="mt-4 pl-4 border-l-2 border-emerald-500 py-2.5 bg-emerald-950/20 rounded-r-xl pr-3">
            <p className="text-emerald-300 font-medium text-xs leading-relaxed">{block.highlight}</p>
          </div>
        )}
        {block.footnote && (
          <p className="text-xs text-slate-500 mt-4 italic">{block.footnote}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {block.title && (
        <h2 className="text-xl font-bold text-slate-100">{block.title}</h2>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Formatted Text */}
        <div className="lg:col-span-7 space-y-3">
          <div
            className="text-slate-300 leading-relaxed space-y-3 prose-invert prose-sm max-w-none text-xs sm:text-sm"
            dangerouslySetInnerHTML={{ __html: formattedHtml }}
          />
          {block.highlight && (
            <div className="mt-4 pl-4 border-l-2 border-emerald-500 py-2.5 bg-emerald-950/20 rounded-r-xl pr-3">
              <p className="text-emerald-300 font-medium text-xs leading-relaxed">{block.highlight}</p>
            </div>
          )}
          {block.footnote && (
            <p className="text-xs text-slate-500 mt-4 italic">{block.footnote}</p>
          )}
        </div>

        {/* Right Column: Visual Illustration from Slides / Broker */}
        <div className="lg:col-span-5 sticky top-4">
          <TheoryVisualSidebar block={block} />
        </div>
      </div>
    </div>
  );
}

// Comparison block
function ComparisonRenderer({ block }: { block: ComparisonBlock }) {
  const accentClasses = {
    positive: 'border-emerald-500/30 bg-emerald-500/5',
    negative: 'border-rose-500/30 bg-rose-500/5',
    neutral: 'border-slate-700 bg-slate-800/50',
  };

  return (
    <div className="space-y-4">
      {block.title && (
        <h2 className="text-xl font-bold text-slate-100">{block.title}</h2>
      )}
      <div className="grid grid-cols-2 gap-4">
        {[block.left, block.right].map((side, i) => (
          <div
            key={i}
            className={cn(
              'rounded-xl border p-5',
              accentClasses[side.accent ?? 'neutral']
            )}
          >
            <h3 className="font-semibold text-slate-200 mb-3">{side.title}</h3>
            <ul className="space-y-2">
              {side.items.map((item, j) => (
                <li key={j} className="text-sm text-slate-400 flex items-start gap-2">
                  <span className={cn(
                    'mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0',
                    side.accent === 'positive' ? 'bg-emerald-400'
                      : side.accent === 'negative' ? 'bg-rose-400'
                        : 'bg-slate-500'
                  )} />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

// Quiz block
function QuizRenderer({ block }: { block: QuizBlock }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const { emitQuizAnswer, emitWidgetState } = useLiveSession();
  const mirror = useClientMirror();

  const liveQuizSel =
    mirror?.latestWidgets?.['quiz-selection']?.payload?.blockId === block.id
      ? (mirror.latestWidgets['quiz-selection'].payload as { optionIds?: string[] })
      : null;
  const finalMirroredQuiz =
    mirror?.latestQuiz?.blockId === block.id ? mirror.latestQuiz : null;

  const mirroredSelectedIds = new Set<string>(
    finalMirroredQuiz?.optionId
      ? finalMirroredQuiz.optionId.split(',').filter(Boolean)
      : liveQuizSel?.optionIds ?? []
  );
  const displaySelected = mirroredSelectedIds.size > 0 ? mirroredSelectedIds : selected;
  const displaySubmitted = submitted || Boolean(finalMirroredQuiz);

  function toggleOption(id: string) {
    if (submitted) return;
    setSelected(prev => {
      const next = new Set(prev);
      if (block.multiSelect) {
        if (next.has(id)) next.delete(id);
        else next.add(id);
      } else {
        next.clear();
        next.add(id);
      }
      const nextIds = Array.from(next);
      emitWidgetState('quiz-selection', {
        blockId: block.id,
        optionIds: nextIds,
        selectedLabels: block.options.filter((o) => next.has(o.id)).map((o) => o.text),
      });
      return next;
    });
  }

  function handleSubmit() {
    if (selected.size === 0) return;
    setSubmitted(true);
    const chosenOptions = block.options.filter(o => selected.has(o.id));
    const allCorrect = block.options.every(o => o.correct === selected.has(o.id));
    emitQuizAnswer(
      block.id,
      block.question,
      chosenOptions.map(o => o.id).join(','),
      chosenOptions.map(o => o.text).join('; '),
      allCorrect
    );
  }

  const hasCorrectAnswer = displaySubmitted && block.options.every(
    (opt) => (opt.correct === displaySelected.has(opt.id))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-100">{block.question}</h2>
        {mirroredSelectedIds.size > 0 && (
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 font-semibold">
            {finalMirroredQuiz ? 'Ответ клиента зафиксирован' : 'Клиент выбирает вариант...'}
          </span>
        )}
      </div>
      {block.hint && !displaySubmitted && (
        <p className="text-xs text-slate-500 italic">💡 {block.hint}</p>
      )}
      <div className="space-y-2">
        {block.options.map((opt) => {
          const isSelected = displaySelected.has(opt.id);
          const isMirroredChoice = mirroredSelectedIds.has(opt.id);
          const showResult = displaySubmitted;
          const isCorrect = opt.correct;

          return (
            <button
              key={opt.id}
              onClick={() => toggleOption(opt.id)}
              className={cn(
                'w-full text-left rounded-lg border p-4 transition-all duration-200 text-sm',
                !showResult && isSelected && 'border-emerald-500/50 bg-emerald-500/10',
                !showResult && isMirroredChoice && 'ring-2 ring-purple-500/50',
                !showResult && !isSelected && 'border-slate-700 bg-slate-800/50 hover:border-slate-600',
                showResult && isSelected && isCorrect && 'border-emerald-500 bg-emerald-500/10',
                showResult && isSelected && !isCorrect && 'border-rose-500 bg-rose-500/10',
                showResult && !isSelected && isCorrect && 'border-emerald-500/30 bg-emerald-500/5',
                showResult && !isSelected && !isCorrect && 'border-slate-800 bg-slate-900/30 opacity-50',
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  'mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0',
                  isSelected ? 'border-emerald-500' : 'border-slate-600',
                  showResult && isSelected && isCorrect && 'border-emerald-500 bg-emerald-500',
                  showResult && isSelected && !isCorrect && 'border-rose-500 bg-rose-500',
                )}>
                  {showResult && isSelected && (
                    <span className="text-white text-xs font-bold">
                      {isCorrect ? '✓' : '✗'}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn(
                      'text-slate-300',
                      showResult && !isCorrect && isSelected && 'text-rose-300 line-through',
                      showResult && isCorrect && 'text-emerald-300 font-medium',
                    )}>
                      {opt.text}
                    </span>
                    {isMirroredChoice && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold">
                        Выбор клиента
                      </span>
                    )}
                  </div>
                  {showResult && opt.explanation && (
                    <p className={cn(
                      'mt-1.5 text-xs',
                      isCorrect ? 'text-emerald-400/80' : 'text-slate-500'
                    )}>
                      {opt.explanation}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {!displaySubmitted && (
        <Button onClick={handleSubmit} disabled={selected.size === 0} size="sm">
          Проверить
        </Button>
      )}
      {displaySubmitted && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4 mt-3"
        >
          <div
            className={cn(
              'rounded-xl p-3.5 text-xs font-semibold flex items-center gap-2 border',
              hasCorrectAnswer
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
            )}
          >
            {hasCorrectAnswer
              ? '✅ Верно! Отличный выбор по авторской системе.'
              : '⚠️ Не совсем верно. Изучите правильный эталон ниже:'}
          </div>

          {/* Visual Illustration of the Correct Answer */}
          <QuizVisualAnswerIllustration block={block} />
        </motion.div>
      )}
    </div>
  );
}

function QuizVisualAnswerIllustration({ block }: { block: QuizBlock }) {
  const q = block.question.toLowerCase();

  // === TOPIC 1 QUIZZES ===

  // T1 M1: Market Order ($190) vs Limit Order ($185)
  if (q.includes('ордера') || q.includes('185') || q.includes('190')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальный разбор: Market ($190) vs Limit Buy ($185)
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
            Экономия: $5/акцию
          </span>
        </div>

        <div className="flex items-center justify-center p-3 bg-slate-900/60 rounded-xl">
          <svg width="420" height="150" viewBox="0 0 420 150" className="w-full max-w-[440px]">
            {/* Market Price Line ($190) */}
            <line x1="30" y1="35" x2="360" y2="35" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="4 3" />
            <rect x="362" y="25" width="52" height="18" rx="3" fill="#78350f" stroke="#f59e0b" strokeWidth="0.8" />
            <text x="388" y="37" fill="#fef3c7" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">$190</text>
            <text x="32" y="26" fill="#fbbf24" fontSize="9.5" fontWeight="bold">⚡ MARKET ORDER: покупка сразу по рынку ($190)</text>

            {/* Limit Buy Line ($185) */}
            <line x1="30" y1="105" x2="360" y2="105" stroke="#10b981" strokeWidth="2.5" />
            <rect x="362" y="95" width="52" height="18" rx="3" fill="#064e3b" stroke="#10b981" strokeWidth="0.8" />
            <text x="388" y="107" fill="#d1fae5" fontSize="10" fontFamily="monospace" fontWeight="bold" textAnchor="middle">$185</text>
            <text x="32" y="124" fill="#34d399" fontSize="9.5" fontWeight="bold">🛡️ LIMIT ORDER ($185): ждёт откат цены и купит строго ≤ $185</text>

            {/* Price Curve dipping from $190 to $185 and bouncing */}
            <path
              d="M 45 38 L 95 45 L 145 36 L 200 72 L 245 105 L 305 62 L 345 40"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Market dot */}
            <circle cx="45" cy="38" r="4.5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.5" />
            {/* Limit fill dot */}
            <circle cx="245" cy="105" r="5.5" fill="#10b981" stroke="#ffffff" strokeWidth="2" />
            <text x="245" y="93" fill="#34d399" fontSize="9" fontWeight="bold" textAnchor="middle">Исполнение Limit @ $185 ✓</text>
          </svg>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          <strong>Market Order</strong> исполнится мгновенно по текущей цене стакана (~$190). <strong>Limit Order ($185)</strong> ставит вашу заявку в биржевой стакан ниже рынка: сделка пройдёт только тогда, когда цена опустится до $185 или ниже.
        </p>
      </div>
    );
  }

  // T1 M2: PEG Formula & Scale (P/E 20 / Growth 40% = 0.5)
  if (q.includes('peg') || q.includes('p/e = 20')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальный расчёт мультипликатора PEG
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
            PEG = 0.50 (&lt; 1.0)
          </span>
        </div>

        <div className="p-3 bg-slate-900/60 rounded-xl space-y-3">
          <div className="flex items-center justify-center gap-3 font-mono text-sm">
            <span className="text-slate-300">PEG =</span>
            <div className="inline-flex flex-col items-center">
              <span className="px-3 pb-1 border-b border-slate-600 text-cyan-300 font-bold">P/E (20)</span>
              <span className="px-3 pt-1 text-purple-300 font-bold">Рост прибыли (40%)</span>
            </div>
            <span className="text-slate-300">=</span>
            <span className="px-3 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-black">0.50</span>
          </div>

          <div className="space-y-1">
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-slate-800 relative">
              <div className="w-1/3 bg-emerald-500/80" />
              <div className="w-1/3 bg-amber-500/70" />
              <div className="w-1/3 bg-rose-500/70" />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span className="text-emerald-400 font-bold">▲ 0.50: Недооценена (&lt; 1.0)</span>
              <span>1.0–2.0: Норма</span>
              <span>&gt; 2.0: Дорого</span>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          По правилу Питера Линча <strong>PEG &lt; 1.0</strong> означает, что темп роста прибыли бизнеса (40%) вдвое опережает оценку рынка (P/E 20x).
        </p>
      </div>
    );
  }

  // T1 M3: Uptrend (Higher Highs & Higher Lows)
  if (q.includes('минимум выше') || q.includes('максимум выше')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальная структура: Восходящий тренд (Uptrend)
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
            HH + HL
          </span>
        </div>

        <div className="flex items-center justify-center p-3 bg-slate-900/60 rounded-xl">
          <svg width="360" height="130" viewBox="0 0 360 130" className="w-full max-w-[380px]">
            {/* Trendline support */}
            <line x1="35" y1="110" x2="320" y2="52" stroke="#10b981" strokeWidth="1.5" strokeDasharray="4 3" />
            {/* Price path */}
            <path d="M 35 110 L 95 62 L 135 88 L 205 38 L 245 64 L 320 18" fill="none" stroke="#34d399" strokeWidth="2.5" />
            {/* HL markers */}
            <circle cx="35" cy="110" r="4" fill="#10b981" />
            <text x="35" y="124" fill="#34d399" fontSize="9" fontWeight="bold" textAnchor="middle">HL1</text>
            <circle cx="135" cy="88" r="4" fill="#10b981" />
            <text x="135" y="102" fill="#34d399" fontSize="9" fontWeight="bold" textAnchor="middle">HL2 ↑</text>
            <circle cx="245" cy="64" r="4" fill="#10b981" />
            <text x="245" y="78" fill="#34d399" fontSize="9" fontWeight="bold" textAnchor="middle">HL3 ↑</text>
            {/* HH markers */}
            <circle cx="95" cy="62" r="4" fill="#38bdf8" />
            <text x="95" y="53" fill="#38bdf8" fontSize="9" fontWeight="bold" textAnchor="middle">HH1</text>
            <circle cx="205" cy="38" r="4" fill="#38bdf8" />
            <text x="205" y="29" fill="#38bdf8" fontSize="9" fontWeight="bold" textAnchor="middle">HH2 ↑</text>
            <circle cx="320" cy="18" r="4" fill="#38bdf8" />
            <text x="320" y="12" fill="#38bdf8" fontSize="9" fontWeight="bold" textAnchor="middle">HH3 ↑</text>
          </svg>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          Каждый новый откат останавливается выше предыдущего (<strong>HL2 &gt; HL1</strong>) — покупатели выкупают актив всё раньше. Главная ошибка — шортить против такого восходящего потока.
        </p>
      </div>
    );
  }

  // T1 M4: Bonds Duration Seesaw
  if (q.includes('дюрацией') || q.includes('облигац')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальная механика: Качели ставки и цены облигации
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono">
            ΔЦена ≈ −16%
          </span>
        </div>

        <div className="flex items-center justify-center p-3 bg-slate-900/60 rounded-xl">
          <svg width="360" height="120" viewBox="0 0 360 120" className="w-full max-w-[380px]">
            {/* Fulcrum */}
            <polygon points="180,70 165,100 195,100" fill="#475569" />
            {/* Tilted beam: left side UP (Rates +2%), right side DOWN (Price -16%) */}
            <line x1="60" y1="45" x2="300" y2="85" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            <rect x="35" y="16" width="110" height="26" rx="5" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1" />
            <text x="90" y="33" fill="#fecaca" fontSize="10" fontWeight="bold" textAnchor="middle">Ставка ФРС: +2% ▲</text>
            <rect x="215" y="88" width="120" height="26" rx="5" fill="#1e293b" stroke="#38bdf8" strokeWidth="1" />
            <text x="275" y="105" fill="#7dd3fc" fontSize="10" fontWeight="bold" textAnchor="middle">Цена фонда: −16% ▼</text>
          </svg>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          Формула риска длинных бумаг: <strong>ΔЦена ≈ −Дюрация (8 лет) × ΔСтавка (+2%) = −16%</strong>. Чем больше дюрация, тем сильнее просадка при росте ставок.
        </p>
      </div>
    );
  }

  // T1 M5: Protective Put Hedging ($150 stock + $145 Put @ $3 -> Max loss $8)
  if (q.includes('100 акций по $150') || q.includes('страйком $145')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальная защита: Protective Put (Страйк $145)
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
            Макс. риск: −$8/акцию
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
          <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <span className="text-[10px] text-slate-400 font-sans block">Убыток по акции ($150 → $100)</span>
            <strong className="text-rose-400 text-sm">-$50.00</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
            <span className="text-[10px] text-slate-400 font-sans block">Прибыль Put $145 (−$3 премия)</span>
            <strong className="text-emerald-400 text-sm">+$42.00</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-cyan-950/30 border border-cyan-500/30">
            <span className="text-[10px] text-slate-400 font-sans block">Итоговый фикс. убыток</span>
            <strong className="text-cyan-300 text-sm">-$8.00</strong>
          </div>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          Put $145 гарантирует продажу акций по $145 при любом обвале: потеря составлена только из разницы $5 ($150 − $145) и уплаченной премии $3.
        </p>
      </div>
    );
  }

  // T1 M6: Crisis & IPS Discipline (-28% S&P 500)
  if (q.includes('обвал') || q.includes('28%')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуал поведения в кризис: Паника vs Дисциплина (IPS)
          </span>
        </div>

        <div className="flex items-center justify-center p-3 bg-slate-900/60 rounded-xl">
          <svg width="360" height="120" viewBox="0 0 360 120" className="w-full max-w-[380px]">
            <path d="M 20 35 L 80 42 L 140 95 L 210 70 L 280 38 L 340 18" fill="none" stroke="#10b981" strokeWidth="2.5" />
            <line x1="140" y1="95" x2="340" y2="95" stroke="#ef4444" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx="140" cy="95" r="5" fill="#ef4444" />
            <text x="145" y="110" fill="#f87171" fontSize="9" fontWeight="bold">Продажа на панике (−28% навсегда)</text>
            <circle cx="280" cy="38" r="4.5" fill="#34d399" />
            <text x="235" y="25" fill="#34d399" fontSize="9" fontWeight="bold">Дисциплина (IPS + докупка) → Новый пик</text>
          </svg>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          <strong>Правило 24 часов и IPS:</strong> не продавать активы на эмоциональном дне; придерживаться целевой аллокации и ребалансировки.
        </p>
      </div>
    );
  }

  // T1 M7: KZ Taxes W-8BEN ($200 dividend)
  if (q.includes('w-8ben') || q.includes('дивиденды $200')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальная схема налогообложения (РК + W-8BEN)
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
            Ставка 15% вместо 30%
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <span className="text-[10px] text-slate-400 font-sans block">Начислено</span>
            <strong className="text-white text-sm">$200.00</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/30">
            <span className="text-[10px] text-slate-400 font-sans block">Удержано в США (15%)</span>
            <strong className="text-amber-400 text-sm">-$30.00</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/30">
            <span className="text-[10px] text-slate-400 font-sans block">На счёт (+0% в РК)</span>
            <strong className="text-emerald-400 text-sm">$170.00</strong>
          </div>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          Форма <strong>W-8BEN</strong> снижает налог у источника в США вдвое (с 30% до 15%). В Казахстане ставка ИПН (10%) полностью зачитывается за счёт уже удержанных в США 15%.
        </p>
      </div>
    );
  }

  // T1 M8: Fraud Red Flags (Telegram 5% / week USDT)
  if (q.includes('telegram') || q.includes('usdt') || q.includes('5% в неделю')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-rose-500/40 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">
            Визуальный детектор: 3 красных флага финансового мошенничества
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <strong className="text-rose-300 block">🚩 «Гарантия 5%/нед»</strong>
            <span className="text-[10px] text-slate-300">Сложный процент = +1160% в год. Настоящие лицензированные брокеры не гарантируют доход.</span>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <strong className="text-rose-300 block">🚩 Перевод на USDT</strong>
            <span className="text-[10px] text-slate-300">Необратимый криптоперевод на анонимный кошелёк вместо брокерского счёта.</span>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30">
            <strong className="text-rose-300 block">🚩 Спам в Telegram</strong>
            <span className="text-[10px] text-slate-300">Классическая воронка скама («свинобой»). Мгновенная блокировка контакта.</span>
          </div>
        </div>
      </div>
    );
  }

  // T1 M9: Portfolio Drift 60/40 -> 68/32 Rebalancing with New Money
  if (q.includes('60% до 68%') || q.includes('ребалансиров')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальная механика: Умная ребалансировка без налогов
          </span>
        </div>

        <div className="space-y-2 p-3 bg-slate-900/60 rounded-xl text-[11px] font-mono">
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span>До (Дрейф):</span>
              <span className="text-amber-300">Акции 68% / Защита 32%</span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden flex">
              <div className="w-[68%] bg-amber-500" />
              <div className="w-[32%] bg-blue-600" />
            </div>
          </div>
          <div className="text-center text-emerald-400 font-sans font-bold">
            ↓ Пополняем счётом и докупаем ТОЛЬКО защиту (бонды + золото) ↓
          </div>
          <div>
            <div className="flex justify-between text-slate-400 mb-1">
              <span>После:</span>
              <span className="text-emerald-300">Акции 60% / Защита 40% ✓</span>
            </div>
            <div className="h-3 w-full rounded-full overflow-hidden flex">
              <div className="w-[60%] bg-emerald-500" />
              <div className="w-[40%] bg-blue-500" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === TOPIC 2 QUIZZES ===

  // T2 M1 Quiz 1: TSLA $330 ATM Strike
  if (q.includes('atm') || q.includes('330')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальный эталон: Шкала страйков при цене TSLA $330
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
            <span className="block font-bold text-slate-300">Страйк $310</span>
            <span className="text-[10px] text-blue-400">Call ITM / Put OTM</span>
          </div>
          <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-400 ring-1 ring-amber-400/50">
            <span className="block font-black text-amber-300">★ Страйк $330 (ATM)</span>
            <span className="text-[10px] text-amber-200">Совпадает с ценой!</span>
          </div>
          <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
            <span className="block font-bold text-slate-300">Страйк $350</span>
            <span className="text-[10px] text-rose-400">Call OTM / Put ITM</span>
          </div>
        </div>
      </div>
    );
  }

  // T2 M1 Quiz 2: Cheap OTM Theta Burn
  if (q.includes('вне денег') || q.includes('0.15')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-rose-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">
            Визуал ловушки: Из чего состоит дешёвый OTM ($0.25)
          </span>
        </div>
        <div className="p-3 bg-slate-900/60 rounded-xl space-y-2">
          <div className="h-4 w-full rounded-full overflow-hidden flex">
            <div className="w-full bg-rose-500/80 flex items-center justify-center text-[10px] font-bold text-white">
              100% Временная стоимость (сгорает до $0.00 к 16:00 ET!)
            </div>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug">
            Внутренняя стоимость = <strong>$0.00</strong>. Если акция не совершит аномальный рывок к страйку за несколько часов, Тета уничтожит контракт полностью.
          </p>
        </div>
      </div>
    );
  }

  // T2 M2: IV Rank 18
  if (q.includes('iv rank') || q.includes('ivr')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальный эталон: Шкала IV Rank (NVDA IVR = 18)
          </span>
        </div>
        <div className="p-3 bg-slate-900/60 rounded-xl space-y-2">
          <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-800">
            <div className="w-[30%] bg-emerald-500/80 flex items-center justify-center text-[9px] font-black text-slate-950">★ IVR 18</div>
            <div className="w-[20%] bg-amber-500/60" />
            <div className="w-[50%] bg-rose-500/60" />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-400">
            <span className="text-emerald-400 font-bold">0–30: Премии дёшевы → ПОКУПАЕМ</span>
            <span>30–50: Норма</span>
            <span className="text-rose-400">50–100: Дорого → Продаём</span>
          </div>
        </div>
      </div>
    );
  }

  // T2 M3: Delta 0.30 - 0.50 scale illustration
  if (q.includes('дельт') || q.includes('страйк') || q.includes('дельта')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальный эталон: Золотая дельта дейтрейдера 0–1 DTE
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono">
            Дельта 0.30–0.50
          </span>
        </div>

        <div className="p-3 bg-slate-900/60 rounded-xl space-y-2">
          <div className="h-4 w-full bg-slate-800 rounded-full overflow-hidden flex relative">
            <div className="h-full w-1/4 bg-slate-700" title="Глубокий OTM (дельта 0.05-0.20)" />
            <div className="h-full w-1/3 bg-emerald-500 shadow-[0_0_12px_#34d399] relative z-10" title="Рабочая зона 0.30-0.50" />
            <div className="h-full w-5/12 bg-blue-700" title="ITM (дельта 0.60-0.95)" />
          </div>

          <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-1">
            <span>OTM 0.05 (Сгорает в 0)</span>
            <span className="text-emerald-400 font-bold">★ СТРАЙК ДЕЙТРЕЙДЕРА (0.30–0.50)</span>
            <span>ITM 0.90 (Дорогой $1000+)</span>
          </div>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          При дельте <strong>0.30–0.50</strong> опцион стоит комфортно и обладает пиковой Гаммой. При движении базового актива всего на $1.50–$2.00 этот опцион взлетает на <strong className="text-emerald-400">+100%...+250%</strong>.
        </p>
      </div>
    );
  }

  // T2 M4 Quiz 1: Red candle open level illustration
  if (q.includes('красной') || q.includes('open') || (q.includes('свеч') && q.includes('уровен'))) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальный эталон: Построение уровня по 1H свече
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono">
            Красная свеча = Open вверху
          </span>
        </div>

        <div className="flex items-center justify-center p-4 bg-slate-900/60 rounded-xl">
          <svg width="360" height="150" viewBox="0 0 360 150" className="overflow-visible">
            <line x1="20" y1="50" x2="340" y2="50" stroke="#10b981" strokeWidth="2" strokeDasharray="4 2" />
            <line x1="110" y1="20" x2="110" y2="50" stroke="#f43f5e" strokeWidth="2" />
            <rect x="90" y="50" width="40" height="60" fill="#f43f5e" rx="2" />
            <line x1="110" y1="110" x2="110" y2="135" stroke="#f43f5e" strokeWidth="2" />
            <line x1="40" y1="50" x2="290" y2="50" stroke="#34d399" strokeWidth="3" />
            <circle cx="110" cy="50" r="5" fill="#ffffff" stroke="#10b981" strokeWidth="2" />
            <text x="140" y="44" fill="#34d399" fontSize="10.5" fontWeight="bold">
              Open (верх тела) = СОПРОТИВЛЕНИЕ
            </text>
            <text x="140" y="85" fill="#94a3b8" fontSize="10">
              Тело красной свечи (продавцы давят вниз)
            </text>
            <text x="130" y="25" fill="#64748b" fontSize="9">
              High (шпилька тени — уровень НЕ чертится)
            </text>
          </svg>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          На красной часовой свече цена открылась вверху тела и пошла вниз. Именно <strong>Open (верх тела)</strong> является границей сопротивления.
        </p>
      </div>
    );
  }

  // T2 M4 Quiz 2: Delete Broken Level
  if (q.includes('ранее начерченным уровнем') || q.includes('пробила его в следующей')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-amber-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
            Визуальный эталон: Очистка пробитого уровня телом
          </span>
        </div>
        <div className="flex items-center justify-center p-3 bg-slate-900/60 rounded-xl">
          <svg width="340" height="110" viewBox="0 0 340 110">
            <line x1="20" y1="55" x2="320" y2="55" stroke="#f59e0b" strokeWidth="2" strokeDasharray="5 4" />
            <text x="25" y="48" fill="#fbbf24" fontSize="9.5" fontWeight="bold">Старый уровень 1H</text>
            <rect x="85" y="55" width="18" height="32" fill="#f43f5e" rx="1.5" />
            <rect x="135" y="42" width="18" height="25" fill="#10b981" rx="1.5" />
            {/* Breakout candle body crossing above old level */}
            <line x1="195" y1="15" x2="195" y2="75" stroke="#10b981" strokeWidth="2" />
            <rect x="184" y="22" width="22" height="44" fill="#10b981" rx="1.5" />
            <text x="220" y="34" fill="#f87171" fontSize="10" fontWeight="bold">✗ ПРОБОЙ ТЕЛОМ → СТИРАЕМ!</text>
          </svg>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          Как только тело последующей часовой свечи закрывается за уровнем — уровень утрачивает актуальность и удаляется с графика.
        </p>
      </div>
    );
  }

  // T2 M5: 3 Tails Bounce Setup
  if (q.includes('хвост') || q.includes('шпильк') || q.includes('отскок')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
            Визуальный эталон: Сетап «Отскок от уровня» (3 хвоста)
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-mono">
            Вход в PUT в разворот
          </span>
        </div>

        <div className="flex items-center justify-center p-3 bg-slate-900/60 rounded-xl">
          <svg width="340" height="130" viewBox="0 0 340 130">
            <line x1="15" y1="45" x2="325" y2="45" stroke="#ef4444" strokeWidth="2" strokeDasharray="4 2" />
            <text x="20" y="40" fill="#f87171" fontSize="10" fontWeight="bold">УРОВЕНЬ СОПРОТИВЛЕНИЯ (1H)</text>
            <line x1="90" y1="20" x2="90" y2="85" stroke="#f43f5e" strokeWidth="1.5" />
            <rect x="81" y="47" width="18" height="28" fill="#f43f5e" rx="1.5" />
            <text x="90" y="15" fill="#fbbf24" fontSize="8" textAnchor="middle" fontWeight="bold">Хвост 1</text>
            <line x1="125" y1="18" x2="125" y2="80" stroke="#f43f5e" strokeWidth="1.5" />
            <rect x="116" y="46" width="18" height="26" fill="#f43f5e" rx="1.5" />
            <text x="125" y="14" fill="#fbbf24" fontSize="8" textAnchor="middle" fontWeight="bold">Хвост 2</text>
            <line x1="160" y1="19" x2="160" y2="85" stroke="#f43f5e" strokeWidth="1.5" />
            <rect x="151" y="47" width="18" height="28" fill="#f43f5e" rx="1.5" />
            <text x="160" y="15" fill="#fbbf24" fontSize="8" textAnchor="middle" fontWeight="bold">Хвост 3</text>
            <line x1="200" y1="48" x2="200" y2="115" stroke="#ef4444" strokeWidth="2" />
            <rect x="190" y="50" width="20" height="55" fill="#ef4444" rx="1.5" />
            <text x="200" y="125" fill="#34d399" fontSize="9" textAnchor="middle" fontWeight="bold">Импульс вниз: Вход PUT</text>
            <text x="235" y="25" fill="#f87171" fontSize="9" fontWeight="bold">🛡️ Стоп за хвосты</text>
            <text x="235" y="37" fill="#64748b" fontSize="8">(Тела ниже уровня)</text>
          </svg>
        </div>

        <p className="text-[11px] text-slate-300 leading-snug">
          <strong>Правило отскока:</strong> Если цена оставляет 2–3 шпильки (хвоста) в часовой уровень, но ни одно тело свечи не закрывается за ним — покупатели выдохлись. Открываем <strong className="text-rose-400">покупку PUT</strong> со стопом за шпильки!
        </p>
      </div>
    );
  }

  // T2 M6: ADD / VOLD Divergence
  if (q.includes('add') || q.includes('vold')) {
    return (
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-rose-500/30 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">
            Визуал дивергенции: Ловушка быков (Bull Trap)
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
          <div className="p-2.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30">
            <span className="text-[10px] text-slate-400 font-sans block">График QQQ 5M</span>
            <strong className="text-emerald-400">Пробой вверх ↗</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/40">
            <span className="text-[10px] text-slate-400 font-sans block">ADD / VOLD</span>
            <strong className="text-rose-400">-1200 / 0.5x ↘</strong>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-950/30 border border-amber-500/40">
            <span className="text-[10px] text-slate-400 font-sans block">Вердикт фильтра</span>
            <strong className="text-amber-300">🚫 ПРОПУСК</strong>
          </div>
        </div>
        <p className="text-[11px] text-slate-300 leading-snug">
          Когда широкий рынок массово продают (ADD = -1200, VOLD = 0.5x), покупки Call против рынка в 85% случаев оборачиваются ложным пробоем.
        </p>
      </div>
    );
  }

  // T2 M7: +50% Ladder Exit ($1.20 -> $1.80)
  return (
    <div className="p-4 rounded-2xl bg-slate-950/80 border border-emerald-500/30 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-emerald-400 uppercase tracking-wider">
          Визуальная лестница фиксации прибыли 0 DTE
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
        <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
          <span className="text-[10px] text-slate-400 font-sans block">Вход</span>
          <strong className="text-white">$1.20</strong>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40">
          <span className="text-[10px] text-emerald-300 font-sans block">+50% (Цель 1)</span>
          <strong className="text-emerald-400">$1.80: Фикс 50% + б/у</strong>
        </div>
        <div className="p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/40">
          <span className="text-[10px] text-purple-300 font-sans block">Остаток 50%</span>
          <strong className="text-purple-300">Трейлинг 2M/5M</strong>
        </div>
      </div>
    </div>
  );
}

// Callout block
function CalloutRenderer({ block }: { block: CalloutBlock }) {
  const styles = {
    info: { border: 'border-blue-500/30', bg: 'bg-blue-500/5', icon: 'ℹ️', title: 'К сведению' },
    tip: { border: 'border-emerald-500/30', bg: 'bg-emerald-500/5', icon: '💡', title: 'Совет' },
    warning: { border: 'border-amber-500/30', bg: 'bg-amber-500/5', icon: '⚠️', title: 'Важно' },
    fact: { border: 'border-purple-500/30', bg: 'bg-purple-500/5', icon: '📊', title: 'Факт' },
    disclaimer: { border: 'border-slate-600', bg: 'bg-slate-800/30', icon: '📋', title: 'Дисклеймер' },
  };
  const s = styles[block.variant];

  return (
    <div className={cn('rounded-xl border p-5', s.border, s.bg)}>
      <div className="flex items-center gap-2 mb-2">
        <span>{s.icon}</span>
        <span className="text-sm font-semibold text-slate-200">{block.title || s.title}</span>
      </div>
      <p className="text-sm text-slate-400 leading-relaxed">{block.content}</p>
    </div>
  );
}

// Summary block
function SummaryRenderer({ block }: { block: SummaryBlock }) {
  return (
    <div className="space-y-4">
      {block.title && (
        <h2 className="text-xl font-bold text-slate-100">{block.title}</h2>
      )}
      <p className="text-slate-300 leading-relaxed">{block.content}</p>
      {block.keyPoints.length > 0 && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
          <h3 className="text-sm font-semibold text-emerald-400 mb-3">Ключевые выводы:</h3>
          <ul className="space-y-2">
            {block.keyPoints.map((point, i) => (
              <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                <span className="text-emerald-400 mt-0.5">✓</span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Reflection block
function ReflectionRenderer({ block }: { block: ReflectionBlock }) {
  const [text, setText] = useState('');
  const { emitReflection } = useLiveSession();
  const mirror = useClientMirror();
  const mirroredReflection =
    mirror?.latestReflection?.blockId === block.id ? mirror.latestReflection.text : undefined;
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setText(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      emitReflection(block.id, val);
    }, 600);
  };

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-slate-100">{block.question}</h2>
      <textarea
        value={mirroredReflection !== undefined ? mirroredReflection : text}
        onChange={handleChange}
        placeholder={block.placeholder || 'Запишите свои мысли...'}
        rows={4}
        className="w-full bg-slate-800/50 border border-slate-700 rounded-lg p-3 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/50 resize-none"
      />
      {mirroredReflection !== undefined && (
        <p className="text-xs text-purple-300 font-medium">
          ● Синхронизировано с экраном клиента в реальном времени
        </p>
      )}
      <p className="text-xs text-slate-600">Ваш ответ сохраняется автоматически</p>
    </div>
  );
}

// Table block
function TableRenderer({ block }: { block: TableBlock }) {
  return (
    <div className="space-y-3">
      {block.title && (
        <h2 className="text-lg font-bold text-slate-100">{block.title}</h2>
      )}
      <div className="overflow-x-auto rounded-lg border border-slate-800">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-900/50">
              {block.headers.map((h, i) => (
                <th key={i} className="text-left p-3 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {block.rows.map((row, i) => (
              <tr
                key={i}
                className={cn(
                  'border-b border-slate-800/50 last:border-0',
                  block.highlight_rows?.includes(i) && 'bg-emerald-500/5'
                )}
              >
                {row.map((cell, j) => (
                  <td key={j} className="p-3 text-slate-300 font-mono tabular-nums">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {block.caption && (
        <p className="text-xs text-slate-600 italic">{block.caption}</p>
      )}
    </div>
  );
}

// Interactive block — loads widget from registry
function InteractiveRenderer({ block }: { block: InteractiveBlock }) {
  const widgetKey = block.widgetKey;
  const widget = hasWidget(widgetKey) ? getWidget(widgetKey) : null;
  const mirror = useClientMirror();
  const mirroredPayload = mirror?.latestWidgets?.[widgetKey]?.payload;

  if (!widget) {
    return <PlaceholderRenderer block={block} />;
  }

  const WidgetComponent = widget.component;
  const summaryEntries = mirroredPayload
    ? Object.entries(mirroredPayload).filter(
        ([k, v]) =>
          k !== 'widgetKey' &&
          k !== 'widgetType' &&
          (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean')
      )
    : [];

  return (
    <div className="space-y-3">
      {block.title && (
        <h2 className="text-xl font-bold text-slate-100">{block.title}</h2>
      )}
      {block.instructions && (
        <p className="text-sm text-slate-400 leading-relaxed">{block.instructions}</p>
      )}
      {summaryEntries.length > 0 && (
        <div className="p-2.5 rounded-xl bg-purple-950/30 border border-purple-500/40 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-purple-300">Параметры клиента (Live):</span>
          {summaryEntries.map(([k, v]) => (
            <span
              key={k}
              className="px-2 py-0.5 rounded bg-slate-900 border border-purple-500/30 text-slate-200 font-mono"
            >
              {k}: <strong className="text-emerald-300">{String(v)}</strong>
            </span>
          ))}
        </div>
      )}
      <div className={cn(
        "rounded-xl border border-slate-700/50 bg-slate-900/30",
        widgetKey === 'tradingview-chart' ? 'p-1 sm:p-2 border-slate-800' : 'p-4 sm:p-6'
      )}>
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-12 gap-2 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-sm">Загрузка виджета...</span>
            </div>
          }
        >
          <WidgetComponent />
        </Suspense>
      </div>
    </div>
  );
}

// Placeholder for unimplemented block types
function PlaceholderRenderer({ block }: { block: ContentBlock }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/30 p-10 text-center">
      {block.title && (
        <p className="text-slate-400 font-medium mb-2">{block.title}</p>
      )}
      <p className="text-slate-500 text-sm">
        Блок «{block.type}» {block.type === 'interactive' && `(${(block as { widgetKey: string }).widgetKey})`}
      </p>
      <p className="text-xs text-slate-600 mt-2">
        Интерактивный контент будет добавлен в следующих фазах
      </p>
    </div>
  );
}
