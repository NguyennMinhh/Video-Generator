import { useState } from 'react'
import { v4 as uuid } from 'uuid'
import { api } from '../../../api/client'
import { useEditorStore } from '../../../store/editorStore'
import { buildDraft } from '../../../utils/autoDraft'
import { sceneTimeline } from '../../../utils/sceneTimeline'

export default function ScenesTab() {
  const {
    content_text, storyboard, orientation, images, audio,
    setStoryboard, setSceneKeyword, selectScenePhoto,
    reorderImages, setSubtitles, setSubtitleWindow, setActiveTab,
  } = useEditorStore()
  const [sceneCount, setSceneCount] = useState(6)
  const [results, setResults] = useState({})
  const [searching, setSearching] = useState({})
  const [loading, setLoading] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const searchPhotos = async (scene) => {
    const query = new URLSearchParams({ q: scene.keyword, orientation })
    const { photos } = await api.get(`/media/stock/search?${query}`)
    return photos
  }

  const generateScenes = async () => {
    if (storyboard.length && !confirm('Replace your current scene plan and image selections?')) return
    setLoading('plan')
    setError('')
    setMessage('')
    setResults({})
    try {
      const { scenes } = await api.post('/ai/storyboard', {
        text: content_text,
        scene_count: sceneCount,
      })
      setStoryboard(scenes)
      setLoading('search')
      const searches = await Promise.allSettled(scenes.map(searchPhotos))
      setResults(Object.fromEntries(searches.map((result, index) => [
        scenes[index].id, result.status === 'fulfilled' ? result.value : [],
      ])))
      const failed = searches.find((result) => result.status === 'rejected')
      if (failed) setError(`Some searches failed: ${failed.reason.message}. You can retry each scene.`)
      else setMessage('Choose one photo for every scene, then import them into the timeline.')
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading('')
    }
  }

  const retrySearch = async (scene) => {
    setSearching((state) => ({ ...state, [scene.id]: true }))
    setError('')
    try {
      const photos = await searchPhotos(scene)
      setResults((state) => ({ ...state, [scene.id]: photos }))
    } catch (e) {
      setError(e.message)
    } finally {
      setSearching((state) => ({ ...state, [scene.id]: false }))
    }
  }

  const importSelected = async () => {
    if (!storyboard.length || storyboard.some((scene) => !scene.selected_photo)) return
    const planText = storyboard.map((scene) => scene.text).join(' ').replace(/\s+/g, ' ').trim()
    if (planText !== content_text.replace(/\s+/g, ' ').trim()) {
      setError('The story changed after scene generation. Regenerate scenes before importing.')
      return
    }
    if (images.length && !confirm('Replace all images currently in the timeline with these scenes?')) return

    setLoading('import')
    setError('')
    setMessage('Importing selected photos...')
    const imported = []
    let timelineUpdated = false
    try {
      for (const [index, scene] of storyboard.entries()) {
        const image = await api.post('/media/stock/import', { photo_id: scene.selected_photo.id })
        imported.push(image)
        setMessage(`Imported ${index + 1}/${storyboard.length} photos...`)
      }
      const timeline = sceneTimeline(storyboard, audio.tts?.duration_seconds || 0)
      const nextImages = imported.map((image, index) => ({
        ...image,
        id: uuid(),
        scene_id: storyboard[index].id,
        duration_seconds: timeline.durations[index],
        motion_effect: 'ken_burns',
        filter_effect: 'normal',
      }))
      const draft = buildDraft(content_text, storyboard.length, timeline.duration)
      reorderImages(nextImages)
      setSubtitles(draft.subtitles)
      setSubtitleWindow(0, null)
      timelineUpdated = true
      try {
        await useEditorStore.getState().save()
        setMessage(`Timeline ready: ${nextImages.length} scenes, ~${timeline.duration}s. Review in Images and Subtitles, then export.`)
      } catch (saveError) {
        setError(`Photos are in the timeline, but saving failed: ${saveError.message}. Use the Save button before leaving.`)
        setMessage('')
      }
    } catch (e) {
      if (!timelineUpdated) {
        await Promise.allSettled(imported.map((image) =>
          api.delete(`/media/images/${encodeURIComponent(image.url.split('/').pop())}`)
        ))
      }
      setError(`Import failed: ${e.message}. ${timelineUpdated ? 'Use Save to keep your current timeline.' : 'Your previous timeline is still available.'}`)
      setMessage('')
    } finally {
      setLoading('')
    }
  }

  const chosen = storyboard.filter((scene) => scene.selected_photo).length
  const busy = !!loading

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-sm font-semibold">Story scenes</h2>
        <p className="text-xs text-zinc-400 mt-1">
          AI plans the scenes; you approve each photo before it enters your video.
        </p>
        <a href="https://pixabay.com/" target="_blank" rel="noreferrer"
          className="text-[11px] text-violet-300 hover:underline">Photos provided by Pixabay ↗</a>
      </div>

      <div className="bg-zinc-800 rounded-xl p-3 space-y-3">
        <label className="text-xs text-zinc-300 flex items-center justify-between">
          Maximum scenes
          <select value={sceneCount} onChange={(e) => setSceneCount(Number(e.target.value))}
            className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1">
            {[4, 5, 6, 7, 8].map((count) => <option key={count} value={count}>{count}</option>)}
          </select>
        </label>
        <button onClick={generateScenes} disabled={busy || content_text.trim().split(/\s+/).length < 20}
          className="w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium disabled:opacity-50">
          {loading === 'plan' ? 'Planning scenes...' : loading === 'search' ? 'Finding photos...' : 'Generate scenes + find photos'}
        </button>
        <p className="text-[11px] text-zinc-500">
          Enter at least 20 words in Content first. Short stories may use fewer scenes. Requires an AI key and a Pixabay key in Settings.
        </p>
      </div>

      {error && <p className="text-xs text-red-300 bg-red-950/40 rounded p-2">{error}</p>}
      {message && <p className="text-xs text-green-300 bg-green-950/30 rounded p-2">{message}</p>}

      {storyboard.map((scene, index) => (
        <section key={scene.id} className="bg-zinc-800 rounded-xl p-3 space-y-3">
          <div>
            <span className="text-xs font-semibold text-violet-300">Scene {index + 1}</span>
            <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{scene.text}</p>
          </div>
          <div className="flex gap-2">
            <input value={scene.keyword}
              onChange={(e) => {
                setSceneKeyword(scene.id, e.target.value)
                setResults((state) => ({ ...state, [scene.id]: [] }))
              }}
              aria-label={`Search phrase for scene ${index + 1}`}
              className="min-w-0 flex-1 bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-xs outline-none focus:border-violet-500" />
            <button onClick={() => retrySearch(scene)}
              disabled={busy || searching[scene.id] || scene.keyword.trim().length < 2}
              className="px-2 rounded bg-zinc-700 hover:bg-zinc-600 text-xs disabled:opacity-50">
              {searching[scene.id] ? '...' : 'Search'}
            </button>
          </div>
          {scene.selected_photo && !results[scene.id]?.length && (
            <div className="flex items-center gap-2 text-xs text-zinc-300">
              <img src={scene.selected_photo.preview_url} alt="Selected stock photo"
                className="w-12 h-14 object-cover rounded" />
              Selected: {scene.selected_photo.creator}
            </div>
          )}
          {results[scene.id]?.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {results[scene.id].map((photo) => (
                <button key={photo.id} onClick={() => selectScenePhoto(scene.id, photo)}
                  aria-label={`Select photo ${photo.id} for scene ${index + 1}`}
                  className={`relative overflow-hidden rounded-lg border-2 text-left ${
                    scene.selected_photo?.id === photo.id ? 'border-violet-400' : 'border-transparent'
                  }`}>
                  <img src={photo.preview_url} alt="" loading="lazy"
                    className="w-full h-28 object-cover" />
                  <span className="block bg-zinc-900 px-1.5 py-1 text-[10px] text-zinc-300 truncate">
                    {photo.creator}
                  </span>
                </button>
              ))}
            </div>
          )}
          {results[scene.id]?.length === 0 && !scene.selected_photo && !searching[scene.id] && (
            <p className="text-[11px] text-zinc-500">No photo selected. Try a different search phrase.</p>
          )}
          {scene.selected_photo && (
            <a href={scene.selected_photo.source_url} target="_blank" rel="noreferrer"
              className="text-[11px] text-violet-300 hover:underline">View selected photo source ↗</a>
          )}
        </section>
      ))}

      {storyboard.length > 0 && (
        <div className="space-y-2">
          <button onClick={importSelected} disabled={busy || chosen !== storyboard.length}
            className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-sm font-medium disabled:opacity-50">
            {loading === 'import' ? 'Importing...' : `Import ${chosen}/${storyboard.length} selected photos to timeline`}
          </button>
          <button onClick={() => setActiveTab('images')}
            className="w-full py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs">
            Open image timeline
          </button>
        </div>
      )}
      <p className="text-[11px] text-zinc-500">Selected photos are saved locally with creator and source links.</p>
    </div>
  )
}
