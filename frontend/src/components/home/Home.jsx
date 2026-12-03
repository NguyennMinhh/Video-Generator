import { useEffect, useState } from 'react'
import { api, staticUrl } from '../../api/client'

export default function Home({ onOpenProject, onOpenSettings }) {
  const [projects,   setProjects]   = useState([])
  const [templates,  setTemplates]  = useState([])
  const [loading,    setLoading]    = useState(true)
  const [showAnalytics, setShowAnalytics] = useState(false)
  const [popularTags,   setPopularTags]   = useState([])

  useEffect(() => {
    Promise.all([
      api.get('/projects'),
      api.get('/templates'),
    ]).then(([projects, templates]) => {
      setProjects(projects)
      setTemplates(templates)
    }).finally(() => setLoading(false))
  }, [])

  const createProject = async (templateId = null) => {
    const name    = `Untitled ${new Date().toLocaleDateString()}`
    const project = await api.post('/projects', { name, orientation: 'vertical', template_id: templateId })
    onOpenProject(project.id)
  }

  const deleteProject = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Delete this project?')) return
    await api.delete(`/projects/${id}`)
    setProjects((p) => p.filter((x) => x.id !== id))
  }

  const openAnalytics = async () => {
    const tags = await api.get('/tags/popular')
    setPopularTags(tags)
    setShowAnalytics(true)
  }

  if (loading) return (
    <div className="flex items-center justify-center h-screen text-zinc-400">Loading...</div>
  )

  return (
    <div className="min-h-screen p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold">Shorts Generator</h1>
          <p className="text-zinc-400 mt-1 text-sm">Create short storytelling videos fast</p>
        </div>
        <div className="flex gap-3">
          <button onClick={openAnalytics}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
            Tag Analytics
          </button>
          <button onClick={onOpenSettings}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
            Settings / API Keys
          </button>
          <button onClick={() => createProject()}
            className="px-5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm">
            + New Project
          </button>
        </div>
      </div>

      {/* Templates */}
      {templates.length > 0 && (
        <section className="mb-10">
          <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">
            Saved Templates
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {templates.map((t) => (
              <button key={t.id} onClick={() => createProject(t.id)}
                className="group relative aspect-video rounded-xl overflow-hidden bg-zinc-800 border border-zinc-700 hover:border-violet-500 transition-all">
                {t.thumbnail
                  ? <img src={staticUrl(t.thumbnail)} alt={t.name} className="w-full h-full object-cover" />
                  : <div className="w-full h-full flex items-center justify-center text-zinc-500 text-xs">No preview</div>
                }
                <div className="absolute inset-0 bg-black/40 flex items-end p-2">
                  <span className="text-xs font-medium truncate">{t.name}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      <section>
        <h2 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider mb-4">
          Recent Projects
        </h2>
        {projects.length === 0 ? (
          <div className="text-center py-20 text-zinc-500">
            <p className="text-lg mb-2">No projects yet.</p>
            <p className="text-sm">Create your first one to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {projects.map((p) => (
              <div key={p.id} onClick={() => onOpenProject(p.id)}
                className="group cursor-pointer rounded-xl overflow-hidden bg-zinc-800 border border-zinc-700 hover:border-violet-500 transition-all">
                <div className="aspect-video bg-zinc-900 relative">
                  {p.thumbnail
                    ? <img src={staticUrl(p.thumbnail)} alt={p.name} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-zinc-600 text-xs">No preview</div>
                  }
                  <button onClick={(e) => deleteProject(p.id, e)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-black/70 hover:bg-red-600 rounded p-1 text-xs transition-all">
                    ✕
                  </button>
                </div>
                <div className="p-3">
                  <p className="font-medium text-sm truncate">{p.name}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {new Date(p.updated_at).toLocaleDateString()}
                  </p>
                  {p.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {p.tags.map((t) => (
                        <span key={t} className="text-[10px] px-1.5 py-0.5 bg-zinc-700 rounded-full text-zinc-300">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tag Analytics Modal */}
      {showAnalytics && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50"
          onClick={() => setShowAnalytics(false)}>
          <div className="bg-zinc-900 rounded-2xl p-8 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold mb-6">Tag Analytics</h3>
            {popularTags.length === 0
              ? <p className="text-zinc-400 text-sm">No tags used yet.</p>
              : popularTags.map((t) => (
                <div key={t.name} className="flex items-center justify-between mb-3">
                  <span className="text-sm">{t.name}</span>
                  <div className="flex items-center gap-3">
                    <div className="h-2 bg-violet-600 rounded-full"
                      style={{ width: `${Math.max(20, (t.count / popularTags[0].count) * 120)}px` }} />
                    <span className="text-xs text-zinc-400 w-6 text-right">{t.count}</span>
                  </div>
                </div>
              ))
            }
            <button onClick={() => setShowAnalytics(false)}
              className="mt-6 w-full py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-sm">
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
