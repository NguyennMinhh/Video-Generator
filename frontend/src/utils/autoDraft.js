// Build a first cut from a script. Timing is proportional to spoken word count;
// a generated narration supplies the exact total duration when available.
export function splitScript(text, maxCharacters = 100) {
  const sentences = (text.match(/[^.!?。！？\n]+[.!?。！？]*/g) || [])
    .map((part) => part.trim())
    .filter(Boolean)
  const chunks = []
  for (const sentence of sentences) {
    let current = ''
    for (const word of sentence.split(/\s+/)) {
      if (current && `${current} ${word}`.length > maxCharacters) {
        chunks.push(current)
        current = word
      } else {
        current = current ? `${current} ${word}` : word
      }
    }
    if (current) chunks.push(current)
  }
  return chunks
}

export function buildDraft(text, imageCount, narrationDuration = 0) {
  const lines = splitScript(text)
  if (!lines.length || imageCount < 1) throw new Error('Add a story and at least one image first.')

  const weights = lines.map((line) => Math.max(1, line.trim().split(/\s+/).length))
  const wordCount = weights.reduce((sum, count) => sum + count, 0)
  const duration = narrationDuration > 0
    ? Math.max(narrationDuration, imageCount * 0.5)
    : Math.max(imageCount * 3, wordCount / 2.5 + lines.length * 0.3)
  const imageDuration = Number((duration / imageCount).toFixed(2))
  const imageDurations = Array(imageCount).fill(imageDuration)
  imageDurations[imageCount - 1] = Number((duration - imageDuration * (imageCount - 1)).toFixed(2))
  const subtitles = []
  let cursor = 0
  lines.forEach((line, index) => {
    const end = index === lines.length - 1
      ? duration
      : cursor + duration * weights[index] / wordCount
    subtitles.push({
      id: `auto-${index}`,
      start: Number(cursor.toFixed(2)),
      end: Number(end.toFixed(2)),
      text: line,
    })
    cursor = end
  })

  return { subtitles, imageDurations, duration: Number(duration.toFixed(2)) }
}
