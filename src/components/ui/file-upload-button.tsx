'use client';

import React, { useState, useRef } from 'react';
import { Paperclip, Loader2, FileText, CheckCircle2, Image as ImageIcon, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface FileUploadButtonProps {
  onUploadComplete: (url: string, fileName: string) => void;
  value?: string;
  onClear?: () => void;
  label?: string;
  className?: string;
  accept?: string;
}

export function FileUploadButton({
  onUploadComplete,
  value,
  onClear,
  label = 'Загрузить файл (PDF / Картинка / Документ)',
  className = '',
  accept = 'image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt',
}: FileUploadButtonProps) {
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Ошибка при загрузке файла');
      }

      onUploadComplete(data.url, data.originalName || file.name);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Не удалось загрузить файл';
      setErrorMsg(msg);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const isImage = value && (/\.(png|jpe?g|webp|gif)($|\?)/i.test(value) || value.startsWith('data:image/'));
  const isPdf = value && (/\.pdf($|\?)/i.test(value) || value.startsWith('data:application/pdf'));

  return (
    <div className={`space-y-1.5 ${className}`}>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept={accept}
        className="hidden"
      />

      {value ? (
        <div className="flex flex-col gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {isImage ? (
                <ImageIcon className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : isPdf ? (
                <FileText className="h-4 w-4 text-rose-400 shrink-0" />
              ) : (
                <Paperclip className="h-4 w-4 text-blue-400 shrink-0" />
              )}
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-emerald-400 hover:underline truncate"
              >
                {value}
              </a>
            </div>
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                className="text-slate-400 hover:text-rose-400 p-1 rounded-md transition-colors"
                title="Удалить файл"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {isImage && (
            <div className="relative rounded-md overflow-hidden max-h-48 border border-slate-800 bg-slate-950/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={value} alt="Загруженный скриншот" className="w-full h-auto object-contain max-h-48" />
            </div>
          )}
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="w-full gap-2 text-xs border-dashed border-slate-700 bg-slate-900/50 hover:bg-slate-800/80 text-slate-300"
        >
          {uploading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
              Загрузка файла...
            </>
          ) : (
            <>
              <Paperclip className="h-3.5 w-3.5 text-slate-400" />
              {label}
            </>
          )}
        </Button>
      )}

      {errorMsg && <p className="text-[11px] text-rose-400">{errorMsg}</p>}
    </div>
  );
}
