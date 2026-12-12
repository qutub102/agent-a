import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APPLICATION_FIELD_OPTIONS,
  buildSchemaPromptForRole,
  FIELD_DISPLAY_LABELS,
  ROLE_ALLOWED_TABLES,
  ROLES,
  TRACKED_COMPLETENESS_FIELDS,
} from '../src/config/schemaMetadata.js';
import { runApmAgent } from '../src/agent/apmDataAgent.js';
import agentRoutes from '../src/routes/agentRoutes.js';

test('Schema metadata exposes expected roles and excludes application_verifications for non-admins', () => {
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.APM_ADMIN].has('application_verifications'), true);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.IT_HEAD].has('application_verifications'), false);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.PORTFOLIO_MANAGER].has('application_verifications'), false);

  assert.equal(ROLE_ALLOWED_TABLES[ROLES.APM_ADMIN].has('api_inventory_upload'), true);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.IT_HEAD].has('api_inventory_upload'), true);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.PORTFOLIO_MANAGER].has('api_inventory_upload'), true);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.APM_ADMIN].has('business_department'), true);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.IT_HEAD].has('business_department'), true);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.PORTFOLIO_MANAGER].has('business_department'), true);
  assert.equal(ROLE_ALLOWED_TABLES[ROLES.APM_ADMIN].has('application_api_inventory_uploads'), false);

  assert.deepEqual(APPLICATION_FIELD_OPTIONS.status, ['Draft', 'Submitted']);
  assert.deepEqual(APPLICATION_FIELD_OPTIONS.application_status, [
    'Live',
    'Under Construction',
    'On Hold',
    'Decommissioned',
  ]);
  assert.deepEqual(APPLICATION_FIELD_OPTIONS.application_developed_by, ['In-house', 'Third-party']);
  assert.deepEqual(APPLICATION_FIELD_OPTIONS.sso_enabled, [
    'Enabled',
    'Not Enabled',
    'Not Applicable',
  ]);
  assert.deepEqual(APPLICATION_FIELD_OPTIONS.verification_status, [
    'Verified',
    'Rejected',
    'Pending',
  ]);

  const itHeadPrompt = buildSchemaPromptForRole(ROLES.IT_HEAD);
  assert.equal(itHeadPrompt.includes('application_verifications'), false);
  assert.equal(itHeadPrompt.includes('application_form_details'), true);
});

test('Tracked completeness fields include last_dpdp_assessment_date and exclude system timestamps', () => {
  const cols = new Set(TRACKED_COMPLETENESS_FIELDS.map((f) => f.column));
  assert.equal(cols.has('last_dpdp_assessment_date'), true);
  assert.equal(cols.has('mfa_status'), true);
  assert.equal(cols.has('mfa_method'), true);
  assert.equal(cols.has('mfa_reason'), true);
  assert.equal(cols.has('created_at'), false);
  assert.equal(cols.has('updated_at'), false);
  assert.equal(cols.has('submitted_at'), false);
  assert.equal(cols.has('owner_name'), false);
  assert.equal(cols.has('owner_email'), false);

  const adminPrompt = buildSchemaPromptForRole(ROLES.APM_ADMIN);
  assert.equal(/\bowner_name\b/.test(adminPrompt), false);
  assert.equal(/\bowner_email\b/.test(adminPrompt), false);
  assert.equal(adminPrompt.includes('application_business_owners'), true);
  assert.equal(adminPrompt.includes('Verified, Rejected, Pending'), true);
  assert.equal((APPLICATION_FIELD_OPTIONS as Record<string, unknown>).owning_business, undefined);
  assert.equal(adminPrompt.includes('Brand and Marketing'), false);

  for (const field of TRACKED_COMPLETENESS_FIELDS) {
    assert.ok(FIELD_DISPLAY_LABELS[field.column], `Missing display label for ${field.column}`);
  }
});

test('Agent and Express router export cleanly', () => {
  assert.equal(typeof runApmAgent, 'function');
  assert.equal(typeof agentRoutes, 'function');
});
