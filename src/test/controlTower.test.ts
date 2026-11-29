import { describe, it, expect } from 'vitest';
import { evaluateCustomerRisk, getCustomerProgress, calculateDaysDelayed } from '@/lib/riskEngine';
import { Customer, Milestone, Blocker } from '@/types/database';

const baseCustomer: Customer = {
  id: 'c1',
  name: 'Test Brand',
  onboarding_stage: 'Integration',
  onboarding_status: 'In Progress',
  risk_status: 'On Track',
  archived: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('Risk Engine & Progress Calculations', () => {
  it('classifies customer with no overdue milestones or blockers as On Track', () => {
    const res = evaluateCustomerRisk(baseCustomer, [], []);
    expect(res.riskStatus).toBe('On Track');
    expect(res.reasons).toContain('No overdue milestones or active blockers');
  });

  it('classifies customer with 1 overdue milestone as At Risk', () => {
    const ms: Milestone[] = [
      {
        id: 'm1',
        customer_id: 'c1',
        name: 'Setup',
        status: 'Overdue',
        priority: 'High',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ];
    const res = evaluateCustomerRisk(baseCustomer, ms, []);
    expect(res.riskStatus).toBe('At Risk');
    expect(res.reasons[0]).toContain('1 overdue milestone');
  });

  it('classifies customer with Critical unresolved blocker as Critical', () => {
    const blk: Blocker[] = [
      {
        id: 'b1',
        customer_id: 'c1',
        description: 'API key missing',
        category: 'Technical',
        dependency_type: 'Customer dependency',
        priority: 'Critical',
        status: 'Open',
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    ];
    const res = evaluateCustomerRisk(baseCustomer, [], blk);
    expect(res.riskStatus).toBe('Critical');
  });

  it('calculates milestone progress accurately', () => {
    const ms: Milestone[] = [
      {
        id: 'm1',
        customer_id: 'c1',
        name: 'M1',
        status: 'Completed',
        priority: 'Medium',
        created_at: '',
        updated_at: '',
      },
      {
        id: 'm2',
        customer_id: 'c1',
        name: 'M2',
        status: 'In Progress',
        priority: 'Medium',
        created_at: '',
        updated_at: '',
      },
    ];
    const progress = getCustomerProgress(ms);
    expect(progress.completed).toBe(1);
    expect(progress.total).toBe(2);
    expect(progress.percentage).toBe(50);
  });

  it('returns null daysDelayed when expected_completion_date is missing', () => {
    expect(calculateDaysDelayed(baseCustomer)).toBeNull();
  });
});
