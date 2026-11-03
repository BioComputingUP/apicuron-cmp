export type DecisionStatus = 'Granted' | 'Revoked';

export interface ConsentDecisionRow {
  orcid: string;
  clauseIdentifier: string;
  clauseName: string;
  status: DecisionStatus;
  date: Date;
}

/** Shape returned by GET /consent (admin only). */
export interface ApiUserDecision {
  clause: { identifier: string; name?: string; description?: string } | null;
  /** 1 = granted, 0 = revoked */
  status: number;
  timestamp: string | number;
}

export interface ApiUserConsentData {
  user: { orcid: string };
  decisions: ApiUserDecision[];
}

export interface ConsentResponse {
  data: ApiUserConsentData[];
}

export interface UserConsentSummary {
  orcid: string;
  decisions: ConsentDecisionRow[];
  lastActivity: Date | null;
}
