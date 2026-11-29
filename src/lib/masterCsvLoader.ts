import Papa from 'papaparse';
import {
  AppDatabase,
  Blocker,
  Customer,
  DependencyType,
  Milestone,
  MilestoneStatus,
  OnboardingStatus,
  Priority,
  RiskStatus,
} from '@/types/database';
import { INITIAL_PROPOSED_ROADMAP } from './proposedRoadmap';

function mapRisk(riskCategory?: string): RiskStatus {
  if (riskCategory === 'Red') return 'Critical';
  if (riskCategory === 'Amber') return 'At Risk';
  return 'On Track';
}

function mapStatus(trialStatus?: string, riskCategory?: string): OnboardingStatus {
  if (trialStatus === 'Converted') return 'Completed';
  if (trialStatus === 'Stalled') return 'Blocked';
  if (trialStatus === 'Lost') return 'Delayed';
  if (riskCategory === 'Red') return 'Delayed';
  return 'In Progress';
}

function mapStage(row: Record<string, string>): string {
  if (row.trial_status === 'Converted') return 'CS Handoff';
  if (row.trial_status === 'Lost') return 'Closed / Lost';
  if (row.review_call_completed === 'Yes') return 'Commercial Decision';
  if (row.current_blocker && row.current_blocker !== 'None') {
    if (row.current_blocker.includes('WhatsApp') || row.current_blocker.includes('DNS')) {
      return 'Channel Integration';
    }
    if (row.current_blocker.includes('Training')) return 'Team Enablement';
    if (row.current_blocker.includes('Approval') || row.current_blocker.includes('Chatbot')) {
      return 'Channel Launch';
    }
    if (row.current_blocker.includes('Migration') || row.current_blocker.includes('Access')) {
      return 'Migration';
    }
  }
  return 'Trial Review';
}

function mapDependencyType(owner?: string): DependencyType {
  if (owner === 'Customer') return 'Customer dependency';
  if (owner === 'External Platform') return 'External dependency';
  return 'Internal dependency';
}

