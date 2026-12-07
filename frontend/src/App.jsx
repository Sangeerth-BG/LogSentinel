import React, { useState, useEffect } from 'react';
import { api, getAuthToken, setAuthToken, removeAuthToken, getStoredUser, setStoredUser, removeStoredUser } from './api';

import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import DashboardView from './components/DashboardView';
import ServersView from './components/ServersView';
import UploadView from './components/UploadView';
import LogExplorerView from './components/LogExplorerView';
import AlertsView from './components/AlertsView';
import IncidentsView from './components/IncidentsView';
import ResponseView from './components/ResponseView';
import ReportsView from './components/ReportsView';
import AdminView from './components/AdminView';
import AuthView from './components/AuthView';

export default function App() {
  const [token, setToken] = useState(getAuthToken());
  const [user, setUser] = useState(getStoredUser());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedServer, setSelectedServer] = useState('');
  const [selectedIncidentId, setSelectedIncidentId] = useState(null);

  const [servers, setServers] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(false);

  // Handle session expiration event
  useEffect(() => {
    const handleAuthExpired = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('ls-auth-expired', handleAuthExpired);
    return () => window.removeEventListener('ls-auth-expired', handleAuthExpired);
  }, []);

  const handleAuthSuccess = (newToken, newUser) => {
    setAuthToken(newToken);
    setStoredUser(newUser);
    setToken(newToken);
    setUser(newUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    removeAuthToken();
    removeStoredUser();
    setToken(null);
    setUser(null);
  };

  const fetchData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [serversRes, summaryRes] = await Promise.all([
        api.getServers().catch(() => []),
        api.getDashboard(selectedServer || undefined).catch(() => null)
      ]);
      setServers(serversRes || []);
      setSummary(summaryRes);
    } catch (err) {
      console.error('Data load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchData();
    }
  }, [token, selectedServer]);

  const handleSeedDemo = async () => {
    try {
      setLoading(true);
      await api.seedDemo();
      await fetchData();
      alert('Realistic multi-vector attack stream injected successfully!Detections and correlated incidents updated.');
    } catch (err) {
      alert(err.message || 'Failed to simulate demo attack.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectServerForUpload = (srvId) => {
    setSelectedServer(srvId);
    setActiveTab('upload');
  };

  const handleSelectIncident = (incId) => {
    setSelectedIncidentId(incId);
    setActiveTab('incidents');
  };

  if (!token) {
    return <AuthView onAuthSuccess={handleAuthSuccess} api={api} />;
  }

  return (
    <div className="app-container">
      {/* Fixed Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'incidents') setSelectedIncidentId(null);
        }}
        user={user}
        onLogout={handleLogout}
      />

      {/* Main Workspace Area */}
      <div className="main-content">
        <Topbar
          servers={servers}
          selectedServer={selectedServer}
          setSelectedServer={setSelectedServer}
          onSeedDemo={handleSeedDemo}
          onRefresh={fetchData}
          loading={loading}
          summary={summary}
        />

        <main className="page-wrapper">
          {activeTab === 'dashboard' && (
            <DashboardView
              summary={summary}
              onNavigate={setActiveTab}
              onSelectIncident={handleSelectIncident}
              loading={loading}
            />
          )}

          {activeTab === 'servers' && (
            <ServersView
              servers={servers}
              onRefresh={fetchData}
              onSelectServerForUpload={handleSelectServerForUpload}
              api={api}
            />
          )}

          {activeTab === 'upload' && (
            <UploadView
              servers={servers}
              selectedServer={selectedServer}
              onNavigate={setActiveTab}
              api={api}
              onUploadSuccess={fetchData}
            />
          )}

          {activeTab === 'logs' && (
            <LogExplorerView
              servers={servers}
              selectedServer={selectedServer}
              api={api}
            />
          )}

          {activeTab === 'alerts' && (
            <AlertsView
              servers={servers}
              selectedServer={selectedServer}
              onNavigate={setActiveTab}
              api={api}
            />
          )}

          {activeTab === 'incidents' && (
            <IncidentsView
              servers={servers}
              selectedIncidentId={selectedIncidentId}
              onClearSelectedIncident={() => setSelectedIncidentId(null)}
              onNavigate={setActiveTab}
              api={api}
            />
          )}

          {activeTab === 'response' && (
            <ResponseView api={api} />
          )}

          {activeTab === 'reports' && (
            <ReportsView api={api} user={user} />
          )}

          {activeTab === 'admin' && (
            <AdminView api={api} user={user} />
          )}
        </main>
      </div>
    </div>
  );
}
