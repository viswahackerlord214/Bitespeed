import { Blocker, Customer, Milestone, RiskStatus } from '@/types/database';
import { differenceInDays, isValid, parseISO, startOfDay } from 'date-fns';

export interface RiskAssessment {
  riskStatus: RiskStatus;
  reasons: string[];
  daysDelayed: number | null;
}

export function safeParseDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  return isValid(parsed) ? parsed : null;
}

export function calculateDaysDelayed(customer: Customer): number | null {
  if (customer.onboarding_status === 'Completed') return 0;
  const expected = safeParseDate(customer.expected_completion_date);
  if (!expected) return null;
  const today = startOfDay(new Date());
  const diff = differenceInDays(today, startOfDay(expected));
  return diff > 0 ? diff : 0;
}

export function evaluateCustomerRisk(
  customer: Customer,
  milestones: Milestone[],
  blockers: Blocker[]
): RiskAssessment {
  if (customer.onboarding_status === 'Completed') {
    return {
      riskStatus: 'On Track',
      reasons: ['Onboarding completed'],
      daysDelayed: 0,
    };
  }

  const reasons: string[] = [];
  const today = startOfDay(new Date());
  const daysDelayed = calculateDaysDelayed(customer);

  const overdueMilestones = milestones.filter((m) => {
    if (m.status === 'Completed') return false;
    if (m.status === 'Overdue') return true;
    const due = safeParseDate(m.due_date);
    return due ? differenceInDays(today, startOfDay(due)) > 0 : false;
  });

  const activeBlockers = blockers.filter((b) => b.status !== 'Resolved');
  const criticalBlockers = activeBlockers.filter(
    (b) => b.priority === 'Critical' || b.status === 'Escalated'
  );

  if (daysDelayed !== null && daysDelayed > 7) {
    reasons.push(`Expected completion overdue by ${daysDelayed} days`);
  } else if (daysDelayed !== null && daysDelayed > 0) {
    reasons.push(`Expected completion overdue by ${daysDelayed} day(s)`);
  }

  if (criticalBlockers.length > 0) {
    reasons.push(`${criticalBlockers.length} critical/escalated unresolved blocker(s)`);
  } else if (activeBlockers.length > 0) {
    reasons.push(`${activeBlockers.length} unresolved blocker(s)`);
  }

  if (overdueMilestones.length >= 2) {
    reasons.push(`${overdueMilestones.length} overdue milestones`);
  } else if (overdueMilestones.length === 1) {
    reasons.push(`1 overdue milestone (${overdueMilestones[0].name})`);
  }

  if (customer.onboarding_status === 'Blocked') {
    reasons.push('Customer onboarding status is Blocked');
  }

  let riskStatus: RiskStatus = 'On Track';
  if (
    criticalBlockers.length > 0 ||
    (daysDelayed !== null && daysDelayed > 7) ||
    overdueMilestones.length >= 2 ||
    customer.onboarding_status === 'Blocked'
  ) {
    riskStatus = 'Critical';
  } else if (
    activeBlockers.length > 0 ||
    (daysDelayed !== null && daysDelayed > 0) ||
    overdueMilestones.length === 1 ||
    customer.onboarding_status === 'Delayed'
  ) {
    riskStatus = 'At Risk';
  }

  if (reasons.length === 0) {
    reasons.push('No overdue milestones or active blockers');
  }

  return { riskStatus, reasons, daysDelayed };
}

export function getCustomerProgress(milestones: Milestone[]): {
  completed: number;
  total: number;
  percentage: number | null;
} {
  if (milestones.length === 0) {
    return { completed: 0, total: 0, percentage: null };
  }
  const completed = milestones.filter((m) => m.status === 'Completed').length;
  return {
    completed,
    total: milestones.length,
    percentage: Math.round((completed / milestones.length) * 100),
  };
}
