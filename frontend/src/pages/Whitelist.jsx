import { useState, useEffect, useCallback } from 'react'
import { ListChecks, Plus, Trash2, ToggleLeft, ToggleRight, User, Mail, Car, X, Loader2 } from 'lucide-react'
import { whitelistApi } from '../api.js'
import { PageHeader, Card, Badge, EmptyState, Spinner } from '../components/ui.jsx'

function AddModal({ onClose, onAdded }) {
  const [form, setForm] = useState({ plate_number: '', owner_name: '', owner_email: '', notes: '' })
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState(null)

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  async function submit() {
    if (!form.plate_number.trim() || !form.owner_name.trim()) return
    setLoading(true)
    setErr(null)
    try {
      await whitelistApi.add({ ...form, plate_number: form.plate_number.trim().toUpperCase() })
      onAdded()
      onClose()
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
          <div className="font-display font-bold text-base" style={{ color: '#00e5ff' }}>Добавить в белый список</div>
          <button onClick={onClose}><X size={16} style={{ color: 'rgba(148,163,184,0.5)' }} /></button>
        </div>
        <div className="p-5 space-y-3">
          {[
            { key: 'plate_number', label: 'Гос. номер *', placeholder: 'А123ВС77', icon: Car, upper: true },
            { key: 'owner_name', label: 'Владелец *', placeholder: 'Иванов Иван Иванович', icon: User },
            { key: 'owner_email', label: 'Email', placeholder: 'owner@example.com', icon: Mail },
            { key: 'notes', label: 'Примечания', placeholder: 'Директор, парковка A', icon: null },
          ].map(({ key, label, placeholder, icon: Icon, upper }) => (
            <div key={key}>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'rgba(148,163,184,0.6)' }}>{label}</label>
              <div className="relative">
                {Icon && <Icon size={13} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'rgba(0,229,255,0.4)' }} />}
                <input
                  className="input-field"
                  style={Icon ? { paddingLeft: '2rem' } : {}}
                  placeholder={placeholder}
                  value={form[key]}
                  onChange={e => set(key, upper ? e.target.value.toUpperCase() : e.target.value)}
                />
              </div>
            </div>
          ))}
          {err && <div className="text-xs px-3 py-2 rounded-lg" style={{ background: 'rgba(255,51,102,0.1)', color: '#ff3366' }}>{err}</div>}
          <div className="flex gap-2 pt-2">
            <button className="flex-1 px-4 py-2 rounded-lg text-sm font-medium" style={{ background: 'rgba(148,163,184,0.08)', color: 'rgba(148,163,184,0.6)' }} onClick={onClose}>Отмена</button>
            <button className="flex-1 btn-primary flex items-center justify-center gap-2" onClick={submit} disabled={loading}>
              {loading ? <><Loader2 size={13} className="animate-spin" />Добавление...</> : <><Plus size={13} />Добавить</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Whitelist() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [toggling, setToggling] = useState(null)

  const fetch = useCallback(async () => {
    try {
      const data = await whitelistApi.getAll()
      setEntries(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetch() }, [fetch])

  async function handleDelete(id) {
    setDeleting(id)
    try {
      await whitelistApi.remove(id)
      setEntries(e => e.filter(x => x.id !== id))
    } catch (e) {
      console.error(e)
    } finally {
      setDeleting(null)
    }
  }

  async function handleToggle(entry) {
    setToggling(entry.id)
    try {
      const updated = await whitelistApi.toggle(entry.id, !entry.is_active)
      setEntries(e => e.map(x => x.id === entry.id ? { ...x, is_active: updated.is_active } : x))
    } catch (e) {
      console.error(e)
    } finally {
      setToggling(null)
    }
  }

  const active = entries.filter(e => e.is_active).length

  return (
    <div className="p-6">
      <PageHeader title="Белый список" subtitle="Управление разрешёнными автомобилями">
        <button className="btn-primary flex items-center gap-1.5" onClick={() => setShowAdd(true)}>
          <Plus size={14} />Добавить
        </button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="glass-card p-4 flex items-center gap-3" style={{ borderColor: 'rgba(0,229,255,0.15)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,229,255,0.1)' }}>
            <ListChecks size={18} style={{ color: '#00e5ff' }} />
          </div>
          <div>
            <div className="font-display font-bold text-xl" style={{ color: '#00e5ff' }}>{entries.length}</div>
            <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>Всего записей</div>
          </div>
        </div>
        <div className="glass-card p-4 flex items-center gap-3" style={{ borderColor: 'rgba(0,255,136,0.15)' }}>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(0,255,136,0.1)' }}>
            <Car size={18} style={{ color: '#00ff88' }} />
          </div>
          <div>
            <div className="font-display font-bold text-xl" style={{ color: '#00ff88' }}>{active}</div>
            <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>Активных пропусков</div>
          </div>
        </div>
      </div>

      <Card>
        {loading ? (
          <div className="flex items-center justify-center py-16"><Spinner size={24} /></div>
        ) : entries.length === 0 ? (
          <EmptyState icon={ListChecks} title="Список пуст" sub="Добавьте первый автомобиль в белый список" />
        ) : (
          <div className="space-y-2">
            {entries.map(entry => (
              <div key={entry.id} className="flex items-center gap-3 px-3 py-3 rounded-xl animate-fade-in"
                style={{
                  background: entry.is_active ? 'rgba(0,229,255,0.04)' : 'rgba(148,163,184,0.03)',
                  border: `1px solid ${entry.is_active ? 'rgba(0,229,255,0.12)' : 'rgba(148,163,184,0.08)'}`,
                  opacity: entry.is_active ? 1 : 0.65,
                }}>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                  style={{ background: entry.is_active ? 'rgba(0,229,255,0.1)' : 'rgba(148,163,184,0.08)' }}>
                  <Car size={15} style={{ color: entry.is_active ? '#00e5ff' : 'rgba(148,163,184,0.5)' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm" style={{ color: entry.is_active ? '#00e5ff' : 'rgba(148,163,184,0.5)' }}>
                      {entry.plate_number}
                    </span>
                    <Badge color={entry.is_active ? 'green' : 'gray'}>{entry.is_active ? 'активен' : 'отключён'}</Badge>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5">
                    <span className="flex items-center gap-1 text-xs" style={{ color: 'rgba(148,163,184,0.5)' }}>
                      <User size={9} />{entry.owner_name}
                    </span>
                    {entry.owner_email && (
                      <span className="flex items-center gap-1 text-xs" style={{ color: 'rgba(148,163,184,0.4)' }}>
                        <Mail size={9} />{entry.owner_email}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: entry.is_active ? 'rgba(0,255,136,0.1)' : 'rgba(148,163,184,0.08)' }}
                    onClick={() => handleToggle(entry)}
                    disabled={toggling === entry.id}
                    title={entry.is_active ? 'Деактивировать' : 'Активировать'}
                  >
                    {toggling === entry.id
                      ? <Loader2 size={13} className="animate-spin" style={{ color: '#00e5ff' }} />
                      : entry.is_active
                        ? <ToggleRight size={15} style={{ color: '#00ff88' }} />
                        : <ToggleLeft size={15} style={{ color: 'rgba(148,163,184,0.4)' }} />}
                  </button>
                  <button
                    className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                    style={{ background: 'rgba(255,51,102,0.08)' }}
                    onClick={() => handleDelete(entry.id)}
                    disabled={deleting === entry.id}
                    title="Удалить"
                  >
                    {deleting === entry.id
                      ? <Loader2 size={13} className="animate-spin" style={{ color: '#ff3366' }} />
                      : <Trash2 size={13} style={{ color: '#ff3366' }} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {showAdd && <AddModal onClose={() => setShowAdd(false)} onAdded={fetch} />}
    </div>
  )
}
