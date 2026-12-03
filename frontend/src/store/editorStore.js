/**
 * Central editor state — the single source of truth for everything in the editor.
 * This object is serialised to JSON and sent to the backend on save/export.
 *
 * Shape of the store mirrors the export spec consumed by backend/services/export.py
 */
import { create } from 'zustand'
import { api }    from '../api/client'

const DEFAULT_STATE = {
  // Project meta
  projectId:   null,
  projectName: 'Untitled',
  orientation: 'vertical',   // 'vertical' | 'horizontal'
  saved:       true,

  // ── Images ──────────────────────────────────────────────────────────────────
  // [{ id, file_id, url, path, filename, duration_seconds, motion_effect, filter_effect }]
  images: [],
  storyboard: [],  // ordered story scenes and selected stock photo metadata

  // ── Transition ──────────────────────────────────────────────────────────────
  transition:          'fade',   // cut | fade | slide_left | slide_up | zoom_blend
  transition_duration: 0.5,

  // ── Title ───────────────────────────────────────────────────────────────────
  title: {
    text:     '',
    start:    0,
    end:      3,
    style:    'simple',    // simple | bold_dark | elegant | highlight | cinematic
    position: 'center',    // top | center | bottom
  },

  // ── Subtitles ───────────────────────────────────────────────────────────────
  // [{ id, start, end, text, vi_text }]
  subtitles:         [],
  subtitle_style:    'classic',   // classic | netflix | bold_pop | minimal
  subtitle_position: 'bottom',    // top | bottom
  subtitle_start:    3,           // seconds — skip title period
  subtitle_end:      null,        // null = video end

  // ── Audio ────────────────────────────────────────────────────────────────────
  audio: {
    original_volume: 1.0,
    bgm: null,        // { file_id, url, path, filename, volume }
    tts: null,        // { url, path, duration_seconds, volume, voice_id }
    sfx: [],          // [{ id, file_id, url, path, filename, start_at, volume }]
  },

  // ── Overlay effects ──────────────────────────────────────────────────────────
  overlay_effects: {
    vignette:    false,
    film_grain:  false,
    light_leak:  false,
  },

  // ── Content / transcript ─────────────────────────────────────────────────────
  content_text:    '',
  transcript:      [],   // raw segments from Whisper/YouTube [{id,start,end,text}]
  translations:    [],   // [{id, vi_text}]

  // ── UI state (not persisted) ─────────────────────────────────────────────────
  currentTime:     0,
  isPlaying:       false,
  activeTab:       'content',   // content | images | title | subtitles | audio
  selectedImageId: null,
}

