'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/toast';
import { FileUploadButton } from '@/components/ui/file-upload-button';
import type { MaterialCategory, MaterialItem, MaterialKind } from '@/types';
import { BookOpen, Plus, ExternalLink, Loader2 } from 'lucide-react';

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

export default function AdminMaterialsPage() {
  const { success, error } = useToast();
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MaterialCategory>('equity_research');
  const [kind, setKind] = useState<MaterialKind>('report');
  const [url, setUrl] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/materials');
      if (res.ok) {
        const data = await res.json();
        setMaterials(data.materials ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/materials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          category,
          kind,
          url: url.trim(),
          client_ids: [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Ошибка создания');
      setMaterials((prev) => [data.material, ...prev]);
      setTitle('');
      setDescription('');
      setUrl('');
      success('Материал добавлен в библиотеку');
    } catch (e: unknown) {
      error('Ошибка', e instanceof Error ? e.message : 'Не удалось создать материал');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-100">Библиотека материалов и исследований</h1>
          <p className="text-sm text-slate-400 mt-1">
            Методички, аналитические чек-листы 10-K, модели портфелей и кейсы для назначения клиентам.
          </p>
        </div>
        <Link href="/admin/clients">
          <Button variant="outline" size="sm">
            Назначить в карточке клиента →
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plus className="h-4 w-4 text-emerald-400" />
            Добавить исследовательский материал
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="Название (например: Чек-лист оценки NVDA по PEG)"
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-slate-100"
              />
              <input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Внутренний маршрут или ссылка (/app/screener)"
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-slate-100"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MaterialCategory)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-slate-100"
              >
                {Object.entries(CATEGORY_LABEL).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as MaterialKind)}
                className="rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-slate-100"
              >
                <option value="report">Аналитический отчёт</option>
                <option value="presentation">Презентация</option>
                <option value="spreadsheet">Модель / Таблица</option>
                <option value="pdf">PDF-документ</option>
                <option value="exercise">Практический кейс</option>
              </select>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Краткое описание и практическая ценность для клиента..."
              className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-slate-100"
            />
            <FileUploadButton
              value={url.startsWith('/uploads/') || url.includes('/storage/v1/object/public/') ? url : ''}
              onUploadComplete={(uploadedUrl) => setUrl(uploadedUrl)}
              onClear={() => setUrl('')}
              label="Загрузить файл материала (PDF / Картинка / Документ)"
            />
            <Button type="submit" size="sm" disabled={creating}>
              {creating ? 'Сохранение...' : 'Сохранить в библиотеку'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-400" />
          Загрузка библиотеки...
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {materials.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-emerald-400 shrink-0" />
                    <h3 className="text-sm font-bold text-slate-100">{m.title}</h3>
                  </div>
                  <Badge variant="outline" className="text-[11px] shrink-0">
                    {CATEGORY_LABEL[m.category] ?? m.category}
                  </Badge>
                </div>
                {m.description && <p className="text-xs text-slate-400 leading-relaxed">{m.description}</p>}
                <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Назначено клиентам: {m.assigned_client_ids.length}</span>
                  {m.url && (
                    <Link href={m.url} className="inline-flex items-center gap-1 text-emerald-400 hover:underline">
                      Открыть <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
