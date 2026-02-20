/**
 * Timeline types aligned with backend API.
 * GET /documents/{id}/timeline returns { document_id, events }.
 */

export interface TimelineEvent {
  date: string;
  description: string;
  involved_parties: string[];
  significance: string;
}

export interface TimelineResponse {
  document_id: string;
  events: TimelineEvent[];
}
