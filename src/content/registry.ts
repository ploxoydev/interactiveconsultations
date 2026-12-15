/**
 * Content registry — загружает блоки модулей по slug.
 * 
 * При добавлении нового модуля: создайте файл в src/content/topic-X/
 * и зарегистрируйте его здесь.
 */
import type { ModuleContent } from '@/types/blocks';

// Lazy imports — контент загружается только когда модуль открыт
const contentMap: Record<string, () => Promise<ModuleContent>> = {
  // === Тема 1: Основы инвестирования (9 модулей) ===
  'osnovy-investirovaniya/zachem-investirovat': () =>
    import('./topic-1/module-1-blocks').then((m) => m.module1Content),
  'osnovy-investirovaniya/sravni-aktivy': () =>
    import('./topic-1/module-2-blocks').then((m) => m.module2Content),
  'osnovy-investirovaniya/risk-i-volatilnost': () =>
    import('./topic-1/module-3-blocks').then((m) => m.module3Content),
  'osnovy-investirovaniya/obligatsii-i-stavki': () =>
    import('./topic-1/module-4-blocks').then((m) => m.module4Content),
  'osnovy-investirovaniya/optsiony-vvedenie': () =>
    import('./topic-1/module-5-blocks').then((m) => m.module5Content),
  'osnovy-investirovaniya/mashina-vremeni': () =>
    import('./topic-1/module-6-blocks').then((m) => m.module6Content),
  'osnovy-investirovaniya/nalogi-kazakhstan': () =>
    import('./topic-1/module-7-blocks').then((m) => m.module7Content),
  'osnovy-investirovaniya/bezopasnost': () =>
    import('./topic-1/module-8-blocks').then((m) => m.module8Content),
  'osnovy-investirovaniya/soberi-portfel': () =>
    import('./topic-1/module-9-blocks').then((m) => m.module9Content),

  // === Тема 2: Дейтрейдинг опционами: 0–1 DTE (7 модулей) ===
  'optsionniy-treyding/vvedenie-0-1-dte': () =>
    import('./topic-2/module-1-blocks').then((m) => m.module1Content),
  'optsionniy-treyding/volatilnost-iv-chain': () =>
    import('./topic-2/module-2-blocks').then((m) => m.module2Content),
  'optsionniy-treyding/greki-i-theta-decay': () =>
    import('./topic-2/module-3-blocks').then((m) => m.module3Content),
  'optsionniy-treyding/postroenie-urovney-1h': () =>
    import('./topic-2/module-4-blocks').then((m) => m.module4Content),
  'optsionniy-treyding/torgovye-setapy': () =>
    import('./topic-2/module-5-blocks').then((m) => m.module5Content),
  'optsionniy-treyding/rynochnyy-kontekst-add-vold': () =>
    import('./topic-2/module-6-blocks').then((m) => m.module6Content),
  'optsionniy-treyding/distsiplina-i-khedzhirovanie': () =>
    import('./topic-2/module-7-blocks').then((m) => m.module7Content),
};

// Cache for loaded content
const contentCache = new Map<string, ModuleContent>();

/**
 * Получить контент модуля по slugам топика и модуля.
 * Возвращает null если контент ещё не создан.
 */
export async function getModuleContent(
  topicSlug: string,
  moduleSlug: string
): Promise<ModuleContent | null> {
  const key = `${topicSlug}/${moduleSlug}`;
  
  // Check cache
  const cached = contentCache.get(key);
  if (cached) return cached;
  
  const loader = contentMap[key];
  if (!loader) return null;
  const content = await loader();
  contentCache.set(key, content);
  return content;
}

/**
 * Получить контент синхронно из кэша (для клиентских компонентов).
 * Возвращает null если контент ещё не загружен.
 */
export function getModuleContentSync(
  topicSlug: string,
  moduleSlug: string
): ModuleContent | null {
  const key = `${topicSlug}/${moduleSlug}`;
  return contentCache.get(key) ?? null;
}

/**
 * Предзагрузить все модули темы в кэш.
 */
export async function preloadTopicContent(topicSlug: string): Promise<void> {
  const promises: Promise<void>[] = [];
  for (const [key, loader] of Object.entries(contentMap)) {
    if (key.startsWith(topicSlug + '/') && !contentCache.has(key)) {
      promises.push(
        loader().then((content) => { contentCache.set(key, content); })
      );
    }
  }
  await Promise.all(promises);
}

/**
 * Проверить, есть ли контент для модуля.
 */
export function hasModuleContent(topicSlug: string, moduleSlug: string): boolean {
  return `${topicSlug}/${moduleSlug}` in contentMap;
}

