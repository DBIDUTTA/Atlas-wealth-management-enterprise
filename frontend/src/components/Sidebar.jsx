import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  PieChart, 
  ShoppingCart, 
  ShieldAlert, 
  FileCheck2, 
  Activity, 
  BookOpen, 
  FileSpreadsheet, 
  Bot, 
  Sliders, 
  FileText, 
  History, 
  Settings, CreditCard, Landmark
} from 'lucide-react';

const menuItems = [
  { id: 'dashboard', label: 'Executive Dashboard', icon: LayoutDashboard },
  { id: 'crm', label: 'Advisor CRM & Clients', icon: Users },
  { id: 'portfolios', label: 'Household Portfolios', icon: PieChart },
  { id: 'oms', label: 'Order Management (OMS)', icon: ShoppingCart },
  { id: 'risk', label: 'Pre-Trade Risk Engine', icon: ShieldAlert },
  { id: 'compliance', label: 'Compliance Center', icon: FileCheck2 },
  { id: 'market', label: 'Live Market Monitor', icon: Activity },
  { id: 'research', label: 'Research Workspace', icon: BookOpen },
  { id: 'proposals', label: 'Proposals & Sim Engine', icon: FileSpreadsheet },
  { id: 'ai_copilot', label: 'AI Wealth Copilot', icon: Bot },
  { id: 'simulation', label: 'What-If Simulation', icon: Sliders },
  { id: 'reports', label: 'Client Performance Reports', icon: FileText },
  { id: 'audit', label: 'Audit Trail & Compliance Logs', icon: History },
  { id: 'admin', label: 'Tenant Admin & API Keys', icon: Settings },
  { id: 'payments', label: 'Client Payments', icon: CreditCard },
  { id: 'brokers', label: 'Broker & Demat', icon: Landmark },
];

export default function Sidebar({ activeView, setActiveView }) {
  return (
    <aside style={{
      width: '260px',
      background: '#090d16',
      borderRight: '1px solid var(--border-color)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      padding: '16px 12px',
      height: 'calc(100vh - 90px)',
      overflowY: 'auto'
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ padding: '0 12px 12px 12px', fontSize: '0.7rem', fontWeight: 600, color: '#64748b', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          ENTERPRISE MODULES
        </div>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveView(item.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '10px 14px',
                borderRadius: '8px',
                border: 'none',
                background: isActive ? 'linear-gradient(90deg, rgba(59, 130, 246, 0.2), rgba(59, 130, 246, 0.05))' : 'transparent',
                color: isActive ? '#60a5fa' : '#94a3b8',
                fontWeight: isActive ? 600 : 500,
                fontSize: '0.85rem',
                cursor: 'pointer',
                textAlign: 'left',
                borderLeft: isActive ? '3px solid #3b82f6' : '3px solid transparent',
                transition: 'all 0.15s ease'
              }}
            >
              <Icon size={18} color={isActive ? '#3b82f6' : '#64748b'} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Footer Info */}
      <div style={{
        padding: '12px',
        background: 'rgba(30, 41, 59, 0.3)',
        borderRadius: '8px',
        border: '1px solid rgba(255, 255, 255, 0.05)',
        marginTop: '20px'
      }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#e2e8f0' }}>System Health: Normal</div>
        <div style={{ fontSize: '0.7rem', color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10b981' }} />
          WebSocket Connected (5ms)
        </div>
      </div>
    </aside>
  );
}
