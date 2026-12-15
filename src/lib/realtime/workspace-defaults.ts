import type { WorkspaceSharedState } from '@/types';

export const DEFAULT_WORKSPACE_STATE: WorkspaceSharedState = {
  activeView: 'materials',
  sharedNotes: '',
  chartSymbol: 'NASDAQ:QQQ',
  chartTimeframe: '60',
  chartAnnotations: [],
  whiteboardStrokes: [],
  portfolioScenario: {
    name: 'Базовый сценарий консультации (60/40)',
    allocations: [
      { symbol: 'SPY', name: 'Широкий рынок США', weight: 40 },
      { symbol: 'QQQ', name: 'Акции роста / Технологии', weight: 20 },
      { symbol: 'TLT', name: 'Облигации США', weight: 25 },
      { symbol: 'GLD', name: 'Золото', weight: 10 },
      { symbol: 'SGOV', name: 'Кэш / Короткие бонды', weight: 5 },
    ],
  },
};
