import { useState, useEffect } from 'react'
import { History, Clock, MapPin, CreditCard } from 'lucide-react'
import { sessionsApi } from '../api.js'
import { PageHeader, Card, Badge, EmptyState, Spinner } from '../components/ui.jsx'

function fmt(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('ru', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export default function SessionHistory() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    sessionsApi.getHistory(100).then(setSessions).catch(console.error).finally(() => setLoading(false))
  }, [])

  const totalRevenue = sessions.reduce((s, x) => s + parseFloat(x.cost || 0), 0)
  const avgDuration = sessions.length ? Math.round(sessions.reduce((s, x) => s + (x.duration_minutes || 0), 0) / sessions.length) : 0

  return (
    <div className="p-6">
      <PageHeader title="История сессий" subtitle="Завершённые парковки и история платежей" />
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="glass-card p-4 flex items-center gap-3" style={{ borderColor: 'rgba(0,229,255,0.15)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,229,255,0.1)' }}>
            <History size={18} style={{ color: '#00e5ff' }} />
          </div>
          <div>
            <div className="font-display font-bold text-xl" style={{ color: '#00e5ff' }}>{sessions.length}</div>
            <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>Завершённых сессий</div>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3" style={{ borderColor: 'rgba(255,171,0,0.15)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,171,0,0.1)' }}>
            <CreditCard size={18} style={{ color: '#ffab00' }} />
          </div>
          <div>
            <div className="font-display font-bold text-xl" style={{ color: '#ffab00' }}>{totalRevenue.toFixed(0)} руб.</div>
            <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>Общая выручка</div>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3" style={{ borderColor: 'rgba(0,255,136,0.15)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,255,136,0.1)' }}>
            <Clock size={18} style={{ color: '#00ff88' }} />
          </div>
          <div>
            <div className="font-display font-bold text-xl" style={{ color: '#00ff88' }}>{avgDuration} мин</div>
            <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>Средняя длительность</div>
          </div>
        </div>
      </div>
      <Card>
        {loading ? (
          <div className="flex items-center justify-center py-16"><Spinner size={24} /></div>
        ) : sessions.length === 0 ? (
          <EmptyState icon={History} title="История пуста" sub="Завершённые сессии появятся здесь после выезда автомобилей" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(0,229,255,0.08)' }}>
                  {['Номер авто', 'Место', 'Въезд', 'Выезд', 'Длительность', 'Стоимость'].map(h => (
                    <th key={h} className="text-left pb-3 px-2 font-display font-semibold text-xs uppercase tracking-wider" style={{ color: 'rgba(148,163,184,0.5)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map(s => (
                  <tr key={s.id} style={{ borderBottom: '1px solid rgba(0,229,255,0.04)' }}>
                    <td className="py-3 px-2"><span className="font-mono font-semibold" style={{ color: '#00e5ff' }}>{s.plate_number}</span></td>
                    <td className="py-3 px-2">
                      {s.space_number ? <span className="flex items-center gap-1 text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}><MapPin size={10} />#{s.space_number}</span> : <span style={{ color: 'rgba(148,163,184,0.3)' }}>—</span>}
                    </td>
                    <td className="py-3 px-2 font-mono text-xs" style={{ color: 'rgba(148,163,184,0.7)' }}>{fmt(s.entry_time)}</td>
                    <td className="py-3 px-2 font-mono text-xs" style={{ color: 'rgba(148,163,184,0.7)' }}>{fmt(s.exit_time)}</td>
                    <td className="py-3 px-2"><span className="flex items-center gap-1 text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}><Clock size={10} />{s.duration_minutes || 0} мин</span></td>
                    <td className="py-3 px-2"><span className="font-mono font-bold text-sm" style={{ color: '#ffab00' }}>{s.cost ? parseFloat(s.cost).toFixed(0) + ' руб.' : '—'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}
