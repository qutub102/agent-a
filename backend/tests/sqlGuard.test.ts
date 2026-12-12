import assert from 'node:assert/strict';
import test from 'node:test';
import { ROLES } from '../src/config/schemaMetadata.js';
import { RoleAccessError, SqlValidationError, validateAndScopeSql } from '../src/security/sqlGuard.js';

test('APM_Admin can query application_verifications and all tables', () => {
  const result = validateAndScopeSql(
    "SELECT request_id, application_name, status FROM application_verifications WHERE status = 'Pending'",
    ROLES.APM_ADMIN,
    'ananya.sharma@enterprise.com'
  );
  assert.match(result.sql, /SELECT request_id, application_name, status FROM application_verifications/);
  assert.deepEqual(result.params, []);
  assert.deepEqual(result.referencedTables, ['application_verifications']);
});

test('IT_Head is blocked from accessing application_verifications', () => {
  assert.throws(
    () =>
      validateAndScopeSql(
        'SELECT * FROM application_verifications',
        ROLES.IT_HEAD,
        'vikram.mehta@enterprise.com'
      ),
    RoleAccessError
  );
});

test('IT_Head can join application_form_details and application_implementation_partners (submitted-only by default)', () => {
  const result = validateAndScopeSql(
    'SELECT afd.application_name, p.name, p.company FROM application_form_details afd INNER JOIN application_implementation_partners p ON afd.request_id = p.request_id',
    ROLES.IT_HEAD,
    'vikram.mehta@enterprise.com'
  );
  assert.equal(result.params.length, 0);
  assert.match(result.sql, /LOWER\(status\) = 'submitted'/);
  assert.match(result.sql, /\[__scoped_afd\] afd INNER JOIN \[__scoped_aip\] p/);
  assert.deepEqual(result.referencedTables.sort(), [
    'application_form_details',
    'application_implementation_partners',
  ]);
});

test('Drafts are allowed for Admin/IT_Head only when allowDrafts is true', () => {
  const result = validateAndScopeSql(
    "SELECT application_name FROM application_form_details WHERE LOWER(status) = 'draft'",
    ROLES.APM_ADMIN,
    'ananya.sharma@enterprise.com',
    { allowDrafts: true }
  );
  assert.equal(
    result.sql,
    "SELECT application_name FROM application_form_details WHERE LOWER(status) = 'draft'"
  );
});

test('Application_Portfolio_Manager is blocked from application_verifications and users', () => {
  assert.throws(
    () =>
      validateAndScopeSql(
        'SELECT * FROM application_verifications',
        ROLES.PORTFOLIO_MANAGER,
        'priya.nair@enterprise.com'
      ),
    RoleAccessError
  );
  assert.throws(
    () =>
      validateAndScopeSql(
        'SELECT * FROM users',
        ROLES.PORTFOLIO_MANAGER,
        'priya.nair@enterprise.com'
      ),
    RoleAccessError
  );
});

test('Application_Portfolio_Manager queries receive deterministic ownership CTE scoping', () => {
  const result = validateAndScopeSql(
    'SELECT afd.application_name, p.company FROM dbo.application_form_details afd LEFT JOIN application_implementation_partners p ON afd.request_id = p.request_id',
    ROLES.PORTFOLIO_MANAGER,
    'priya.nair@enterprise.com'
  );

  assert.match(result.sql, /^WITH \[__owned_apps\] AS \(/);
  assert.match(result.sql, /\[__scoped_afd\] afd LEFT JOIN \[__scoped_aip\] p/);
  assert.deepEqual(result.params, [
    { name: 'currentUserEmail', value: 'priya.nair@enterprise.com' },
  ]);
});

test('Application_Portfolio_Manager query starting with WITH merges CTEs cleanly', () => {
  const result = validateAndScopeSql(
    "WITH react_apps AS (SELECT application_name FROM application_form_details WHERE application_technology LIKE '%React%') SELECT * FROM react_apps",
    ROLES.PORTFOLIO_MANAGER,
    'priya.nair@enterprise.com'
  );

  assert.match(result.sql, /^WITH \[__owned_apps\] AS \(/);
  assert.match(result.sql, /,\s*react_apps AS \(SELECT application_name FROM \[__scoped_afd\]/);
});

test('Application_Portfolio_Manager query on api_inventory_upload is ownership-scoped', () => {
  const result = validateAndScopeSql(
    'SELECT original_file_name FROM api_inventory_upload',
    ROLES.PORTFOLIO_MANAGER,
    'priya.nair@enterprise.com'
  );
  assert.match(result.sql, /FROM dbo\.api_inventory_upload u/);
  assert.match(result.sql, /SELECT original_file_name FROM \[__scoped_aaiu\]/);
});

test('Application_Portfolio_Manager can join owned apps with business_department using PascalCase columns', () => {
  const result = validateAndScopeSql(
    "SELECT afd.application_name, bd.DepartmentName FROM application_form_details afd LEFT JOIN business_department bd ON afd.DepartmentId = bd.DepartmentId WHERE bd.DepartmentName LIKE '%Marketing%'",
    ROLES.PORTFOLIO_MANAGER,
    'priya.nair@enterprise.com'
  );
  assert.match(result.sql, /\[__scoped_afd\] afd LEFT JOIN business_department bd/);
  assert.deepEqual(result.params, [
    { name: 'currentUserEmail', value: 'priya.nair@enterprise.com' },
  ]);
});

test('Rejects DML, DDL, comments, multiple statements, and system schemas', () => {
  const badQueries = [
    'DELETE FROM application_form_details',
    "UPDATE application_form_details SET status = 'Submitted'",
    'SELECT * FROM application_form_details; DROP TABLE users',
    'SELECT * FROM application_form_details -- bypass',
    'SELECT * FROM sys.tables',
    'SELECT * INTO temp_copy FROM application_form_details',
    "EXEC xp_cmdshell 'dir'",
  ];

  for (const q of badQueries) {
    assert.throws(
      () => validateAndScopeSql(q, ROLES.APM_ADMIN, 'ananya.sharma@enterprise.com'),
      (err: unknown) => err instanceof SqlValidationError || err instanceof RoleAccessError,
      `Expected query to fail: ${q}`
    );
  }
});

test('Rejects direct queries for owner_name and owner_email across all roles', () => {
  for (const role of [ROLES.APM_ADMIN, ROLES.IT_HEAD, ROLES.PORTFOLIO_MANAGER]) {
    assert.throws(
      () =>
        validateAndScopeSql(
          'SELECT application_name, owner_name, owner_email FROM application_form_details',
          role,
          'ananya.sharma@enterprise.com'
        ),
      RoleAccessError
    );
  }
});

test('String literals containing keywords like DELETE or -- do not cause false positives', () => {
  const result = validateAndScopeSql(
    "SELECT application_name FROM application_form_details WHERE application_description NOT LIKE '%DELETE -- test%'",
    ROLES.APM_ADMIN,
    'ananya.sharma@enterprise.com'
  );
  assert.match(result.sql, /NOT LIKE '%DELETE -- test%'/);
});
