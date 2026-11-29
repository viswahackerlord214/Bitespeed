import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  Activity,
  AppDatabase,
  Blocker,
  Communication,
  Customer,
  Milestone,
  RoadmapTask,
  SourceReference,
} from '@/types/database';
import { INITIAL_PROPOSED_ROADMAP } from '@/lib/proposedRoadmap';
import { createDemoDatabase } from '@/lib/demoData';
import { fetchAndParseMasterCsv } from '@/lib/masterCsvLoader';
import { evaluateCustomerRisk } from '@/lib/riskEngine';
import { isSupabaseConfigured } from '@/lib/supabase';

const STORAGE_KEY = 'bitespeed_control_tower_db_v1';

const EMPTY_DB: AppDatabase = {
  customers: [],
  milestones: [],
  milestone_dependencies: [],
  blockers: [],
  activities: [],
  communications: [],
  roadmap_tasks: INITIAL_PROPOSED_ROADMAP,
  roadmap_dependencies: [],
  source_references: [],
};

function loadInitialDb(): AppDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_DB;
    const parsed = JSON.parse(raw) as AppDatabase;
    return {
      ...EMPTY_DB,
      ...parsed,
      roadmap_tasks:
        parsed.roadmap_tasks && parsed.roadmap_tasks.length > 0
          ? parsed.roadmap_tasks
          : INITIAL_PROPOSED_ROADMAP,
    };
  } catch {
    return EMPTY_DB;
  }
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).substring(2, 11) + '-' + Date.now();
}

interface DataContextValue {
  db: AppDatabase;
  persistenceMode: 'supabase' | 'local';
  hasDemoData: boolean;
  loadDemoData: () => void;
  reloadMasterCsv: () => Promise<void>;
  clearAllData: () => void;
  addCustomer: (customer: Omit<Customer, 'id' | 'created_at' | 'updated_at' | 'archived' | 'risk_status'>) => Customer;
  updateCustomer: (id: string, updates: Partial<Customer>) => void;
  archiveCustomer: (id: string) => void;
  importCustomers: (
    records: Omit<Customer, 'id' | 'created_at' | 'updated_at' | 'archived' | 'risk_status'>[],
    sourceInfo: { fileName: string; sourceType: string; description?: string }
  ) => { imported: number; skippedDuplicates: number };
  addMilestone: (milestone: Omit<Milestone, 'id' | 'created_at' | 'updated_at'>) => Milestone;
  updateMilestone: (id: string, updates: Partial<Milestone>) => void;
  deleteMilestone: (id: string) => void;
  addBlocker: (blocker: Omit<Blocker, 'id' | 'created_at' | 'updated_at'>) => Blocker;
  updateBlocker: (id: string, updates: Partial<Blocker>) => void;
  addCommunication: (comm: Omit<Communication, 'id' | 'created_at'>) => void;
  addRoadmapTask: (task: Omit<RoadmapTask, 'id' | 'created_at' | 'updated_at'>) => void;
  updateRoadmapTask: (id: string, updates: Partial<RoadmapTask>) => void;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(loadInitialDb);

  const reloadMasterCsv = useCallback(async () => {
    try {
      const masterDb = await fetchAndParseMasterCsv();
      setDb(masterDb);
    } catch (err) {
      console.error('Failed to load master CSV:', err);
    }
  }, []);

  useEffect(() => {
    if (db.customers.length === 0) {
      reloadMasterCsv();
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.error('Failed to persist database to localStorage:', err);
    }
  }, [db]);

  const recalculateRisks = useCallback((nextDb: AppDatabase): AppDatabase => {
    const updatedCustomers = nextDb.customers.map((c) => {
      const custMilestones = nextDb.milestones.filter((m) => m.customer_id === c.id);
      const custBlockers = nextDb.blockers.filter((b) => b.customer_id === c.id);
      const assessment = evaluateCustomerRisk(c, custMilestones, custBlockers);
      if (assessment.riskStatus !== c.risk_status) {
        return { ...c, risk_status: assessment.riskStatus, updated_at: new Date().toISOString() };
      }
      return c;
    });
    return { ...nextDb, customers: updatedCustomers };
  }, []);

  const loadDemoData = useCallback(() => {
    setDb(recalculateRisks(createDemoDatabase()));
  }, [recalculateRisks]);

  const clearAllData = useCallback(() => {
    setDb({
      ...EMPTY_DB,
      roadmap_tasks: INITIAL_PROPOSED_ROADMAP,
    });
  }, []);

