import { TRACKED_COMPLETENESS_FIELDS } from '../config/schemaMetadata.js';
import type {
  ApplicationCompletenessResult,
  ApplicationCompletenessRow,
  PortfolioCompletenessReport,
  TrackedFieldDefinition,
} from '../types/apm.js';

const FIELD_MAP: Record<string, TrackedFieldDefinition> = Object.fromEntries(
  TRACKED_COMPLETENESS_FIELDS.map((f) => [f.column, f])
);

const CORE_REQUIRED_COLUMNS: readonly string[] = [
  'application_name',
  'application_description',
  'application_criticality',
  'application_status',
  'user_base',
  'owning_business',
  'application_business_owners',
  'hosting_platform',
  'application_type',
  'application_technology',
  'personal_data_processing',
  'accessible_over_internet',
  'application_developed_by',
  'last_dpdp_assessment_date',
  'nda_with_partners',
  'sso_enabled',
];

export function isValueMissing(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'string' && val.trim() === '') return true;
  return false;
}

/**
 * Returns the list of applicable required fields for an application record
 * based on conditional APM validation rules:
 * - Application URL is mandatory only when Operational Status is 'Live'
 *   (optional for 'Under Construction', 'On Hold', 'Decommissioned').
 * - MFA Status is mandatory when Operational Status is 'Live'.
 * - When MFA Status is 'Implemented', MFA Method is mandatory (MFA Reason is not).
 * - When MFA Status is 'Not Implemented' or 'Not Applicable', MFA Reason is mandatory (MFA Method is not).
 */
export function getRequiredFieldsForApplication(
  row: ApplicationCompletenessRow
): TrackedFieldDefinition[] {
  const required = CORE_REQUIRED_COLUMNS.map((col) => FIELD_MAP[col]).filter(
    (f): f is TrackedFieldDefinition => Boolean(f)
  );

  const appStatus = String(row.application_status || '').trim().toLowerCase();
  const mfaStatus = String(row.mfa_status || '').trim().toLowerCase();

  if (appStatus === 'live') {
    if (FIELD_MAP.application_url) required.push(FIELD_MAP.application_url);
    if (FIELD_MAP.mfa_status) required.push(FIELD_MAP.mfa_status);
  }

  if (mfaStatus === 'implemented') {
    if (FIELD_MAP.mfa_method) required.push(FIELD_MAP.mfa_method);
  } else if (mfaStatus === 'not implemented' || mfaStatus === 'not applicable') {
    if (FIELD_MAP.mfa_reason) required.push(FIELD_MAP.mfa_reason);
  }

  return required;
}

export function isMfaCompliant(row: ApplicationCompletenessRow): boolean {
  const mfaStatus = String(row.mfa_status || '').trim().toLowerCase();
  if (mfaStatus === 'implemented') {
    return !isValueMissing(row.mfa_method);
  }
  if (mfaStatus === 'not implemented' || mfaStatus === 'not applicable') {
    return !isValueMissing(row.mfa_reason);
  }
  return false;
}

export function evaluateApplicationCompleteness(
  row: ApplicationCompletenessRow
): ApplicationCompletenessResult {
  const requiredFields = getRequiredFieldsForApplication(row);
  const missingFields: string[] = [];

  for (const field of requiredFields) {
    if (isValueMissing(row[field.column])) {
      missingFields.push(field.label);
    }
  }

  const totalApplicableFields = requiredFields.length;
  const filledFieldsCount = totalApplicableFields - missingFields.length;
  const isSubmitted = String(row.status || '').trim().toLowerCase() === 'submitted';
  const isUpToDate = isSubmitted && missingFields.length === 0;
  const completenessPercentage =
    totalApplicableFields > 0
      ? Number(((filledFieldsCount / totalApplicableFields) * 100).toFixed(1))
      : 0;

  return {
    requestId: row.request_id,
    applicationName: String(row.application_name || '(Unnamed Application)'),
    operationalStatus: String(row.application_status || 'Not Specified'),
    mfaCompliant: isMfaCompliant(row),
    isUpToDate,
    filledFieldsCount,
    totalApplicableFields,
    completenessPercentage,
    missingFieldsCount: missingFields.length,
    missingFields,
  };
}

export function evaluatePortfolioCompleteness(
  rows: ApplicationCompletenessRow[],
  { includeDrafts = false }: { includeDrafts?: boolean } = {}
): PortfolioCompletenessReport {
  let totalFilledAcrossPortfolio = 0;
  let totalApplicableAcrossPortfolio = 0;
  let upToDateCount = 0;

  const applications = rows.map((row) => {
    const evaluated = evaluateApplicationCompleteness(row);
    totalFilledAcrossPortfolio += evaluated.filledFieldsCount;
    totalApplicableAcrossPortfolio += evaluated.totalApplicableFields;
    if (evaluated.isUpToDate) upToDateCount++;
    return evaluated;
  });

  const totalApplications = applications.length;
  const portfolioCompletenessPercentage =
    totalApplicableAcrossPortfolio > 0
      ? Number(((totalFilledAcrossPortfolio / totalApplicableAcrossPortfolio) * 100).toFixed(1))
      : 0;
  const upToDateApplicationPercentage =
    totalApplications > 0
      ? Number(((upToDateCount / totalApplications) * 100).toFixed(1))
      : 0;

  return {
    summary: {
      totalApplications,
      upToDateApplications: upToDateCount,
      applicationsWithMissingInfo: totalApplications - upToDateCount,
      portfolioCompletenessPercentage,
      upToDateApplicationPercentage,
      scope: includeDrafts ? 'All Applications (including Drafts)' : 'Active Portfolio',
    },
    applications,
  };
}
