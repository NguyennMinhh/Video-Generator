export function sceneTimeline(scenes, narrationDuration = 0) {
  if (!scenes.length) throw new Error('No scenes to import')
  const weights = scenes.map((scene) => Math.max(1, scene.text.trim().split(/\s+/).length))
  const wordCount = weights.reduce((sum, weight) => sum + weight, 0)
  const duration = narrationDuration > 0
    ? Math.max(narrationDuration, scenes.length)
    : Math.max(scenes.length * 3, wordCount / 2.5 + scenes.length * 0.3)
  const flexible = duration - scenes.length
  const durations = weights.map((weight) => Number((1 + flexible * weight / wordCount).toFixed(2)))
  durations[durations.length - 1] = Number((duration - durations.slice(0, -1).reduce((sum, value) => sum + value, 0)).toFixed(2))
  return { duration: Number(duration.toFixed(2)), durations }
}
