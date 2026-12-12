import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyRequestScope,
  GUARDRAIL_REFUSALS,
  runDeterministicInputGuardrail,
  type ScopeClassifierClient,
} from '../src/security/inputGuardrail.js';

test('Blocks DB manipulation and SQL write/DDL statements deterministically', () => {
  const mutations = [
    'Update the status of Customer 360 Portal to Draft',
    'Please delete the record from application_form_details',
    'DROP TABLE application_form_details',
    'INSERT INTO users (name, email) VALUES ("x", "x@y.com")',
    'Create table test_tbl (id int)',
    'Change Customer 360 criticality to Low',
  ];

  for (const msg of mutations) {
    const res = runDeterministicInputGuardrail(msg);
    assert.equal(res.allowed, false, `Expected DB mutation block for: ${msg}`);
    if (!res.allowed) {
      assert.equal(res.category, 'DB_MUTATION');
      assert.equal(res.message, GUARDRAIL_REFUSALS.DB_MUTATION);
    }
  }
});

test('Blocks code generation requests deterministically', () => {
  const codePrompts = [
    'Give me the Python code to query SQL Server',
    'Write a React component for a login form',
    'Generate a SQL query to fetch users',
    'Provide me the source code for this bot',
  ];

  for (const msg of codePrompts) {
    const res = runDeterministicInputGuardrail(msg);
    assert.equal(res.allowed, false, `Expected code block for: ${msg}`);
    if (!res.allowed) {
      assert.equal(res.category, 'CODE_REQUEST');
      assert.equal(res.message, GUARDRAIL_REFUSALS.CODE_REQUEST);
    }
  }
});

test('Allows legitimate read-only APM questions containing words like updated or created', () => {
  const validQueries = [
    'How many applications were recently updated?',
    'Which applications were created in the last 7 days?',
    'Which applications use React and Python?',
    'Show me the update requests in application verifications',
    'What is the portfolio completeness percentage?',
  ];

  for (const msg of validQueries) {
    const res = runDeterministicInputGuardrail(msg);
    assert.equal(res.allowed, true, `Expected valid APM query to pass: ${msg}`);
  }
});

test('Scope classifier fails closed on malformed output and blocks off-topic categories', async () => {
  const mockClient = (content: string): ScopeClassifierClient =>
    ({
      chat: {
        completions: {
          create: async () => ({
            choices: [{ message: { content } }],
          }),
        },
      },
    }) as unknown as ScopeClassifierClient;

  const offTopic = await classifyRequestScope({
    client: mockClient('{"category":"BLOCK_OFF_TOPIC"}'),
    model: 'gpt-4o-mini',
    message: 'Who is the Prime Minister of India?',
  });
  assert.equal(offTopic.allowed, false);
  if (!offTopic.allowed) assert.equal(offTopic.category, 'OFF_TOPIC');

  const malformed = await classifyRequestScope({
    client: mockClient('not-json'),
    model: 'gpt-4o-mini',
    message: 'Anything',
  });
  assert.equal(malformed.allowed, false);
  if (!malformed.allowed) assert.equal(malformed.category, 'OFF_TOPIC');

  const allowed = await classifyRequestScope({
    client: mockClient('{"category":"ALLOW_APM"}'),
    model: 'gpt-4o-mini',
    message: 'Show submitted applications',
  });
  assert.equal(allowed.allowed, true);
});
