const labelStyle = { color: '#94a3b8', fontSize: '0.78rem', display: 'block', marginBottom: 4 };
const valueStyle = { color: '#e2e8f0', margin: 0 };
const rowStyle = { display: 'grid', gap: 4, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' };

export const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

export function EmptyNote({ text }) {
  return <p style={{ color: '#94a3b8', margin: 0 }}>{text}</p>;
}

export function DetailRow({ label, value }) {
  return (
    <div style={rowStyle}>
      <span style={labelStyle}>{label}</span>
      <span style={valueStyle}>{value ?? '—'}</span>
    </div>
  );
}

export function StatusBadge({ passed, label }) {
  const color = passed ? '#34d399' : '#f87171';
  const bg = passed ? 'rgba(52, 211, 153, 0.12)' : 'rgba(248, 113, 113, 0.12)';
  return (
    <span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 999, color, background: bg, fontSize: '0.82rem', fontWeight: 600 }}>
      {label || (passed ? 'Passed' : 'Failed')}
    </span>
  );
}

export function MarketOverview({ data }) {
  if (!data || !Object.keys(data).length) return <EmptyNote text="Market overview will appear here once loaded." />;

  const renderMovers = (title, rows) => (
    <div style={{ marginTop: 16 }}>
      <h4 style={{ margin: '0 0 8px', color: '#cbd5e1' }}>{title}</h4>
      {(rows || []).length ? rows.map((row) => (
        <div key={row.symbol} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <span>{row.symbol}</span>
          <span>{money(row.currentPrice)}</span>
          <span style={{ color: (row.changePct ?? 0) >= 0 ? '#34d399' : '#f87171' }}>{row.changePct ?? 0}%</span>
        </div>
      )) : <EmptyNote text={`No ${title.toLowerCase()} yet.`} />}
    </div>
  );

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        {(data.indices || []).map((index) => (
          <div key={index.symbol} style={{ padding: 12, borderRadius: 10, background: 'rgba(15, 23, 42, 0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <small style={labelStyle}>{index.symbol}</small>
            <h4 style={{ margin: '4px 0' }}>{money(index.currentPrice)}</h4>
            <span style={{ color: (index.changePct ?? 0) >= 0 ? '#34d399' : '#f87171' }}>{index.changePct ?? 0}%</span>
          </div>
        ))}
      </div>
      {renderMovers('Top gainers', data.topGainers)}
      {renderMovers('Top losers', data.topLosers)}
    </div>
  );
}

export function RiskCheckResult({ data }) {
  if (!data || data.note) return <EmptyNote text={data?.note || 'Run a check to see the backend result here.'} />;

  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <StatusBadge passed={data.passed} label={data.passed ? 'Trade allowed' : 'Trade blocked'} />
        <span style={{ color: '#94a3b8' }}>Risk score: {data.riskScore ?? '—'}/100</span>
      </div>
      {(data.checks || []).map((check) => (
        <div key={check.check} style={{ padding: 10, borderRadius: 10, background: 'rgba(15, 23, 42, 0.55)', border: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 6 }}>
            <strong style={{ textTransform: 'capitalize' }}>{String(check.check || '').replace(/_/g, ' ')}</strong>
            <StatusBadge passed={check.passed} />
          </div>
          <p style={{ color: '#cbd5e1', margin: 0 }}>{check.message}</p>
        </div>
      ))}
      {!!(data.blockingFailures || []).length && (
        <div>
          <h4 style={{ margin: '0 0 8px', color: '#f87171' }}>Blocking issues</h4>
          {data.blockingFailures.map((item) => <p key={item} style={{ color: '#fca5a5', margin: '4px 0' }}>{item}</p>)}
        </div>
      )}
    </div>
  );
}

export function ComplianceScanResult({ data }) {
  if (!data || data.note) return <EmptyNote text={data?.note || 'Scan output will appear here.'} />;
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <DetailRow label="Alerts generated" value={String(data.alertsGenerated ?? 0)} />
      <p style={{ color: '#94a3b8', margin: '8px 0 0' }}>
        {data.alertsGenerated ? 'New compliance alerts were created. Review the alerts table below.' : 'No new compliance issues were found in this scan.'}
      </p>
    </div>
  );
}

