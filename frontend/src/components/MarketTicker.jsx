import { useEffect, useState } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../api/client';

const symbols = ['RELIANCE', 'TCS', 'HDFCBANK', 'INFY', 'ICICIBANK', 'NIFTY50', 'SENSEX'];
export default function MarketTicker() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    api.get(`/market/prices?symbols=${symbols.join(',')}`).then(r => setItems(r.data || [])).catch(() => {});
    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', { auth: { token: localStorage.getItem('token') } });
    socket.on('connect', () => socket.emit('subscribe:market', symbols));
    socket.on('market:price', update => setItems(current => current.map(item => item.symbol === update.symbol ? { ...item, ...update } : item)));
    return () => socket.disconnect();
  }, []);
  return <div style={{ background: '#090d16', borderBottom: '1px solid rgba(255,255,255,.06)', padding: '6px 16px', display: 'flex', gap: 24, overflowX: 'auto', whiteSpace: 'nowrap', fontSize: '.8rem' }}><span style={{ color: '#64748b', fontWeight: 600 }}>LIVE MARKET:</span>{items.length ? items.map(item => { const up = Number(item.changePct) >= 0; return <span key={item.symbol} style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}><b>{item.symbol}</b><span className="font-mono">₹{Number(item.currentPrice).toLocaleString('en-IN')}</span><span style={{ color: up ? '#34d399' : '#f87171' }}>{up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}{up ? '+' : ''}{item.changePct}%</span></span>; }) : <span style={{ color: '#94a3b8' }}>Waiting for market feed…</span>}</div>;
}
