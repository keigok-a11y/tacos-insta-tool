import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import Analytics from './pages/Analytics'

function Nav() {
  const loc = useLocation()
  const s = {
    nav: { background: '#050505', borderBottom: '1px solid #1a1a1a', padding: '0 24px', display: 'flex', alignItems: 'center', gap: 0, position: 'sticky', top: 0, zIndex: 100 },
    brand: { fontSize: 16, fontWeight: 700, color: '#f97316', padding: '16px 20px 16px 0', marginRight: 8, letterSpacing: '0.05em', textDecoration: 'none' },
    link: (active) => ({ padding: '16px 18px', color: active ? '#f97316' : '#555', textDecoration: 'none', fontSize: 13, borderBottom: active ? '2px solid #f97316' : '2px solid transparent', transition: 'all 0.2s', fontWeight: active ? 600 : 400 }),
  }
  return (
    <nav style={s.nav}>
      <span style={s.brand}>🌮 熊木タコス店</span>
      <Link to="/" style={s.link(loc.pathname === '/')}>📅 投稿管理</Link>
      <Link to="/analytics" style={s.link(loc.pathname === '/analytics')}>📊 分析レポート</Link>
    </nav>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Nav />
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/analytics" element={<Analytics />} />
    </Routes>
  </BrowserRouter>
)
