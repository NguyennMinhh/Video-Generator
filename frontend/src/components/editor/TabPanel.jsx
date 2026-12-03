import { useEditorStore } from '../../store/editorStore'
import ContentTab    from './tabs/ContentTab'
import ImagesTab     from './tabs/ImagesTab'
import ScenesTab     from './tabs/ScenesTab'
import TitleTab      from './tabs/TitleTab'
import SubtitlesTab  from './tabs/SubtitlesTab'
import AudioTab      from './tabs/AudioTab'

const TABS = [
  { id: 'content',   label: 'Content'   },
  { id: 'scenes',    label: 'Scenes'    },
  { id: 'images',    label: 'Images'    },
  { id: 'title',     label: 'Title'     },
  { id: 'subtitles', label: 'Subtitles' },
  { id: 'audio',     label: 'Audio'     },
]

export default function TabPanel() {
  const { activeTab, setActiveTab } = useEditorStore()

  const TabComponent = {
    content:   ContentTab,
    scenes:    ScenesTab,
    images:    ImagesTab,
    title:     TitleTab,
    subtitles: SubtitlesTab,
    audio:     AudioTab,
  }[activeTab]

  return (
    <div className="flex flex-col h-full">
      {/* Tab bar */}
      <div className="flex border-b border-zinc-800 flex-shrink-0 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-3 py-3 text-xs font-medium whitespace-nowrap transition-colors border-b-2 ${
              activeTab === t.id
                ? 'border-violet-500 text-white'
                : 'border-transparent text-zinc-500 hover:text-zinc-300'
            }`}>
            {t.label}
          </button>
        ))}
      </div>
      {/* Tab content */}
      <div className="flex-1 overflow-y-auto p-4">
        {TabComponent && <TabComponent />}
      </div>
    </div>
  )
}
