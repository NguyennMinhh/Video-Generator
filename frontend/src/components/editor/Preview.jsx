import { useEffect, useRef } from 'react'
import { useEditorStore } from '../../store/editorStore'
import { staticUrl } from '../../api/client'

export default function Preview() {
  const {
    images, title, subtitles, subtitle_style, subtitle_position,
    overlay_effects, audio, orientation, currentTime, setCurrentTime,
    isPlaying, setIsPlaying,
  } = useEditorStore()

  const canvasRef  = useRef(null)
  const timerRef   = useRef(null)
  const bgmRef     = useRef(null)
  const ttsRef     = useRef(null)
  const sfxRefs    = useRef({})   // { [sfx.id]: HTMLAudioElement }
  const sfxFiredAt = useRef({})   // track last fired time to avoid double-trigger

  const totalDuration = images.reduce((s, i) => s + (i.duration_seconds || 5), 0)

  // ── Active image at currentTime ─────────────────────────────────────────
  const activeImage = (() => {
    let elapsed = 0
    for (const img of images) {
      elapsed += img.duration_seconds || 5
      if (currentTime < elapsed) return img
    }
    return images[images.length - 1] ?? null
  })()

  // ── Active subtitle ─────────────────────────────────────────────────────
  const activeSub = subtitles.find(
    (s) => currentTime >= s.start && currentTime <= s.end
  )

  // ── Playback timer ──────────────────────────────────────────────────────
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

  // ── Play / Pause all audio when isPlaying changes ───────────────────────
  useEffect(() => {
    if (isPlaying) {
      // BGM
      if (bgmRef.current) {
        bgmRef.current.volume = audio.bgm?.volume ?? 0.3
        bgmRef.current.play().catch(() => {})
      }
      // TTS / voice
      if (ttsRef.current) {
        ttsRef.current.volume = audio.tts?.volume ?? 1
        ttsRef.current.play().catch(() => {})
      }
    } else {
      bgmRef.current?.pause()
      ttsRef.current?.pause()
      // Pause all SFX
      Object.values(sfxRefs.current).forEach((el) => el?.pause())
    }
  }, [isPlaying])

  // ── Sync audio position when scrubber is dragged (not playing) ──────────
  useEffect(() => {
    if (isPlaying) return   // during playback the audio manages itself

    // BGM: loop-aware seek
    if (bgmRef.current && bgmRef.current.duration > 0) {
      bgmRef.current.currentTime = currentTime % bgmRef.current.duration
    }
    // TTS: seek to exact position
    if (ttsRef.current) {
      ttsRef.current.currentTime = Math.min(currentTime, ttsRef.current.duration || 0)
    }
    // Reset SFX fire tracker on seek
    sfxFiredAt.current = {}
  }, [currentTime, isPlaying])

  // ── Apply volume changes while playing ──────────────────────────────────
  useEffect(() => {
    if (bgmRef.current) bgmRef.current.volume = audio.bgm?.volume ?? 0.3
  }, [audio.bgm?.volume])

  useEffect(() => {
    if (ttsRef.current) ttsRef.current.volume = audio.tts?.volume ?? 1
  }, [audio.tts?.volume])

  // ── SFX: fire at their start_at timestamp ───────────────────────────────
  useEffect(() => {
    if (!isPlaying) return
    audio.sfx?.forEach((sfx) => {
      if (sfx.start_at == null) return
      const el = sfxRefs.current[sfx.id]
      if (!el) return
      const diff = currentTime - sfx.start_at
      // Fire once per SFX per playback: within 200ms window, not fired yet
      if (diff >= 0 && diff < 0.2 && sfxFiredAt.current[sfx.id] !== sfx.start_at) {
        sfxFiredAt.current[sfx.id] = sfx.start_at
        el.volume       = sfx.volume ?? 1
        el.currentTime  = 0
        el.play().catch(() => {})
      }
    })
  }, [currentTime, isPlaying, audio.sfx])

  // ── Reset SFX fire tracker when stopping ────────────────────────────────
  useEffect(() => {
    if (!isPlaying) sfxFiredAt.current = {}
  }, [isPlaying])

  // ── Canvas overlays ─────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    if (title.text && currentTime >= title.start && currentTime <= title.end) {
      drawTitle(ctx, title, canvas.width, canvas.height)
    }
    if (activeSub) {
      drawSubtitle(ctx, activeSub.text, subtitle_style, subtitle_position, canvas.width, canvas.height)
    }
    if (overlay_effects.vignette) {
      drawVignette(ctx, canvas.width, canvas.height)
    }
  }, [currentTime, title, activeSub, subtitle_style, subtitle_position, overlay_effects])

  const togglePlay = () => {
    if (currentTime >= totalDuration) {
      setCurrentTime(0)
      // Rewind audio
      if (bgmRef.current) bgmRef.current.currentTime = 0
      if (ttsRef.current) ttsRef.current.currentTime = 0
      sfxFiredAt.current = {}
    }
    setIsPlaying(!isPlaying)
  }

  const safeTime = typeof currentTime === 'number' ? currentTime : 0
  const previewW = orientation === 'vertical' ? 270 : 480
  const previewH = orientation === 'vertical' ? 480 : 270

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Video frame */}
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-zinc-700"
        style={{ width: previewW, height: previewH }}>
        {activeImage
          ? <img src={staticUrl(activeImage.url)} alt=""
              className="absolute inset-0 w-full h-full object-cover" />
          : <div className="absolute inset-0 bg-zinc-800 flex items-center justify-center text-zinc-600 text-sm">
              Add images to preview
            </div>
        }
        <canvas ref={canvasRef} width={previewW} height={previewH}
          className="absolute inset-0 w-full h-full" />
      </div>

      {/* Controls */}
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
        <span className="text-xs text-zinc-500 flex-shrink-0">
          {safeTime.toFixed(1)}s / {totalDuration.toFixed(1)}s
        </span>
      </div>

      {/* Volume indicators */}
      {(audio.bgm || audio.tts || audio.sfx?.length > 0) && (
        <div className="flex gap-3 text-[10px] text-zinc-600" style={{ maxWidth: previewW }}>
          {audio.bgm && <span>♪ BGM {Math.round((audio.bgm.volume ?? 0.3) * 100)}%</span>}
          {audio.tts && <span>🎙 Voice {Math.round((audio.tts.volume ?? 1) * 100)}%</span>}
          {audio.sfx?.length > 0 && <span>🔊 {audio.sfx.length} SFX</span>}
        </div>
      )}

      {/* Hidden audio elements */}
      {audio.bgm?.url && (
        <audio ref={bgmRef} src={staticUrl(audio.bgm.url)} loop preload="auto"
          style={{ display: 'none' }} />
      )}
      {audio.tts?.url && (
        <audio ref={ttsRef} src={staticUrl(audio.tts.url)} preload="auto"
          style={{ display: 'none' }} />
      )}
      {/* SFX audio elements — one per SFX entry */}
      {audio.sfx?.map((sfx) => (
        sfx.url && (
          <audio key={sfx.id} preload="auto"
            src={staticUrl(sfx.url)}
            ref={(el) => { if (el) sfxRefs.current[sfx.id] = el }}
            style={{ display: 'none' }}
          />
        )
      ))}
    </div>
  )
}


