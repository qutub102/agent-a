import type { ApplicationCompletenessResult, ApplicationCompletenessRow, PortfolioCompletenessReport, TrackedFieldDefinition } from '../types/apm.js';
export declare function isValueMissing(val: unknown): boolean;
/**
 * Returns the list of applicable required fields for an application record
 * based on conditional APM validation rules:
 * - Application URL is mandatory only when Operational Status is 'Live'
 *   (optional for 'Under Construction', 'On Hold', 'Decommissioned').
 * - MFA Status is mandatory when Operational Status is 'Live'.
 * - When MFA Status is 'Implemented', MFA Method is mandatory (MFA Reason is not).
 * - When MFA Status is 'Not Implemented' or 'Not Applicable', MFA Reason is mandatory (MFA Method is not).
 */
export declare function getRequiredFieldsForApplication(row: ApplicationCompletenessRow): TrackedFieldDefinition[];
export declare function isMfaCompliant(row: ApplicationCompletenessRow): boolean;
export declare function evaluateApplicationCompleteness(row: ApplicationCompletenessRow): ApplicationCompletenessResult;
export declare function evaluatePortfolioCompleteness(rows: ApplicationCompletenessRow[], { includeDrafts }?: {
    includeDrafts?: boolean;
}): PortfolioCompletenessReport;
