import React, { useState } from 'react';
import { DataProvider } from '@/context/DataContext';
import { Layout, NavRoute } from '@/components/Layout';
import { OverviewPage } from '@/pages/OverviewPage';
import { CustomersPage } from '@/pages/CustomersPage';
import { MilestonesPage } from '@/pages/MilestonesPage';
import { BlockersPage } from '@/pages/BlockersPage';
import { RoadmapPage } from '@/pages/RoadmapPage';
import { CapacityPage } from '@/pages/CapacityPage';
import { AnalyticsPage } from '@/pages/AnalyticsPage';
import { CustomerPreviewPage } from '@/pages/CustomerPreviewPage';
import { SettingsPage } from '@/pages/SettingsPage';

export const App: React.FC = () => {
  const [route, setRoute] = useState<NavRoute>('overview');

  return (
    <DataProvider>
      <Layout activeRoute={route} onNavigate={setRoute}>
        {route === 'overview' && <OverviewPage onNavigate={setRoute} />}
        {route === 'customers' && <CustomersPage />}
        {route === 'milestones' && <MilestonesPage />}
        {route === 'blockers' && <BlockersPage />}
        {route === 'roadmap' && <RoadmapPage />}
        {route === 'capacity' && <CapacityPage />}
        {route === 'analytics' && <AnalyticsPage />}
        {route === 'customer-preview' && <CustomerPreviewPage />}
        {route === 'settings' && <SettingsPage />}
      </Layout>
    </DataProvider>
  );
};

export default App;
