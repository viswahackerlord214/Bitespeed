import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  GanttChartSquare,
  AlertTriangle,
  CalendarRange,
  BarChart3,
  Eye,
  Settings,
  Database,
  Menu,
  X,
  FlaskConical,
  Gauge,
  Building2,
} from 'lucide-react';
import { useData } from '@/context/DataContext';

export type NavRoute =
  | 'overview'
  | 'customers'
  | 'milestones'
  | 'blockers'
  | 'roadmap'
  | 'capacity'
  | 'analytics'
  | 'customer-preview'
  | 'settings';

interface LayoutProps {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: NavRoute; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'milestones', label: 'Milestones & Gantt', icon: GanttChartSquare },
  { id: 'blockers', label: 'Blockers & Escalations', icon: AlertTriangle },
  { id: 'roadmap', label: '30-Day Roadmap', icon: CalendarRange },
  { id: 'capacity', label: 'Capacity & Scale', icon: Gauge },
  { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
];

export const Layout: React.FC<LayoutProps> = ({ activeRoute, onNavigate, children }) => {
  const { persistenceMode, hasDemoData, clearAllData } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: NavRoute) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 w-64">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-sm">
            BS
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-900 leading-tight">BiteSpeed</div>
            <div className="text-[11px] font-medium text-slate-500">Onboarding Control Tower</div>
          </div>
        </div>
        <button
          className="lg:hidden p-1 text-slate-400 hover:text-slate-600"
          onClick={() => setMobileOpen(false)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Operations
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4 pb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Portal & System
        </div>
        <button
          onClick={() => handleNav('customer-preview')}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeRoute === 'customer-preview'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <Eye
            className={`w-4 h-4 ${
              activeRoute === 'customer-preview' ? 'text-indigo-600' : 'text-slate-400'
            }`}
          />
          <span>Customer View Preview</span>
        </button>
        <button
          onClick={() => handleNav('settings')}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
            activeRoute === 'settings'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
          }`}
        >
          <Settings
            className={`w-4 h-4 ${
              activeRoute === 'settings' ? 'text-indigo-600' : 'text-slate-400'
            }`}
          />
          <span>Data Import & Settings</span>
        </button>
      </nav>

      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-slate-50 border border-slate-200/70">
          <Database className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-700 truncate">
              {persistenceMode === 'supabase' ? 'Supabase PostgreSQL' : 'Local Persistence Mode'}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {persistenceMode === 'supabase' ? 'Connected' : 'Browser localStorage'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-semibold text-slate-800">
              {NAV_ITEMS.find((i) => i.id === activeRoute)?.label ||
                (activeRoute === 'customer-preview'
                  ? 'Customer View Preview'
                  : 'Data Import & Settings')}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Role Switcher: Company vs Client */}
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
              <button
                onClick={() => handleNav(activeRoute === 'customer-preview' ? 'overview' : activeRoute)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  activeRoute !== 'customer-preview'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Company View</span>
              </button>
              <button
                onClick={() => handleNav('customer-preview')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                  activeRoute === 'customer-preview'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Client View</span>
              </button>
            </div>
            {hasDemoData && (
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                <FlaskConical className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Isolated Demo Data Active</span>
                <button
                  onClick={clearAllData}
                  className="underline hover:text-amber-950 ml-1"
                  title="Clear demo data"
                >
                  Clear
                </button>
              </div>
            )}
            <button
              onClick={() => handleNav('settings')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 transition-colors"
            >
              Import CSV
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
