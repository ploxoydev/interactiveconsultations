import { z } from 'zod';

// === Auth ===

export const loginSchema = z.object({
  email: z.string().email('Введите корректный email'),
});

export const otpSchema = z.object({
  email: z.string().email(),
  token: z.string().length(6, 'Код должен содержать 6 цифр'),
});

// === Admin: Client Management ===

export const createClientSchema = z.object({
  email: z.string().email('Введите корректный email'),
  full_name: z.string().min(2, 'Имя должно содержать минимум 2 символа').max(100),
});

export const updateEntitlementSchema = z.object({
  user_id: z.string().uuid(),
  topic_id: z.enum(['topic_1', 'topic_2', 'bundle']),
  action: z.enum(['grant', 'revoke']),
  expires_at: z.string().datetime().nullable().optional(),
});

// === Progress ===

export const updateProgressSchema = z.object({
  module_id: z.string(),
  status: z.enum(['not_started', 'in_progress', 'done']),
  last_block_id: z.string().nullable().optional(),
});

// === Interactive Results ===

export const saveResultSchema = z.object({
  module_id: z.string(),
  widget_key: z.string(),
  payload: z.record(z.unknown()),
  score: z.number().nullable().optional(),
});

// === Notes ===

export const saveNoteSchema = z.object({
  module_id: z.string(),
  text: z.string().max(10000),
});

// === Live Session ===

export const createSessionSchema = z.object({
  client_id: z.string().uuid(),
  topic_id: z.string(),
});

export const sessionEventSchema = z.object({
  session_id: z.string().uuid(),
  type: z.string(),
  payload: z.record(z.unknown()),
});

export const navigateSchema = z.object({
  session_id: z.string().uuid(),
  module_id: z.string(),
  block_id: z.string(),
});

// === Market Data ===

export const refreshMarketSchema = z.object({
  symbols: z.array(z.string().min(1).max(10)).min(1).max(50).optional(),
});

// === Quiz Answer ===

export const quizAnswerSchema = z.object({
  module_id: z.string(),
  question_id: z.string(),
  selected_options: z.array(z.string()),
});

// === Time Machine ===

export const timeMachineDecisionSchema = z.object({
  scenario_id: z.string(),
  portfolio: z.array(z.object({
    symbol: z.string(),
    label: z.string(),
    weight: z.number().min(0).max(1),
    asset_class: z.enum(['equity_etf', 'individual_stock', 'bonds', 'gold', 'cash']),
  })),
  initial_value: z.number().positive(),
  action: z.enum(['sell_all', 'sell_part', 'hold', 'buy_more', 'exit_and_return']),
  sell_percent: z.number().min(0).max(100).optional(),
  buy_amount: z.number().positive().optional(),
  return_date: z.string().optional(),
  thinking_time_seconds: z.number().min(0),
});

// === Portfolio Constructor ===

export const portfolioAllocationSchema = z.object({
  allocations: z.array(z.object({
    symbol: z.string(),
    label: z.string(),
    weight: z.number().min(0).max(1),
    asset_class: z.enum(['equity_etf', 'individual_stock', 'bonds', 'gold', 'cash']),
  })).refine(
    (items) => {
      const total = items.reduce((sum, item) => sum + item.weight, 0);
      return Math.abs(total - 1) < 0.001;
    },
    { message: 'Сумма долей должна быть 100%' }
  ),
});

// === Tax Calculator ===

export const taxCalculatorSchema = z.object({
  dividend_usd: z.number().min(0),
  capital_gain_usd: z.number().min(0).optional().default(0),
  usd_kzt_rate: z.number().positive(),
  has_w8ben: z.boolean().default(true),
});

// === Stock Comparison ===

export const stockComparisonResultSchema = z.object({
  selected_symbol: z.string(),
  reasoning: z.string().min(10, 'Обоснование должно содержать минимум 10 символов').max(1000),
  investment_profile: z.enum(['growth', 'value', 'dividend']),
  compared_symbols: z.array(z.string()),
});

// === Fraud Detection ===

export const fraudFlagsResultSchema = z.object({
  found_flags: z.array(z.object({
    message_id: z.string(),
    flag_text: z.string(),
  })),
  total_flags: z.number(),
  score: z.number().min(0).max(100),
});

// === Phase 1: Consulting CRM & Collaborative Workspace ===

export const adminNoteSchema = z.object({
  text: z.string().max(20000, 'Заметка не должна превышать 20 000 символов'),
});

export const createMaterialSchema = z.object({
  title: z.string().min(2, 'Укажите название материала').max(200),
  description: z.string().max(2000).optional().default(''),
  category: z.enum([
    'fundamentals', 'equity_research', 'portfolio', 'options',
    'technical_analysis', 'fundamental_analysis', 'risk_management', 'markets',
  ]),
  kind: z.enum(['pdf', 'presentation', 'image', 'spreadsheet', 'report', 'link', 'video', 'exercise']),
  url: z.string().max(1000).optional().default(''),
  client_ids: z.array(z.string()).optional().default([]),
});

export const assignMaterialSchema = z.object({
  material_id: z.string().min(1),
  client_id: z.string().min(1),
  action: z.enum(['assign', 'unassign']).default('assign'),
});

export const createAssignmentSchema = z.object({
  client_id: z.string().min(1, 'Укажите клиента'),
  title: z.string().min(2, 'Укажите заголовок задания').max(200),
  instructions: z.string().min(5, 'Добавьте инструкции по выполнению').max(5000),
  deliverable_type: z.enum(['analysis', 'portfolio', 'options', 'spreadsheet', 'file', 'exercise']).default('analysis'),
  due_date: z.string().nullable().optional().default(null),
});

export const submitAssignmentSchema = z.object({
  content: z.string().min(5, 'Опишите ваш анализ или выводы (минимум 5 символов)').max(15000),
  attachment_url: z.string().max(1000).nullable().optional().default(null),
  tool_snapshot: z.record(z.unknown()).nullable().optional().default(null),
});

export const reviewAssignmentSchema = z.object({
  status: z.enum(['revision_requested', 'completed']),
  feedback: z.string().max(5000).optional().default(''),
});

export const workspaceUpdateSchema = z.object({
  mode: z.enum(['presenter', 'collaborative', 'independent']).optional(),
  activeView: z.enum(['materials', 'charts', 'portfolio', 'notes', 'whiteboard', 'assignments']).optional(),
  sharedNotes: z.string().max(20000).optional(),
  chartSymbol: z.string().max(20).optional(),
  chartTimeframe: z.string().max(10).optional(),
  chartAnnotations: z.array(z.object({
    id: z.string(),
    price: z.number(),
    label: z.string(),
    color: z.string(),
    author: z.enum(['host', 'client']),
  })).optional(),
  whiteboardStrokes: z.array(z.object({
    id: z.string(),
    type: z.enum(['line', 'rect', 'arrow', 'pen', 'text']),
    x1: z.number(),
    y1: z.number(),
    x2: z.number(),
    y2: z.number(),
    color: z.string(),
    text: z.string().optional(),
    points: z.array(z.object({ x: z.number(), y: z.number() })).optional(),
    author: z.enum(['host', 'client']),
  })).optional(),
  portfolioScenario: z.object({
    name: z.string(),
    allocations: z.array(z.object({
      symbol: z.string(),
      name: z.string(),
      weight: z.number(),
    })),
  }).optional(),
});
