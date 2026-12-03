import { useEffect, useRef } from 'react'
import { useEditorStore }    from '../../store/editorStore'
import Preview               from './Preview'
import TabPanel              from './TabPanel'
import ExportModal           from './ExportModal'
import { useState }          from 'react'
import { api }               from '../../api/client'

// Auto-save every 30 seconds
const AUTO_SAVE_INTERVAL = 30_000

export default function Editor({ projectId, onBack }) {
  const { loadProject, projectName, setProjectName, save, saved, reset } = useEditorStore()
  const [showExport, setShowExport] = useState(false)
  const [templateMessage, setTemplateMessage] = useState('')
  const autoSaveRef = useRef(null)

  useEffect(() => {
    if (projectId) {
      loadProject(projectId)
    }
    // Auto-save
    autoSaveRef.current = setInterval(() => {
      if (!useEditorStore.getState().saved) {
        save()
      }
    }, AUTO_SAVE_INTERVAL)

    return () => {
      clearInterval(autoSaveRef.current)
      reset()
    }
  }, [projectId])

  // Ctrl+S to save
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        save()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleBack = () => {
    if (!saved) {
      const go = confirm('You have unsaved changes. Leave without saving?')
      if (!go) return
    }
    onBack()
  }

  const saveTemplate = async () => {
    const name = prompt('Template name')?.trim()
    if (!name) return
    const s = useEditorStore.getState()
    const config = {
      orientation: s.orientation,
      transition: s.transition,
      transition_duration: s.transition_duration,
      title: { ...s.title, text: '' },
      subtitle_style: s.subtitle_style,
      subtitle_position: s.subtitle_position,
      subtitle_start: s.subtitle_start,
      subtitle_end: s.subtitle_end,
      overlay_effects: s.overlay_effects,
      audio: { original_volume: 1, bgm: s.audio.bgm, tts: null, sfx: [] },
      images: [],
      subtitles: [],
      content_text: '',
      transcript: [],
      translations: [],
    }
    try {
      await api.post('/templates', {
        name,
        config_json: JSON.stringify(config),
        thumbnail: s.images[0]?.url || null,
      })
      setTemplateMessage(`Template "${name}" saved`)
      setTimeout(() => setTemplateMessage(''), 4000)
    } catch (error) {
      setTemplateMessage(error.message)
    }
  }

  return (
    <div className="flex flex-col h-screen bg-zinc-950 overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-3 border-b border-zinc-800 flex-shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={handleBack}
            className="text-zinc-400 hover:text-white text-sm">
            ← Back
          </button>
          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            className="bg-transparent text-lg font-semibold border-none outline-none focus:bg-zinc-800 rounded px-2 py-0.5 w-64"
          />
          <span className="text-xs text-zinc-500">{saved ? 'Saved' : 'Unsaved changes'}</span>
          {templateMessage && <span className="text-xs text-violet-300">{templateMessage}</span>}
        </div>
        <div className="flex gap-3">
          <button onClick={save}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
            Save
          </button>
          <button onClick={saveTemplate}
            className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
            Save template
          </button>
          <button onClick={() => setShowExport(true)}
            className="px-5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm">
            Export
          </button>
        </div>
      </header>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Preview — left */}
        <div className="flex-1 flex items-center justify-center bg-zinc-900 p-6 overflow-hidden">
          <Preview />
        </div>

        {/* Panel — right */}
        <div className="w-96 border-l border-zinc-800 flex flex-col overflow-hidden">
          <TabPanel />
        </div>
      </div>

      {showExport && <ExportModal onClose={() => setShowExport(false)} />}
    </div>
  )
}
