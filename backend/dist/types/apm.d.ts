export type RoleName = 'APM_Admin' | 'Application_Portfolio_Manager' | 'IT_Head';
export interface AuthenticatedUser {
    id?: number;
    name: string;
    email: string;
    role: RoleName;
    department?: string | null;
    is_active?: boolean;
}
export interface ChatHistoryMessage {
    role: 'user' | 'assistant';
    content: string;
}
export interface AgentResult {
    reply: string;
    blockedByGuardrail?: string;
}
export interface SqlInputParam {
    name: string;
    type?: unknown;
    value: string | number | boolean | null | undefined;
}
export interface TrackedFieldDefinition {
    column: string;
    label: string;
}
export interface TableSchemaDefinition {
    description: string;
    columns: string[];
}
export interface ApplicationCompletenessRow {
    request_id?: string | null;
    application_name?: string | null;
    status?: string | null;
    application_status?: string | null;
    mfa_status?: string | null;
    mfa_method?: string | null;
    mfa_reason?: string | null;
    [key: string]: unknown;
}
export interface ApplicationCompletenessResult {
    requestId: string | null | undefined;
    applicationName: string;
    operationalStatus: string;
    mfaCompliant: boolean;
    isUpToDate: boolean;
    filledFieldsCount: number;
    totalApplicableFields: number;
    completenessPercentage: number;
    missingFieldsCount: number;
    missingFields: string[];
}
export interface PortfolioCompletenessSummary {
    totalApplications: number;
    upToDateApplications: number;
    applicationsWithMissingInfo: number;
    portfolioCompletenessPercentage: number;
    upToDateApplicationPercentage: number;
    scope: string;
}
export interface PortfolioCompletenessReport {
    summary: PortfolioCompletenessSummary;
    applications: ApplicationCompletenessResult[];
}
