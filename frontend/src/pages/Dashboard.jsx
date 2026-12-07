import { useState, useEffect, useCallback } from 'react'
import { ParkingSquare, Car, CheckSquare, RefreshCw } from 'lucide-react'
import { spacesApi, sessionsApi } from '../api.js'
import { PageHeader, StatCard, Card } from '../components/ui.jsx'
import ParkingGrid from '../components/ParkingGrid.jsx'
import VideoUpload from '../components/VideoUpload.jsx'
import ActiveSessions from '../components/ActiveSessions.jsx'

export default function Dashboard() {
  const [spaces, setSpaces] = useState([])
  const [stats, setStats] = useState({ total: 0, free: 0, occupied: 0 })
  const [sessions, setSessions] = useState([])
  const [loadingSpaces, setLoadingSpaces] = useState(true)
  const [loadingSessions, setLoadingSessions] = useState(true)

  const fetchSpaces = useCallback(async () => {
    try {
      const data = await spacesApi.getAll()
      setSpaces(data.spaces || [])
      setStats({ total: data.total, free: data.free, occupied: data.occupied })
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingSpaces(false)
    }
  }, [])

  const fetchSessions = useCallback(async () => {
    try {
      const data = await sessionsApi.getActive()
      setSessions(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingSessions(false)
    }
  }, [])

  const refresh = useCallback(() => {
    setLoadingSpaces(true)
    setLoadingSessions(true)
    fetchSpaces()
    fetchSessions()
  }, [fetchSpaces, fetchSessions])

  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 15000)
    return () => clearInterval(t)
  }, [refresh])

  return (
    <div className="p-6">
      <PageHeader
        title="Dashboard"
        subtitle="Мониторинг парковочных мест в реальном времени"
      >
        <button
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all"
          style={{ background: 'rgba(0,229,255,0.08)', color: '#00e5ff', border: '1px solid rgba(0,229,255,0.15)' }}
          onClick={refresh}
        >
          <RefreshCw size={13} />
          Обновить
        </button>
      </PageHeader>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <StatCard label="Всего мест" value={stats.total} icon={ParkingSquare} color="cyan" />
        <StatCard label="Свободно" value={stats.free} icon={CheckSquare} color="green" />
        <StatCard label="Занято" value={stats.occupied} icon={Car} color="red" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div className="font-display font-semibold text-sm" style={{ color: 'rgba(148,163,184,0.8)' }}>
                Карта парковки
              </div>
              <div className="flex items-center gap-3 text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: '#00ff88' }} />свободно
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: '#ff3366' }} />занято
                </span>
              </div>
            </div>
            <ParkingGrid spaces={spaces} loading={loadingSpaces} />
          </Card>

          <Card>
            <div className="font-display font-semibold text-sm mb-4" style={{ color: 'rgba(148,163,184,0.8)' }}>
              Активные сессии ({sessions.length})
            </div>
            <ActiveSessions sessions={sessions} loading={loadingSessions} onRefresh={refresh} />
          </Card>
        </div>

        <div>
          <Card>
            <div className="font-display font-semibold text-sm mb-4" style={{ color: 'rgba(148,163,184,0.8)' }}>
              Загрузка видео с камеры
            </div>
            <VideoUpload onSuccess={refresh} />
          </Card>
        </div>
      </div>
    </div>
  )
}