function SimulationCard({ title, result }) {
  if (!result) return null;
  if (result.feasible === false) {
    return (
      <div style={{ padding: 16, borderRadius: 12, border: '1px solid rgba(248,113,113,0.25)', background: 'rgba(127,29,29,0.18)' }}>
        <h4 style={{ marginTop: 0 }}>{title}</h4>
        <p style={{ margin: 0, color: '#fca5a5' }}>{result.reason || 'Simulation is not feasible with the current inputs.'}</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 16, borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(15, 23, 42, 0.55)' }}>
      <h4 style={{ marginTop: 0 }}>{title}</h4>
      {result.trade && (
        <DetailRow label="Trade" value={`${result.trade.side?.toUpperCase()} ${result.trade.quantity} ${result.trade.symbol} @ ${money(result.trade.price)}`} />
      )}
      {result.investmentAmount && (
        <DetailRow label="Investment amount" value={money(result.investmentAmount)} />
      )}
      {result.expectedReturn !== undefined && (
        <>
          <DetailRow label="Expected return" value={`${result.expectedReturn}%`} />
          <DetailRow label="Expected risk" value={`${result.expectedRisk ?? result.volatility}%`} />
          <DetailRow label="Sharpe ratio" value={result.sharpeRatio} />
          <DetailRow label="Diversification score" value={`${result.diversificationScore}/100`} />
          <DetailRow label="Projected wealth (1 yr)" value={money(result.projectedWealth1yr)} />
          <DetailRow label="Projected wealth (5 yr)" value={money(result.projectedWealth5yr)} />
        </>
      )}
      {result.before && (
        <>
          <DetailRow label="Value before" value={money(result.before.currentValue)} />
          <DetailRow label="Cash before" value={money(result.before.cashBalance)} />
        </>
      )}
      {result.after && (
        <>
          <DetailRow label="Value after" value={money(result.after.currentValue)} />
          <DetailRow label="Cash after" value={money(result.after.cashBalance)} />
          <DetailRow label="Total gain" value={`${money(result.after.totalGain)} (${result.after.totalGainPct ?? 0}%)`} />
        </>
      )}
      {result.riskMetrics && (
        <>
          <DetailRow label="Portfolio beta" value={result.riskMetrics.portfolioBeta} />
          <DetailRow label="Volatility" value={`${result.riskMetrics.volatility}%`} />
          <DetailRow label="VaR (95%)" value={money(result.riskMetrics.var95)} />
          <DetailRow label="Sharpe ratio" value={result.riskMetrics.sharpeRatio} />
        </>
      )}
      {result.allocation && (
        <DetailRow label="Suggested allocation" value={Object.entries(result.allocation).map(([key, value]) => `${key}: ${value}%`).join(', ')} />
      )}
    </div>
  );
}

export function SimulationResults({ trade, proposal }) {
  if (!trade && !proposal) return <EmptyNote text="Run a trade or proposal simulation to see projected outcomes here." />;
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <SimulationCard title="Trade simulation" result={trade} />
      <SimulationCard title="Proposal simulation" result={proposal} />
    </div>
  );
}

export function ReportSummary({ data }) {
  if (!data || !Object.keys(data).length) return <EmptyNote text="Generated report details will appear here." />;
  return (
    <div>
      <DetailRow label="Title" value={data.title} />
      <DetailRow label="Type" value={data.type} />
      <DetailRow label="Status" value={data.status} />
      <DetailRow label="Requested at" value={data.createdAt ? new Date(data.createdAt).toLocaleString() : '—'} />
      <DetailRow label="Generated at" value={data.generatedAt ? new Date(data.generatedAt).toLocaleString() : 'Pending'} />
      <DetailRow label="Download ready" value={data.fileUrl ? 'Yes' : 'Not yet'} />
      {data.errorMessage && <DetailRow label="Error" value={data.errorMessage} />}
    </div>
  );
}

export function ProfileDetails({ profile }) {
  if (!profile) return <EmptyNote text="Profile details are not available." />;
  return (
    <div>
      <DetailRow label="Organization ID" value={profile.organizationId} />
      <DetailRow label="Department" value={profile.department || '—'} />
      <DetailRow label="Designation" value={profile.designation || '—'} />
      <DetailRow label="Phone" value={profile.phone || '—'} />
      <DetailRow label="Account status" value={profile.isActive === false ? 'Inactive' : 'Active'} />
      <DetailRow label="Last login" value={profile.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString() : '—'} />
      <DetailRow label="Client link" value={profile.clientId || 'Not linked to a CRM client record'} />
    </div>
  );
}
