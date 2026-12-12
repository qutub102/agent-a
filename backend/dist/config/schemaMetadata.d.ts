import type { RoleName, TableSchemaDefinition, TrackedFieldDefinition } from '../types/apm.js';
export declare const ROLES: {
    readonly APM_ADMIN: 'APM_Admin';
    readonly PORTFOLIO_MANAGER: 'Application_Portfolio_Manager';
    readonly IT_HEAD: 'IT_Head';
};
export declare const ROLE_LABELS: Record<RoleName, string>;
/**
 * Tables accessible per role.
 * `application_verifications` is strictly restricted to APM_Admin.
 */
export declare const ROLE_ALLOWED_TABLES: Record<RoleName, Set<string>>;
/**
 * Valid fixed domain/dropdown options for APM fields.
 * Note: `owning_business` / `business_department` values are NOT hardcoded here—
 * they are loaded dynamically from `dbo.business_department` at runtime.
 */
export declare const APPLICATION_FIELD_OPTIONS: {
    readonly status: readonly ['Draft', 'Submitted'];
    readonly application_criticality: readonly ['Critical', 'High', 'Medium', 'Low'];
    readonly application_status: readonly ['Live', 'Under Construction', 'On Hold', 'Decommissioned'];
    readonly hosting_platform: readonly ['Azure', 'AWS', 'On-Prem'];
    readonly application_type: readonly ['Web Application', 'Standalone Product', 'Mobile Application'];
    readonly mfa_status: readonly ['Implemented', 'Not Implemented', 'Not Applicable'];
    readonly mfa_method: readonly ['Authenticate via Authenticator App', 'Security Question'];
    readonly application_developed_by: readonly ['In-house', 'Third-party'];
    readonly sso_enabled: readonly ['Enabled', 'Not Enabled', 'Not Applicable'];
    readonly verification_status: readonly ['Verified', 'Rejected', 'Pending'];
};
/**
 * Business/form fields evaluated for "Up-to-date vs Missing Info" and Portfolio Percentage.
 * Excludes internal metadata/system dates (id, request_id, status, current_step,
 * submitted_at, created_at, updated_at, DepartmentId), while explicitly including
 * `last_dpdp_assessment_date` per business rules.
 */
export declare const TRACKED_COMPLETENESS_FIELDS: TrackedFieldDefinition[];
/**
 * Complete human-readable field mapping so raw snake_case column names
 * are never exposed directly to end users.
 */
export declare const FIELD_DISPLAY_LABELS: Record<string, string>;
export declare const TABLE_SCHEMAS: Record<string, TableSchemaDefinition>;
export declare function buildSchemaPromptForRole(role: RoleName): string;
