import { notFound } from 'next/navigation';
import {
  ToolPreviewClient,
  type PreviewToolSlug,
} from '@/components/preview/tool-preview-client';

const ALLOWED_TOOLS = new Set<PreviewToolSlug>([
  'screener',
  'market-lab',
  'portfolio',
  'options',
  'journal',
  'replay',
]);

interface Props {
  params: Promise<{ tool: string }>;
}

export default async function PreviewToolPage({ params }: Props) {
  const { tool } = await params;
  if (!ALLOWED_TOOLS.has(tool as PreviewToolSlug)) {
    notFound();
  }
  return <ToolPreviewClient tool={tool as PreviewToolSlug} />;
}
