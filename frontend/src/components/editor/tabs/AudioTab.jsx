import { useRef, useState } from 'react'
import { useEditorStore }   from '../../../store/editorStore'
import { api }              from '../../../api/client'
import { v4 as uuid }       from 'uuid'

export default function AudioTab() {
  const {
    audio, setBgm, addSfx, removeSfx, updateSfx, setTts,
  } = useEditorStore()

  const bgmRef    = useRef()
  const sfxRef    = useRef()
  const voiceRef  = useRef()
  const [loading,    setLoading]    = useState(null)
  const [ttsText,    setTtsText]    = useState('')
  const [voiceMode,  setVoiceMode]  = useState('upload')  // 'upload' | 'api'
  const [ttsError,   setTtsError]   = useState(null)

  const uploadBgm = async (file) => {
    if (!file) return
    try {
      const result = await api.upload('/media/audio', file)
      setBgm({ ...result, volume: 0.3 })
    } catch (e) { alert(e.message) }
  }

  const uploadSfx = async (file) => {
    if (!file) return
    try {
      const result = await api.upload('/media/audio', file)
      addSfx({ id: uuid(), ...result, start_at: 0, volume: 1.0 })
    } catch (e) { alert(e.message) }
  }

  const uploadVoice = async (file) => {
    if (!file) return
    try {
      setLoading('voice')
      const result = await api.upload('/media/audio', file)
      setTts({ ...result, volume: 1.0, source: 'upload' })
    } catch (e) { alert(e.message) }
    finally { setLoading(null) }
  }

  const generateTts = async () => {
    if (!ttsText.trim()) return
    setLoading('tts')
    setTtsError(null)
    try {
      const result = await api.post('/ai/tts', { text: ttsText })
      setTts({ ...result, volume: 1.0, source: 'api' })
    } catch (e) {
      setTtsError(e.message)
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="space-y-6">

      {/* ── Background Music ── */}
      <section>
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-3">
          Background Music
        </label>
        {audio.bgm ? (
          <div className="bg-zinc-800 rounded-xl p-3">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm truncate flex-1 mr-2">{audio.bgm.filename}</span>
              <button onClick={() => setBgm(null)}
                className="text-zinc-600 hover:text-red-400 text-xs">Remove</button>
            </div>
            <VolumeRow
              value={audio.bgm.volume ?? 0.3}
              onChange={(v) => setBgm({ ...audio.bgm, volume: v })}
            />
            <p className="text-[10px] text-zinc-600 mt-2">Loops automatically through entire video</p>
          </div>
        ) : (
          <button onClick={() => bgmRef.current.click()}
            className="w-full border-2 border-dashed border-zinc-700 hover:border-violet-500 rounded-xl p-4 text-sm text-zinc-500 transition-colors">
            + Upload background music
            <input ref={bgmRef} type="file" accept="audio/*" className="hidden"
              onChange={(e) => uploadBgm(e.target.files[0])} />
          </button>
        )}
      </section>

      {/* ── Sound Effects ── */}
      <section>
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-3">
          Sound Effects
        </label>
        <div className="space-y-2 mb-3">
          {audio.sfx.length === 0
            ? <p className="text-zinc-600 text-xs">No sound effects yet.</p>
            : audio.sfx.map((sfx) => (
              <div key={sfx.id} className="bg-zinc-800 rounded-xl p-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs truncate flex-1 mr-2">{sfx.filename}</span>
                  <button onClick={() => removeSfx(sfx.id)}
                    className="text-zinc-600 hover:text-red-400 text-xs">✕</button>
                </div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] text-zinc-500">Play at</span>
                  <input type="number" min={0} step={0.5}
                    value={sfx.start_at ?? 0}
                    onChange={(e) => updateSfx(sfx.id, { start_at: Number(e.target.value) })}
                    className="w-16 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-center"
                  />
                  <span className="text-[10px] text-zinc-500">s</span>
                </div>
                <VolumeRow
                  value={sfx.volume ?? 1}
                  onChange={(v) => updateSfx(sfx.id, { volume: v })}
                />
              </div>
            ))
          }
        </div>
        <button onClick={() => sfxRef.current.click()}
          className="w-full border border-dashed border-zinc-700 hover:border-violet-500 rounded-xl p-3 text-sm text-zinc-500 transition-colors">
          + Add sound effect
          <input ref={sfxRef} type="file" accept="audio/*" className="hidden"
            onChange={(e) => uploadSfx(e.target.files[0])} />
        </button>
      </section>

      {/* ── Voice / TTS ── */}
      <section>
        <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wider block mb-3">
          Voice / Narration
        </label>

        {audio.tts ? (
          /* Already have a voice track */
          <div className="bg-zinc-800 rounded-xl p-3">
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="text-xs text-zinc-300 block">
                  {audio.tts.source === 'upload' ? audio.tts.filename : 'Generated voice'}
                </span>
                {audio.tts.duration_seconds > 0 && (
                  <span className="text-[10px] text-zinc-500">
                    {audio.tts.duration_seconds?.toFixed(1)}s
                  </span>
                )}
              </div>
              <button onClick={() => setTts(null)}
                className="text-zinc-600 hover:text-red-400 text-xs">Remove</button>
            </div>
            <VolumeRow
              value={audio.tts.volume ?? 1}
              onChange={(v) => setTts({ ...audio.tts, volume: v })}
            />
          </div>
        ) : (
          /* Choose mode */
          <div className="space-y-3">
            {/* Toggle */}
            <div className="flex rounded-lg overflow-hidden border border-zinc-700">
              <button
                onClick={() => setVoiceMode('upload')}
                className={`flex-1 py-2 text-xs font-medium transition-colors ${
                  voiceMode === 'upload'
                    ? 'bg-violet-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                }`}>
                Upload file
              </button>
              <button
                onClick={() => setVoiceMode('api')}
                className={`flex-1 py-2 text-xs font-medium transition-colors ${
                  voiceMode === 'api'
                    ? 'bg-violet-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                }`}>
                Generate via API
              </button>
            </div>

            {voiceMode === 'upload' ? (
              /* Upload a pre-recorded voice file */
              <button onClick={() => voiceRef.current.click()}
                disabled={loading === 'voice'}
                className="w-full border-2 border-dashed border-zinc-700 hover:border-violet-500 rounded-xl p-4 text-sm text-zinc-500 transition-colors disabled:opacity-50">
                {loading === 'voice' ? 'Uploading...' : '+ Upload voice / narration file'}
                <p className="text-[10px] mt-1">MP3, WAV, M4A, OGG</p>
                <input ref={voiceRef} type="file" accept="audio/*" className="hidden"
                  onChange={(e) => uploadVoice(e.target.files[0])} />
              </button>
            ) : (
              /* Generate via TTS API */
              <div className="space-y-2">
                <textarea value={ttsText} onChange={(e) => setTtsText(e.target.value)}
                  placeholder="Enter text to convert to speech..."
                  rows={4}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-violet-500 resize-none"
                />
                {ttsError && (
                  <p className="text-red-400 text-xs bg-red-900/20 rounded-lg px-3 py-2">
                    {ttsError}
                  </p>
                )}
                <button onClick={generateTts} disabled={!ttsText.trim() || loading === 'tts'}
                  className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium disabled:opacity-50">
                  {loading === 'tts' ? 'Generating...' : 'Generate Voice'}
                </button>
                <p className="text-[10px] text-zinc-600">
                  Requires ElevenLabs, OpenAI TTS, or Google TTS key in Settings
                </p>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

function VolumeRow({ value, onChange }) {
  return (
    <div className="flex items-center gap-3">
      <span className="text-[10px] text-zinc-500 w-12">Volume</span>
      <input type="range" min={0} max={1} step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 accent-violet-500 h-1.5"
      />
      <span className="text-xs text-zinc-500 w-8 text-right">
        {Math.round(value * 100)}%
      </span>
    </div>
  )
}
