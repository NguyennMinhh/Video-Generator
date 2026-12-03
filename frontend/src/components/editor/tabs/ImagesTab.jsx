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
  { value: 'fade',       label: 'Fade (default)' },
  { value: 'cut',        label: 'Cut (instant)' },
  { value: 'slide_left', label: 'Slide Left' },
  { value: 'slide_up',   label: 'Slide Up' },
  { value: 'zoom_blend', label: 'Zoom Blend' },
]

const OVERLAY_EFFECTS = [
  { key: 'vignette',   label: 'Vignette' },
  { key: 'film_grain', label: 'Film Grain' },
  { key: 'light_leak', label: 'Light Leak' },
]

export default function ImagesTab() {
  const {
    images, addImage, removeImage, updateImage, reorderImages,
    transition, setTransition,
    overlay_effects, toggleOverlayEffect,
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

  const totalDuration = images.reduce((s, i) => s + (i.duration_seconds || 5), 0)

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

      {/* Duration summary */}
      {images.length > 0 && (
        <p className="text-xs text-zinc-500 text-right">
          Total: {totalDuration.toFixed(1)}s — {images.length} image{images.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* Image list */}
      {images.length === 0
        ? <p className="text-zinc-600 text-sm text-center py-4">No images yet. Add images above.</p>
        : images.map((img, idx) => (
          <div key={img.id} className="bg-zinc-800 rounded-xl overflow-hidden">
            <div className="flex gap-3 p-3">
              <img src={staticUrl(img.url)} alt="" className="w-16 h-12 object-cover rounded-lg flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs text-zinc-400 truncate">{img.filename}</p>
                {img.source?.page_url && (
                  <a href={img.source.page_url} target="_blank" rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="text-[10px] text-violet-300 hover:underline block truncate">
                    Pixabay · {img.source.creator}
                  </a>
                )}
                <div className="flex items-center gap-2 mt-1.5">
                  <input type="number" min={1} max={60} step={0.5}
                    value={img.duration_seconds || 5}
                    onChange={(e) => updateImage(img.id, { duration_seconds: Number(e.target.value) })}
                    className="w-16 bg-zinc-900 rounded px-2 py-1 text-xs text-center border border-zinc-700"
                  />
                  <span className="text-xs text-zinc-500">seconds</span>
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
        ))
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
      </div>

      {/* Overlay effects */}
      <div>
        <label className="text-xs font-medium text-zinc-400 block mb-2">Global Overlay Effects</label>
        <div className="space-y-2">
          {OVERLAY_EFFECTS.map((ef) => (
            <label key={ef.key} className="flex items-center justify-between bg-zinc-800 rounded-lg px-3 py-2 cursor-pointer">
              <span className="text-sm">{ef.label}</span>
              <input type="checkbox" checked={!!overlay_effects[ef.key]}
                onChange={() => toggleOverlayEffect(ef.key)}
                className="accent-violet-500" />
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
