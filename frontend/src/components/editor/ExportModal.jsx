import { useState } from 'react'
import { useEditorStore } from '../../store/editorStore'
import { api } from '../../api/client'

export default function ExportModal({ onClose }) {
  const { projectId, projectName } = useEditorStore()
  const [outputName, setOutputName] = useState(projectName || 'output')
  const [status,     setStatus]     = useState('idle')   // idle | exporting | done | failed
  const [progress,   setProgress]   = useState(0)
  const [outputPath, setOutputPath] = useState(null)
  const [error,      setError]      = useState(null)

  const startExport = async () => {
    setStatus('exporting')
    setProgress(0)
    setError(null)

    try {
      const store    = useEditorStore.getState()
      const spec     = _extractSpec(store)
      const { job_id } = await api.post('/export', {
        project_id:  projectId,
        spec_json:   JSON.stringify(spec),
        output_name: outputName,
      })

      const result = await api.pollJob(job_id, (pct) => setProgress(pct))
      setOutputPath(result.output_path)
      setStatus('done')
    } catch (e) {
      setError(e.message)
      setStatus('failed')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
      onClick={status === 'idle' ? onClose : undefined}>
      <div className="bg-zinc-900 rounded-2xl p-8 w-full max-w-md border border-zinc-800"
        onClick={(e) => e.stopPropagation()}>

        <h2 className="text-lg font-bold mb-6">Export Video</h2>

        {status === 'idle' && (
          <>
            <div className="mb-5">
              <label className="text-xs font-medium text-zinc-400 block mb-2">Output filename</label>
              <input value={outputName} onChange={(e) => setOutputName(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-violet-500"
              />
              <p className="text-[11px] text-zinc-600 mt-1">
                File will be saved to: exports/{outputName}.mp4
              </p>
            </div>
            <p className="text-xs text-zinc-500 mb-6">
              Export time depends on video length and effects. The editor will be locked while exporting.
            </p>
            <div className="flex gap-3">
              <button onClick={onClose}
                className="flex-1 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
                Cancel
              </button>
              <button onClick={startExport}
                className="flex-1 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm">
                Start Export
              </button>
            </div>
          </>
        )}

        {status === 'exporting' && (
          <div>
            <p className="text-sm text-zinc-300 mb-4">Rendering your video...</p>
            <div className="w-full bg-zinc-800 rounded-full h-2 mb-2">
              <div className="bg-violet-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-zinc-500 text-right">{progress}%</p>
          </div>
        )}

        {status === 'done' && (
          <div>
            <p className="text-green-400 font-semibold mb-2">Export complete!</p>
            <p className="text-xs text-zinc-400 mb-6 break-all">{outputPath}</p>
            <button onClick={onClose}
              className="w-full py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
              Close
            </button>
          </div>
        )}

        {status === 'failed' && (
          <div>
            <p className="text-red-400 font-semibold mb-2">Export failed</p>
            <p className="text-xs text-zinc-400 bg-red-900/20 rounded-lg px-3 py-2 mb-6">{error}</p>
            <div className="flex gap-3">
              <button onClick={() => setStatus('idle')}
                className="flex-1 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
                Try Again
              </button>
              <button onClick={onClose}
                className="flex-1 py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function _extractSpec(s) {
  return {
    orientation:         s.orientation,
    images:              s.images,
    transition:          s.transition,
    transition_duration: s.transition_duration,
    title:               s.title,
    subtitles:           s.subtitles,
    subtitle_style:      s.subtitle_style,
    subtitle_position:   s.subtitle_position,
    audio:               s.audio,
    overlay_effects:     s.overlay_effects,
  }
}
