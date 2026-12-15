'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { CollaborationMode, WorkspaceSharedState, WorkspaceView } from '@/types';
import { DEFAULT_WORKSPACE_STATE } from '@/lib/realtime/workspace-defaults';
import {
  FileText,
  PenTool,
  CandlestickChart,
  PieChart,
  Lock,
  Users,
  Compass,
  Plus,
  Trash2,
  Save,
  RotateCcw,
} from 'lucide-react';

interface SharedWorkspacePanelProps {
  sessionId: string;
  role: 'host' | 'client';
  mode: CollaborationMode;
  workspace: WorkspaceSharedState;
  onModeChange?: (mode: CollaborationMode) => void;
  onWorkspaceUpdate: (next: WorkspaceSharedState, changedKey: keyof WorkspaceSharedState) => void;
}

const MODE_META: Record<
  CollaborationMode,
  { label: string; desc: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  presenter: {
    label: 'Ведущий',
    desc: 'Консультант управляет экраном и рабочим полем',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    icon: Lock,
  },
  collaborative: {
    label: 'Совместно',
    desc: 'Оба участника редактируют заметки, доску и сценарии',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    icon: Users,
  },
  independent: {
    label: 'Самостоятельно',
    desc: 'Клиент работает в своём темпе, консультант наблюдает',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
    icon: Compass,
  },
};

const TABS: { id: WorkspaceView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'notes', label: 'Общие заметки', icon: FileText },
  { id: 'whiteboard', label: 'Доска', icon: PenTool },
  { id: 'charts', label: 'Уровни / Тикер', icon: CandlestickChart },
  { id: 'portfolio', label: 'Сценарий портфеля', icon: PieChart },
];

