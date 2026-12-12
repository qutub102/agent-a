import assert from 'node:assert/strict';
import test from 'node:test';
import type { ApplicationCompletenessRow } from '../src/types/apm.js';
import {
  evaluateApplicationCompleteness,
  evaluatePortfolioCompleteness,
  isMfaCompliant,
} from '../src/utils/completeness.js';

function makeCompleteLiveRow(
  overrides: Partial<ApplicationCompletenessRow> = {}
): ApplicationCompletenessRow {
  return {
    request_id: 'REQ-TEST-1',
    status: 'Submitted',
    application_name: 'Test Portal',
    application_description: 'Test description',
    application_criticality: 'High',
    application_status: 'Live',
    application_url: 'https://test.enterprise.com',
    user_base: '500 Users',
    owning_business: 'Retail Banking',
    application_business_owners: 'Priya Nair (priya.nair@enterprise.com)',
    hosting_platform: 'Azure',
    application_type: 'Web Application',
    application_technology: 'React, Node.js',
    mfa_status: 'Implemented',
    mfa_method: 'Authenticate via Authenticator App',
    mfa_reason: null,
    personal_data_processing: 'Yes',
    accessible_over_internet: 'Yes',
    application_developed_by: 'In-house',
    last_dpdp_assessment_date: '2026-10-15',
    nda_with_partners: 'Yes',
    sso_enabled: 'Enabled',
    ...overrides,
  };
}

test('Live app with Implemented MFA, MFA Method, and NULL MFA Reason is 100% up-to-date', () => {
  const res = evaluateApplicationCompleteness(makeCompleteLiveRow());
  assert.equal(res.isUpToDate, true);
  assert.equal(res.completenessPercentage, 100);
  assert.deepEqual(res.missingFields, []);
});

test('Live app missing Application URL or MFA Status is flagged as missing info', () => {
  const missingUrl = evaluateApplicationCompleteness(
    makeCompleteLiveRow({ application_url: null })
  );
  assert.equal(missingUrl.isUpToDate, false);
  assert.ok(missingUrl.missingFields.includes('Application URL'));

  const missingMfa = evaluateApplicationCompleteness(
    makeCompleteLiveRow({ mfa_status: null, mfa_method: null })
  );
  assert.equal(missingMfa.isUpToDate, false);
  assert.ok(missingMfa.missingFields.includes('MFA Status'));
});

test('Under Construction, On Hold, and Decommissioned apps do not require Application URL or MFA Status', () => {
  for (const opStatus of ['Under Construction', 'On Hold', 'Decommissioned']) {
    const res = evaluateApplicationCompleteness(
      makeCompleteLiveRow({
        application_status: opStatus,
        application_url: null,
        mfa_status: null,
        mfa_method: null,
        mfa_reason: null,
      })
    );
    assert.equal(res.isUpToDate, true, `Expected ${opStatus} without URL/MFA to be up-to-date`);
    assert.equal(res.completenessPercentage, 100);
  }
});

test('MFA Implemented requires MFA Method; Not Implemented or Not Applicable requires MFA Reason', () => {
  const implNoMethod = evaluateApplicationCompleteness(
    makeCompleteLiveRow({ mfa_status: 'Implemented', mfa_method: null })
  );
  assert.equal(implNoMethod.isUpToDate, false);
  assert.equal(implNoMethod.mfaCompliant, false);
  assert.deepEqual(implNoMethod.missingFields, ['MFA Method']);

  const notImplNoReason = evaluateApplicationCompleteness(
    makeCompleteLiveRow({ mfa_status: 'Not Implemented', mfa_method: null, mfa_reason: null })
  );
  assert.equal(notImplNoReason.isUpToDate, false);
  assert.equal(notImplNoReason.mfaCompliant, false);
  assert.deepEqual(notImplNoReason.missingFields, ['MFA Reason']);

  const notImplWithReason = evaluateApplicationCompleteness(
    makeCompleteLiveRow({
      mfa_status: 'Not Implemented',
      mfa_method: null,
      mfa_reason: 'Exempt pending SSO migration',
    })
  );
  assert.equal(notImplWithReason.isUpToDate, true);
  assert.equal(notImplWithReason.mfaCompliant, true);
  assert.equal(notImplWithReason.completenessPercentage, 100);

  const notApplicableWithReason = evaluateApplicationCompleteness(
    makeCompleteLiveRow({
      mfa_status: 'Not Applicable',
      mfa_method: null,
      mfa_reason: 'Internal batch service without interactive login',
    })
  );
  assert.equal(notApplicableWithReason.isUpToDate, true);
  assert.equal(notApplicableWithReason.mfaCompliant, true);
  assert.equal(isMfaCompliant({ mfa_status: 'Implemented', mfa_method: 'Security Question' }), true);

  const notApplicableNoReason = evaluateApplicationCompleteness(
    makeCompleteLiveRow({ mfa_status: 'Not Applicable', mfa_method: null, mfa_reason: null })
  );
  assert.equal(notApplicableNoReason.isUpToDate, false);
  assert.deepEqual(notApplicableNoReason.missingFields, ['MFA Reason']);
});

test('Portfolio completeness aggregates conditional field counts accurately', () => {
  const rows: ApplicationCompletenessRow[] = [
    makeCompleteLiveRow({ request_id: 'A1', application_name: 'App One' }),
    makeCompleteLiveRow({
      request_id: 'A2',
      application_name: 'App Two',
      application_status: 'On Hold',
      application_url: null,
      mfa_status: null,
      mfa_method: null,
    }),
    makeCompleteLiveRow({
      request_id: 'A3',
      application_name: 'App Three',
      application_url: null,
    }),
  ];

  const report = evaluatePortfolioCompleteness(rows);
  assert.equal(report.summary.totalApplications, 3);
  assert.equal(report.summary.upToDateApplications, 2);
  assert.equal(report.summary.applicationsWithMissingInfo, 1);
  assert.ok(report.summary.portfolioCompletenessPercentage > 95);
  assert.equal(report.summary.scope, 'Active Portfolio');
});
