import assert from 'node:assert/strict';
import test from 'node:test';
import { findBestApplicationMatches, scoreApplicationName } from '../src/utils/fuzzyMatch.js';

const SAMPLE_APPS = [
  { request_id: 'REQ-APM-1001', application_name: 'Customer 360 Portal', status: 'Submitted' },
  { request_id: 'REQ-APM-1002', application_name: 'Wealth Advisory Suite', status: 'Submitted' },
  { request_id: 'REQ-APM-1003', application_name: 'PeopleHub HRMS', status: 'Submitted' },
  { request_id: 'REQ-APM-1004', application_name: 'Campus Talent Connect', status: 'Submitted' },
  { request_id: 'REQ-APM-1005', application_name: 'Treasury Liquidity Tracker', status: 'Draft' },
  { request_id: 'REQ-APM-1006', application_name: 'Employee Pulse Survey', status: 'Draft' },
];

test('Matches spaced or incomplete app names like "People Hub" -> "PeopleHub HRMS"', () => {
  const matches = findBestApplicationMatches('People Hub', SAMPLE_APPS);
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].item.application_name, 'PeopleHub HRMS');
  assert.ok(matches[0].score >= 0.9);
});

test('Matches typos like "Peple Hub" -> "PeopleHub HRMS"', () => {
  const matches = findBestApplicationMatches('Peple Hub', SAMPLE_APPS);
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].item.application_name, 'PeopleHub HRMS');
});

test('Matches non-contiguous tokens like "Wealth Suite" -> "Wealth Advisory Suite"', () => {
  const matches = findBestApplicationMatches('Wealth Suite', SAMPLE_APPS);
  assert.ok(matches.length >= 1);
  assert.equal(matches[0].item.application_name, 'Wealth Advisory Suite');
});

test('Matches partial names like "Customer 360" or "Campus Connect"', () => {
  assert.equal(
    findBestApplicationMatches('Customer 360', SAMPLE_APPS)[0].item.application_name,
    'Customer 360 Portal'
  );
  assert.equal(
    findBestApplicationMatches('Campus Connect', SAMPLE_APPS)[0].item.application_name,
    'Campus Talent Connect'
  );
});

test('Does not match completely unrelated application names', () => {
  const matches = findBestApplicationMatches('Zebra Quantum Blockchain', SAMPLE_APPS);
  assert.equal(matches.length, 0);
  assert.ok(scoreApplicationName('Zebra Quantum', 'PeopleHub HRMS') < 0.6);
});