export function SharedWorkspacePanel({
  sessionId,
  role,
  mode,
  workspace,
  onModeChange,
  onWorkspaceUpdate,
}: SharedWorkspacePanelProps) {
  const safeWs: WorkspaceSharedState = {
    ...DEFAULT_WORKSPACE_STATE,
    ...workspace,
  };

  const [tab, setTab] = useState<WorkspaceView>(
    safeWs.activeView === 'materials' || safeWs.activeView === 'assignments'
      ? 'notes'
      : safeWs.activeView
  );
  const [notesDraft, setNotesDraft] = useState(safeWs.sharedNotes);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Whiteboard drawing state
  const [wbTool, setWbTool] = useState<'line' | 'arrow' | 'rect' | 'pen'>('line');
  const [strokeColor, setStrokeColor] = useState('#10b981');
  const [drawingStart, setDrawingStart] = useState<{ x: number; y: number } | null>(null);
  const [previewEnd, setPreviewEnd] = useState<{ x: number; y: number } | null>(null);
  const [penPoints, setPenPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [wbLabel, setWbLabel] = useState('');
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Session Snapshots & Restoration state
  const [snapshots, setSnapshots] = useState<Array<{ id: string; label: string; createdAt: string; createdBy: string }>>([]);
  const [snapLabel, setSnapLabel] = useState('');

  // Chart annotation inputs
  const [levelPrice, setLevelPrice] = useState('');
  const [levelLabel, setLevelLabel] = useState('Уровень 1H');

  // Portfolio new asset input
  const [newAssetSymbol, setNewAssetSymbol] = useState('');
  const [newAssetWeight, setNewAssetWeight] = useState('10');

  const isReadOnlyForClient = role === 'client' && mode === 'presenter';

  useEffect(() => {
    setNotesDraft(safeWs.sharedNotes);
  }, [safeWs.sharedNotes]);

  useEffect(() => {
    fetch(`/api/sessions/${sessionId}/snapshots`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.snapshots) setSnapshots(d.snapshots);
      })
      .catch(() => {});
  }, [sessionId]);

  async function saveSnapshot() {
    if (isReadOnlyForClient) return;
    const res = await fetch(`/api/sessions/${sessionId}/snapshots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ label: snapLabel.trim() || undefined }),
    });
    if (res.ok) {
      const data = await res.json();
      setSnapshots(data.snapshots ?? []);
      setSnapLabel('');
      setSaveFeedback('Снимок сохранён');
      setTimeout(() => setSaveFeedback(null), 1600);
    }
  }

  async function restoreSnapshot(snapshotId: string) {
    if (role !== 'host') return;
    const res = await fetch(`/api/sessions/${sessionId}/snapshots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'restore', snapshotId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.restored?.workspace) {
        onWorkspaceUpdate(data.restored.workspace, 'sharedNotes');
      }
      setSaveFeedback('Снимок восстановлен');
      setTimeout(() => setSaveFeedback(null), 1600);
    }
  }

  useEffect(() => {
    if (
      safeWs.activeView === 'notes' ||
      safeWs.activeView === 'whiteboard' ||
      safeWs.activeView === 'charts' ||
      safeWs.activeView === 'portfolio'
    ) {
      setTab(safeWs.activeView);
    }
  }, [safeWs.activeView]);

  async function patchWorkspace(
    patch: Partial<WorkspaceSharedState> & { mode?: CollaborationMode },
    changedKey: keyof WorkspaceSharedState | 'mode'
  ) {
    setSaving(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          patch.mode ? { mode: patch.mode } : { workspace: patch }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Не удалось синхронизировать');
        return;
      }

      if (patch.mode && onModeChange) {
        onModeChange(patch.mode);
      } else if (changedKey !== 'mode') {
        onWorkspaceUpdate({ ...safeWs, ...patch }, changedKey);
      }
      setSaveFeedback('Синхронизировано');
      setTimeout(() => setSaveFeedback(null), 1600);
    } catch {
      setErrorMsg('Ошибка сети при синхронизации');
    } finally {
      setSaving(false);
    }
  }

  function handleTabClick(nextTab: WorkspaceView) {
    setTab(nextTab);
    if (!isReadOnlyForClient) {
      patchWorkspace({ activeView: nextTab }, 'activeView');
    }
  }

  // Whiteboard SVG helpers — use getScreenCTM().inverse() for exact 1:1 cursor coordinates
  function getSvgCoords(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const mapped = pt.matrixTransform(ctm.inverse());
      return {
        x: Math.max(0, Math.min(600, Math.round(mapped.x))),
        y: Math.max(0, Math.min(260, Math.round(mapped.y))),
      };
    }
    const rect = svg.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 600);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 260);
    return { x, y };
  }

  function handleMouseDown(e: React.MouseEvent<SVGSVGElement>) {
    if (isReadOnlyForClient) return;
    const pt = getSvgCoords(e);
    setDrawingStart(pt);
    setPreviewEnd(pt);
    if (wbTool === 'pen') setPenPoints([pt]);
  }

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    if (!drawingStart || isReadOnlyForClient) return;
    const pt = getSvgCoords(e);
    setPreviewEnd(pt);
    if (wbTool === 'pen') setPenPoints((prev) => [...prev, pt]);
  }

  function handleMouseUp(e: React.MouseEvent<SVGSVGElement>) {
    if (!drawingStart || isReadOnlyForClient) return;
    const end = getSvgCoords(e);
    const dist = Math.hypot(end.x - drawingStart.x, end.y - drawingStart.y);
    if (dist >= 6 || (wbTool === 'pen' && penPoints.length >= 2)) {
      const nextStrokes = [
        ...safeWs.whiteboardStrokes,
        {
          id: `wb-${Date.now()}`,
          type: wbTool,
          x1: drawingStart.x,
          y1: drawingStart.y,
          x2: end.x,
          y2: end.y,
          color: strokeColor,
          ...(wbTool === 'pen' ? { points: penPoints } : {}),
          author: role,
        },
      ];
      patchWorkspace({ whiteboardStrokes: nextStrokes }, 'whiteboardStrokes');
    }
    setDrawingStart(null);
    setPreviewEnd(null);
    setPenPoints([]);
  }

  function undoWhiteboard() {
    if (isReadOnlyForClient || safeWs.whiteboardStrokes.length === 0) return;
    patchWorkspace({ whiteboardStrokes: safeWs.whiteboardStrokes.slice(0, -1) }, 'whiteboardStrokes');
  }

  function addWhiteboardNote() {
    if (isReadOnlyForClient || !wbLabel.trim()) return;
    const count = safeWs.whiteboardStrokes.filter((s) => s.type === 'text').length;
    const nextStrokes = [
      ...safeWs.whiteboardStrokes,
      {
        id: `wb-txt-${Date.now()}`,
        type: 'text' as const,
        x1: 28,
        y1: 36 + (count % 7) * 30,
        x2: 28,
        y2: 36 + (count % 7) * 30,
        color: strokeColor,
        text: wbLabel.trim(),
        author: role,
      },
    ];
    setWbLabel('');
    patchWorkspace({ whiteboardStrokes: nextStrokes }, 'whiteboardStrokes');
  }

  function clearWhiteboard() {
    if (isReadOnlyForClient) return;
    patchWorkspace({ whiteboardStrokes: [] }, 'whiteboardStrokes');
  }

  function addChartLevel() {
    if (isReadOnlyForClient) return;
    const price = parseFloat(levelPrice);
    if (!Number.isFinite(price) || price <= 0) return;
    const nextLevels = [
      ...safeWs.chartAnnotations,
      {
        id: `lvl-${Date.now()}`,
        price,
        label: levelLabel.trim() || `Уровень $${price}`,
        color: role === 'host' ? '#10b981' : '#a855f7',
        author: role,
      },
    ];
    setLevelPrice('');
    patchWorkspace({ chartAnnotations: nextLevels }, 'chartAnnotations');
  }

  function removeChartLevel(id: string) {
    if (isReadOnlyForClient) return;
    const nextLevels = safeWs.chartAnnotations.filter((l) => l.id !== id);
    patchWorkspace({ chartAnnotations: nextLevels }, 'chartAnnotations');
  }

  function updateAllocationWeight(idx: number, weight: number) {
    if (isReadOnlyForClient) return;
    const clamped = Math.max(0, Math.min(100, weight));
    const nextAllocs = safeWs.portfolioScenario.allocations.map((a, i) =>
      i === idx ? { ...a, weight: clamped } : a
    );
    patchWorkspace(
      { portfolioScenario: { ...safeWs.portfolioScenario, allocations: nextAllocs } },
      'portfolioScenario'
    );
  }

  function addAllocationAsset() {
    if (isReadOnlyForClient || !newAssetSymbol.trim()) return;
    const sym = newAssetSymbol.trim().toUpperCase();
    const w = Math.max(0, Math.min(100, Number(newAssetWeight) || 0));
    const nextAllocs = [
      ...safeWs.portfolioScenario.allocations,
      { symbol: sym, name: sym, weight: w },
    ];
    setNewAssetSymbol('');
    patchWorkspace(
      { portfolioScenario: { ...safeWs.portfolioScenario, allocations: nextAllocs } },
      'portfolioScenario'
    );
  }

  const ModeIcon = MODE_META[mode].icon;
  const totalWeight = safeWs.portfolioScenario.allocations.reduce((s, a) => s + a.weight, 0);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden shadow-lg">
      {/* Top Mode & Tabs Header */}
      <div className="px-4 py-3 border-b border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${MODE_META[mode].badgeClass}`}
          >
            <ModeIcon className="h-3.5 w-3.5" />
            Режим: {MODE_META[mode].label}
          </span>
          <span className="text-xs text-slate-400 hidden sm:inline">{MODE_META[mode].desc}</span>
        </div>

        {/* Host Mode Switcher */}
        {role === 'host' && (
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1">
            {(['presenter', 'collaborative', 'independent'] as CollaborationMode[]).map((m) => (
              <button
                key={m}
                onClick={() => patchWorkspace({ mode: m }, 'mode')}
                disabled={saving}
                className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                  mode === m
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                }`}
              >
                {MODE_META[m].label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Mode Warning / Feedback */}
      {(isReadOnlyForClient || errorMsg || saveFeedback) && (
        <div className="px-4 py-2 border-b border-slate-800/80 flex items-center justify-between text-xs bg-slate-950/30">
          {isReadOnlyForClient ? (
            <span className="text-amber-300 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              Режим «Ведущий»: вы видите изменения консультанта в реальном времени (редактирование открывается в режиме «Совместно»).
            </span>
          ) : (
            <span className="text-slate-400">Совместное рабочее пространство активно</span>
          )}
          {errorMsg && <span className="text-rose-400 font-medium">{errorMsg}</span>}
          {!errorMsg && saveFeedback && <span className="text-emerald-400 font-medium">{saveFeedback}</span>}
        </div>
      )}

      {/* Workspace Sub-tabs */}
      <div className="px-4 pt-2.5 border-b border-slate-800 flex items-center gap-1 overflow-x-auto">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => handleTabClick(id)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
              tab === id
                ? 'border-emerald-400 text-emerald-300 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      <div className="p-4">
        {tab === 'notes' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">
                Общий конспект сессии — синхронизируется между консультантом и клиентом (отдельно от приватных заметок консультанта).
              </p>
              {!isReadOnlyForClient && (
                <button
                  onClick={() => patchWorkspace({ sharedNotes: notesDraft }, 'sharedNotes')}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  Синхронизировать
                </button>
              )}
            </div>
            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              disabled={isReadOnlyForClient}
              rows={6}
              placeholder="Фиксируйте ключевые тезисы по портфелю, уровни входа, целевые мультипликаторы и домашние шаги..."
              className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
            />
          </div>
        )}

        {tab === 'whiteboard' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['line', 'arrow', 'rect', 'pen'] as const).map((tool) => (
                  <button
                    key={tool}
                    onClick={() => setWbTool(tool)}
                    disabled={isReadOnlyForClient}
                    className={`px-2 py-1 rounded text-xs font-medium border ${
                      wbTool === tool
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {tool === 'line' ? 'Линия' : tool === 'arrow' ? 'Стрелка' : tool === 'rect' ? 'Зона' : 'Карандаш'}
                  </button>
                ))}
                {['#10b981', '#f59e0b', '#f43f5e', '#38bdf8'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setStrokeColor(c)}
                    disabled={isReadOnlyForClient}
                    aria-label={`Цвет ${c}`}
                    className={`w-5 h-5 rounded-full border-2 transition-transform ml-1 ${
                      strokeColor === c ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              {!isReadOnlyForClient && (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={undoWhiteboard}
                    disabled={safeWs.whiteboardStrokes.length === 0}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-300"
                  >
                    Шаг назад
                  </button>
                  <button
                    onClick={clearWhiteboard}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-slate-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Очистить
                  </button>
                </div>
              )}
            </div>

            <svg
              ref={svgRef}
              viewBox="0 0 600 260"
              preserveAspectRatio="xMidYMid meet"
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={(e) => {
                if (drawingStart) handleMouseUp(e);
              }}
              className={`w-full aspect-[600/260] max-h-80 rounded-xl bg-slate-950 border border-slate-800 select-none ${
                isReadOnlyForClient ? 'cursor-not-allowed' : 'cursor-crosshair'
              }`}
            >
              <defs>
                {['#10b981', '#f59e0b', '#f43f5e', '#38bdf8'].map((col) => (
                  <marker
                    key={col}
                    id={`arrow-${col.slice(1)}`}
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L0,6 L7,3 z" fill={col} />
                  </marker>
                ))}
              </defs>
              {/* Subtle Grid */}
              {[65, 130, 195].map((y) => (
                <line key={y} x1={0} y1={y} x2={600} y2={y} stroke="#1e293b" strokeDasharray="4 4" />
              ))}
              {[150, 300, 450].map((x) => (
                <line key={x} x1={x} y1={0} x2={x} y2={260} stroke="#1e293b" strokeDasharray="4 4" />
              ))}

              {safeWs.whiteboardStrokes.map((s) => {
                if (s.type === 'text') {
                  return (
                    <text key={s.id} x={s.x1} y={s.y1} fill={s.color} fontSize="13" fontWeight="600">
                      • {s.text} ({s.author === 'host' ? 'К' : 'И'})
                    </text>
                  );
                }
                if (s.type === 'rect') {
                  return (
                    <rect
                      key={s.id}
                      x={Math.min(s.x1, s.x2)}
                      y={Math.min(s.y1, s.y2)}
                      width={Math.abs(s.x2 - s.x1)}
                      height={Math.abs(s.y2 - s.y1)}
                      stroke={s.color}
                      strokeWidth={2}
                      fill={`${s.color}22`}
                      rx={4}
                    />
                  );
                }
                if (s.type === 'pen' && s.points && s.points.length > 1) {
                  return (
                    <polyline
                      key={s.id}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={s.points.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                    />
                  );
                }
                return (
                  <line
                    key={s.id}
                    x1={s.x1}
                    y1={s.y1}
                    x2={s.x2}
                    y2={s.y2}
                    stroke={s.color}
                    strokeWidth={3}
                    strokeLinecap="round"
                    markerEnd={s.type === 'arrow' ? `url(#arrow-${s.color.slice(1)})` : undefined}
                  />
                );
              })}

              {drawingStart && previewEnd && wbTool !== 'pen' && (
                wbTool === 'rect' ? (
                  <rect
                    x={Math.min(drawingStart.x, previewEnd.x)}
                    y={Math.min(drawingStart.y, previewEnd.y)}
                    width={Math.abs(previewEnd.x - drawingStart.x)}
                    height={Math.abs(previewEnd.y - drawingStart.y)}
                    stroke={strokeColor}
                    strokeWidth={2}
                    strokeDasharray="4 4"
                    fill="none"
                  />
                ) : (
                  <line
                    x1={drawingStart.x}
                    y1={drawingStart.y}
                    x2={previewEnd.x}
                    y2={previewEnd.y}
                    stroke={strokeColor}
                    strokeWidth={2.5}
                    strokeDasharray="4 4"
                  />
                )
              )}
              {wbTool === 'pen' && penPoints.length > 1 && (
                <polyline
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={2.5}
                  points={penPoints.map((pt) => `${pt.x},${pt.y}`).join(' ')}
                />
              )}
            </svg>

            {!isReadOnlyForClient && (
              <div className="flex gap-2">
                <input
                  value={wbLabel}
                  onChange={(e) => setWbLabel(e.target.value)}
                  placeholder="Добавить текстовую пометку на доску (например: Зона ретеста QQQ)..."
                  className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={addWhiteboardNote}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-xs font-medium"
                >
                  + Подпись
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'charts' && (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Общий инструмент / тикер</label>
                <select
                  value={safeWs.chartSymbol}
                  disabled={isReadOnlyForClient}
                  onChange={(e) => patchWorkspace({ chartSymbol: e.target.value }, 'chartSymbol')}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
                >
                  <option value="NASDAQ:QQQ">NASDAQ:QQQ (Invesco QQQ)</option>
                  <option value="AMEX:SPY">AMEX:SPY (S&amp;P 500 ETF)</option>
                  <option value="NASDAQ:NVDA">NASDAQ:NVDA (NVIDIA)</option>
                  <option value="NASDAQ:AAPL">NASDAQ:AAPL (Apple)</option>
                  <option value="NASDAQ:MSFT">NASDAQ:MSFT (Microsoft)</option>
                  <option value="NASDAQ:TSLA">NASDAQ:TSLA (Tesla)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Таймфрейм сессии</label>
                <select
                  value={safeWs.chartTimeframe}
                  disabled={isReadOnlyForClient}
                  onChange={(e) => patchWorkspace({ chartTimeframe: e.target.value }, 'chartTimeframe')}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 disabled:opacity-60"
                >
                  <option value="5">5 минут (Внутридневной сетап)</option>
                  <option value="60">1 час (Построение уровней 1H)</option>
                  <option value="D">1 день (Дневной тренд)</option>
                </select>
              </div>
            </div>

            {!isReadOnlyForClient && (
              <div className="flex flex-wrap gap-2">
                <input
                  type="number"
                  step="0.01"
                  value={levelPrice}
                  onChange={(e) => setLevelPrice(e.target.value)}
                  placeholder="Цена уровня ($)"
                  className="w-36 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <input
                  value={levelLabel}
                  onChange={(e) => setLevelLabel(e.target.value)}
                  placeholder="Описание уровня"
                  className="flex-1 min-w-[160px] rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <button
                  onClick={addChartLevel}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Добавить уровень
                </button>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-400">
                Отмеченные уровни на {safeWs.chartSymbol} ({safeWs.chartTimeframe === 'D' ? '1D' : `${safeWs.chartTimeframe}m`}):
              </div>
              {safeWs.chartAnnotations.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">Совместных ценовых уровней пока нет</p>
              ) : (
                <div className="grid sm:grid-cols-2 gap-2">
                  {safeWs.chartAnnotations.map((lvl) => (
                    <div
                      key={lvl.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950 border border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-emerald-400 mr-2">${lvl.price.toFixed(2)}</span>
                        <span className="text-slate-200">{lvl.label}</span>
                        <span className="text-slate-500 ml-1.5">
                          ({lvl.author === 'host' ? 'консультант' : 'клиент'})
                        </span>
                      </div>
                      {!isReadOnlyForClient && (
                        <button
                          onClick={() => removeChartLevel(lvl.id)}
                          className="text-slate-500 hover:text-rose-400 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'portfolio' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-200">{safeWs.portfolioScenario.name}</div>
                <div className="text-xs text-slate-400">
                  Сумма долей:{' '}
                  <span className={totalWeight === 100 ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                    {totalWeight}%
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              {safeWs.portfolioScenario.allocations.map((item, idx) => (
                <div
                  key={`${item.symbol}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-slate-950 border border-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-xs font-bold text-emerald-400 mr-2">{item.symbol}</span>
                    <span className="text-xs text-slate-300">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      disabled={isReadOnlyForClient}
                      value={item.weight}
                      onChange={(e) => updateAllocationWeight(idx, Number(e.target.value))}
                      className="w-16 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-right font-mono text-slate-100 disabled:opacity-60"
                    />
                    <span className="text-xs text-slate-500">%</span>
                  </div>
                </div>
              ))}
            </div>

            {!isReadOnlyForClient && (
              <div className="flex gap-2 pt-1">
                <input
                  value={newAssetSymbol}
                  onChange={(e) => setNewAssetSymbol(e.target.value)}
                  placeholder="Тикер (напр. NVDA или KASE-22)"
                  className="flex-1 rounded-lg bg-slate-950 border border-slate-800 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={newAssetWeight}
                  onChange={(e) => setNewAssetWeight(e.target.value)}
                  className="w-20 rounded-lg bg-slate-950 border border-slate-800 px-2 py-1.5 text-xs text-slate-100"
                />
                <button
                  onClick={addAllocationAsset}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-xs font-medium"
                >
                  + Актив
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Snapshots & Session Restoration Bar */}
      <div className="px-4 py-3 border-t border-slate-800 bg-slate-950/50 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-slate-400 font-semibold">Снимки состояния сессии ({snapshots.length}):</span>
          {!isReadOnlyForClient && (
            <div className="flex gap-1.5">
              <input
                value={snapLabel}
                onChange={(e) => setSnapLabel(e.target.value)}
                placeholder="Название снимка (необяз.)"
                className="rounded bg-slate-900 border border-slate-800 px-2.5 py-1 text-xs text-white"
              />
              <button
                onClick={saveSnapshot}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 font-medium"
              >
                Сохранить снимок
              </button>
            </div>
          )}
        </div>
        {snapshots.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800"
              >
                <span className="text-slate-200">{snap.label}</span>
                {role === 'host' && (
                  <button
                    onClick={() => restoreSnapshot(snap.id)}
                    className="text-emerald-400 hover:underline font-medium"
                  >
                    Восстановить
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
