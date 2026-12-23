'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { FileUploadButton } from '@/components/ui/file-upload-button';
import { CompetencyMapPanel } from '@/components/competencies/competency-map-panel';
import {
  appendAttachmentToInstructions,
  extractAttachmentFromInstructions,
  isImageUrl,
  getFileDisplayName,
} from '@/lib/attachments';
import type {
  AssignmentItem,
  DeliverableType,
  MaterialCategory,
  MaterialItem,
  MaterialKind,
} from '@/types';
import {
  Lock,
  Save,
  BookOpen,
  ClipboardCheck,
  Plus,
  CheckCircle2,
  RotateCcw,
  ExternalLink,
  Loader2,
} from 'lucide-react';

interface ClientCrmPanelsProps {
  clientId: string;
}

const ASSIGNMENT_STATUS_LABEL: Record<AssignmentItem['status'], string> = {
  pending: 'Ожидает выполнения',
  submitted: 'На проверке',
  revision_requested: 'На доработке',
  completed: 'Принято',
};

const CATEGORY_LABEL: Record<MaterialCategory, string> = {
  fundamentals: 'Основы инвестиций',
  equity_research: 'Анализ компаний',
  portfolio: 'Портфель',
  options: 'Опционы',
  technical_analysis: 'Теханализ 1H',
  fundamental_analysis: 'Отчёты 10-K',
  risk_management: 'Риск-менеджмент',
  markets: 'Рынки',
};

