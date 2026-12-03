import { useEffect, useState } from 'react'
import { api } from '../../api/client'

const KEY_LABELS = {
  ANTHROPIC_API_KEY:  { label: 'Anthropic',     hint: 'For EN→VI translation',         url: 'https://console.anthropic.com' },
  GEMINI_API_KEY:     { label: 'Google Gemini',  hint: 'Alternative AI translation',    url: 'https://aistudio.google.com/app/apikey' },
  OPENAI_API_KEY:     { label: 'OpenAI',         hint: 'Whisper API + GPT translation', url: 'https://platform.openai.com/api-keys' },
  ELEVENLABS_API_KEY: { label: 'ElevenLabs TTS', hint: 'Text-to-speech voices',         url: 'https://elevenlabs.io' },
  GOOGLE_TTS_API_KEY: { label: 'Google TTS',     hint: 'Alternative TTS',               url: 'https://console.cloud.google.com' },
  YOUTUBE_API_KEY:    { label: 'YouTube API',    hint: 'Optional — public videos work without key', url: 'https://console.cloud.google.com' },
  PIXABAY_API_KEY:    { label: 'Pixabay',        hint: 'Find and import photos for story scenes', url: 'https://pixabay.com/api/docs/' },
}

const WHISPER_MODELS = ['tiny', 'base', 'small', 'medium']

export default function Settings({ onBack }) {
  const [current,      setCurrent]      = useState({})
  const [draft,        setDraft]        = useState({})
  const [testing,      setTesting]      = useState(null)
  const [testResult,   setTestResult]   = useState({})
  const [saving,       setSaving]       = useState(false)
  const [saved,        setSaved]        = useState(false)
  const [localWhisper, setLocalWhisper] = useState(true)
  const [whisperModel, setWhisperModel] = useState('base')

  useEffect(() => {
    api.get('/settings').then((data) => {
      setCurrent(data)
      // Pre-fill whisper config
      setLocalWhisper(data.LOCAL_WHISPER?.masked !== 'false')
      setWhisperModel(data.WHISPER_MODEL?.masked || 'base')
    })
  }, [])

  const save = async () => {
    setSaving(true)
    setSaved(false)
    try {
      const keys = { ...draft }
      keys.LOCAL_WHISPER  = localWhisper ? 'true' : 'false'
      keys.WHISPER_MODEL  = whisperModel
      // Only send non-empty values
      const filtered = Object.fromEntries(Object.entries(keys).filter(([, v]) => v))
      await api.post('/settings', { keys: filtered })
      // Refresh
      const updated = await api.get('/settings')
      setCurrent(updated)
      setDraft({})
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (e) {
      alert(e.message)
    } finally {
      setSaving(false)
    }
  }

  const testKey = async (keyName) => {
    setTesting(keyName)
    setTestResult((r) => ({ ...r, [keyName]: null }))
    try {
      const result = await api.post(`/settings/test/${keyName}`)
      setTestResult((r) => ({ ...r, [keyName]: result }))
    } catch (e) {
      setTestResult((r) => ({ ...r, [keyName]: { ok: false, message: e.message } }))
    } finally {
      setTesting(null)
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 p-8 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <button onClick={onBack} className="text-zinc-400 hover:text-white text-sm">← Back</button>
        <h1 className="text-2xl font-bold">Settings & API Keys</h1>
      </div>

      <p className="text-zinc-400 text-sm mb-8">
        Keys are saved to <code className="bg-zinc-800 px-1.5 py-0.5 rounded text-xs">backend/.env</code> on your machine.
        They are never sent anywhere else.
      </p>

      {/* API Keys */}
      <section className="space-y-4 mb-8">
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">API Keys</h2>

        {Object.entries(KEY_LABELS).map(([key, meta]) => {
          const isSet    = current[key]?.set
          const result   = testResult[key]
          const isTesting = testing === key

          return (
            <div key={key} className="bg-zinc-900 rounded-xl p-4 border border-zinc-800">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <span className="text-sm font-medium">{meta.label}</span>
                  <span className="text-xs text-zinc-500 ml-2">{meta.hint}</span>
                </div>
                {isSet && (
                  <span className="text-[10px] px-2 py-0.5 bg-green-900/40 text-green-400 rounded-full">
                    Set
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder={isSet ? current[key].masked : 'Paste key here...'}
                  value={draft[key] || ''}
                  onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm outline-none focus:border-violet-500 font-mono"
                />
                {isSet && (
                  <button
                    onClick={() => testKey(key)}
                    disabled={!!isTesting}
                    className="px-3 py-2 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-xs disabled:opacity-50 whitespace-nowrap">
                    {isTesting ? '...' : 'Test'}
                  </button>
                )}
              </div>

              {result && (
                <p className={`text-xs mt-2 ${result.ok ? 'text-green-400' : 'text-red-400'}`}>
                  {result.ok ? '✓' : '✗'} {result.message}
                </p>
              )}
            </div>
          )
        })}
      </section>

      {/* Transcription config */}
      <section className="bg-zinc-900 rounded-xl p-4 border border-zinc-800 mb-8">
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">
          Transcription
        </h2>

        <label className="flex items-center gap-3 cursor-pointer mb-4">
          <input type="checkbox" checked={localWhisper}
            onChange={(e) => setLocalWhisper(e.target.checked)}
            className="w-4 h-4 accent-violet-500" />
          <div>
            <span className="text-sm">Use local Whisper (offline, free)</span>
            <p className="text-xs text-zinc-500">Downloads model on first use. No API key needed.</p>
          </div>
        </label>

        <div>
          <label className="text-xs text-zinc-400 block mb-2">
            Whisper model
            <span className="text-zinc-600 ml-2">(larger = more accurate, slower)</span>
          </label>
          <div className="grid grid-cols-4 gap-2">
            {WHISPER_MODELS.map((m) => (
              <button key={m} onClick={() => setWhisperModel(m)}
                className={`py-2 rounded-lg text-xs capitalize transition-colors ${
                  whisperModel === m
                    ? 'bg-violet-600 text-white'
                    : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                }`}>
                {m}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Save */}
      <button onClick={save} disabled={saving}
        className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold disabled:opacity-50 transition-colors">
        {saving ? 'Saving...' : saved ? '✓ Saved' : 'Save Settings'}
      </button>
    </div>
  )
}
