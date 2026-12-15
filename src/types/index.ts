// ============================================================
// Core domain types for АЛЬФА Investment Platform
// ============================================================

// === User & Auth ===

export type UserRole = 'admin' | 'client';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  active_session?: string | null;
  created_at: string;
  last_seen_at: string | null;
}

// === Entitlements ===

export type TopicId = 'topic_1' | 'topic_2' | 'bundle';

export interface Entitlement {
  id: string;
  user_id: string;
  topic_id: TopicId;
  granted_at: string;
  expires_at: string | null;
  granted_by: string;
}

// === Topics & Modules ===

export interface Topic {
  id: string;
  slug: string;
  title: string;
  description?: string;
  order: number;
  published: boolean;
}

export interface Module {
  id: string;
  topic_id: string;
  slug: string;
  title: string;
  order: number;
  summary: string;
  estimated_minutes: number;
}

// === Progress ===

export type ModuleStatus = 'not_started' | 'in_progress' | 'done';

export interface ModuleProgress {
  id: string;
  user_id: string;
  module_id: string;
  status: ModuleStatus;
  completed_at: string | null;
  last_block_id: string | null;
}

// === Interactive Results ===

export interface InteractiveResult {
  id: string;
  user_id: string;
  module_id: string;
  widget_key: string;
  payload: Record<string, unknown>;
  score: number | null;
  created_at: string;
  updated_at: string;
}

// === Live Sessions ===

export type SessionStatus = 'active' | 'ended';
export type CollaborationMode = 'presenter' | 'collaborative' | 'independent';
export type WorkspaceView = 'materials' | 'charts' | 'portfolio' | 'notes' | 'whiteboard' | 'assignments';

export interface WorkspaceSharedState {
  activeView: WorkspaceView;
  sharedNotes: string;
  chartSymbol: string;
  chartTimeframe: string;
  chartAnnotations: Array<{ id: string; price: number; label: string; color: string; author: 'host' | 'client' }>;
  whiteboardStrokes: Array<{
    id: string;
    type: 'line' | 'rect' | 'arrow' | 'pen' | 'text';
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    color: string;
    text?: string;
    points?: Array<{ x: number; y: number }>;
    author: 'host' | 'client';
  }>;
  portfolioScenario: {
    name: string;
    allocations: Array<{ symbol: string; name: string; weight: number }>;
  };
}

export interface LiveSession {
  id: string;
  host_id: string;
  client_id: string;
  topic_id: string;
  status: SessionStatus;
  mode?: CollaborationMode;
  current_module_id: string | null;
  current_block_id: string | null;
  state: Record<string, unknown>;
  started_at: string;
  ended_at: string | null;
}

// === Consulting CRM (Materials, Assignments, Submissions, Notes) ===

export type MaterialCategory =
  | 'fundamentals'
  | 'equity_research'
  | 'portfolio'
  | 'options'
  | 'technical_analysis'
  | 'fundamental_analysis'
  | 'risk_management'
  | 'markets';

export type MaterialKind =
  | 'pdf'
  | 'presentation'
  | 'image'
  | 'spreadsheet'
  | 'report'
  | 'link'
  | 'video'
  | 'exercise';

export interface MaterialItem {
  id: string;
  title: string;
  description: string;
  category: MaterialCategory;
  kind: MaterialKind;
  url: string;
  created_by: string;
  created_at: string;
  assigned_client_ids: string[];
}

export type DeliverableType = 'analysis' | 'portfolio' | 'options' | 'spreadsheet' | 'file' | 'exercise';
export type AssignmentStatus = 'pending' | 'submitted' | 'revision_requested' | 'completed';

export interface AssignmentItem {
  id: string;
  client_id: string;
  consultant_id: string;
  title: string;
  instructions: string;
  deliverable_type: DeliverableType;
  due_date: string | null;
  status: AssignmentStatus;
  feedback: string | null;
  created_at: string;
  updated_at: string;
  submissions?: SubmissionItem[];
}

export interface SubmissionItem {
  id: string;
  assignment_id: string;
  client_id: string;
  content: string;
  attachment_url: string | null;
  tool_snapshot: Record<string, unknown> | null;
  submitted_at: string;
}

export interface AdminNote {
  admin_id: string;
  client_id: string;
  text: string;
  updated_at: string;
}

export interface LiveEvent {
  id: string;
  session_id: string;
  actor: 'host' | 'client';
  type: string;
  payload: Record<string, unknown>;
  created_at: string;
}

// === Market Data ===

export interface MarketSnapshot {
  id: string;
  symbol: string;
  as_of: string;
  price: number;
  change_pct: number;
  fundamentals: {
    pe?: number | null;
    peg?: number | null;
    gross_margin?: number | null;
    operating_margin?: number | null;
    debt_ebitda?: number | null;
    dividend_yield?: number | null;
    revenue_history?: { year: number; revenue: number }[];
    market_cap?: number | null;
    sector?: string | null;
    name?: string | null;
  };
  source: string;
  fetched_at: string;
}

