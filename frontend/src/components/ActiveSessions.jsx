import { useState } from 'react'
import { LogOut, Receipt, Clock, MapPin, Car, Loader2, X } from 'lucide-react'
import { sessionsApi, invoiceApi } from '../api.js'
import { Badge, EmptyState } from './ui.jsx'

function duration(entryTime) {
  const diff = Date.now() - new Date(entryTime).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 60) return `${m} мин`
  const h = Math.floor(m / 60)
  const rm = m % 60
  return `${h}ч ${rm}м`
}

function InvoiceModal({ session, onClose, onDone }) {
  const [email, setEmail] = useState(session.owner_email || '')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(null)
  const [err, setErr] = useState(null)

  async function handleSubmit() {
    if (!email.trim()) return
    setLoading(true)
    setErr(null)
    try {
      const data = await invoiceApi.generate(session.id, email.trim())
      setDone(data)
      onDone?.()
    } catch (e) {
      setErr(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(8,12,20,0.85)', backdropFilter: 'blur(8px)' }}>
      <div className="glass-card w-full max-w-md animate-fade-in" style={{ border: '1px solid rgba(0,229,255,0.2)' }}>
        <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'rgba(0,229,255,0.08)' }}>
          <div className="font-display font-bold text-base" style={{ color: '#00e5ff' }}>Выставить счёт</div>
          <button onClick={onClose}><X size={16} style={{ color: 'rgba(148,163,184,0.5)' }} /></button>
        </div>
        {done ? (
          <div className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm" style={{ color: '#00ff88' }}>
              <Receipt size={16} /> Счёт #{done.invoice?.id} сформирован
            </div>
            <div className="text-sm" style={{ color: 'rgba(148,163,184,0.7)' }}>
              {done.email_sent ? `Отправлен на ${email}` : 'Email не отправлен (console backend)'}
            </div>
            <div className="font-display text-2xl font-bold" style={{ color: '#ffab00' }}>{done.invoice?.amount} ₽</div>
            <button className="btn-primary w-full mt-2" onClick={onClose}>Закрыть</button>
          </div>
        ) : (
          <div className="p-5 space-y-4">
            <div className="text-sm px-3 py-2.5 rounded-lg font-mono" style={{ background: 'rgba(0,229,255,0.06)', color: '#00e5ff' }}>
              {session.plate_number} · место #{session.space_number || '—'} · {duration(session.entry_time)} на стоянке
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'rgba(148,163,184,0.6)' }}>Email владельца</label>
              <input
                className="input-field"
                type="email"
                placeholder="owner@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              />
            </div>
            {err && <div className="text-xs px-3 py-2 rounded-lg" style={{ background: 'rgba(255,51,102,0.1)', color: '#ff3366' }}>{err}</div>}
            <button className="btn-primary w-full flex items-center justify-center gap-2" onClick={handleSubmit} disabled={loading || !email.trim()}>
              {loading ? <><Loader2 size={14} className="animate-spin" /> Обработка...</> : <><Receipt size={14} /> Сформировать счёт</>}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default function ActiveSessions({ sessions, loading, onRefresh }) {
  const [exiting, setExiting] = useState(null)
  const [invoiceSession, setInvoiceSession] = useState(null)

  async function handleExit(session) {
    setExiting(session.id)
    try {
      await sessionsApi.exit({ session_id: session.id })
      onRefresh?.()
    } catch (e) {
      console.error(e)
    } finally {
      setExiting(null)
    }
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2].map(i => <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />)}
      </div>
    )
  }

  if (!sessions.length) {
    return <EmptyState icon={Car} title="Нет активных сессий" sub="Загрузите видео с парковки для фиксации въезда" />
  }

  return (
    <>
      <div className="space-y-2">
        {sessions.map(s => (
          <div key={s.id} className="flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 animate-fade-in"
            style={{ background: 'rgba(13,19,33,0.8)', border: '1px solid rgba(0,229,255,0.1)' }}>
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(0,229,255,0.1)' }}>
              <Car size={15} style={{ color: '#00e5ff' }} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-mono font-semibold text-sm" style={{ color: '#00e5ff' }}>{s.plate_number}</div>
              <div className="flex items-center gap-3 mt-0.5">
                {s.space_number && (
                  <span className="flex items-center gap-1 text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>
                    <MapPin size={10} />место #{s.space_number}
                  </span>
                )}
                <span className="flex items-center gap-1 text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>
                  <Clock size={10} />{duration(s.entry_time)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{ background: 'rgba(255,171,0,0.1)', color: '#ffab00', border: '1px solid rgba(255,171,0,0.2)' }}
                onClick={() => setInvoiceSession(s)}
              >
                <Receipt size={12} />Счёт
              </button>
              <button
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{ background: 'rgba(255,51,102,0.1)', color: '#ff3366', border: '1px solid rgba(255,51,102,0.2)' }}
                onClick={() => handleExit(s)}
                disabled={exiting === s.id}
              >
                {exiting === s.id ? <Loader2 size={12} className="animate-spin" /> : <LogOut size={12} />}
                Выезд
              </button>
            </div>
          </div>
        ))}
      </div>

      {invoiceSession && (
        <InvoiceModal
          session={invoiceSession}
          onClose={() => setInvoiceSession(null)}
          onDone={() => { setInvoiceSession(null); onRefresh?.() }}
        />
      )}
    </>
  )
}
