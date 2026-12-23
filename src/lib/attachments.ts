const ATTACHMENT_MARKER = '[Вложение]:';

export function appendAttachmentToInstructions(instructions: string, attachmentUrl: string): string {
  const cleanUrl = attachmentUrl.trim();
  if (!cleanUrl) return instructions.trim();
  return `${instructions.trim()}\n\n${ATTACHMENT_MARKER} ${cleanUrl}`;
}

export function extractAttachmentFromInstructions(instructions: string): {
  text: string;
  attachmentUrl: string | null;
} {
  const lines = instructions.split('\n');
  let attachmentUrl: string | null = null;
  const kept: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith(ATTACHMENT_MARKER)) {
      const url = trimmed.slice(ATTACHMENT_MARKER.length).trim();
      if (url) attachmentUrl = url;
    } else {
      kept.push(line);
    }
  }

  return {
    text: kept.join('\n').trim(),
    attachmentUrl,
  };
}

export function isImageUrl(url: string): boolean {
  return /\.(png|jpe?g|webp|gif)($|\?)/i.test(url) || url.startsWith('data:image/');
}

export function isPdfUrl(url: string): boolean {
  return /\.pdf($|\?)/i.test(url) || url.startsWith('data:application/pdf');
}

export function getFileDisplayName(url: string): string {
  try {
    const clean = url.split('?')[0];
    const last = decodeURIComponent(clean.split('/').pop() || '');
    return last.replace(/^\d+_/, '') || 'Открыть файл';
  } catch {
    return 'Открыть файл';
  }
}