  const addCustomer: DataContextValue['addCustomer'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const newCustomer: Customer = {
        ...input,
        id: generateId(),
        archived: false,
        risk_status: 'On Track',
        created_at: now,
        updated_at: now,
      };
      const activity: Activity = {
        id: generateId(),
        customer_id: newCustomer.id,
        activity_type: 'Customer Added',
        description: `Added customer ${newCustomer.name}`,
        created_at: now,
      };
      setDb((prev) =>
        recalculateRisks({
          ...prev,
          customers: [newCustomer, ...prev.customers],
          activities: [activity, ...prev.activities],
        })
      );
      return newCustomer;
    },
    [recalculateRisks]
  );

  const updateCustomer: DataContextValue['updateCustomer'] = useCallback(
    (id, updates) => {
      const now = new Date().toISOString();
      setDb((prev) => {
        const target = prev.customers.find((c) => c.id === id);
        if (!target) return prev;
        const updated = prev.customers.map((c) =>
          c.id === id ? { ...c, ...updates, updated_at: now } : c
        );
        const activities = [...prev.activities];
        if (updates.onboarding_status && updates.onboarding_status !== target.onboarding_status) {
          activities.unshift({
            id: generateId(),
            customer_id: id,
            activity_type: 'Status Change',
            description: `${target.name} status changed from ${target.onboarding_status} to ${updates.onboarding_status}`,
            created_at: now,
          });
        }
        return recalculateRisks({ ...prev, customers: updated, activities });
      });
    },
    [recalculateRisks]
  );

  const archiveCustomer: DataContextValue['archiveCustomer'] = useCallback((id) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      customers: prev.customers.map((c) =>
        c.id === id ? { ...c, archived: true, updated_at: now } : c
      ),
    }));
  }, []);

  const importCustomers: DataContextValue['importCustomers'] = useCallback(
    (records, sourceInfo) => {
      const now = new Date().toISOString();
      const sourceId = generateId();
      let imported = 0;
      let skippedDuplicates = 0;

      setDb((prev) => {
        const existingNames = new Set(prev.customers.map((c) => c.name.trim().toLowerCase()));
        const newCustomers: Customer[] = [];
        const newActivities: Activity[] = [];

        for (const rec of records) {
          const normalized = rec.name.trim().toLowerCase();
          if (!normalized || existingNames.has(normalized)) {
            skippedDuplicates++;
            continue;
          }
          existingNames.add(normalized);
          const cust: Customer = {
            ...rec,
            id: generateId(),
            archived: false,
            risk_status: 'On Track',
            source_reference_id: sourceId,
            created_at: now,
            updated_at: now,
          };
          newCustomers.push(cust);
          imported++;
        }

        const sourceRef: SourceReference = {
          id: sourceId,
          file_name: sourceInfo.fileName,
          source_type: sourceInfo.sourceType,
          description: sourceInfo.description,
          record_count: imported,
          imported_at: now,
          created_at: now,
        };

        if (imported > 0) {
          newActivities.push({
            id: generateId(),
            activity_type: 'CSV Import',
            description: `Imported ${imported} customer(s) from ${sourceInfo.fileName}`,
            source_reference: sourceInfo.fileName,
            created_at: now,
          });
        }

        return recalculateRisks({
          ...prev,
          customers: [...newCustomers, ...prev.customers],
          source_references: [sourceRef, ...prev.source_references],
          activities: [...newActivities, ...prev.activities],
        });
      });

      return { imported, skippedDuplicates };
    },
    [recalculateRisks]
  );

  const addMilestone: DataContextValue['addMilestone'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const newMs: Milestone = {
        ...input,
        id: generateId(),
        created_at: now,
        updated_at: now,
      };
      setDb((prev) => {
        const cust = prev.customers.find((c) => c.id === input.customer_id);
        const activity: Activity = {
          id: generateId(),
          customer_id: input.customer_id,
          activity_type: 'Milestone Created',
          description: `Added milestone "${newMs.name}" for ${cust?.name ?? 'customer'}`,
          created_at: now,
        };
        return recalculateRisks({
          ...prev,
          milestones: [newMs, ...prev.milestones],
          activities: [activity, ...prev.activities],
        });
      });
      return newMs;
    },
    [recalculateRisks]
  );

  const updateMilestone: DataContextValue['updateMilestone'] = useCallback(
    (id, updates) => {
      const now = new Date().toISOString();
      setDb((prev) => {
        const target = prev.milestones.find((m) => m.id === id);
        if (!target) return prev;
        const completedAt =
          updates.status === 'Completed' && target.status !== 'Completed'
            ? now
            : updates.status && updates.status !== 'Completed'
            ? undefined
            : target.completed_at;

        const updatedMilestones = prev.milestones.map((m) =>
          m.id === id ? { ...m, ...updates, completed_at: completedAt, updated_at: now } : m
        );
        const activities = [...prev.activities];
        if (updates.status && updates.status !== target.status) {
          const cust = prev.customers.find((c) => c.id === target.customer_id);
          activities.unshift({
            id: generateId(),
            customer_id: target.customer_id,
            activity_type:
              updates.status === 'Completed' ? 'Milestone Completed' : 'Milestone Updated',
            description: `Milestone "${target.name}" (${cust?.name ?? 'Customer'}) marked ${updates.status}`,
            created_at: now,
          });
        }
        return recalculateRisks({ ...prev, milestones: updatedMilestones, activities });
      });
    },
    [recalculateRisks]
  );

  const deleteMilestone: DataContextValue['deleteMilestone'] = useCallback(
    (id) => {
      setDb((prev) =>
        recalculateRisks({
          ...prev,
          milestones: prev.milestones.filter((m) => m.id !== id),
          milestone_dependencies: prev.milestone_dependencies.filter(
            (d) => d.milestone_id !== id && d.depends_on_milestone_id !== id
          ),
        })
      );
    },
    [recalculateRisks]
  );

  const addBlocker: DataContextValue['addBlocker'] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const newBlocker: Blocker = {
        ...input,
        id: generateId(),
        created_at: now,
        updated_at: now,
      };
      setDb((prev) => {
        const cust = prev.customers.find((c) => c.id === input.customer_id);
        const activity: Activity = {
          id: generateId(),
          customer_id: input.customer_id,
          activity_type: 'Blocker Created',
          description: `Logged ${input.priority} blocker for ${cust?.name ?? 'customer'}: ${input.description}`,
          created_at: now,
        };
        return recalculateRisks({
          ...prev,
          blockers: [newBlocker, ...prev.blockers],
          activities: [activity, ...prev.activities],
        });
      });
      return newBlocker;
    },
    [recalculateRisks]
  );

  const updateBlocker: DataContextValue['updateBlocker'] = useCallback(
    (id, updates) => {
      const now = new Date().toISOString();
      setDb((prev) => {
        const target = prev.blockers.find((b) => b.id === id);
        if (!target) return prev;
        const updatedBlockers = prev.blockers.map((b) =>
          b.id === id ? { ...b, ...updates, updated_at: now } : b
        );
        const activities = [...prev.activities];
        if (updates.status && updates.status !== target.status) {
          const cust = prev.customers.find((c) => c.id === target.customer_id);
          activities.unshift({
            id: generateId(),
            customer_id: target.customer_id,
            activity_type:
              updates.status === 'Resolved'
                ? 'Blocker Resolved'
                : updates.status === 'Escalated'
                ? 'Escalation'
                : 'Blocker Updated',
            description: `Blocker for ${cust?.name ?? 'customer'} marked ${updates.status}`,
            created_at: now,
          });
        }
        return recalculateRisks({ ...prev, blockers: updatedBlockers, activities });
      });
    },
    [recalculateRisks]
  );

  const addCommunication: DataContextValue['addCommunication'] = useCallback((comm) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      communications: [{ ...comm, id: generateId(), created_at: now }, ...prev.communications],
    }));
  }, []);

  const addRoadmapTask: DataContextValue['addRoadmapTask'] = useCallback((task) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      roadmap_tasks: [
        ...prev.roadmap_tasks,
        { ...task, id: generateId(), created_at: now, updated_at: now },
      ],
    }));
  }, []);

  const updateRoadmapTask: DataContextValue['updateRoadmapTask'] = useCallback((id, updates) => {
    const now = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      roadmap_tasks: prev.roadmap_tasks.map((t) =>
        t.id === id ? { ...t, ...updates, updated_at: now } : t
      ),
    }));
  }, []);

  const hasDemoData = db.customers.some((c) => c.is_demo);

  return (
    <DataContext.Provider
      value={{
        db,
        persistenceMode: isSupabaseConfigured ? 'supabase' : 'local',
        hasDemoData,
        loadDemoData,
        reloadMasterCsv,
        clearAllData,
        addCustomer,
        updateCustomer,
        archiveCustomer,
        importCustomers,
        addMilestone,
        updateMilestone,
        deleteMilestone,
        addBlocker,
        updateBlocker,
        addCommunication,
        addRoadmapTask,
        updateRoadmapTask,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used within a DataProvider');
  }
  return ctx;
}
