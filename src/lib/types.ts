export type InputType = "email" | "username" | "phone" | "name" | "domain";

export type ScanDepth = "quick" | "standard" | "deep";

export type Confidence = "high" | "medium" | "low";

export type Severity = "critical" | "high" | "medium" | "low";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export interface SocialResult {
  platform: string;
  url: string;
  exists: boolean;
  profileData?: {
    displayName?: string;
    bio?: string;
    avatar?: string;
    followers?: number;
    joinDate?: string;
    lastActive?: string;
    publicRepos?: number;
  };
  confidence: Confidence;
  icon?: string;
}

export interface BreachResult {
  source: string;
  breachDate: string;
  dataExposed: string[];
  severity: Severity;
  recordCount?: number;
  description: string;
}

export interface WebMention {
  url: string;
  title: string;
  snippet: string;
  source: string;
  date?: string;
}

export interface MetadataResult {
  type: "whois" | "dns" | "pgp" | "gravatar" | "corporate";
  title: string;
  data: Record<string, string | string[] | number | boolean | undefined>;
  source: string;
}

export interface ScanProgress {
  module: string;
  status: "running" | "completed" | "failed";
  message: string;
  timestamp: number;
  results?: Partial<SearchResults>;
}

export interface SearchResults {
  query: string;
  inputType: InputType;
  scanDepth: ScanDepth;
  timestamp: number;
  exposureScore: number;
  riskLevel: RiskLevel;
  social: SocialResult[];
  breaches: BreachResult[];
  webMentions: WebMention[];
  metadata: MetadataResult[];
  usernameVariations?: string[];
  recommendations: string[];
  modulesCompleted: string[];
  modulesFailed: string[];
}