export async function fetchAndParseMasterCsv(): Promise<AppDatabase> {
  const res = await fetch('/data/master_onboarding.csv');
  if (!res.ok) {
    throw new Error('Failed to fetch master_onboarding.csv');
  }
  const text = await res.text();
  const parsed = Papa.parse<Record<string, string>>(text, {
    header: true,
    skipEmptyLines: true,
  });

  const now = new Date().toISOString();
  const sourceId = 'master-csv-source';
  const customers: Customer[] = [];
  const milestones: Milestone[] = [];
  const blockers: Blocker[] = [];

  parsed.data.forEach((row, idx) => {
    const id = row.account_id || `cust-${idx + 1}`;
    const start = row.trial_start_date || undefined;
    const due = row.next_step_due_date || row.initial_trial_end_date || undefined;

    const customer: Customer = {
      id,
      account_id: row.account_id,
      name: row.brand_name || row.account_id || `Account ${idx + 1}`,
      segment: row.segment || undefined,
      industry: row.brand_category || undefined,
      plan_stack: row.plan_stack || undefined,
      initial_plan_value_inr: row.initial_plan_value_inr
        ? Number(row.initial_plan_value_inr)
        : undefined,
      onboarding_stage: mapStage(row),
      onboarding_status: mapStatus(row.trial_status, row.risk_category),
      risk_status: mapRisk(row.risk_category),
      sla_status: row.sla_status || undefined,
      risk_reason: row.risk_reason || undefined,
      start_date: start,
      expected_completion_date: row.initial_trial_end_date || undefined,
      actual_completion_date: row.actual_trial_end_date || undefined,
      assigned_owner: row.onboarding_manager || undefined,
      next_step_owner: row.next_step_owner || undefined,
      next_step_due_date: row.next_step_due_date || undefined,
      next_action:
        row.current_blocker && row.current_blocker !== 'None'
          ? `Resolve: ${row.current_blocker}`
          : row.review_call_completed === 'No'
          ? 'Complete Trial Review Call'
          : 'Confirm Conversion / Handoff',
      last_customer_update: row.last_customer_update_date || undefined,
      next_customer_update: row.next_customer_update_date || undefined,
      escalation_count: row.escalation_count ? Number(row.escalation_count) : 0,
      readiness_status: row.product_adoption_status || undefined,
      conversion_status: row.conversion_status || undefined,
      review_call_completed: row.review_call_completed || undefined,
      current_blocker: row.current_blocker || 'None',
      trial_converted:
        row.conversion_status === 'Converted'
          ? true
          : row.conversion_status === 'Not Converted'
          ? false
          : null,
      archived: false,
      source_reference_id: sourceId,
      is_demo: false,
      created_at: now,
      updated_at: now,
    };
    customers.push(customer);

    // Derive applicable BiteSpeed milestones from CSV flags
    const addMs = (
      suffix: string,
      name: string,
      team: string,
      status: MilestoneStatus,
      priority: Priority = 'Medium'
    ) => {
      milestones.push({
        id: `${id}-${suffix}`,
        customer_id: id,
        name,
        owner: row.onboarding_manager || 'OM',
        responsible_team: team,
        start_date: start,
        due_date: due,
        status,
        priority,
        is_proposed: false,
        created_at: now,
        updated_at: now,
      });
    };

    if (row.whatsapp_setup_status && row.whatsapp_setup_status !== 'Not Applicable') {
      const waStatus: MilestoneStatus =
        row.whatsapp_setup_status === 'Live'
          ? 'Completed'
          : row.whatsapp_setup_status === 'Blocked'
          ? 'Blocked'
          : 'In Progress';
      addMs('wa', 'WhatsApp Channel Live', 'Implementation', waStatus, 'High');
    }

    if (row.email_verified && row.email_verified !== 'Not Applicable') {
      addMs(
        'dns',
        'Email DNS Verified',
        'Implementation',
        row.email_verified === 'Yes' ? 'Completed' : 'In Progress',
        'High'
      );
    }

    if (row.support_training_completed && row.support_training_completed !== 'Not Applicable') {
      addMs(
        'sup',
        'Support Team Training',
        'Support',
        row.support_training_completed === 'Yes' ? 'Completed' : 'Not Started',
        'Medium'
      );
    }

    if (row.marketing_training_completed && row.marketing_training_completed !== 'Not Applicable') {
      addMs(
        'mkt',
        'Marketing Training & First Journey',
        'Customer Success',
        row.marketing_training_completed === 'Yes' ? 'Completed' : 'Not Started',
        'Medium'
      );
    }

    if (row.chatbot_live && row.chatbot_live !== 'Not Applicable') {
      addMs(
        'bot',
        'AI Chatbot Live',
        'Implementation',
        row.chatbot_live === 'Yes' ? 'Completed' : 'In Progress',
        'High'
      );
    }

    if (row.current_blocker && row.current_blocker !== 'None') {
      const age = Number(row.blocker_age_days || 0);
      const esc = Number(row.escalation_count || 0);
      blockers.push({
        id: `${id}-blk`,
        customer_id: id,
        description: row.current_blocker,
        category: row.current_blocker.includes('WhatsApp')
          ? 'WhatsApp'
          : row.current_blocker.includes('DNS')
          ? 'Email / DNS'
          : row.current_blocker.includes('Payment')
          ? 'Billing'
          : 'Operations',
        dependency_type: mapDependencyType(row.blocker_owner),
        owner: row.next_step_owner || row.onboarding_manager,
        team: row.blocker_owner || 'Internal',
        priority: row.risk_category === 'Red' || age >= 7 ? 'Critical' : 'High',
        due_date: row.next_step_due_date || undefined,
        status: esc >= 2 ? 'Escalated' : 'Open',
        created_at: now,
        updated_at: now,
      });
    }
  });

  return {
    customers,
    milestones,
    milestone_dependencies: [],
    blockers,
    activities: [
      {
        id: 'act-master-load',
        activity_type: 'CSV Import',
        description: `Loaded ${customers.length} BiteSpeed trial accounts from Onboarding Tracker _ Bitespeed - Master.csv`,
        source_reference: 'Onboarding Tracker _ Bitespeed - Master.csv',
        created_at: now,
      },
    ],
    communications: [],
    roadmap_tasks: INITIAL_PROPOSED_ROADMAP,
    roadmap_dependencies: [],
    source_references: [
      {
        id: sourceId,
        file_name: 'Onboarding Tracker _ Bitespeed - Master.csv',
        source_type: 'Master CSV',
        source_location: '/data/master_onboarding.csv',
        description: 'Official BiteSpeed onboarding trial dataset',
        record_count: customers.length,
        imported_at: now,
        created_at: now,
      },
    ],
  };
}
