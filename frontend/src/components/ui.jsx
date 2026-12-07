import { AlertCircle, CheckCircle, X, Loader2 } from 'lucide-react'

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="font-display font-bold text-2xl" style={{ color: '#e2e8f0' }}>{title}</h1>
        {subtitle && <p className="text-sm mt-1" style={{ color: 'rgba(148,163,184,0.6)' }}>{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  )
}

export function Card({ children, className = '', glow }) {
  return (
    <div className={`glass-card p-4 ${glow ? `glow-${glow}` : ''} ${className}`}>
      {children}
    </div>
  )
}

export function StatCard({ label, value, icon: Icon, color = 'cyan', sub }) {
  const colorMap = {
    cyan: { text: '#00e5ff', bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.2)' },
    green: { text: '#00ff88', bg: 'rgba(0,255,136,0.08)', border: 'rgba(0,255,136,0.2)' },
    red: { text: '#ff3366', bg: 'rgba(255,51,102,0.08)', border: 'rgba(255,51,102,0.2)' },
    amber: { text: '#ffab00', bg: 'rgba(255,171,0,0.08)', border: 'rgba(255,171,0,0.2)' },
  }
  const c = colorMap[color]
  return (
    <div className="glass-card p-4 flex items-center gap-4" style={{ borderColor: c.border }}>
      <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: c.bg }}>
        <Icon size={20} style={{ color: c.text }} />
      </div>
      <div>
        <div className="font-display font-bold text-2xl" style={{ color: c.text }}>{value}</div>
        <div className="text-xs font-medium" style={{ color: 'rgba(148,163,184,0.7)' }}>{label}</div>
        {sub && <div className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.4)' }}>{sub}</div>}
      </div>
    </div>
  )
}

export function Badge({ children, color = 'cyan' }) {
  const colorMap = {
    cyan: { color: '#00e5ff', bg: 'rgba(0,229,255,0.12)', border: 'rgba(0,229,255,0.25)' },
    green: { color: '#00ff88', bg: 'rgba(0,255,136,0.12)', border: 'rgba(0,255,136,0.25)' },
    red: { color: '#ff3366', bg: 'rgba(255,51,102,0.12)', border: 'rgba(255,51,102,0.25)' },
    amber: { color: '#ffab00', bg: 'rgba(255,171,0,0.12)', border: 'rgba(255,171,0,0.25)' },
    gray: { color: 'rgba(148,163,184,0.7)', bg: 'rgba(148,163,184,0.08)', border: 'rgba(148,163,184,0.2)' },
  }
  const c = colorMap[color]
  return (
    <span className="status-badge" style={{ color: c.color, background: c.bg, border: `1px solid ${c.border}` }}>
      {children}
    </span>
  )
}

export function Toast({ message, type = 'info', onClose }) {
  const typeMap = {
    success: { icon: CheckCircle, color: '#00ff88', bg: 'rgba(0,255,136,0.1)', border: 'rgba(0,255,136,0.25)' },
    error: { icon: AlertCircle, color: '#ff3366', bg: 'rgba(255,51,102,0.1)', border: 'rgba(255,51,102,0.25)' },
    info: { icon: AlertCircle, color: '#00e5ff', bg: 'rgba(0,229,255,0.1)', border: 'rgba(0,229,255,0.25)' },
  }
  const { icon: Icon, color, bg, border } = typeMap[type]
  return (
    <div className="fixed bottom-6 right-6 z-50 animate-fade-in flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium max-w-sm"
      style={{ background: bg, border: `1px solid ${border}`, color, backdropFilter: 'blur(12px)' }}>
      <Icon size={16} />
      <span className="flex-1" style={{ color: '#e2e8f0' }}>{message}</span>
      <button onClick={onClose} style={{ color: 'rgba(148,163,184,0.5)' }}>
        <X size={14} />
      </button>
    </div>
  )
}

export function Spinner({ size = 20 }) {
  return <Loader2 size={size} className="animate-spin" style={{ color: '#00e5ff' }} />
}

export function EmptyState({ icon: Icon, title, sub }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4" style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.1)' }}>
        <Icon size={28} style={{ color: 'rgba(0,229,255,0.4)' }} />
      </div>
      <div className="font-display font-semibold text-base mb-1" style={{ color: 'rgba(148,163,184,0.7)' }}>{title}</div>
      {sub && <div className="text-sm" style={{ color: 'rgba(148,163,184,0.4)' }}>{sub}</div>}
    </div>
  )
}
