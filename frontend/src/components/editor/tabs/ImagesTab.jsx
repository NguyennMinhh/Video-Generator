import { useRef } from 'react'
import { useEditorStore } from '../../../store/editorStore'
import { api, staticUrl } from '../../../api/client'
import { v4 as uuid } from 'uuid'

const MOTION_EFFECTS = [
  { value: 'none',       label: 'Static' },
  { value: 'ken_burns',  label: 'Ken Burns' },
  { value: 'zoom_in',    label: 'Zoom In' },
  { value: 'zoom_out',   label: 'Zoom Out' },
  { value: 'pan_left',   label: 'Pan Left' },
  { value: 'pan_right',  label: 'Pan Right' },
  { value: 'pan_up',     label: 'Pan Up' },
  { value: 'pulse',      label: 'Pulse' },
]

const FILTER_EFFECTS = [
  { value: 'normal',    label: 'Normal' },
  { value: 'cinematic', label: 'Cinematic' },
  { value: 'noir',      label: 'Noir (B&W)' },
  { value: 'warm',      label: 'Warm' },
  { value: 'cool',      label: 'Cool' },
  { value: 'dreamy',    label: 'Dreamy' },
  { value: 'vintage',   label: 'Vintage' },
  { value: 'dramatic',  label: 'Dramatic' },
]

const TRANSITIONS = [
  { value: 'fade',       label: 'Fade' },
  { value: 'cut',        label: 'Cut (instant)' },
  { value: 'slide_left', label: 'Slide Left' },
  { value: 'slide_up',   label: 'Slide Up' },
  { value: 'zoom_blend', label: 'Zoom Blend' },
]

const OVERLAY_EFFECTS = [
  { key: 'vignette',   label: 'Vignette',     defaultIntensity: 0.6 },
  { key: 'film_grain', label: 'Film Grain',   defaultIntensity: 0.4 },
  { key: 'light_leak', label: 'Light Leak',   defaultIntensity: 0.5 },
  { key: 'wave',       label: 'Wave Ripple',  defaultIntensity: 0.5 },
]

