import { Routes, Route, NavLink } from 'react-router-dom'
import { LayoutDashboard, ShieldCheck, History, ListChecks, Car, Presentation } from 'lucide-react'
import Dashboard from './pages/Dashboard.jsx'
import AccessControl from './pages/AccessControl.jsx'
import SessionHistory from './pages/SessionHistory.jsx'
import Whitelist from './pages/Whitelist.jsx'
import Demo from './pages/Demo.jsx'

const navItems = [
  { to: '/', label: 'Дэшборд', icon: LayoutDashboard, exact: true },
  { to: '/access', label: 'Контроль доступа', icon: ShieldCheck },
  { to: '/history', label: 'История', icon: History },
  { to: '/whitelist', label: 'Белый список', icon: ListChecks },
]

export default function App() {
  return (
    <div className="flex min-h-screen grid-bg">
      <aside className="w-64 flex-shrink-0 flex flex-col" style={{ background: 'rgba(8,12,20,0.97)', borderRight: '1px solid rgba(0,229,255,0.08)' }}>
        <div className="p-6 border-b" style={{ borderColor: 'rgba(0,229,255,0.08)' }}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00e5ff22, #4d9fff22)', border: '1px solid rgba(0,229,255,0.3)' }}>
              <Car size={18} style={{ color: '#00e5ff' }} />
            </div>
            <div>
              <div className="font-display font-bold text-base" style={{ color: '#00e5ff' }}>ParkOS</div>
              <div className="text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>v2.0 — система трекинга</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(({ to, label, icon: Icon, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}

          <div className="pt-3 pb-1 px-3">
            <div className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'rgba(148,163,184,0.25)' }}>Демонстрация</div>
          </div>

          <NavLink
            to="/demo"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
            style={({ isActive }) => isActive ? {} : { borderLeft: '2px solid transparent' }}
          >
            <Presentation size={16} style={{ color: '#ffab00' }} />
            <span>Demo для инвесторов</span>
            <span className="ml-auto text-xs px-1.5 py-0.5 rounded-full font-bold"
              style={{ background: 'rgba(255,171,0,0.15)', color: '#ffab00' }}>AI</span>
          </NavLink>
        </nav>

        <div className="p-4 border-t" style={{ borderColor: 'rgba(0,229,255,0.08)' }}>
          <div className="text-xs font-mono" style={{ color: 'rgba(148,163,184,0.4)' }}>
            API: localhost:8000
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/access" element={<AccessControl />} />
          <Route path="/history" element={<SessionHistory />} />
          <Route path="/whitelist" element={<Whitelist />} />
          <Route path="/demo" element={<Demo />} />
        </Routes>
      </main>
    </div>
  )
}
