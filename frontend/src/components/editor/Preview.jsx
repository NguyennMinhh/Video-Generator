import { useEffect, useRef } from 'react'
import { useEditorStore } from '../../store/editorStore'
import { staticUrl } from '../../api/client'

// ── CSS keyframes injected once into <head> at module load ───────────────────
const MOTION_KEYFRAMES = `
@keyframes prvZoomIn    { from{transform:scale(1)}          to{transform:scale(1.2)} }
@keyframes prvZoomOut   { from{transform:scale(1.2)}        to{transform:scale(1)} }
@keyframes prvPanLeft   { from{transform:translateX(5%) scale(1.08)}  to{transform:translateX(-5%) scale(1.08)} }
@keyframes prvPanRight  { from{transform:translateX(-5%) scale(1.08)} to{transform:translateX(5%) scale(1.08)} }
@keyframes prvPanUp     { from{transform:translateY(5%) scale(1.08)}  to{transform:translateY(-5%) scale(1.08)} }
@keyframes prvKenBurns  { from{transform:scale(1) translate(0,0)}     to{transform:scale(1.2) translate(-3%,-2%)} }
@keyframes prvPulse     { 0%,100%{transform:scale(1)} 50%{transform:scale(1.06)} }
@keyframes prvFadeIn    { from{opacity:0} to{opacity:1} }
@keyframes prvSlideLeft { from{transform:translateX(100%)} to{transform:translateX(0)} }
@keyframes prvSlideUp   { from{transform:translateY(100%)} to{transform:translateY(0)} }
@keyframes prvZoomBlend { from{transform:scale(1.3);opacity:0} to{transform:scale(1);opacity:1} }
`

const MOTION_ANIM = {
  zoom_in:   (d) => `prvZoomIn ${d}s ease-in-out forwards`,
  zoom_out:  (d) => `prvZoomOut ${d}s ease-in-out forwards`,
  pan_left:  (d) => `prvPanLeft ${d}s ease-in-out forwards`,
  pan_right: (d) => `prvPanRight ${d}s ease-in-out forwards`,
  pan_up:    (d) => `prvPanUp ${d}s ease-in-out forwards`,
  ken_burns: (d) => `prvKenBurns ${d}s ease-in-out forwards`,
  pulse:     ()  => `prvPulse 2s ease-in-out infinite`,
}

const TRANS_ANIM = {
  fade:       (d) => `prvFadeIn ${d}s ease-in-out`,
  slide_left: (d) => `prvSlideLeft ${d}s ease-out`,
  slide_up:   (d) => `prvSlideUp ${d}s ease-out`,
  zoom_blend: (d) => `prvZoomBlend ${d}s ease-out`,
}

// Inject keyframes once — avoids re-injecting on every render
if (typeof document !== 'undefined' && !document.getElementById('prv-motion-kf')) {
  const el = document.createElement('style')
  el.id          = 'prv-motion-kf'
  el.textContent = MOTION_KEYFRAMES
  document.head.appendChild(el)
}

const CSS_FILTERS = {
  cinematic: 'contrast(1.2) saturate(0.85) brightness(0.95)',
  noir:      'grayscale(1)',
  warm:      'sepia(0.3) brightness(1.1) saturate(1.3)',
  cool:      'hue-rotate(200deg) saturate(0.9)',
  dreamy:    'blur(0.5px) brightness(1.1) saturate(1.2)',
  vintage:   'sepia(0.5) contrast(0.9) brightness(0.9)',
  dramatic:  'contrast(1.5) brightness(0.9) saturate(0.7)',
}