export default function ImagesTab() {
  const {
    images, addImage, removeImage, updateImage,
    transition, setTransition,
    transition_duration, setTransitionDuration,
    overlay_effects, toggleOverlayEffect, setOverlayIntensity,
  } = useEditorStore()

  const fileRef = useRef()

  const handleFiles = async (files) => {
    for (const file of Array.from(files)) {
      const result = await api.upload('/media/image', file)
      addImage({ id: uuid(), ...result })
    }
  }

  const onDrop = (e) => {
    e.preventDefault()
    handleFiles(e.dataTransfer.files)
  }

  return (
    <div className="space-y-5">
      {/* Upload zone */}
      <div onDrop={onDrop} onDragOver={(e) => e.preventDefault()}
        onClick={() => fileRef.current.click()}
        className="border-2 border-dashed border-zinc-700 hover:border-violet-500 rounded-xl p-6 text-center cursor-pointer transition-colors">
        <p className="text-zinc-400 text-sm">Drop images here or click to choose</p>
        <p className="text-zinc-600 text-xs mt-1">JPG, PNG, WebP supported</p>
        <input ref={fileRef} type="file" multiple accept="image/*"
          className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      </div>

      {/* Image count */}
      {images.length > 0 && (
        <p className="text-xs text-zinc-500 text-right">
          {images.length} image{images.length !== 1 ? 's' : ''} — duration follows audio
        </p>
      )}

      {/* Image list */}
      {images.length === 0
        ? <p className="text-zinc-600 text-sm text-center py-4">No images yet. Add images above.</p>
        : images.map((img, idx) => {
          const nextStart  = images[idx + 1]?.start_time ?? null
          const derivedDur = nextStart != null
            ? Math.max(0, nextStart - (img.start_time ?? 0)).toFixed(1)
            : null

          return (
            <div key={img.id} className="bg-zinc-800 rounded-xl overflow-hidden">
              <div className="flex gap-3 p-3">
                <img src={staticUrl(img.url)} alt=""
                  className="w-16 h-12 object-cover rounded-lg flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-zinc-400 truncate">{img.filename}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <div>
                      <label className="text-[10px] text-zinc-600 block mb-0.5">Appears at (s)</label>
                      <input type="number" min={0} step={0.5}
                        value={img.start_time ?? 0}
                        onChange={(e) => updateImage(img.id, { start_time: Number(e.target.value) })}
                        className="w-20 bg-zinc-900 rounded px-2 py-1 text-xs text-center border border-zinc-700"
                      />
                    </div>
                    <span className="text-[10px] text-zinc-600 mt-4">
                      {derivedDur != null ? `lasts ${derivedDur}s` : 'to end'}
                    </span>
                  </div>
                </div>
                <button onClick={() => removeImage(img.id)}
                  className="text-zinc-600 hover:text-red-400 text-sm self-start mt-0.5">✕</button>
              </div>

              {/* Effects row */}
              <div className="border-t border-zinc-700 px-3 pb-3 pt-2 grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] text-zinc-500 block mb-1">Motion</label>
                  <select value={img.motion_effect || 'none'}
                    onChange={(e) => updateImage(img.id, { motion_effect: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs">
                    {MOTION_EFFECTS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] text-zinc-500 block mb-1">Filter</label>
                  <select value={img.filter_effect || 'normal'}
                    onChange={(e) => updateImage(img.id, { filter_effect: e.target.value })}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs">
                    {FILTER_EFFECTS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )
        })
      }

      {/* Transition */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Image Transition</label>
        <div className="grid grid-cols-1 gap-1.5">
          {TRANSITIONS.map((t) => (
            <button key={t.value} onClick={() => setTransition(t.value)}
              className={`px-3 py-2 rounded-lg text-xs text-left transition-colors ${
                transition === t.value
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
              }`}>
              {t.label}
            </button>
          ))}
        </div>
        {transition !== 'cut' && (
          <div className="flex items-center gap-2 mt-2 pl-1">
            <label className="text-[10px] text-zinc-500">Duration</label>
            <input type="number" min={0.1} max={3} step={0.1}
              value={transition_duration ?? 0.5}
              onChange={(e) => setTransitionDuration(Number(e.target.value))}
              className="w-16 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-center outline-none focus:border-violet-500"
            />
            <span className="text-[10px] text-zinc-500">s</span>
          </div>
        )}
      </div>

      {/* Overlay effects */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Global Overlay Effects</label>
        <div className="space-y-2">
          {OVERLAY_EFFECTS.map((ef) => {
            const enabled   = !!overlay_effects[ef.key]
            const intensity = overlay_effects[`${ef.key}_intensity`] ?? ef.defaultIntensity
            return (
              <div key={ef.key} className="bg-zinc-800 rounded-lg px-3 py-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-300">{ef.label}</span>
                  <div
                    className={`relative w-9 h-5 rounded-full cursor-pointer transition-colors flex-shrink-0 ${
                      enabled ? 'bg-violet-600' : 'bg-zinc-700'
                    }`}
                    onClick={() => toggleOverlayEffect(ef.key)}>
                    <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${
                      enabled ? 'left-[18px]' : 'left-0.5'
                    }`} />
                  </div>
                </div>
                {enabled && (
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[10px] text-zinc-500 w-12 flex-shrink-0">Intensity</span>
                    <input type="range" min={0.05} max={1} step={0.05}
                      value={intensity}
                      onChange={(e) => setOverlayIntensity(ef.key, Number(e.target.value))}
                      className="flex-1 accent-violet-500 h-1"
                    />
                    <span className="text-[10px] text-zinc-400 w-7 text-right">
                      {Math.round(intensity * 100)}%
                    </span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