export function ClientCrmPanels({ clientId }: ClientCrmPanelsProps) {
  const { success, error } = useToast();

  // Private Consultant Notes
  const [noteText, setNoteText] = useState('');
  const [noteUpdatedAt, setNoteUpdatedAt] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);

  // Materials
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matCategory, setMatCategory] = useState<MaterialCategory>('fundamental_analysis');
  const [matKind, setMatKind] = useState<MaterialKind>('report');
  const [matUrl, setMatUrl] = useState('');
  const [creatingMaterial, setCreatingMaterial] = useState(false);

  // Assignments
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [showAssignmentForm, setShowAssignmentForm] = useState(false);
  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgAttachmentUrl, setAsgAttachmentUrl] = useState('');
  const [asgType, setAsgType] = useState<DeliverableType>('analysis');
  const [creatingAssignment, setCreatingAssignment] = useState(false);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [notesRes, matsRes, asgRes] = await Promise.all([
        fetch(`/api/admin/clients/${clientId}/notes`),
        fetch('/api/materials'),
        fetch(`/api/assignments?clientId=${encodeURIComponent(clientId)}`),
      ]);

      if (notesRes.ok) {
        const nd = await notesRes.json();
        setNoteText(nd.note?.text ?? '');
        setNoteUpdatedAt(nd.note?.updated_at ?? null);
      }
      if (matsRes.ok) {
        const md = await matsRes.json();
        setMaterials(md.materials ?? []);
      }
      if (asgRes.ok) {
        const ad = await asgRes.json();
        setAssignments(ad.assignments ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function saveNote() {
    setSavingNote(true);
    try {
      const res = await fetch(`/api/admin/clients/${clientId}/notes`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: noteText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка сохранения');
      setNoteUpdatedAt(data.note?.updated_at ?? new Date().toISOString());
      success('Заметка сохранена', 'Приватная заметка доступна только консультанту');
    } catch (e: unknown) {
      error('Ошибка', e instanceof Error ? e.message : 'Не удалось сохранить заметку');
    } finally {
      setSavingNote(false);
    }
  }

  async function toggleMaterial(materialId: string, currentlyAssigned: boolean) {
    try {
      const res = await fetch('/api/materials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          material_id: materialId,
          client_id: clientId,
          action: currentlyAssigned ? 'unassign' : 'assign',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMaterials((prev) => prev.map((m) => (m.id === materialId ? data.material : m)));
      success(currentlyAssigned ? 'Материал отозван' : 'Материал назначен клиенту');
    } catch (e: unknown) {
      error('Ошибка', e instanceof Error ? e.message : 'Не удалось обновить доступ');
    }
  }

  async function handleCreateMaterial(e: React.FormEvent) {
    e.preventDefault();
    if (!matTitle.trim()) return;
    setCreatingMaterial(true);
    try {
      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: matTitle.trim(),
          description: matDesc.trim(),
          category: matCategory,
          kind: matKind,
          url: matUrl.trim(),
          client_ids: [clientId],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setMaterials((prev) => [data.material, ...prev]);
      setMatTitle('');
      setMatDesc('');
      setMatUrl('');
      setShowMaterialForm(false);
      success('Материал добавлен и назначен клиенту');
    } catch (e: unknown) {
      error('Ошибка', e instanceof Error ? e.message : 'Не удалось создать материал');
    } finally {
      setCreatingMaterial(false);
    }
  }

  async function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!asgTitle.trim() || !asgInstructions.trim()) return;
    setCreatingAssignment(true);
    try {
      const res = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          title: asgTitle.trim(),
          instructions: appendAttachmentToInstructions(asgInstructions, asgAttachmentUrl),
          deliverable_type: asgType,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAssignments((prev) => [data.assignment, ...prev]);
      setAsgTitle('');
      setAsgInstructions('');
      setAsgAttachmentUrl('');
      setShowAssignmentForm(false);
      success('Задание создано', 'Оно сразу появилось в рабочем пространстве клиента');
    } catch (e: unknown) {
      error('Ошибка', e instanceof Error ? e.message : 'Не удалось создать задание');
    } finally {
      setCreatingAssignment(false);
    }
  }

  async function handleReview(assignmentId: string, status: 'completed' | 'revision_requested') {
    setReviewingId(assignmentId);
    try {
      const res = await fetch(`/api/assignments/${assignmentId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status,
          feedback: feedbackDrafts[assignmentId] ?? '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setAssignments((prev) => prev.map((a) => (a.id === assignmentId ? data.assignment : a)));
      success(status === 'completed' ? 'Работа принята' : 'Отправлено на доработку');
    } catch (e: unknown) {
      error('Ошибка', e instanceof Error ? e.message : 'Не удалось сохранить проверку');
    } finally {
      setReviewingId(null);
    }
  }

  if (loading) {
    return (
      <div className="mt-6 flex items-center gap-2 text-sm text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
        Загрузка рабочего пространства клиента...
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Private Consultant Notes */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 text-amber-400" />
            <CardTitle>Приватные заметки консультанта</CardTitle>
            <Badge variant="outline" className="text-amber-300 border-amber-500/40 bg-amber-500/10">
              Скрыто от клиента (403 для роли client)
            </Badge>
          </div>
          {noteUpdatedAt && (
            <span className="text-xs text-slate-500">
              Обновлено: {new Date(noteUpdatedAt).toLocaleString('ru-RU')}
            </span>
          )}
        </CardHeader>
        <CardContent className="space-y-3">
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            rows={4}
            placeholder="Риск-профиль клиента, цели капитала, склонность к риску на 0–1 DTE, личные заметки перед следующей консультацией..."
            className="w-full rounded-xl bg-slate-950 border border-slate-800 p-3 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
          />
          <div className="flex justify-end">
            <Button onClick={saveNote} disabled={savingNote} size="sm" className="gap-1.5">
              {savingNote ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Сохранить приватную заметку
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Research Materials Assignment */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-emerald-400" />
            <CardTitle>Аналитические материалы для клиента</CardTitle>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowMaterialForm((v) => !v)}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Новый материал
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {showMaterialForm && (
            <form onSubmit={handleCreateMaterial} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={matTitle}
                  onChange={(e) => setMatTitle(e.target.value)}
                  placeholder="Название материала"
                  required
                  className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
                />
                <input
                  value={matUrl}
                  onChange={(e) => setMatUrl(e.target.value)}
                  placeholder="Ссылка (например /app/screener или URL)"
                  className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <select
                  value={matCategory}
                  onChange={(e) => setMatCategory(e.target.value as MaterialCategory)}
                  className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
                >
                  {Object.entries(CATEGORY_LABEL).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <select
                  value={matKind}
                  onChange={(e) => setMatKind(e.target.value as MaterialKind)}
                  className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
                >
                  <option value="report">Аналитический отчёт</option>
                  <option value="presentation">Презентация</option>
                  <option value="spreadsheet">Модель / Таблица</option>
                  <option value="pdf">PDF-документ</option>
                  <option value="exercise">Практикум</option>
                </select>
              </div>
              <textarea
                value={matDesc}
                onChange={(e) => setMatDesc(e.target.value)}
                rows={2}
                placeholder="Краткое описание материала..."
                className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
              />
              <FileUploadButton
                value={matUrl.startsWith('/uploads/') || matUrl.includes('/storage/v1/object/public/') ? matUrl : ''}
                onUploadComplete={(uploadedUrl) => setMatUrl(uploadedUrl)}
                onClear={() => setMatUrl('')}
                label="Прикрепить файл к материалу (PDF / Картинка / Документ)"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowMaterialForm(false)}>
                  Отмена
                </Button>
                <Button type="submit" size="sm" disabled={creatingMaterial}>
                  {creatingMaterial ? 'Создание...' : 'Создать и назначить'}
                </Button>
              </div>
            </form>
          )}

          <div className="space-y-2.5">
            {materials.map((mat) => {
              const assigned = mat.assigned_client_ids.includes(clientId);
              return (
                <div
                  key={mat.id}
                  className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-100">{mat.title}</span>
                      <Badge variant="outline" className="text-[11px]">
                        {CATEGORY_LABEL[mat.category] ?? mat.category}
                      </Badge>
                    </div>
                    {mat.description && <p className="text-xs text-slate-400">{mat.description}</p>}
                    {mat.url && (
                      <a
                        href={mat.url}
                        className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                      >
                        {mat.url} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant={assigned ? 'default' : 'outline'}
                    onClick={() => toggleMaterial(mat.id, assigned)}
                    className="shrink-0"
                  >
                    {assigned ? 'Назначено ✓' : 'Назначить'}
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Practical Assignments & Review */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-blue-400" />
            <CardTitle>Практические задания и проверка работ</CardTitle>
          </div>
          <Button
            size="sm"
            onClick={() => setShowAssignmentForm((v) => !v)}
            className="gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Новое задание
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {showAssignmentForm && (
            <form onSubmit={handleCreateAssignment} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  value={asgTitle}
                  onChange={(e) => setAsgTitle(e.target.value)}
                  placeholder="Название задания"
                  required
                  className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
                />
                <select
                  value={asgType}
                  onChange={(e) => setAsgType(e.target.value as DeliverableType)}
                  className="rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
                >
                  <option value="analysis">Инвестиционный анализ</option>
                  <option value="portfolio">Сценарий портфеля</option>
                  <option value="options">Опционная стратегия</option>
                  <option value="exercise">Технический разбор</option>
                </select>
              </div>
              <textarea
                value={asgInstructions}
                onChange={(e) => setAsgInstructions(e.target.value)}
                rows={3}
                required
                placeholder="Пошаговые инструкции и критерии выполнения..."
                className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-sm text-slate-100"
              />
              <FileUploadButton
                value={asgAttachmentUrl}
                onUploadComplete={(uploadedUrl) => setAsgAttachmentUrl(uploadedUrl)}
                onClear={() => setAsgAttachmentUrl('')}
                label="Прикрепить файл к заданию (PDF / Скриншот / Документ)"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowAssignmentForm(false)}>
                  Отмена
                </Button>
                <Button type="submit" size="sm" disabled={creatingAssignment}>
                  {creatingAssignment ? 'Назначение...' : 'Назначить клиенту'}
                </Button>
              </div>
            </form>
          )}

          {assignments.length === 0 ? (
            <p className="text-sm text-slate-500">Задания этому клиенту ещё не назначались.</p>
          ) : (
            <div className="space-y-4">
              {assignments.map((asg) => {
                const latestSub = asg.submissions?.[asg.submissions.length - 1];
                const parsedAsg = extractAttachmentFromInstructions(asg.instructions);
                return (
                  <div
                    key={asg.id}
                    className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-semibold text-slate-100">{asg.title}</h4>
                      <Badge
                        variant={
                          asg.status === 'completed'
                            ? 'default'
                            : asg.status === 'submitted'
                              ? 'secondary'
                              : 'outline'
                        }
                      >
                        {ASSIGNMENT_STATUS_LABEL[asg.status]}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap">{parsedAsg.text}</p>
                    {parsedAsg.attachmentUrl && (
                      <div className="space-y-1.5">
                        <a
                          href={parsedAsg.attachmentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                        >
                          Файл задания: {getFileDisplayName(parsedAsg.attachmentUrl)} <ExternalLink className="h-3 w-3" />
                        </a>
                        {isImageUrl(parsedAsg.attachmentUrl) && (
                          <div className="rounded-lg overflow-hidden border border-slate-800 max-h-48 bg-slate-900">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={parsedAsg.attachmentUrl} alt="Вложение задания" className="max-h-48 w-auto object-contain" />
                          </div>
                        )}
                      </div>
                    )}

                    {latestSub && (
                      <div className="p-3 rounded-lg bg-slate-900 border border-blue-500/30 space-y-1.5">
                        <div className="flex items-center justify-between text-xs text-blue-300 font-semibold">
                          <span>Ответ клиента:</span>
                          <span className="text-slate-500 font-normal">
                            {new Date(latestSub.submitted_at).toLocaleString('ru-RU')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 whitespace-pre-wrap">{latestSub.content}</p>
                        {latestSub.attachment_url && (
                          <div className="space-y-1.5 pt-1">
                            <a
                              href={latestSub.attachment_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:underline"
                            >
                              Прикреплённый файл: {getFileDisplayName(latestSub.attachment_url)} <ExternalLink className="h-3 w-3" />
                            </a>
                            {isImageUrl(latestSub.attachment_url) && (
                              <div className="rounded-lg overflow-hidden border border-slate-800 max-h-64 bg-slate-950">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={latestSub.attachment_url} alt="Ответ клиента" className="max-h-64 w-auto object-contain" />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Review Controls */}
                    <div className="pt-2 border-t border-slate-800/80 space-y-2">
                      <textarea
                        value={feedbackDrafts[asg.id] ?? asg.feedback ?? ''}
                        onChange={(e) =>
                          setFeedbackDrafts((prev) => ({ ...prev, [asg.id]: e.target.value }))
                        }
                        rows={2}
                        placeholder="Комментарий консультанта и обратная связь для клиента..."
                        className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-slate-100"
                      />
                      <div className="flex flex-wrap justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={reviewingId === asg.id}
                          onClick={() => handleReview(asg.id, 'revision_requested')}
                          className="gap-1 text-xs"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          На доработку
                        </Button>
                        <Button
                          size="sm"
                          disabled={reviewingId === asg.id}
                          onClick={() => handleReview(asg.id, 'completed')}
                          className="gap-1 text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Принять работу
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 9-Competency Map & Assessment History */}
      <CompetencyMapPanel clientId={clientId} canEdit={true} />
    </div>
  );
}