// ── Canvas drawing helpers ────────────────────────────────────────────────────

function drawTitle(ctx, title, w, h) {
  ctx.save()
  const yMap = { top: h * 0.1, center: h * 0.5, bottom: h * 0.85 }
  const y    = yMap[title.position] ?? h * 0.5
  ctx.font         = 'bold 36px sans-serif'
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'

  if (title.style === 'bold_dark') {
    const metrics = ctx.measureText(title.text)
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
    ctx.fillRect(w / 2 - metrics.width / 2 - 12, y - 24, metrics.width + 24, 48)
    ctx.fillStyle = 'white'
  } else if (title.style === 'highlight') {
    ctx.fillStyle = '#FBBF24'
    ctx.fillText(title.text, w / 2, y)
    ctx.restore()
    return
  } else {
    ctx.shadowColor = 'black'
    ctx.shadowBlur  = 8
    ctx.fillStyle   = 'white'
  }
  ctx.fillText(title.text, w / 2, y)
  ctx.restore()
}

function drawSubtitle(ctx, text, style, position, w, h) {
  ctx.save()
  const y = position === 'top' ? h * 0.08 : h * 0.88
  ctx.font         = 'bold 22px sans-serif'
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'

  if (style === 'netflix') {
    const m = ctx.measureText(text)
    ctx.fillStyle = 'rgba(0,0,0,0.5)'
    ctx.fillRect(w / 2 - m.width / 2 - 8, y - 16, m.width + 16, 32)
    ctx.fillStyle = 'white'
  } else if (style === 'bold_pop') {
    ctx.strokeStyle = 'black'
    ctx.lineWidth   = 4
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle   = '#FBBF24'
  } else {
    ctx.strokeStyle = 'black'
    ctx.lineWidth   = 3
    ctx.strokeText(text, w / 2, y)
    ctx.fillStyle   = 'white'
  }
  ctx.fillText(text, w / 2, y)
  ctx.restore()
}

function drawVignette(ctx, w, h) {
  const gradient = ctx.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.9)
  gradient.addColorStop(0, 'rgba(0,0,0,0)')
  gradient.addColorStop(1, 'rgba(0,0,0,0.6)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
}
