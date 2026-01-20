
import React, { useEffect, useState } from 'react';
import { MemoryRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './views/Home';
import AdminDashboard from './views/AdminDashboard';
import EventDetail from './views/EventDetail';
import JudgeLogin from './views/JudgeLogin';
import JudgeDashboard from './views/JudgeDashboard';
import JudgeInterface from './views/JudgeInterface';
import PublicScoreboard from './views/PublicScoreboard';
import AdminGuard from './components/AdminGuard';
import { fetchCloudData, subscribeToUpdates } from './services/db';

const App: React.FC = () => {
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    // Initial Hydration
    fetchCloudData().then(() => setIsHydrated(true));

    // Real-time Global Sync
    const unsubscribe = subscribeToUpdates(() => {
      // Data is auto-updated in cachedState by the subscriber
    });

    return () => unsubscribe();
  }, []);

  return (
    <Router>
      <Layout>
        {!isHydrated && (
          <div className="fixed inset-0 bg-black z-[9999] flex items-center justify-center">
             <div className="text-center space-y-4">
                <div className="w-12 h-12 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Connecting to Cloud Registry...</p>
             </div>
          </div>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          
          {/* Protected Admin Routes */}
          <Route path="/admin" element={
            <AdminGuard>
              <AdminDashboard />
            </AdminGuard>
          } />
          <Route path="/admin/event/:id" element={
            <AdminGuard>
              <EventDetail />
            </AdminGuard>
          } />

          <Route path="/judge-login" element={<JudgeLogin />} />
          <Route path="/judge-portal/:code" element={<JudgeDashboard />} />
          <Route path="/judge/:eventId/:judgeId" element={<JudgeInterface />} />
          <Route path="/public" element={<PublicScoreboard />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
