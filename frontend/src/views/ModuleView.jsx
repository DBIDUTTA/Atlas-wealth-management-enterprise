import { useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import {
  ComplianceScanResult,
  MarketOverview,
  ReportSummary,
  RiskCheckResult,
  SimulationResults,
  money,
} from '../components/ReadableResult';
const asArray = (value) => (Array.isArray(value) ? value : []);

const cardStyle = {
  padding: 16,
  borderRadius: 12,
  border: '1px solid rgba(255,255,255,0.06)',
  background: 'rgba(15, 23, 42, 0.55)',
};

function Table({ columns, rows, emptyText }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} style={{ textAlign: 'left', padding: '10px 8px', color: '#94a3b8', fontSize: '0.78rem', fontWeight: 600, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length ? rows.map((row, index) => (
            <tr key={row._id || index}>
              {columns.map((column) => (
                <td key={column.key} style={{ padding: '10px 8px', borderBottom: '1px solid rgba(255,255,255,0.05)', color: '#e2e8f0', fontSize: '0.88rem', verticalAlign: 'top' }}>
                  {column.render ? column.render(row) : String(row[column.key] ?? '—')}
                </td>
              ))}
            </tr>
          )) : (
            <tr><td colSpan={columns.length} style={{ padding: 16, color: '#94a3b8' }}>{emptyText}</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function ModuleView({ moduleKey }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payload, setPayload] = useState({});
  const [riskForm, setRiskForm] = useState({ portfolioId: '', symbol: 'RELIANCE', side: 'buy', quantity: 1, estimatedPrice: 3000 });
  const [simulationTradeForm, setSimulationTradeForm] = useState({ portfolioId: '', symbol: 'RELIANCE', side: 'buy', quantity: 1, price: 3000, assetClass: 'equity', sector: 'financials' });
  const [simulationProposalForm, setSimulationProposalForm] = useState({ investmentAmount: 100000, allocation: '[{"assetClass":"equity","targetPct":70},{"assetClass":"debt","targetPct":30}]' });
  const [reportForm, setReportForm] = useState({ type: 'portfolio_report', portfolioId: '', clientId: '', parameters: '{}' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      if (moduleKey === 'research') {
        const research = await api.get('/research?limit=50');
        setPayload({ research: asArray(research.data) });
      } else if (moduleKey === 'risk') {
        const [portfolios, alerts] = await Promise.all([
          api.get('/portfolios?limit=50'),
          api.get('/risk/alerts?limit=50&isResolved=false'),
        ]);
        const portfolioList = asArray(portfolios.data);
        setPayload({ portfolios: portfolioList, alerts: asArray(alerts.data) });
        setRiskForm((current) => ({ ...current, portfolioId: current.portfolioId || portfolioList[0]?._id || '' }));
        setSimulationTradeForm((current) => ({ ...current, portfolioId: current.portfolioId || portfolioList[0]?._id || '' }));
      } else if (moduleKey === 'compliance') {
        const [rules, alerts] = await Promise.all([
          api.get('/compliance/rules?limit=50'),
          api.get('/compliance/alerts?limit=50'),
        ]);
        setPayload({ rules: asArray(rules.data), alerts: asArray(alerts.data) });
      } else if (moduleKey === 'simulation') {
        const portfolios = await api.get('/portfolios?limit=50');
        const portfolioList = asArray(portfolios.data);
        setPayload({ portfolios: portfolioList });
        setSimulationTradeForm((current) => ({ ...current, portfolioId: current.portfolioId || portfolioList[0]?._id || '' }));
      } else if (moduleKey === 'reports') {
        const [reports, portfolios, clients] = await Promise.all([
          api.get('/reports?limit=50'),
          api.get('/portfolios?limit=50'),
          api.get('/clients?limit=50'),
        ]);
        setPayload({ reports: asArray(reports.data), portfolios: asArray(portfolios.data), clients: asArray(clients.data) });
        setReportForm((current) => ({ ...current, portfolioId: current.portfolioId || asArray(portfolios.data)[0]?._id || '', clientId: current.clientId || asArray(clients.data)[0]?._id || '' }));
      } else if (moduleKey === 'market') {
        const [overview, prices] = await Promise.all([
          api.get('/market/overview'),
          api.get('/market/prices?symbols=RELIANCE,TCS,HDFCBANK,INFY,ICICIBANK,NIFTY50,SENSEX'),
        ]);
        setPayload({ overview: overview.data || overview, prices: asArray(prices.data) });
      } else if (moduleKey === 'proposals') {
        const proposals = await api.get('/proposals?limit=50');
        setPayload({ proposals: asArray(proposals.data) });
      } else if (moduleKey === 'audit') {
        const audit = await api.get('/audit?limit=50');
        setPayload({ audit: asArray(audit.data) });
      } else if (moduleKey === 'admin') {
        const [stats, organizations, users] = await Promise.all([
          api.get('/admin/stats'),
          api.get('/admin/organizations?limit=20'),
          api.get('/users?limit=20'),
        ]);
        setPayload({ stats: stats.data || stats, organizations: asArray(organizations.data), users: asArray(users.data) });
      } else if (moduleKey === 'portfolios') {
        const [portfolios, clients] = await Promise.all([
          api.get('/portfolios?limit=50'),
          api.get('/clients?limit=50'),
        ]);
        setPayload({ portfolios: asArray(portfolios.data), clients: asArray(clients.data) });
      } else {
        setPayload({});
      }
    } catch (err) {
      setError(err.message || 'Unable to load module data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleKey]);

  const title = useMemo(() => {
    const titles = {
      portfolios: 'Household Portfolios',
      market: 'Live Market Monitor',
      research: 'Research Workspace',
      proposals: 'Proposals & Simulation',
      risk: 'Pre-Trade Risk Engine',
      compliance: 'Compliance Center',
      simulation: 'What-If Simulation',
      reports: 'Client Performance Reports',
      audit: 'Audit Trail & Compliance Logs',
      admin: 'Tenant Admin & API Keys',
    };
    return titles[moduleKey] || moduleKey;
  }, [moduleKey]);

  const runRiskCheck = async () => {
    try {
      const result = await api.post('/risk/pre-trade-check', riskForm);
      setPayload((current) => ({ ...current, lastRiskCheck: result.data }));
    } catch (err) {
      setError(err.message || 'Risk check failed');
    }
  };

  const runComplianceScan = async () => {
    try {
      const result = await api.post('/compliance/scan');
      setPayload((current) => ({ ...current, complianceScan: result.data }));
    } catch (err) {
      setError(err.message || 'Compliance scan failed');
    }
  };

  const simulateTrade = async () => {
    try {
      const result = await api.post('/simulation/trade', simulationTradeForm);
      setPayload((current) => ({ ...current, simulationTrade: result.data }));
    } catch (err) {
      setError(err.message || 'Trade simulation failed');
    }
  };

  const simulateProposal = async () => {
    try {
      const allocation = JSON.parse(simulationProposalForm.allocation);
      const result = await api.post('/simulation/proposal', { investmentAmount: Number(simulationProposalForm.investmentAmount), allocation });
      setPayload((current) => ({ ...current, simulationProposal: result.data }));
    } catch (err) {
      setError(err.message || 'Proposal simulation failed');
    }
  };

  const generateReport = async () => {
    try {
      const parameters = reportForm.parameters ? JSON.parse(reportForm.parameters) : {};
      const result = await api.post('/reports/generate', {
        type: reportForm.type,
        portfolioId: reportForm.portfolioId || undefined,
        clientId: reportForm.clientId || undefined,
        parameters,
      });
      setPayload((current) => ({ ...current, generatedReport: result.data }));
      await load();
    } catch (err) {
      setError(err.message || 'Report generation failed');
    }
  };

  const columnsByModule = {
    research: [
      { key: 'title', label: 'Title', render: (row) => row.title || row.symbol || '—' },
      { key: 'symbol', label: 'Symbol', render: (row) => row.symbol || '—' },
      { key: 'status', label: 'Status' },
      { key: 'author', label: 'Author', render: (row) => `${row.authorId?.firstName || ''} ${row.authorId?.lastName || ''}`.trim() || '—' },
    ],
    risk: [
      { key: 'symbol', label: 'Symbol', render: (row) => row.symbol || row.portfolioId?.name || '—' },
      { key: 'severity', label: 'Severity' },
      { key: 'status', label: 'Status', render: (row) => (row.isResolved ? 'resolved' : 'open') },
      { key: 'message', label: 'Message', render: (row) => row.description || row.reason || '—' },
    ],
    compliance: [
      { key: 'name', label: 'Rule / Alert', render: (row) => row.name || row.ruleId?.name || row.title || '—' },
      { key: 'type', label: 'Type', render: (row) => row.type || row.ruleId?.type || '—' },
      { key: 'severity', label: 'Severity', render: (row) => row.severity || row.ruleId?.severity || '—' },
      { key: 'status', label: 'Status', render: (row) => row.status || (row.isActive === false ? 'inactive' : 'active') },
    ],
    proposals: [
      { key: 'title', label: 'Proposal' , render: (row) => row.title || row.proposalId || row.clientId?.clientId || '—' },
      { key: 'status', label: 'Status' },
      { key: 'advisor', label: 'Advisor', render: (row) => `${row.advisorId?.firstName || ''} ${row.advisorId?.lastName || ''}`.trim() || '—' },
    ],
    reports: [
      { key: 'title', label: 'Report', render: (row) => row.title || row.type || '—' },
      { key: 'type', label: 'Type' },
      { key: 'status', label: 'Status' },
      { key: 'requestedBy', label: 'Requested by', render: (row) => `${row.requestedBy?.firstName || ''} ${row.requestedBy?.lastName || ''}`.trim() || '—' },
    ],
    audit: [
      { key: 'action', label: 'Action' },
      { key: 'resourceType', label: 'Resource' },
      { key: 'description', label: 'Description' },
      { key: 'createdAt', label: 'Time', render: (row) => row.createdAt ? new Date(row.createdAt).toLocaleString() : '—' },
    ],
    admin: [
      { key: 'name', label: 'Organization', render: (row) => row.name || '—' },
      { key: 'status', label: 'Status' },
      { key: 'contactEmail', label: 'Contact' },
    ],
    portfolios: [
      { key: 'name', label: 'Portfolio' },
      { key: 'client', label: 'Client', render: (row) => `${row.clientId?.firstName || ''} ${row.clientId?.lastName || ''}`.trim() || '—' },
      { key: 'value', label: 'Current Value', render: (row) => money(row.currentValue) },
      { key: 'cash', label: 'Cash', render: (row) => money(row.cashBalance) },
    ],
  };

  const renderBody = () => {
    if (moduleKey === 'market') {
      return (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={cardStyle}>
            <h3>Market overview</h3>
            <MarketOverview data={payload.overview} />
          </div>
          <div style={cardStyle}>
            <h3>Current prices</h3>
            <Table
              columns={[
                { key: 'symbol', label: 'Symbol' },
                { key: 'currentPrice', label: 'Price', render: (row) => money(row.currentPrice) },
                { key: 'changePct', label: 'Change %', render: (row) => `${row.changePct ?? 0}%` },
              ]}
              rows={payload.prices || []}
              emptyText="No price feed available yet."
            />
          </div>
        </div>
      );
    }

    if (moduleKey === 'risk') {
      return (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={cardStyle}>
              <h3>Run risk check</h3>
              <label>Portfolio<select value={riskForm.portfolioId} onChange={(event) => setRiskForm((current) => ({ ...current, portfolioId: event.target.value }))}>{(payload.portfolios || []).map((portfolio) => <option key={portfolio._id} value={portfolio._id}>{portfolio.name}</option>)}</select></label>
              <label>Symbol<input value={riskForm.symbol} onChange={(event) => setRiskForm((current) => ({ ...current, symbol: event.target.value.toUpperCase() }))} /></label>
              <label>Side<select value={riskForm.side} onChange={(event) => setRiskForm((current) => ({ ...current, side: event.target.value }))}><option value="buy">Buy</option><option value="sell">Sell</option></select></label>
              <label>Quantity<input type="number" min="1" value={riskForm.quantity} onChange={(event) => setRiskForm((current) => ({ ...current, quantity: Number(event.target.value) }))} /></label>
              <label>Estimated price<input type="number" min="0" value={riskForm.estimatedPrice} onChange={(event) => setRiskForm((current) => ({ ...current, estimatedPrice: Number(event.target.value) }))} /></label>
              <button className="btn-primary" onClick={runRiskCheck}>Check trade</button>
            </div>
            <div style={cardStyle}>
              <h3>Latest check</h3>
              <RiskCheckResult data={payload.lastRiskCheck || { note: 'Run a check to see the backend result here.' }} />
            </div>
          </div>
          <div style={cardStyle}>
            <h3>Open alerts</h3>
            <Table columns={columnsByModule.risk} rows={payload.alerts || []} emptyText="No open risk alerts." />
          </div>
        </div>
      );
    }

    if (moduleKey === 'compliance') {
      return (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={cardStyle}>
            <button className="btn-primary" onClick={runComplianceScan}>Run compliance scan</button>
            <div style={{ marginTop: 16 }}>
              <ComplianceScanResult data={payload.complianceScan || { note: 'Scan output will appear here.' }} />
            </div>
          </div>
          <div style={cardStyle}>
            <h3>Rules</h3>
            <Table columns={columnsByModule.compliance} rows={payload.rules || []} emptyText="No compliance rules yet." />
          </div>
          <div style={cardStyle}>
            <h3>Alerts</h3>
            <Table columns={columnsByModule.compliance} rows={payload.alerts || []} emptyText="No compliance alerts yet." />
          </div>
        </div>
      );
    }

    if (moduleKey === 'simulation') {
      return (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={cardStyle}>
              <h3>What-if trade</h3>
              <label>Portfolio<select value={simulationTradeForm.portfolioId} onChange={(event) => setSimulationTradeForm((current) => ({ ...current, portfolioId: event.target.value }))}>{(payload.portfolios || []).map((portfolio) => <option key={portfolio._id} value={portfolio._id}>{portfolio.name}</option>)}</select></label>
              <label>Symbol<input value={simulationTradeForm.symbol} onChange={(event) => setSimulationTradeForm((current) => ({ ...current, symbol: event.target.value.toUpperCase() }))} /></label>
              <label>Side<select value={simulationTradeForm.side} onChange={(event) => setSimulationTradeForm((current) => ({ ...current, side: event.target.value }))}><option value="buy">Buy</option><option value="sell">Sell</option></select></label>
              <label>Quantity<input type="number" min="1" value={simulationTradeForm.quantity} onChange={(event) => setSimulationTradeForm((current) => ({ ...current, quantity: Number(event.target.value) }))} /></label>
              <label>Price<input type="number" min="0" value={simulationTradeForm.price} onChange={(event) => setSimulationTradeForm((current) => ({ ...current, price: Number(event.target.value) }))} /></label>
              <label>Asset class<input value={simulationTradeForm.assetClass} onChange={(event) => setSimulationTradeForm((current) => ({ ...current, assetClass: event.target.value }))} /></label>
              <label>Sector<input value={simulationTradeForm.sector} onChange={(event) => setSimulationTradeForm((current) => ({ ...current, sector: event.target.value }))} /></label>
              <button className="btn-primary" onClick={simulateTrade}>Simulate trade</button>
            </div>
            <div style={cardStyle}>
              <h3>What-if proposal</h3>
              <label>Investment amount<input type="number" min="1" value={simulationProposalForm.investmentAmount} onChange={(event) => setSimulationProposalForm((current) => ({ ...current, investmentAmount: Number(event.target.value) }))} /></label>
              <label>Allocation JSON<textarea rows={8} value={simulationProposalForm.allocation} onChange={(event) => setSimulationProposalForm((current) => ({ ...current, allocation: event.target.value }))} /></label>
              <button className="btn-primary" onClick={simulateProposal}>Simulate proposal</button>
            </div>
          </div>
          <div style={cardStyle}>
            <SimulationResults trade={payload.simulationTrade} proposal={payload.simulationProposal} />
          </div>
        </div>
      );
    }

    if (moduleKey === 'reports') {
      return (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={cardStyle}>
            <h3>Generate report</h3>
            <label>Type<input value={reportForm.type} onChange={(event) => setReportForm((current) => ({ ...current, type: event.target.value }))} /></label>
            <label>Portfolio<select value={reportForm.portfolioId} onChange={(event) => setReportForm((current) => ({ ...current, portfolioId: event.target.value }))}><option value="">Optional portfolio</option>{(payload.portfolios || []).map((portfolio) => <option key={portfolio._id} value={portfolio._id}>{portfolio.name}</option>)}</select></label>
            <label>Client<select value={reportForm.clientId} onChange={(event) => setReportForm((current) => ({ ...current, clientId: event.target.value }))}><option value="">Optional client</option>{(payload.clients || []).map((client) => <option key={client._id} value={client._id}>{client.firstName} {client.lastName}</option>)}</select></label>
            <label>Parameters JSON<textarea rows={5} value={reportForm.parameters} onChange={(event) => setReportForm((current) => ({ ...current, parameters: event.target.value }))} /></label>
            <button className="btn-primary" onClick={generateReport}>Generate report</button>
          </div>
          <div style={cardStyle}>
            <h3>Recent reports</h3>
            <Table columns={columnsByModule.reports} rows={payload.reports || []} emptyText="No reports yet." />
          </div>
          <div style={cardStyle}>
            <h3>Latest generated report</h3>
            <ReportSummary data={payload.generatedReport} />
          </div>
        </div>
      );
    }

    if (moduleKey === 'admin') {
      return (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 12 }}>
            {Object.entries(payload.stats || {}).map(([label, value]) => (
              <div key={label} style={cardStyle}><small style={{ color: '#94a3b8' }}>{label}</small><h3>{String(value)}</h3></div>
            ))}
          </div>
          <div style={cardStyle}>
            <h3>Organizations</h3>
            <Table columns={columnsByModule.admin} rows={payload.organizations || []} emptyText="No organizations found." />
          </div>
          <div style={cardStyle}>
            <h3>Users</h3>
            <Table
              columns={[
                { key: 'name', label: 'Name', render: (row) => `${row.firstName || ''} ${row.lastName || ''}`.trim() },
                { key: 'email', label: 'Email' },
                { key: 'role', label: 'Role' },
              ]}
              rows={payload.users || []}
              emptyText="No users found."
            />
          </div>
        </div>
      );
    }

    if (moduleKey === 'portfolios') {
      return (
        <div style={{ display: 'grid', gap: 16 }}>
          <div style={cardStyle}>
            <h3>Portfolios</h3>
            <Table columns={columnsByModule.portfolios} rows={payload.portfolios || []} emptyText="No portfolios found." />
          </div>
        </div>
      );
    }

    const list = payload[moduleKey] || [];
    const columns = columnsByModule[moduleKey] || [
      { key: 'name', label: 'Name', render: (row) => row.name || row.title || row.symbol || row._id },
      { key: 'status', label: 'Status', render: (row) => row.status || '—' },
    ];

    return (
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={cardStyle}>
          <Table columns={columns} rows={list} emptyText={`No ${moduleKey} data yet.`} />
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div className="glass-panel" style={{ padding: 20 }}>
        <h2>{title}</h2>
        <p style={{ color: '#94a3b8', marginBottom: 0 }}>
          This module now loads live backend data instead of a placeholder screen.
        </p>
      </div>
      {error && <div className="glass-panel" style={{ padding: 16, color: '#f87171' }}>{error}</div>}
      {loading ? <div className="glass-panel" style={{ padding: 20 }}>Loading {title.toLowerCase()}…</div> : renderBody()}
    </div>
  );
}