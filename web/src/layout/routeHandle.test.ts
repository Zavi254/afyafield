import { describe, expect, it } from 'vitest';
import { backTargetFor } from './routeHandle';

const household = { backTo: '/households/:id', backLabel: 'Back to household' };
const viaClient = {
  backTo: '/households/:householdId',
  backLabel: 'Back to household',
  backVia: 'client' as const,
};

describe('backTargetFor', () => {
  it('fills route params into a static pattern', () => {
    expect(backTargetFor(household, { id: 'abc' }, undefined)).toEqual({
      to: '/households/abc',
      label: 'Back to household',
    });
  });

  it("uses the record's household for client and visit routes", () => {
    expect(backTargetFor(viaClient, { id: 'client-1' }, 'house-9')).toEqual({
      to: '/households/house-9',
      label: 'Back to household',
    });
  });

  it('falls back to the households list while the household is unknown or missing', () => {
    expect(backTargetFor(viaClient, { id: 'client-1' }, undefined)).toEqual({
      to: '/',
      label: 'Back to households',
    });
  });

  it('has no target when the route declares none', () => {
    expect(backTargetFor({}, {}, undefined).to).toBeUndefined();
  });
});