export interface HistoricalDataPoint {
  date: string;      // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  adj_close: number;
}

export interface HistoricalSeries {
  symbol: string;
  data: HistoricalDataPoint[];
}

// === Audit Log ===

export interface AuditLogEntry {
  id: string;
  actor_id: string;
  action: string;
  target_id: string | null;
  meta: Record<string, unknown>;
  created_at: string;
}

// === Notes ===

export interface Note {
  id: string;
  user_id: string;
  module_id: string;
  text: string;
  updated_at: string;
}

// === Content System ===

export type BlockType = 'theory' | 'interactive' | 'quiz' | 'summary' | 'reflection';

export interface ContentBlock {
  id: string;
  type: BlockType;
  title?: string;
  order: number;
}

export interface TheoryBlock extends ContentBlock {
  type: 'theory';
}

export interface InteractiveBlock extends ContentBlock {
  type: 'interactive';
  widgetKey: string;
  config?: Record<string, unknown>;
}

export interface QuizQuestion {
  id: string;
  question: string;
  type: 'single' | 'multi';
  options: {
    id: string;
    text: string;
    correct: boolean;
    explanation: string;
  }[];
}

export interface QuizBlock extends ContentBlock {
  type: 'quiz';
  questions: QuizQuestion[];
}

export interface SummaryBlock extends ContentBlock {
  type: 'summary';
}

export interface ReflectionBlock extends ContentBlock {
  type: 'reflection';
  questions: string[];
}

export type AnyBlock = TheoryBlock | InteractiveBlock | QuizBlock | SummaryBlock | ReflectionBlock;

export interface ModuleContent {
  meta: {
    id: string;
    slug: string;
    title: string;
    topicId: string;
    order: number;
    summary: string;
    estimatedMinutes: number;
  };
  blocks: AnyBlock[];
}

// === Widget System ===

export interface WidgetProps {
  moduleId: string;
  widgetKey: string;
  initialState?: Record<string, unknown>;
  onResult: (payload: Record<string, unknown>) => void;
  live?: {
    enabled: boolean;
    emit: (event: { type: string; payload: Record<string, unknown> }) => void;
    role: 'host' | 'client';
  };
}

// === Live Session Realtime ===

export type RealtimeEventType =
  | 'navigate'
  | 'lock_navigation'
  | 'unlock_navigation'
  | 'mode_change'
  | 'workspace_view'
  | 'shared_notes'
  | 'shared_chart'
  | 'shared_portfolio'
  | 'whiteboard_update'
  | 'pointer'
  | 'show_result'
  | 'widget_event'
  | 'quiz_answer'
  | 'slider_change'
  | 'client_connected'
  | 'client_disconnected'
  | 'client_block'
  | 'client_quiz'
  | 'client_reflection'
  | 'client_widget'
  | 'client_heartbeat'
  | 'request_sync';

export interface RealtimeEvent {
  type: RealtimeEventType;
  actor: 'host' | 'client';
  payload: Record<string, unknown>;
  timestamp: number;
}

// === Time Machine (Module 6) ===

export interface CrashScenario {
  id: string;
  name: string;
  description: string;
  peakDate: string;
  troughDate: string;
  indexSymbol: string;
  drawdownPct: number;
  recoveryDays: number;
  headlines: string[];
}

export interface PortfolioAllocation {
  symbol: string;
  label: string;
  weight: number;        // 0-1
  assetClass: 'equity_etf' | 'individual_stock' | 'bonds' | 'gold' | 'cash';
}

export interface TimeMachineDecision {
  action: 'sell_all' | 'sell_part' | 'hold' | 'buy_more' | 'exit_and_return';
  sellPercent?: number;      // for sell_part
  buyAmount?: number;        // for buy_more
  returnDate?: string;       // for exit_and_return
  thinkingTimeSeconds: number;
}

export interface TimeMachineResult {
  scenarioId: string;
  portfolio: PortfolioAllocation[];
  initialValue: number;
  decision: TimeMachineDecision;
  outcomes: {
    strategy: string;
    finalValue: number;
    totalReturn: number;
    cagr: number;
    maxDrawdown: number;
    recoveryDays: number | null;
  }[];
  perAsset: {
    symbol: string;
    pricePeak: number;
    priceTrough: number;
    priceToday: number;
    drawdownPct: number;
    returnFromTrough: number;
  }[];
}

// === Game Extension Point ===

export interface GameEmbed {
  id: string;
  title: string;
  maxPlayers: number;
  component: React.LazyExoticComponent<React.ComponentType<unknown>>;
}
