import { useState, useEffect, useCallback } from 'react'
import { ShieldCheck, ShieldX, RefreshCw, Search, CheckCircle2, XCircle, Clock } from 'lucide-react'
import { accessApi } from '../api.js'
import { PageHeader, Card, Badge } from '../components/ui.jsx'

function BarrierViz({ open }) {
  return (
    <div className="flex flex-col items-center justify-center py-8">
      <div className="relative" style={{ width: 160, height: 140 }}>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-lg flex items-center justify-center"
          style={{ width: 60, height: 36, background: 'rgba(0,229,255,0.12)', border: '2px solid rgba(0,229,255,0.3)' }}>
          <span className="text-xs font-mono font-bold" style={{ color: '#00e5ff' }}>
            {open ? 'OPEN' : 'LOCKED'}
          </span>
        </div>
        <div className="absolute" style={{
          left: '50%',
          bottom: 36,
          width: 4,
          height: 20,
          background: 'rgba(0,229,255,0.5)',
          borderRadius: 2,
        }} />
        <div
          className="absolute rounded-r-full transition-all duration-700"
          style={{
            left: '50%',
            bottom: 56,
            width: open ? 4 : 100,
            height: 10,
            background: open
              ? 'rgba(0,255,136,0.6)'
              : 'linear-gradient(90deg, #ff3366, #ff6688)',
            transformOrigin: 'left center',
            transform: open ? 'rotate(-80deg)' : 'rotate(0deg)',
            boxShadow: open
              ? '0 0 16px rgba(0,255,136,0.5)'
              : '0 0 16px rgba(255,51,102,0.5)',
            borderRadius: open ? 5 : '0 20px 20px 0',
          }}
        />
        <div className="absolute bottom-0 left-0 w-full h-1 rounded-full" style={{ background: 'rgba(0,229,255,0.15)' }} />

        <div className="absolute top-4 left-1/2 -translate-x-1/2">
          {open ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full flex items-center justify-center animate-pulse"
                style={{ background: 'rgba(0,255,136,0.15)', border: '2px solid rgba(0,255,136,0.4)' }}>
                <CheckCircle2 size={22} style={{ color: '#00ff88' }} />
              </div>
              <span className="text-xs font-display font-bold uppercase tracking-widest" style={{ color: '#00ff88' }}>
                Разрешён
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ background: 'rgba(255,51,102,0.1)', border: '2px solid rgba(255,51,102,0.3)' }}>
                <XCircle size={22} style={{ color: '#ff3366' }} />
              </div>
              <span className="text-xs font-display font-bold uppercase tracking-widest" style={{ color: '#ff3366' }}>
                Ожидание
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function LogRow({ log }) {
  const granted = log.result === 'granted'
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg animate-fade-in"
      style={{ background: granted ? 'rgba(0,255,136,0.05)' : 'rgba(255,51,102,0.05)', border: `1px solid ${granted ? 'rgba(0,255,136,0.12)' : 'rgba(255,51,102,0.12)'}` }}>
      <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0"
        style={{ background: granted ? 'rgba(0,255,136,0.12)' : 'rgba(255,51,102,0.12)' }}>
        {granted
          ? <ShieldCheck size={13} style={{ color: '#00ff88' }} />
          : <ShieldX size={13} style={{ color: '#ff3366' }} />}
      </div>
      <div className="flex-1 min-w-0">
        <span className="font-mono text-sm font-semibold" style={{ color: granted ? '#00ff88' : '#ff3366' }}>
          {log.plate_number}
        </span>
        {log.owner_name && (
          <span className="ml-2 text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>{log.owner_name}</span>
        )}
      </div>
      <div className="flex items-center gap-1 text-xs flex-shrink-0" style={{ color: 'rgba(148,163,184,0.4)' }}>
        <Clock size={10} />
        {new Date(log.timestamp).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
      </div>
    </div>
  )
}

export default function AccessControl() {
  const [plate, setPlate] = useState('')
  const [checking, setChecking] = useState(false)
  const [lastResult, setLastResult] = useState(null)
  const [logs, setLogs] = useState([])
  const [loadingLogs, setLoadingLogs] = useState(true)

  const fetchLogs = useCallback(async () => {
    try {
      const data = await accessApi.getLogs(30)
      setLogs(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingLogs(false)
    }
  }, [])

  useEffect(() => {
    fetchLogs()
    const t = setInterval(fetchLogs, 10000)
    return () => clearInterval(t)
  }, [fetchLogs])

  async function handleCheck() {
    const p = plate.trim().toUpperCase()
    if (!p) return
    setChecking(true)
    try {
      const data = await accessApi.check(p)
      setLastResult(data)
      setPlate('')
      fetchLogs()
    } catch (e) {
      setLastResult({ access: false, message: e.message, plate_number: p })
    } finally {
      setChecking(false)
    }
  }

  const barrierOpen = lastResult?.access === true

  return (
    <div className="p-6">
      <PageHeader
        title="Контроль доступа"
        subtitle="Проверка номеров по белому списку и управление шлагбаумом"
      >
        <button
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all"
          style={{ background: 'rgba(0,229,255,0.08)', color: '#00e5ff', border: '1px solid rgba(0,229,255,0.15)' }}
          onClick={fetchLogs}
        >
          <RefreshCw size={13} />Обновить
        </button>
      </PageHeader>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-1 space-y-4">
          <Card glow={barrierOpen ? 'green' : 'red'}>
            <div className="font-display font-semibold text-sm mb-1" style={{ color: 'rgba(148,163,184,0.8)' }}>
              Шлагбаум
            </div>
            <BarrierViz open={barrierOpen} />

            {lastResult && (
              <div className="mt-2 px-3 py-2.5 rounded-lg text-center animate-fade-in"
                style={{
                  background: lastResult.access ? 'rgba(0,255,136,0.08)' : 'rgba(255,51,102,0.08)',
                  border: `1px solid ${lastResult.access ? 'rgba(0,255,136,0.2)' : 'rgba(255,51,102,0.2)'}`,
                }}>
                <div className="font-mono font-bold text-base" style={{ color: lastResult.access ? '#00ff88' : '#ff3366' }}>
                  {lastResult.plate_number}
                </div>
                <div className="text-xs mt-1" style={{ color: 'rgba(148,163,184,0.6)' }}>
                  {lastResult.message}
                </div>
                {lastResult.owner_name && (
                  <div className="text-xs mt-0.5 font-medium" style={{ color: 'rgba(148,163,184,0.5)' }}>
                    {lastResult.owner_name}
                  </div>
                )}
              </div>
            )}
          </Card>

          <Card>
            <div className="font-display font-semibold text-sm mb-3" style={{ color: 'rgba(148,163,184,0.8)' }}>
              Проверить номер
            </div>
            <div className="space-y-2">
              <input
                className="input-field uppercase"
                placeholder="А123ВС77"
                value={plate}
                maxLength={9}
                onChange={e => setPlate(e.target.value.toUpperCase())}
                onKeyDown={e => e.key === 'Enter' && handleCheck()}
              />
              <button
                className="btn-primary w-full flex items-center justify-center gap-2"
                onClick={handleCheck}
                disabled={checking || !plate.trim()}
                style={{ opacity: checking || !plate.trim() ? 0.5 : 1 }}
              >
                <Search size={13} />
                {checking ? 'Проверка...' : 'Проверить доступ'}
              </button>
            </div>
          </Card>
        </div>

        <div className="col-span-2">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div className="font-display font-semibold text-sm" style={{ color: 'rgba(148,163,184,0.8)' }}>
                История проверок
              </div>
              <Badge color="gray">{logs.length} записей</Badge>
            </div>
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
              {loadingLogs
                ? Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-10 rounded-lg animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} />
                  ))
                : logs.length === 0
                ? (
                  <div className="text-center py-12 text-sm" style={{ color: 'rgba(148,163,184,0.4)' }}>
                    Нет записей в логе
                  </div>
                )
                : logs.map(log => <LogRow key={log.id} log={log} />)
              }
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
