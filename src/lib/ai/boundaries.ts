/**
 * PHASE 6 ARCHITECTURAL BOUNDARY — AI Research Assistant (DEFERRED)
 *
 * Per project specification (Section 22):
 * - Paid AI integrations are explicitly deferred until budget/provider approval.
 * - No fake chat responses or hardcoded AI answers are permitted.
 * - Future modules (10-K summaries, thesis review, assignment feedback, options
 *   interpretation) integrate solely through `ResearchSummaryProvider`.
 */

export type AiTaskKind =
  | 'financial_report_summary'
  | 'company_research_brief'
  | 'investment_thesis_review'
  | 'options_strategy_explanation'
  | 'portfolio_interpretation'
  | 'assignment_draft_feedback';

export interface ResearchSummaryRequest {
  task: AiTaskKind;
  symbol?: string;
  contextData: Record<string, unknown>;
  locale: 'ru' | 'en';
}

export interface ResearchSummaryResponse {
  status: 'deferred_no_provider' | 'ok' | 'error';
  provider: string;
  summaryText: string | null;
  reason?: string;
}

export interface ResearchSummaryProvider {
  readonly providerId: string;
  readonly isConfigured: boolean;
  summarize(request: ResearchSummaryRequest): Promise<ResearchSummaryResponse>;
}

export class DisabledAiResearchProvider implements ResearchSummaryProvider {
  readonly providerId = 'none';
  readonly isConfigured = false;

  async summarize(request: ResearchSummaryRequest): Promise<ResearchSummaryResponse> {
    return {
      status: 'deferred_no_provider',
      provider: this.providerId,
      summaryText: null,
      reason: `AI-ассистент для задачи «${request.task}» отложен до подключения авторизованного провайдера (Phase 6).`,
    };
  }
}

export function getResearchSummaryProvider(): ResearchSummaryProvider {
  return new DisabledAiResearchProvider();
}