export const useEditorStore = create((set, get) => ({
  ...DEFAULT_STATE,

  // ── Project ─────────────────────────────────────────────────────────────────
  loadProject: async (projectId) => {
    const project = await api.get(`/projects/${projectId}`)
    const spec    = project.spec_json ? JSON.parse(project.spec_json) : {}
    set({
      projectId:   project.id,
      projectName: project.name,
      orientation: project.orientation,
      saved:       true,
      ...spec,
    })
  },

  setProjectName: (name) => set({ projectName: name, saved: false }),

  save: async () => {
    const s = get()
    if (!s.projectId) return
    const spec = _extractSpec(s)
    await api.patch(`/projects/${s.projectId}`, {
      name:     s.projectName,
      spec_json: JSON.stringify(spec),
      tags:     [],   // tags are managed separately via TagsTab
    })
    set({ saved: true })
  },

  // ── Images ──────────────────────────────────────────────────────────────────
  addImage: (img) => set((s) => ({
    images: [...s.images, { motion_effect: 'none', filter_effect: 'normal', duration_seconds: 5, ...img }],
    saved:  false,
  })),

  removeImage: (id) => set((s) => ({
    images: s.images.filter((i) => i.id !== id),
    saved:  false,
  })),

  reorderImages: (images) => set({ images, saved: false }),

  updateImage: (id, patch) => set((s) => ({
    images: s.images.map((i) => i.id === id ? { ...i, ...patch } : i),
    saved:  false,
  })),

  setStoryboard: (storyboard) => set({ storyboard, saved: false }),
  setSceneKeyword: (id, keyword) => set((s) => ({
    storyboard: s.storyboard.map((scene) => scene.id === id
      ? { ...scene, keyword, selected_photo: null } : scene),
    saved: false,
  })),
  selectScenePhoto: (id, photo) => set((s) => ({
    storyboard: s.storyboard.map((scene) => scene.id === id
      ? { ...scene, selected_photo: photo } : scene),
    saved: false,
  })),

  totalDuration: () => {
    const s = get()
    return s.images.reduce((sum, i) => sum + (i.duration_seconds || 5), 0)
  },

  // ── Transition ──────────────────────────────────────────────────────────────
  setTransition: (t) => set({ transition: t, saved: false }),

  // ── Title ───────────────────────────────────────────────────────────────────
  setTitle: (patch) => set((s) => ({ title: { ...s.title, ...patch }, saved: false })),

  // ── Subtitles ───────────────────────────────────────────────────────────────
  setSubtitles: (subtitles)       => set({ subtitles, saved: false }),
  setSubtitleStyle: (style)       => set({ subtitle_style: style, saved: false }),
  setSubtitlePosition: (pos)      => set({ subtitle_position: pos, saved: false }),
  setSubtitleWindow: (start, end) => set({ subtitle_start: start, subtitle_end: end, saved: false }),
  updateSubtitle: (id, patch)     => set((s) => ({
    subtitles: s.subtitles.map((seg) => seg.id === id ? { ...seg, ...patch } : seg),
    saved: false,
  })),
  deleteSubtitle: (id) => set((s) => ({
    subtitles: s.subtitles.filter((seg) => seg.id !== id),
    saved: false,
  })),

  // ── Audio ────────────────────────────────────────────────────────────────────
  setBgm: (bgm)   => set((s) => ({ audio: { ...s.audio, bgm }, saved: false })),
  setTts: (tts)   => set((s) => ({ audio: { ...s.audio, tts }, saved: false })),
  addSfx: (sfx)   => set((s) => ({ audio: { ...s.audio, sfx: [...s.audio.sfx, sfx] }, saved: false })),
  removeSfx: (id) => set((s) => ({ audio: { ...s.audio, sfx: s.audio.sfx.filter((x) => x.id !== id) }, saved: false })),
  updateSfx: (id, patch) => set((s) => ({
    audio: { ...s.audio, sfx: s.audio.sfx.map((x) => x.id === id ? { ...x, ...patch } : x) },
    saved: false,
  })),
  setAudioVolume: (key, vol) => set((s) => ({
    audio: { ...s.audio, [key]: typeof s.audio[key] === 'object' ? { ...s.audio[key], volume: vol } : vol },
    saved: false,
  })),

  // ── Overlay effects ──────────────────────────────────────────────────────────
  toggleOverlayEffect: (key) => set((s) => ({
    overlay_effects: { ...s.overlay_effects, [key]: !s.overlay_effects[key] },
    saved: false,
  })),

  // ── Content ──────────────────────────────────────────────────────────────────
  setContentText:   (text)         => set({ content_text: text, saved: false }),
  setTranscript:    (transcript)   => set({ transcript, saved: false }),
  setTranslations:  (translations) => set({ translations, saved: false }),

  // ── UI ────────────────────────────────────────────────────────────────────────
  setCurrentTime:     (t)   => set({ currentTime: t }),
  setIsPlaying:       (v)   => set({ isPlaying: v }),
  setActiveTab:       (tab) => set({ activeTab: tab }),
  setSelectedImageId: (id)  => set({ selectedImageId: id }),

  // ── Reset ─────────────────────────────────────────────────────────────────────
  reset: () => set(DEFAULT_STATE),
}))


// Extract only the fields that go into spec_json (no UI state)
function _extractSpec(s) {
  return {
    orientation:       s.orientation,
    images:            s.images,
    storyboard:        s.storyboard,
    transition:        s.transition,
    transition_duration: s.transition_duration,
    title:             s.title,
    subtitles:         s.subtitles,
    subtitle_style:    s.subtitle_style,
    subtitle_position: s.subtitle_position,
    subtitle_start:    s.subtitle_start,
    subtitle_end:      s.subtitle_end,
    audio:             s.audio,
    overlay_effects:   s.overlay_effects,
    content_text:      s.content_text,
    transcript:        s.transcript,
    translations:      s.translations,
  }
}
