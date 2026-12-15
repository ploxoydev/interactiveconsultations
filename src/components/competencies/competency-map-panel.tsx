'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type {
  ClientCompetencyRecord,
  CompetencyDefinition,
  CompetencyKey,
  CompetencyLevel,
} from '@/lib/competencies/store';
import { Award, History, Save, Loader2 } from 'lucide-react';

interface CompetencyMapPanelProps {
  clientId?: string;
  canEdit: boolean;
}

const LEVEL_META: Record<CompetencyLevel, { label: string; className: string }> = {
  not_assessed: { label: 'Не оценено', className: 'bg-slate-800 text-slate-400 border-slate-700' },
  developing: { label: 'Формируется', className: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  proficient: { label: 'Уверенно', className: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  advanced: { label: 'Продвинутый', className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
};

export function CompetencyMapPanel({ clientId, canEdit }: CompetencyMapPanelProps) {
  const [catalog, setCatalog] = useState<CompetencyDefinition[]>([]);
  const [records, setRecords] = useState<ClientCompetencyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingKey, setEditingKey] = useState<CompetencyKey | null>(null);
  const [draftLevel, setDraftLevel] = useState<CompetencyLevel>('developing');
  const [draftNote, setDraftNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = clientId ? `?clientId=${encodeURIComponent(clientId)}` : '';
      const res = await fetch(`/api/competencies${qs}`);
      if (res.ok) {
        const data = await res.json();
        setCatalog(data.catalog ?? []);
        setRecords(data.records ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  function startEdit(rec: ClientCompetencyRecord) {
    setEditingKey(rec.competencyKey);
    setDraftLevel(rec.level);
    setDraftNote(rec.note);
  }

  async function saveAssessment(key: CompetencyKey) {
    if (!clientId) return;
    setSaving(true);
    try {
      const res = await fetch('/api/competencies', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientId,
          competencyKey: key,
          level: draftLevel,
          note: draftNote,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setRecords((prev) =>
          prev.map((r) => (r.competencyKey === key ? data.record : r))
        );
        setEditingKey(null);
      }
    } finally {
      setSaving(false);
    }
  }

  const assessedCount = records.filter((r) => r.level !== 'not_assessed').length;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-emerald-400" />
          <CardTitle className="text-base">
            Карта компетенций клиента ({assessedCount} / {catalog.length || 9} оценено)
          </CardTitle>
        </div>
        <span className="text-xs text-slate-400">
          Оценивается консультантом по прозрачным критериям
        </span>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
            Загрузка компетенций...
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-3">
            {catalog.map((def) => {
              const rec = records.find((r) => r.competencyKey === def.key);
              const level = rec?.level ?? 'not_assessed';
              const meta = LEVEL_META[level];
              const isEditing = editingKey === def.key;

              return (
                <div
                  key={def.key}
                  className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2 text-xs flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-slate-100 leading-snug">{def.title}</h4>
                      <Badge variant="outline" className={`shrink-0 text-[10px] ${meta.className}`}>
                        {meta.label}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-relaxed">{def.description}</p>
                    <p className="text-[11px] text-slate-500 italic">Критерий: {def.criteriaRubric}</p>

                    {rec?.note && !isEditing && (
                      <div className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-slate-200">
                        {rec.note}
                      </div>
                    )}

                    {rec && rec.history.length > 0 && !isEditing && (
                      <div className="text-[10px] text-slate-500 flex items-center gap-1 pt-0.5">
                        <History className="h-3 w-3" />
                        Обновлений: {rec.history.length} ·{' '}
                        {rec.updatedAt ? new Date(rec.updatedAt).toLocaleDateString('ru-RU') : ''}
                      </div>
                    )}
                  </div>

                  {canEdit && (
                    <div className="pt-2 border-t border-slate-800/80">
                      {isEditing ? (
                        <div className="space-y-2">
                          <select
                            value={draftLevel}
                            onChange={(e) => setDraftLevel(e.target.value as CompetencyLevel)}
                            className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white"
                          >
                            <option value="not_assessed">Не оценено</option>
                            <option value="developing">Формируется</option>
                            <option value="proficient">Уверенно</option>
                            <option value="advanced">Продвинутый</option>
                          </select>
                          <textarea
                            rows={2}
                            value={draftNote}
                            onChange={(e) => setDraftNote(e.target.value)}
                            placeholder="Комментарий по прогрессу и критерию..."
                            className="w-full rounded bg-slate-900 border border-slate-700 p-2 text-xs text-white"
                          />
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" variant="ghost" onClick={() => setEditingKey(null)} className="h-7 text-xs">
                              Отмена
                            </Button>
                            <Button size="sm" disabled={saving} onClick={() => saveAssessment(def.key)} className="h-7 text-xs gap-1">
                              <Save className="h-3 w-3" />
                              Сохранить
                            </Button>
                          </div>
                        </div>
                      ) : (
                        rec && (
                          <button
                            onClick={() => startEdit(rec)}
                            className="text-emerald-400 hover:underline font-medium text-[11px]"
                          >
                            Оценить / обновить комментарий
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