export default function Preview() {
  const {
    images, title, subtitles, subtitle_style, subtitle_position, subtitle_font_size,
    show_subtitles, overlay_effects,
    audio, orientation, currentTime, setCurrentTime,
    isPlaying, setIsPlaying,
    transcript_timestamp_interval,
    manual_duration, setManualDuration,
    transition, transition_duration,
  } = useEditorStore()

  const canvasRef  = useRef(null)
  const timerRef   = useRef(null)
  const bgmRef     = useRef(null)
  const ttsRef     = useRef(null)
  const sfxRefs    = useRef({})
  const sfxFiredAt = useRef({})

  // ── Total duration: manual → TTS audio → last subtitle → last image+10 → 30s
  const totalDuration = (() => {
    if (manual_duration)             return manual_duration
    if (audio.tts?.duration_seconds) return audio.tts.duration_seconds
    if (subtitles.length)            return subtitles[subtitles.length - 1].end
    if (images.length)               return Math.max(...images.map((i) => i.start_time ?? 0)) + 10
    return 30
  })()

  // ── Active image at currentTime ──────────────────────────────────────────────
  const activeImage = (() => {
    if (!images.length) return null
    let active = images[0]
    for (const img of images) {
      if ((img.start_time ?? 0) <= currentTime) active = img
      else break
    }
    return active
  })()

  // ── Compute image display duration for motion animation timing ───────────────
  const activeIdx = images.findIndex((i) => i.id === activeImage?.id)
  const imgDur    = (() => {
    if (!activeImage) return 5
    const imgEnd = images[activeIdx + 1]?.start_time ?? totalDuration
    return Math.max(0.5, imgEnd - (activeImage.start_time ?? 0))
  })()

  // ── Build img animation: motion + transition enter (fade/slide/etc.) ─────────
  const transDur = transition_duration ?? 0.5
  const imgAnimation = (() => {
    const motion = activeImage ? (MOTION_ANIM[activeImage.motion_effect]?.(imgDur) ?? '') : ''
    const enter  = TRANS_ANIM[transition]?.(transDur) ?? `prvFadeIn ${transDur}s ease-in-out`
    return [motion, enter].filter(Boolean).join(', ')
  })()

  const imgFilter = CSS_FILTERS[activeImage?.filter_effect] ?? ''

  // ── Active subtitle ──────────────────────────────────────────────────────────
  const activeSub = subtitles.find((s) => currentTime >= s.start && currentTime <= s.end)

  // ── Playback timer ───────────────────────────────────────────────────────────
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        const t    = useEditorStore.getState().currentTime
        const next = parseFloat((t + 0.1).toFixed(2))
        if (next >= totalDuration) {
          setIsPlaying(false)
          setCurrentTime(totalDuration)
        } else {
          setCurrentTime(next)
        }
      }, 100)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [isPlaying, totalDuration])

  // ── Play/Pause audio ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (isPlaying) {
      if (bgmRef.current) { bgmRef.current.volume = audio.bgm?.volume ?? 0.3; bgmRef.current.play().catch(() => {}) }
      if (ttsRef.current) { ttsRef.current.volume = audio.tts?.volume ?? 1;   ttsRef.current.play().catch(() => {}) }
    } else {
      bgmRef.current?.pause()
      ttsRef.current?.pause()
      Object.values(sfxRefs.current).forEach((el) => el?.pause())
    }
  }, [isPlaying])

  // ── Sync audio on scrub ──────────────────────────────────────────────────────
  useEffect(() => {
    if (isPlaying) return
    if (bgmRef.current?.duration > 0) bgmRef.current.currentTime = currentTime % bgmRef.current.duration
    if (ttsRef.current) ttsRef.current.currentTime = Math.min(currentTime, ttsRef.current.duration || 0)
    sfxFiredAt.current = {}
  }, [currentTime, isPlaying])

  useEffect(() => { if (bgmRef.current) bgmRef.current.volume = audio.bgm?.volume ?? 0.3 }, [audio.bgm?.volume])
  useEffect(() => { if (ttsRef.current) ttsRef.current.volume = audio.tts?.volume ?? 1   }, [audio.tts?.volume])

  // ── SFX trigger ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isPlaying) return
    audio.sfx?.forEach((sfx) => {
      if (sfx.start_at == null) return
      const el   = sfxRefs.current[sfx.id]
      const diff = currentTime - sfx.start_at
      if (el && diff >= 0 && diff < 0.2 && sfxFiredAt.current[sfx.id] !== sfx.start_at) {
        sfxFiredAt.current[sfx.id] = sfx.start_at
        el.volume = sfx.volume ?? 1; el.currentTime = 0; el.play().catch(() => {})
      }
    })
  }, [currentTime, isPlaying, audio.sfx])

  useEffect(() => { if (!isPlaying) sfxFiredAt.current = {} }, [isPlaying])

  // ── Canvas overlays (title, subtitles, vignette, film grain, light leak, wave)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    const w = canvas.width
    const h = canvas.height
    const oe = overlay_effects

    if (title.text && currentTime >= title.start && currentTime <= title.end)
      drawTitle(ctx, title, w, h)

    if (activeSub && show_subtitles)
      drawSubtitle(ctx, activeSub.text, subtitle_style, subtitle_position, w, h, subtitle_font_size)

    if (oe.vignette)   drawVignette(ctx, w, h, oe.vignette_intensity   ?? 0.6)
    if (oe.film_grain) drawFilmGrain(ctx, w, h, oe.film_grain_intensity ?? 0.4)
    if (oe.light_leak) drawLightLeak(ctx, w, h, oe.light_leak_intensity ?? 0.5)
    if (oe.wave)       drawWave(ctx, w, h, oe.wave_intensity            ?? 0.5)
  }, [currentTime, title, activeSub, subtitle_style, subtitle_position,
      subtitle_font_size, show_subtitles, overlay_effects])

  const togglePlay = () => {
    if (currentTime >= totalDuration) {
      setCurrentTime(0)
      if (bgmRef.current) bgmRef.current.currentTime = 0
      if (ttsRef.current) ttsRef.current.currentTime = 0
      sfxFiredAt.current = {}
    }
    setIsPlaying(!isPlaying)
  }

  const safeTime = typeof currentTime === 'number' ? currentTime : 0
  const previewW = orientation === 'vertical' ? 270 : 480
  const previewH = orientation === 'vertical' ? 480 : 270

  // ── Transcript lines ─────────────────────────────────────────────────────────
  const transcriptLines = (() => {
    if (!subtitles.length) return []
    let lastShown = -Infinity
    return subtitles.map((seg) => {
      const show = transcript_timestamp_interval === 0 || seg.start - lastShown >= transcript_timestamp_interval
      if (show) lastShown = seg.start
      return { seg, showMark: show }
    })
  })()

  return (
    <div className="flex items-start gap-4">
      {/* ── Transcript panel ── */}
      {subtitles.length > 0 && (
        <div className="flex flex-col bg-zinc-900 rounded-xl border border-zinc-700 flex-shrink-0"
          style={{ width: 480, height: previewH }}>
          <div className="px-4 pt-3 pb-2 border-b border-zinc-800 flex-shrink-0 flex items-center justify-between">
            <div>
              <span className="text-sm font-semibold text-zinc-200 block">Transcript</span>
              <span className="text-[10px] text-zinc-500">Highlighted = currently playing</span>
            </div>
            <div className="text-right">
              <span className="text-lg font-mono font-bold text-violet-400 block">
                {formatMilliTime(safeTime)}
              </span>
              <span className="text-[10px] text-zinc-600 font-mono">
                / {formatMilliTime(totalDuration)}
              </span>
            </div>
          </div>
          <div className="overflow-y-auto flex-1 px-4 py-3 space-y-2">
            {transcriptLines.map(({ seg, showMark }) => (
              <div key={seg.id} className={`leading-snug ${
                activeSub?.id === seg.id ? 'text-violet-300' : 'text-zinc-400'
              }`}>
                {showMark && (
                  <span className="text-violet-500 font-mono block text-xs font-semibold mb-0.5">
                    {formatTimemark(seg.start)}
                  </span>
                )}
                <span className="text-sm">{seg.text}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Video + controls ── */}
      <div className="flex flex-col items-center gap-4">
        {/* Video frame */}
        <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-zinc-700"
          style={{ width: previewW, height: previewH }}>
          {activeImage
            ? <img
                key={activeImage.id}
                src={staticUrl(activeImage.url)}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                style={{ filter: imgFilter || undefined, animation: imgAnimation || undefined }}
              />
            : <div className="absolute inset-0 bg-zinc-800 flex items-center justify-center text-zinc-600 text-sm">
                Add images to preview
              </div>
          }
          <canvas ref={canvasRef} width={previewW} height={previewH}
            className="absolute inset-0 w-full h-full" />
        </div>

        {/* Scrubber */}
        <div className="flex items-center gap-3 w-full" style={{ maxWidth: previewW }}>
          <button onClick={togglePlay}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-zinc-700 hover:bg-violet-600 transition-colors text-sm flex-shrink-0">
            {isPlaying ? '⏸' : '▶'}
          </button>
          <input type="range" min={0} max={totalDuration || 1} step={0.1}
            value={safeTime}
            onChange={(e) => { setIsPlaying(false); setCurrentTime(Number(e.target.value)) }}
            className="flex-1 accent-violet-500 h-1.5"
          />
          <span className="text-xs text-zinc-500 flex-shrink-0">{safeTime.toFixed(1)}s</span>
        </div>

        {/* Duration override */}
        <div className="flex items-center gap-2 w-full" style={{ maxWidth: previewW }}>
          <span className="text-[10px] text-zinc-600 flex-shrink-0">Duration</span>
          <input type="number" min={1} step={1}
            value={manual_duration ?? totalDuration.toFixed(1)}
            onChange={(e) => setManualDuration(e.target.value ? Number(e.target.value) : null)}
            className="w-20 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-center outline-none focus:border-violet-500"
          />
          <span className="text-[10px] text-zinc-600">s</span>
          {manual_duration
            ? <button onClick={() => setManualDuration(null)} className="text-[10px] text-zinc-500 hover:text-violet-400 ml-1">reset to auto</button>
            : <span className="text-[10px] text-zinc-600 italic">
                {audio.tts?.duration_seconds ? 'from audio' : subtitles.length ? 'from transcript' : 'default'}
              </span>
          }
        </div>

        {/* Volume indicators */}
        {(audio.bgm || audio.tts || audio.sfx?.length > 0) && (
          <div className="flex gap-3 text-[10px] text-zinc-600" style={{ maxWidth: previewW }}>
            {audio.bgm && <span>♪ BGM {Math.round((audio.bgm.volume ?? 0.3) * 100)}%</span>}
            {audio.tts && <span>🎙 Voice {Math.round((audio.tts.volume ?? 1) * 100)}%</span>}
            {audio.sfx?.length > 0 && <span>🔊 {audio.sfx.length} SFX</span>}
          </div>
        )}
      </div>

      {/* Hidden audio elements */}
      {audio.bgm?.url && (
        <audio ref={bgmRef} src={staticUrl(audio.bgm.url)} loop preload="auto" style={{ display: 'none' }} />
      )}
      {audio.tts?.url && (
        <audio ref={ttsRef} src={staticUrl(audio.tts.url)} preload="auto" style={{ display: 'none' }} />
      )}
      {audio.sfx?.map((sfx) => sfx.url && (
        <audio key={sfx.id} preload="auto" src={staticUrl(sfx.url)}
          ref={(el) => { if (el) sfxRefs.current[sfx.id] = el }}
          style={{ display: 'none' }} />
      ))}
    </div>
  )
}


// ── Time helpers ──────────────────────────────────────────────────────────────

function formatTimemark(seconds) {
  const s = Math.floor(seconds)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function formatMilliTime(seconds) {
  const totalMs = Math.round((seconds ?? 0) * 1000)
  const ms = totalMs % 1000
  const s  = Math.floor(totalMs / 1000) % 60
  const m  = Math.floor(totalMs / 60000)
  return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`
}


// ── Canvas drawing helpers ────────────────────────────────────────────────────

function drawTitle(ctx, title, w, h) {
  ctx.save()
  const fontSize = title.font_size ?? 36
  const yMap     = { top: h * 0.1, center: h * 0.5, bottom: h * 0.85 }
  const x        = title.x != null ? title.x : w / 2
  const y        = title.y != null ? title.y : (yMap[title.position] ?? h * 0.5)
  const half     = fontSize / 2

  ctx.font         = `bold ${fontSize}px sans-serif`
  ctx.textAlign    = title.x != null ? 'left' : 'center'
  ctx.textBaseline = 'middle'

  if (title.style === 'bold_dark') {
    const metrics = ctx.measureText(title.text)
    const rx = title.x != null ? x - 12 : x - metrics.width / 2 - 12
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(rx, y - half - 4, metrics.width + 24, fontSize + 8)
    ctx.fillStyle = 'white'
  } else if (title.style === 'highlight') {
    ctx.fillStyle = '#FBBF24'
    ctx.fillText(title.text, x, y)
    ctx.restore(); return
  } else {
    ctx.shadowColor = 'black'
    ctx.shadowBlur  = 8
    ctx.fillStyle   = 'white'
  }
  ctx.fillText(title.text, x, y)
  ctx.restore()
}

function drawSubtitle(ctx, text, style, position, w, h, fontSize = 22) {
  ctx.save()
  const y    = position === 'top' ? h * 0.08 : h * 0.88
  const half = fontSize / 2
  ctx.font         = `bold ${fontSize}px sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'

  if (style === 'netflix') {
    const m = ctx.measureText(text)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(w / 2 - m.width / 2 - 8, y - half - 4, m.width + 16, fontSize + 8)
    ctx.fillStyle = 'white'
  } else if (style === 'bold_pop') {
    ctx.strokeStyle = 'black'; ctx.lineWidth = 4
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle = '#FBBF24'
  } else {
    ctx.strokeStyle = 'black'; ctx.lineWidth = 3
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle = 'white'
  }
  ctx.fillText(text, w / 2, y)
  ctx.restore()
}

function drawVignette(ctx, w, h, intensity = 0.6) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.9)
  g.addColorStop(0, 'rgba(0,0,0,0)')
  g.addColorStop(1, `rgba(0,0,0,${intensity})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function drawFilmGrain(ctx, w, h, intensity = 0.4) {
  // Render a downsampled noise texture scaled up for performance
  const scale = 4
  const sw = Math.ceil(w / scale)
  const sh = Math.ceil(h / scale)
  const off = document.createElement('canvas')
  off.width = sw; off.height = sh
  const oc   = off.getContext('2d')
  const data = oc.createImageData(sw, sh)
  const d    = data.data
  for (let i = 0; i < d.length; i += 4) {
    const v  = (Math.random() * 255) | 0
    d[i] = d[i + 1] = d[i + 2] = v
    d[i + 3] = (Math.random() * intensity * 120) | 0
  }
  oc.putImageData(data, 0, 0)
  ctx.save()
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(off, 0, 0, w, h)
  ctx.restore()
}

function drawLightLeak(ctx, w, h, intensity = 0.5) {
  ctx.save()
  const g = ctx.createLinearGradient(0, 0, w * 0.8, h * 0.4)
  g.addColorStop(0,   `rgba(255,200,100,${intensity * 0.6})`)
  g.addColorStop(0.4, `rgba(255,120,50,${intensity * 0.35})`)
  g.addColorStop(1,   'rgba(255,100,50,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
  ctx.restore()
}

function drawWave(ctx, w, h, intensity = 0.5) {
  // Animated horizontal light bands that ripple downward
  ctx.save()
  const t      = Date.now() / 900
  const bands  = 5
  const alpha  = intensity * 0.18
  for (let i = 0; i < bands; i++) {
    const yBase = (((i / bands) + (t * 0.04)) % 1) * h
    const g     = ctx.createLinearGradient(0, yBase - 40, 0, yBase + 40)
    g.addColorStop(0,   'rgba(255,255,255,0)')
    g.addColorStop(0.5, `rgba(255,255,255,${alpha})`)
    g.addColorStop(1,   'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, yBase - 40, w, 80)
  }
  ctx.restore()
}
