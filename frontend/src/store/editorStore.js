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
  // [{ id, file_id, url, path, filename, start_time, motion_effect, filter_effect }]
  images: [],

  // ── Transition ──────────────────────────────────────────────────────────────
  transition:          'fade',   // cut | fade | slide_left | slide_up | zoom_blend
  transition_duration: 0.5,

  // ── Title ───────────────────────────────────────────────────────────────────
  title: {
    text:      '',
    start:     0,
    end:       3,
    style:     'simple',    // simple | bold_dark | elegant | highlight | cinematic
    position:  'center',    // top | center | bottom
    font_size: 36,          // px
    x:         null,        // null = auto-centered; number = absolute canvas px
    y:         null,        // null = auto by position; number = absolute canvas px
  },

  // ── Subtitles ───────────────────────────────────────────────────────────────
  // [{ id, start, end, text, vi_text }]
  subtitles:                    [],
  subtitle_style:               'classic',   // classic | netflix | bold_pop | minimal
  subtitle_position:            'bottom',    // top | bottom
  subtitle_start:               3,           // seconds — skip title period
  subtitle_end:                 null,        // null = video end
  subtitle_font_size:           22,          // px — canvas font size for subtitles
  show_subtitles:               true,        // show/hide subtitle overlay on video
  transcript_timestamp_interval: 5,          // seconds between timestamp marks in transcript panel

  // ── Audio ────────────────────────────────────────────────────────────────────
  audio: {
    original_volume: 1.0,
    bgm: null,        // { file_id, url, path, filename, volume }
    tts: null,        // { url, path, duration_seconds, volume, voice_id }
    sfx: [],          // [{ id, file_id, url, path, filename, start_at, volume }]
  },

  // ── Overlay effects ──────────────────────────────────────────────────────────
  overlay_effects: {
    vignette:              false,
    vignette_intensity:    0.6,
    film_grain:            false,
    film_grain_intensity:  0.4,
    light_leak:            false,
    light_leak_intensity:  0.5,
    wave:                  false,
    wave_intensity:        0.5,
  },

  // ── Content / transcript ─────────────────────────────────────────────────────
  content_text:    '',
  transcript:      [],   // raw segments from Whisper/YouTube [{id,start,end,text}]
  translations:    [],   // [{id, vi_text}]

  // ── Manual duration override ─────────────────────────────────────────────────
  manual_duration: null,   // seconds — null = auto-computed from audio/subtitles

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

    // Migrate old image model: duration_seconds → start_time
    if (spec.images?.length) {
      let elapsed = 0
      spec.images = spec.images.map((img) => {
        if (img.start_time != null) { elapsed = img.start_time; return img }
        const migrated = { ...img, start_time: elapsed }
        elapsed += img.duration_seconds ?? 5
        return migrated
      })
    }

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
  addImage: (img) => set((s) => {
    const last       = s.images[s.images.length - 1]
    const start_time = last != null ? (last.start_time ?? 0) + 5 : 0
    return {
      images: [...s.images, { ...img, motion_effect: 'none', filter_effect: 'normal', start_time }],
      saved:  false,
    }
  }),

  removeImage: (id) => set((s) => ({
    images: s.images.filter((i) => i.id !== id),
    saved:  false,
  })),

  reorderImages: (images) => set({ images, saved: false }),

  updateImage: (id, patch) => set((s) => ({
    images: s.images.map((i) => i.id === id ? { ...i, ...patch } : i),
    saved:  false,
  })),

  totalDuration: () => {
    const s = get()
    if (s.manual_duration)              return s.manual_duration
    if (s.audio.tts?.duration_seconds)  return s.audio.tts.duration_seconds
    if (s.subtitles.length)             return s.subtitles[s.subtitles.length - 1].end
    if (s.images.length)                return Math.max(...s.images.map((i) => i.start_time ?? 0)) + 10
    return 30
  },

  // ── Transition ──────────────────────────────────────────────────────────────
  setTransition:         (t) => set({ transition: t, saved: false }),
  setTransitionDuration: (d) => set({ transition_duration: d, saved: false }),

  // ── Title ───────────────────────────────────────────────────────────────────
  setTitle: (patch) => set((s) => ({ title: { ...s.title, ...patch }, saved: false })),

  // ── Subtitles ───────────────────────────────────────────────────────────────
  setSubtitles: (subtitles)                    => set({ subtitles, saved: false }),
  setSubtitleStyle: (style)                    => set({ subtitle_style: style, saved: false }),
  setSubtitlePosition: (pos)                   => set({ subtitle_position: pos, saved: false }),
  setSubtitleWindow: (start, end)              => set({ subtitle_start: start, subtitle_end: end, saved: false }),
  setSubtitleFontSize: (size)                  => set({ subtitle_font_size: size, saved: false }),
  setShowSubtitles: (v)                        => set({ show_subtitles: v, saved: false }),
  setTranscriptTimestampInterval: (v)          => set({ transcript_timestamp_interval: v, saved: false }),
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
  setOverlayIntensity: (key, v) => set((s) => ({
    overlay_effects: { ...s.overlay_effects, [`${key}_intensity`]: v },
    saved: false,
  })),

  // ── Content ──────────────────────────────────────────────────────────────────
  setContentText:   (text)         => set({ content_text: text, saved: false }),
  setTranscript:    (transcript)   => set({ transcript, saved: false }),
  setTranslations:  (translations) => set({ translations, saved: false }),

  setManualDuration: (v) => set({ manual_duration: v, saved: false }),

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
    manual_duration:   s.manual_duration,
    images:            s.images,
    transition:        s.transition,
    transition_duration: s.transition_duration,
    title:             s.title,
    subtitles:         s.subtitles,
    subtitle_style:                s.subtitle_style,
    subtitle_position:             s.subtitle_position,
    subtitle_start:                s.subtitle_start,
    subtitle_end:                  s.subtitle_end,
    subtitle_font_size:            s.subtitle_font_size,
    show_subtitles:                s.show_subtitles,
    transcript_timestamp_interval: s.transcript_timestamp_interval,
    audio:             s.audio,
    overlay_effects:   s.overlay_effects,
    content_text:      s.content_text,
    transcript:        s.transcript,
    translations:      s.translations,
  }
}
