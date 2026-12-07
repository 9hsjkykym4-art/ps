import { useState, useRef, useEffect } from 'react'
import {
  Upload, Play, Pause, Film, Zap, CheckCircle2,
  Eye, BarChart2, Clock, Shield, RefreshCw, Loader2, AlertCircle
} from 'lucide-react'
import { videoApi } from '../api.js'

function PlateCard({ detection, isNew }) {
  const pct = Math.round((detection.confidence || 0) * 100)
  const barColor = pct >= 85 ? '#00ff88' : pct >= 65 ? '#ffab00' : '#ff3366'

  return (
    <div
      className="rounded-xl p-4 animate-fade-in"
      style={{
        background: 'rgba(13,19,33,0.95)',
        border: `1px solid ${isNew ? 'rgba(0,229,255,0.6)' : 'rgba(0,229,255,0.15)'}`,
        boxShadow: isNew ? '0 0 24px rgba(0,229,255,0.25)' : 'none',
        transition: 'border-color 0.5s, box-shadow 0.5s',
      }}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {detection.demo && (
            <span className="text-xs px-1.5 py-0.5 rounded font-bold uppercase"
              style={{ background: 'rgba(255,171,0,0.15)', color: '#ffab00' }}>демо</span>
          )}
          {isNew && (
            <span className="text-xs font-bold uppercase tracking-wider animate-pulse"
              style={{ color: '#00ff88' }}>● новый</span>
          )}
        </div>
        <div className="flex items-center gap-1 text-xs font-mono" style={{ color: 'rgba(148,163,184,0.45)' }}>
          <Clock size={10} />
          {detection.timestamp}
        </div>
      </div>

      <div className="font-mono font-black text-2xl tracking-widest mb-3"
        style={{
          color: '#00e5ff',
          textShadow: isNew ? '0 0 20px rgba(0,229,255,0.7)' : 'none',
          letterSpacing: '0.18em',
        }}>
        {detection.plate_number}
      </div>

      <div>
        <div className="flex justify-between text-xs mb-1.5">
          <span style={{ color: 'rgba(148,163,184,0.5)' }}>Уверенность OCR</span>
          <span className="font-mono font-bold" style={{ color: barColor }}>{pct}%</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
          <div className="h-full rounded-full transition-all duration-1000"
            style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${barColor}66, ${barColor})` }} />
        </div>
      </div>
    </div>
  )
}

function StepBadge({ num, label, done, active }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-display font-bold text-sm"
        style={{
          background: done ? 'rgba(0,255,136,0.15)' : active ? 'rgba(0,229,255,0.15)' : 'rgba(255,255,255,0.04)',
          border: `1px solid ${done ? 'rgba(0,255,136,0.4)' : active ? 'rgba(0,229,255,0.4)' : 'rgba(255,255,255,0.08)'}`,
          color: done ? '#00ff88' : active ? '#00e5ff' : 'rgba(148,163,184,0.3)',
        }}>
        {done ? <CheckCircle2 size={16} /> : num}
      </div>
      <span className="text-sm" style={{ color: done ? '#00ff88' : active ? '#e2e8f0' : 'rgba(148,163,184,0.35)' }}>
        {label}
      </span>
    </div>
  )
}

export default function Demo() {
  const [file, setFile] = useState(null)
  const [dragging, setDragging] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [visibleDetections, setVisibleDetections] = useState([])
  const [newIdx, setNewIdx] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [videoReady, setVideoReady] = useState(false)
  const [step, setStep] = useState(0)

  const videoRef = useRef(null)
  const inputRef = useRef(null)
  const timersRef = useRef([])
  const shownRef = useRef(new Set())

  function resetAll() {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
    shownRef.current = new Set()
    setVisibleDetections([])
    setNewIdx(null)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setVideoReady(false)
  }

  function handleFile(f) {
    if (!f) return
    resetAll()
    setFile(f)
    setResult(null)
    setError(null)
    setStep(1)
    if (videoRef.current) {
      videoRef.current.src = URL.createObjectURL(f)
      videoRef.current.load()
    }
  }

  function showDetectionAt(det, idx) {
    setVisibleDetections(prev => {
      if (prev.find(d => d.plate_number === det.plate_number)) return prev
      return [...prev, det]
    })
    setNewIdx(idx)
    const t = setTimeout(() => setNewIdx(n => n === idx ? null : n), 2500)
    timersRef.current.push(t)
  }

  async function handleProcess() {
    if (!file || processing) return
    resetAll()
    setProcessing(true)
    setError(null)
    setProgress(0)
    setStep(2)

    try {
      const fd = new FormData()
      fd.append('video', file)
      fd.append('demo_only', 'true')
      const data = await videoApi.upload(fd, e => {
        if (e.total) setProgress(Math.round((e.loaded / e.total) * 100))
      })
      setResult(data)
      setStep(3)
    } catch (e) {
      setError(e.message)
      setStep(1)
    } finally {
      setProcessing(false)
    }
  }

  // Attach video events once on mount
  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    const onMeta = () => setDuration(vid.duration || 0)
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onReady = () => setVideoReady(true)
    vid.addEventListener('loadedmetadata', onMeta)
    vid.addEventListener('play', onPlay)
    vid.addEventListener('pause', onPause)
    vid.addEventListener('canplay', onReady)
    return () => {
      vid.removeEventListener('loadedmetadata', onMeta)
      vid.removeEventListener('play', onPlay)
      vid.removeEventListener('pause', onPause)
      vid.removeEventListener('canplay', onReady)
    }
  }, [])

  // Wire up timeupdate when result arrives (video-synced reveal)
  useEffect(() => {
    if (!result?.sessions?.length) return
    const vid = videoRef.current
    if (!vid) return

    const sorted = [...result.sessions].sort(
      (a, b) => (a.timestamp_seconds || 0) - (b.timestamp_seconds || 0)
    )

    if (!result.video_url) {
      // No server video URL — animate with timers
      sorted.forEach((det, i) => {
        const t = setTimeout(() => showDetectionAt(det, i), i * 1800 + 600)
        timersRef.current.push(t)
      })
      return
    }

    // Server returned video URL — sync to playback time
    function onTimeUpdate() {
      setCurrentTime(vid.currentTime)
      sorted.forEach((det, i) => {
        const ts = det.timestamp_seconds || 0
        if (vid.currentTime >= ts && !shownRef.current.has(i)) {
          shownRef.current.add(i)
          showDetectionAt(det, i)
        }
      })
    }

    vid.addEventListener('timeupdate', onTimeUpdate)
    return () => vid.removeEventListener('timeupdate', onTimeUpdate)
  }, [result])

  function togglePlay() {
    const vid = videoRef.current
    if (!vid) return
    vid.paused ? vid.play() : vid.pause()
  }

  const timePct = duration > 0 ? (currentTime / duration) * 100 : 0
  const hasVideo = !!file

  return (
    <div className="min-h-screen p-6" style={{ background: 'var(--surface-900)' }}>
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest"
                style={{ background: 'rgba(0,229,255,0.1)', color: '#00e5ff', border: '1px solid rgba(0,229,255,0.25)' }}>
                Live Demo
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest"
                style={{ background: 'rgba(0,255,136,0.1)', color: '#00ff88', border: '1px solid rgba(0,255,136,0.2)' }}>
                AI Vision
              </span>
            </div>
            <h1 className="font-display font-black text-4xl mb-2" style={{
              background: 'linear-gradient(135deg, #e2e8f0 30%, #00e5ff)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            }}>
              ParkOS Vision
            </h1>
            <p className="text-sm" style={{ color: 'rgba(148,163,184,0.55)', maxWidth: 440 }}>
              Автоматическое распознавание государственных номеров автомобилей на основе компьютерного зрения
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { icon: Eye, label: 'OpenCV', sub: 'детекция зон' },
              { icon: Zap, label: 'EasyOCR', sub: 'нейросеть' },
              { icon: Shield, label: '~90%', sub: 'точность' },
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl text-center"
                style={{ background: 'rgba(13,19,33,0.8)', border: '1px solid rgba(0,229,255,0.1)' }}>
                <Icon size={17} style={{ color: '#00e5ff' }} />
                <div className="font-display font-bold text-sm" style={{ color: '#e2e8f0' }}>{label}</div>
                <div className="text-xs" style={{ color: 'rgba(148,163,184,0.4)' }}>{sub}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-5">
          {/* LEFT — video player */}
          <div className="col-span-2 space-y-4">

            {/* Video zone — always rendered */}
            <div className="rounded-2xl overflow-hidden relative"
              style={{
                background: '#000',
                border: '1px solid rgba(0,229,255,0.15)',
                minHeight: 340,
              }}>

              {/* The video element is ALWAYS in the DOM */}
              <video
                ref={videoRef}
                className="w-full block"
                style={{
                  maxHeight: 420,
                  display: hasVideo ? 'block' : 'none',
                  background: '#000',
                  cursor: 'pointer',
                }}
                onClick={togglePlay}
                playsInline
              />

              {/* Scan line — only while processing */}
              {processing && (
                <div className="absolute inset-0 overflow-hidden pointer-events-none rounded-2xl">
                  <div style={{
                    position: 'absolute', left: 0, right: 0, height: 2,
                    background: 'linear-gradient(90deg, transparent, #00e5ff, transparent)',
                    animation: 'scanLine 1.8s linear infinite',
                    opacity: 0.8,
                  }} />
                </div>
              )}

              {/* Drop zone — shown when no file */}
              {!hasVideo && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer"
                  style={{
                    background: dragging ? 'rgba(0,229,255,0.04)' : 'transparent',
                    border: `2px dashed ${dragging ? 'rgba(0,229,255,0.5)' : 'rgba(0,229,255,0.18)'}`,
                    borderRadius: 16,
                    transition: 'all 0.2s',
                  }}
                  onDragOver={e => { e.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]) }}
                  onClick={() => inputRef.current?.click()}
                >
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                    style={{ background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.18)' }}>
                    <Film size={28} style={{ color: 'rgba(0,229,255,0.5)' }} />
                  </div>
                  <div className="font-display font-bold text-lg mb-1" style={{ color: 'rgba(148,163,184,0.65)' }}>
                    Загрузите видео с парковки
                  </div>
                  <div className="text-sm" style={{ color: 'rgba(148,163,184,0.3)' }}>
                    MP4, AVI, MOV, MKV · перетащите или нажмите
                  </div>
                </div>
              )}

              {/* Processing overlay on top of video */}
              {processing && hasVideo && (
                <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl pointer-events-none"
                  style={{ background: 'rgba(8,12,20,0.75)', backdropFilter: 'blur(4px)' }}>
                  <Loader2 size={32} className="animate-spin mb-3" style={{ color: '#00e5ff' }} />
                  <div className="font-display font-semibold text-base mb-1" style={{ color: '#00e5ff' }}>
                    Анализ нейросетью...
                  </div>
                  <div className="text-sm mb-4" style={{ color: 'rgba(148,163,184,0.5)' }}>
                    OpenCV + EasyOCR
                  </div>
                  <div className="w-48 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,229,255,0.1)' }}>
                    <div className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${progress || 5}%`, background: 'linear-gradient(90deg, #00e5ff, #4d9fff)' }} />
                  </div>
                  <div className="text-xs font-mono mt-2" style={{ color: 'rgba(148,163,184,0.4)' }}>{progress}%</div>
                </div>
              )}

              {/* Plate found flash overlay — synced to video time */}
              {newIdx !== null && visibleDetections[newIdx] && (
                <div className="absolute top-4 left-0 right-0 flex justify-center pointer-events-none">
                  <div className="px-6 py-3 rounded-xl font-mono font-black text-2xl tracking-widest"
                    style={{
                      background: 'rgba(8,12,20,0.92)',
                      border: '2px solid #00e5ff',
                      color: '#00e5ff',
                      textShadow: '0 0 24px rgba(0,229,255,0.9)',
                      boxShadow: '0 0 40px rgba(0,229,255,0.35)',
                      letterSpacing: '0.2em',
                      animation: 'plateFlash 0.4s ease-out',
                    }}>
                    ✓ {visibleDetections[newIdx].plate_number}
                  </div>
                </div>
              )}

              {/* Video controls */}
              {hasVideo && !processing && (
                <div className="absolute bottom-0 left-0 right-0 p-3"
                  style={{ background: 'linear-gradient(transparent, rgba(8,12,20,0.92))' }}>
                  <div className="flex items-center gap-3">
                    <button onClick={togglePlay}
                      className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(0,229,255,0.18)' }}>
                      {isPlaying
                        ? <Pause size={13} style={{ color: '#00e5ff' }} />
                        : <Play size={13} style={{ color: '#00e5ff' }} />}
                    </button>
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden cursor-pointer"
                      style={{ background: 'rgba(255,255,255,0.08)' }}
                      onClick={e => {
                        if (!videoRef.current || !duration) return
                        const r = e.currentTarget.getBoundingClientRect()
                        videoRef.current.currentTime = ((e.clientX - r.left) / r.width) * duration
                      }}>
                      <div className="h-full rounded-full" style={{ width: `${timePct}%`, background: '#00e5ff', transition: 'width 0.1s' }} />
                    </div>
                    <span className="text-xs font-mono flex-shrink-0" style={{ color: 'rgba(148,163,184,0.45)' }}>
                      {Math.floor(currentTime)}s / {Math.floor(duration)}s
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Controls row */}
            <div className="flex gap-3">
              <div
                className="flex-1 flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all"
                style={{
                  background: file ? 'rgba(0,229,255,0.04)' : 'rgba(13,19,33,0.5)',
                  border: `1px dashed ${file ? 'rgba(0,229,255,0.3)' : 'rgba(0,229,255,0.12)'}`,
                }}
                onClick={() => inputRef.current?.click()}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={e => handleFile(e.target.files[0])}
                />
                <Upload size={14} style={{ color: file ? '#00e5ff' : 'rgba(148,163,184,0.3)' }} />
                <span className="text-sm truncate" style={{ color: file ? '#00e5ff' : 'rgba(148,163,184,0.35)' }}>
                  {file ? file.name : 'Выбрать видеофайл'}
                </span>
                {file && (
                  <span className="ml-auto text-xs flex-shrink-0" style={{ color: 'rgba(148,163,184,0.4)' }}>
                    {(file.size / 1024 / 1024).toFixed(1)} МБ
                  </span>
                )}
              </div>

              <button
                onClick={handleProcess}
                disabled={!file || processing}
                className="flex items-center gap-2 px-6 py-3 rounded-xl font-display font-bold text-sm transition-all flex-shrink-0"
                style={{
                  background: file && !processing ? 'linear-gradient(135deg, #00e5ff, #4d9fff)' : 'rgba(0,229,255,0.07)',
                  color: file && !processing ? '#080c14' : 'rgba(0,229,255,0.35)',
                  cursor: file && !processing ? 'pointer' : 'not-allowed',
                  minWidth: 190,
                }}>
                {processing
                  ? <><Loader2 size={14} className="animate-spin" />Анализ OCR...</>
                  : result
                    ? <><RefreshCw size={14} />Анализировать снова</>
                    : <><Zap size={14} />Запустить распознавание</>}
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm"
                style={{ background: 'rgba(255,51,102,0.08)', border: '1px solid rgba(255,51,102,0.2)', color: '#ff3366' }}>
                <AlertCircle size={14} />
                {error}
              </div>
            )}

            {/* Tech cards */}
            <div className="grid grid-cols-4 gap-3">
              {[
                { icon: Eye, title: 'Детекция зон', desc: 'OpenCV ищет прямоугольные контуры с пропорциями номерного знака' },
                { icon: Zap, title: 'OCR нейросеть', desc: 'EasyOCR читает текст через CRAFT + CRNN после предобработки CLAHE' },
                { icon: CheckCircle2, title: 'Нормализация', desc: 'Конвертация кириллицы в латиницу и валидация паттерна РФ' },
                { icon: BarChart2, title: 'Уверенность', desc: 'Вероятность корректного распознавания каждого номера' },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="rounded-xl p-3"
                  style={{ background: 'rgba(13,19,33,0.6)', border: '1px solid rgba(0,229,255,0.07)' }}>
                  <div className="flex items-center gap-2 mb-1.5">
                    <Icon size={13} style={{ color: '#00e5ff' }} />
                    <span className="font-display font-semibold text-xs" style={{ color: '#e2e8f0' }}>{title}</span>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.45)' }}>{desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT — steps + results */}
          <div className="space-y-4">
            <div className="rounded-xl p-4" style={{ background: 'rgba(13,19,33,0.8)', border: '1px solid rgba(0,229,255,0.1)' }}>
              <div className="font-display font-bold text-xs uppercase tracking-widest mb-4"
                style={{ color: 'rgba(148,163,184,0.45)' }}>Процесс</div>
              <div className="space-y-3">
                <StepBadge num="1" label="Загрузка видео" done={step >= 2} active={step === 1} />
                <div className="w-px h-3 ml-4" style={{ background: 'rgba(0,229,255,0.08)' }} />
                <StepBadge num="2" label="OpenCV — поиск зон" done={step >= 3} active={step === 2} />
                <div className="w-px h-3 ml-4" style={{ background: 'rgba(0,229,255,0.08)' }} />
                <StepBadge num="3" label="EasyOCR — чтение" done={!!result && !processing} active={processing} />
                <div className="w-px h-3 ml-4" style={{ background: 'rgba(0,229,255,0.08)' }} />
                <StepBadge num="4" label="Результат" done={!!result} active={step === 3 && !result} />
              </div>
            </div>

            <div className="rounded-xl p-4" style={{ background: 'rgba(13,19,33,0.8)', border: '1px solid rgba(0,229,255,0.1)' }}>
              <div className="flex items-center justify-between mb-3">
                <div className="font-display font-bold text-xs uppercase tracking-widest"
                  style={{ color: 'rgba(148,163,184,0.45)' }}>Распознанные номера</div>
                {visibleDetections.length > 0 && (
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(0,255,136,0.12)', color: '#00ff88' }}>
                    {visibleDetections.length}
                  </span>
                )}
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto">
                {visibleDetections.length === 0 ? (
                  <div className="text-center py-10">
                    <BarChart2 size={26} style={{ color: 'rgba(0,229,255,0.12)', margin: '0 auto 10px' }} />
                    <div className="text-xs" style={{ color: 'rgba(148,163,184,0.28)' }}>
                      {processing ? 'Идёт анализ...' : 'Загрузите видео и нажмите "Запустить"'}
                    </div>
                  </div>
                ) : (
                  visibleDetections.map((det, i) => (
                    <PlateCard key={det.plate_number} detection={det} isNew={newIdx === i} />
                  ))
                )}
              </div>
            </div>

            {result && (
              <div className="rounded-xl p-4 space-y-3"
                style={{ background: 'rgba(0,255,136,0.05)', border: '1px solid rgba(0,255,136,0.15)' }}>
                <div className="font-display font-bold text-xs uppercase tracking-widest" style={{ color: '#00ff88' }}>
                  Итоги анализа
                </div>
                {[
                  { label: 'Распознано номеров', value: result.detected },
                  {
                    label: 'Режим OCR',
                    value: result.sessions?.[0]?.demo ? 'Демо (OCR недоступен)' : 'Нейросеть',
                    warn: result.sessions?.[0]?.demo,
                  },
                  {
                    label: 'Средняя уверенность',
                    value: result.sessions?.length
                      ? Math.round(result.sessions.reduce((s, x) => s + (x.confidence || 0), 0) / result.sessions.length * 100) + '%'
                      : '—',
                  },
                ].map(({ label, value, warn }) => (
                  <div key={label} className="flex justify-between text-sm">
                    <span style={{ color: 'rgba(148,163,184,0.5)' }}>{label}</span>
                    <span className="font-mono font-semibold" style={{ color: warn ? '#ffab00' : '#00ff88' }}>{value}</span>
                  </div>
                ))}
                {result.sessions?.[0]?.demo && (
                  <div className="mt-2 flex items-start gap-2 text-xs px-3 py-2 rounded-lg"
                    style={{ background: 'rgba(255,171,0,0.08)', border: '1px solid rgba(255,171,0,0.2)', color: '#ffab00' }}>
                    <AlertCircle size={12} className="mt-0.5 flex-shrink-0" />
                    <span>EasyOCR не установлен. Запустите: <code className="font-mono">pip install easyocr</code> в venv и перезапустите сервер</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scanLine {
          0%   { top: 0; }
          100% { top: 100%; }
        }
        @keyframes plateFlash {
          0%   { opacity: 0; transform: scale(0.88) translateY(-8px); }
          60%  { opacity: 1; transform: scale(1.03) translateY(0); }
          100% { opacity: 1; transform: scale(1)    translateY(0); }
        }
      `}</style>
    </div>
  )
}
