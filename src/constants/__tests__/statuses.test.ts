import { describe, expect, it } from 'vitest';
import { PROSPECT_STATUSES } from '../statuses';

describe('PROSPECT_STATUSES', () => {
  it('contains the exact 9 statuses in the exact required order', () => {
    expect(PROSPECT_STATUSES.map((s) => s.label)).toEqual([
      'New Lead',
      'Contacted',
      'Interested',
      'Invited',
      'Confirmed',
      'Visited',
      'Application',
      'Inducted',
      'Not Interested',
    ]);
  });

  it('has unique database values', () => {
    const values = PROSPECT_STATUSES.map((s) => s.value);
    expect(new Set(values).size).toBe(9);
  });
});
