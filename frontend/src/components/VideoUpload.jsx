import { useState, useRef } from 'react'
import { Upload, Film, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { videoApi } from '../api.js'

export default function VideoUpload({ onSuccess }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  function handleFile(f) {
    if (!f) return
    setFile(f)
    setResult(null)
    setError(null)
  }

  function handleDrop(e) {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f && f.type.startsWith('video/')) handleFile(f)
  }

  async function handleUpload() {
    if (!file) return
    setUploading(true)
    setError(null)
    setResult(null)
    setProgress(0)

    try {
      const fd = new FormData()
      fd.append('video', file)
      const data = await videoApi.upload(fd, e => {
        if (e.total) setProgress(Math.round((e.loaded / e.total) * 100))
      })
      setResult(data)
      onSuccess?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  return (
    <div className="space-y-3">
      <div
        className="relative rounded-xl flex flex-col items-center justify-center gap-3 cursor-pointer transition-all duration-200"
        style={{
          height: '120px',
          border: `2px dashed ${dragging ? 'rgba(0,229,255,0.6)' : file ? 'rgba(0,229,255,0.35)' : 'rgba(0,229,255,0.18)'}`,
          background: dragging ? 'rgba(0,229,255,0.06)' : 'rgba(8,12,20,0.5)',
        }}
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="hidden"
          onChange={e => handleFile(e.target.files[0])}
        />
        {file ? (
          <>
            <Film size={24} style={{ color: '#00e5ff' }} />
            <div className="text-center">
              <div className="text-sm font-medium" style={{ color: '#00e5ff' }}>{file.name}</div>
              <div className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.5)' }}>
                {(file.size / 1024 / 1024).toFixed(1)} МБ
              </div>
            </div>
          </>
        ) : (
          <>
            <Upload size={24} style={{ color: 'rgba(0,229,255,0.4)' }} />
            <div className="text-center">
              <div className="text-sm font-medium" style={{ color: 'rgba(148,163,184,0.6)' }}>
                Перетащите видео или нажмите
              </div>
              <div className="text-xs mt-0.5" style={{ color: 'rgba(148,163,184,0.35)' }}>MP4, AVI, MOV, MKV</div>
            </div>
          </>
        )}
        {uploading && (
          <div className="absolute inset-0 rounded-xl flex flex-col items-center justify-center" style={{ background: 'rgba(8,12,20,0.9)' }}>
            <Loader2 size={22} className="animate-spin mb-2" style={{ color: '#00e5ff' }} />
            <div className="text-xs font-mono" style={{ color: '#00e5ff' }}>{progress}%</div>
            <div className="mt-2 w-32 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(0,229,255,0.15)' }}>
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${progress}%`, background: '#00e5ff' }} />
            </div>
          </div>
        )}
      </div>

      <button
        className="btn-primary w-full flex items-center justify-center gap-2"
        onClick={handleUpload}
        disabled={!file || uploading}
        style={{ opacity: !file || uploading ? 0.5 : 1, cursor: !file || uploading ? 'not-allowed' : 'pointer' }}
      >
        {uploading ? <><Loader2 size={14} className="animate-spin" /> Обработка...</> : <><Upload size={14} /> Загрузить и распознать</>}
      </button>

      {error && (
        <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm animate-fade-in" style={{ background: 'rgba(255,51,102,0.1)', border: '1px solid rgba(255,51,102,0.25)', color: '#ff3366' }}>
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {result && (
        <div className="px-3 py-2.5 rounded-lg text-sm animate-fade-in space-y-2" style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.2)' }}>
          <div className="flex items-center gap-2" style={{ color: '#00ff88' }}>
            <CheckCircle size={14} />
            <span className="font-semibold">{result.message}</span>
          </div>
          {result.sessions?.map((s, i) => (
            <div key={i} className="flex items-center justify-between text-xs font-mono px-2 py-1.5 rounded-md" style={{ background: 'rgba(0,255,136,0.06)' }}>
              <span style={{ color: '#00e5ff' }}>{s.plate_number}</span>
              <span style={{ color: 'rgba(148,163,184,0.6)' }}>
                {s.status === 'created' ? `→ место #${s.space || '—'}` : 'уже активна'}
                {s.demo && ' (демо)'}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
