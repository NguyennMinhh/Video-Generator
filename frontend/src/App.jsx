import { useState } from 'react'
import Home     from './components/home/Home'
import Editor   from './components/editor/Editor'
import Settings from './components/settings/Settings'

export default function App() {
  const [screen, setScreen]       = useState('home')   // 'home' | 'editor' | 'settings'
  const [projectId, setProjectId] = useState(null)

  const openProject = (id) => {
    setProjectId(id)
    setScreen('editor')
  }

  const goHome = () => {
    setProjectId(null)
    setScreen('home')
  }

  if (screen === 'editor')   return <Editor   projectId={projectId} onBack={goHome} />
  if (screen === 'settings') return <Settings onBack={goHome} />
  return <Home onOpenProject={openProject} onOpenSettings={() => setScreen('settings')} />
}
