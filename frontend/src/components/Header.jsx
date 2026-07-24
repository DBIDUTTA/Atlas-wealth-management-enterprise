import React, { useState } from 'react';
import { Shield, Bell, Building2, User, Search, Bot } from 'lucide-react';

export default function Header({ activeTenant, setActiveTenant, activeView, setActiveView }) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  return (
    <header style={{
      height: '60px',
      background: 'rgba(15, 23, 42, 0.9)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid var(--border-color)',
      padding: '0 20px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      {/* Brand & Organization Switcher */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 12px rgba(59, 130, 246, 0.5)'
          }}>
            <Shield size={20} color="white" />
          </div>
          <div>
            <h1 style={{ fontSize: '1.05rem', fontWeight: 700, letterSpacing: '-0.02em', background: 'linear-gradient(to right, #ffffff, #94a3b8)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              ATLAS WEALTH
            </h1>
            <span style={{ fontSize: '0.65rem', color: '#38bdf8', fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              ENTERPRISE OS
            </span>
          </div>
        </div>

        {/* Tenant Selector */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '6px 12px',
          background: 'rgba(30, 41, 59, 0.6)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          marginLeft: '12px'
        }}>
          <Building2 size={14} color="#94a3b8" />
          <select 
            value={activeTenant}
            onChange={(e) => setActiveTenant(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#f8fafc',
              fontWeight: 500,
              fontSize: '0.85rem',
              cursor: 'pointer',
              outline: 'none'
            }}
          >
            <option value="Apex Capital Private Wealth" style={{ background: '#0f172a' }}>Apex Capital (Org ID: org_01)</option>
            <option value="Meridian Investment Bank" style={{ background: '#0f172a' }}>Meridian Bank (Org ID: org_02)</option>
            <option value="Vanguard Family Office" style={{ background: '#0f172a' }}>Vanguard Family Office (Org ID: org_03)</option>
          </select>
          <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>MULTI-TENANT ENFORCED</span>
        </div>
      </div>

      {/* Global Search & Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <div style={{
          position: 'relative',
          width: '280px',
          display: 'flex',
          alignItems: 'center'
        }}>
          <Search size={16} color="#64748b" style={{ position: 'absolute', left: '12px' }} />
          <input 
            type="text"
            placeholder="Search clients, trades, portfolios..."
            style={{
              width: '100%',
              padding: '7px 12px 7px 36px',
              background: 'rgba(30, 41, 59, 0.5)',
              border: '1px solid var(--border-color)',
              borderRadius: '8px',
              color: '#f8fafc',
              fontSize: '0.85rem',
              outline: 'none'
            }}
          />
        </div>

        {/* AI Assistant Quick Toggle */}
        <button 
          onClick={() => setActiveView('ai_copilot')}
          style={{
            background: activeView === 'ai_copilot' ? 'rgba(139, 92, 246, 0.2)' : 'rgba(30, 41, 59, 0.6)',
            border: activeView === 'ai_copilot' ? '1px solid #8b5cf6' : '1px solid var(--border-color)',
            padding: '7px 14px',
            borderRadius: '8px',
            color: activeView === 'ai_copilot' ? '#c084fc' : '#e2e8f0',
            fontWeight: 500,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <Bot size={16} color="#a855f7" />
          <span>AI Copilot</span>
        </button>

        {/* Notifications Button */}
        <div style={{ position: 'relative' }}>
          <button 
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            style={{
              background: 'rgba(30, 41, 59, 0.6)',
              border: '1px solid var(--border-color)',
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#cbd5e1',
              position: 'relative'
            }}
          >
            <Bell size={18} />
            <span style={{
              position: 'absolute',
              top: '6px',
              right: '6px',
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#ef4444'
            }} />
          </button>

          {notificationsOpen && (
            <div className="glass-panel" style={{
              position: 'absolute',
              right: 0,
              top: '46px',
              width: '320px',
              padding: '16px',
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 600 }}>Compliance Alerts</h4>
                <span className="badge badge-red">2 New</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem' }}>
                <div style={{ padding: '8px', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '6px', borderLeft: '3px solid #ef4444' }}>
                  <strong>Margin Breach Alert:</strong> Client CLT-9011 exceeded 25% sector cap in IT.
                </div>
                <div style={{ padding: '8px', background: 'rgba(245, 158, 11, 0.1)', borderRadius: '6px', borderLeft: '3px solid #f59e0b' }}>
                  <strong>Trade Approval Required:</strong> Order TRD-8809 awaiting manager sign-off.
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingLeft: '8px', borderLeft: '1px solid var(--border-color)' }}>
          <div style={{
            width: '34px',
            height: '34px',
            borderRadius: '50%',
            background: '#1e293b',
            border: '1px solid var(--border-accent)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <User size={18} color="#60a5fa" />
          </div>
          <div>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#f8fafc' }}>Debidutta P.</div>
            <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Senior Wealth Advisor</div>
          </div>
        </div>
      </div>
    </header>
  );
}
