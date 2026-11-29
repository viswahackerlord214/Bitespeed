export type OnboardingStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Blocked'
  | 'Completed'
  | 'Delayed';

export type RiskStatus = 'On Track' | 'At Risk' | 'Critical';

export type MilestoneStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Blocked'
  | 'Completed'
  | 'Overdue';

export type Priority = 'Low' | 'Medium' | 'High' | 'Critical';

export type DependencyType =
  | 'Internal dependency'
  | 'Customer dependency'
  | 'External dependency';

export type BlockerStatus = 'Open' | 'In Progress' | 'Resolved' | 'Escalated';

export type RoadmapPhase =
  | 'Phase 1: Days 1–7'
  | 'Phase 2: Days 8–14'
  | 'Phase 3: Days 15–21'
  | 'Phase 4: Days 22–30';

export interface SourceReference {
  id: string;
  file_name: string;
  source_type: string;
  source_location?: string;
  description?: string;
  record_count: number;
  imported_at: string;
  created_at: string;
}

export interface Customer {
  id: string;
  account_id?: string;
  name: string;
  segment?: string;
  industry?: string;
  location?: string;
  plan_stack?: string;
  initial_plan_value_inr?: number;
  onboarding_stage: string;
  onboarding_status: OnboardingStatus;
  risk_status: RiskStatus;
  sla_status?: string;
  risk_reason?: string;
  start_date?: string;
  expected_completion_date?: string;
  actual_completion_date?: string;
  assigned_owner?: string;
  next_step_owner?: string;
  next_step_due_date?: string;
  next_action?: string;
  last_customer_update?: string;
  next_customer_update?: string;
  escalation_count?: number;
  readiness_status?: string;
  conversion_status?: string;
  review_call_completed?: string;
  current_blocker?: string;
  trial_converted?: boolean | null;
  archived: boolean;
  source_reference_id?: string;
  is_demo?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  customer_id: string;
  name: string;
  description?: string;
  owner?: string;
  responsible_team?: string;
  start_date?: string;
  due_date?: string;
  completed_at?: string;
  status: MilestoneStatus;
  priority: Priority;
  notes?: string;
  is_proposed?: boolean;
  created_at: string;
  updated_at: string;
}

export interface MilestoneDependency {
  id: string;
  milestone_id: string;
  depends_on_milestone_id: string;
}

export interface EscalationEntry {
  date: string;
  note: string;
  escalated_by?: string;
}

export interface Blocker {
  id: string;
  customer_id: string;
  milestone_id?: string;
  description: string;
  category: string;
  dependency_type: DependencyType;
  owner?: string;
  team?: string;
  priority: Priority;
  due_date?: string;
  status: BlockerStatus;
  resolution_notes?: string;
  escalation_history?: EscalationEntry[];
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  customer_id?: string;
  activity_type: string;
  description: string;
  source_reference?: string;
  created_at: string;
}

export interface Communication {
  id: string;
  customer_id: string;
  channel: string;
  summary: string;
  communication_date: string;
  next_follow_up_date?: string;
  source_reference?: string;
  created_at: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  description?: string;
  phase: RoadmapPhase;
  start_day: number;
  end_day: number;
  owner?: string;
  status: MilestoneStatus;
  priority: Priority;
  expected_outcome?: string;
  is_proposed: boolean;
  created_at: string;
  updated_at: string;
}

export interface RoadmapDependency {
  id: string;
  task_id: string;
  depends_on_task_id: string;
}

export interface AppDatabase {
  customers: Customer[];
  milestones: Milestone[];
  milestone_dependencies: MilestoneDependency[];
  blockers: Blocker[];
  activities: Activity[];
  communications: Communication[];
  roadmap_tasks: RoadmapTask[];
  roadmap_dependencies: RoadmapDependency[];
  source_references: SourceReference[];
}
