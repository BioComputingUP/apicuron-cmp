export interface ConsentDecisionRow {
  orcid: string;
  clauseName: string;
  status: string;
  date: Date;
}

export interface UserDecision {
  clause: { title?: string; identifier?: string };
  status: string;
  timestamp: number;
}

export interface UserConsentData {
  user: { orcid: string };
  decisions: UserDecision[];
}

export interface ConsentResponse {
  data: UserConsentData[];
}
