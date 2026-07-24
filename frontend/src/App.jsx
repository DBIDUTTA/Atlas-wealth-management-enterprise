import React, { useState } from 'react';
import Header from './components/Header';
import MarketTicker from './components/MarketTicker';
import Sidebar from './components/Sidebar';
import DashboardView from './views/DashboardView';
import CRMView from './views/CRMView';
import OMSView from './views/OMSView';
import AICopilotView from './views/AICopilotView';
import LoginView from './components/LoginView';
import PaymentView from './components/PaymentView';
import BrokerView from './components/BrokerView';
import ModuleView from './views/ModuleView';
import ClientPortalView from './views/ClientPortalView';

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [activeTenant, setActiveTenant] = useState('Apex Capital Private Wealth');
  const [activeView, setActiveView] = useState('dashboard');

  if (user?.role === 'client') {
    return <ClientPortalView user={user} onLogout={() => { localStorage.clear(); setUser(null); }} />;
  }

  const renderCurrentView = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView setActiveView={setActiveView} />;
      case 'crm':
        return <CRMView />;
      case 'oms':
        return <OMSView />;
      case 'portfolios':
      case 'market':
      case 'research':
      case 'proposals':
      case 'risk':
      case 'compliance':
      case 'simulation':
      case 'reports':
      case 'audit':
      case 'admin':
        return <ModuleView moduleKey={activeView} />;
      case 'ai_copilot':
        return <AICopilotView />;
      case 'payments':
        return <PaymentView />;
      case 'brokers':
        return <BrokerView />;
      default:
        return <ModuleView moduleKey={activeView} />;
    }
  };

  if (!user) return <LoginView onLogin={setUser} />;
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#07090e' }}>
      {/* Top Header */}
      <Header 
        activeTenant={activeTenant} 
        setActiveTenant={setActiveTenant} 
        activeView={activeView}
        setActiveView={setActiveView}
      />

      {/* Live Market Ticker */}
      <MarketTicker />

      {/* Main Workspace Body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar activeView={activeView} setActiveView={setActiveView} />

        <main style={{ flex: 1, padding: '20px', overflowY: 'auto', height: 'calc(100vh - 90px)' }}>
          {renderCurrentView()}
        </main>
      </div>
    </div>
  );
}
