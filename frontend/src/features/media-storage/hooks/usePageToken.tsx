import { useState } from 'react'

export function usePageTokens() {
  const [pageHistory, setPageHistory] = useState<(string | null)[]>([null])
  // start with [null] = first page
  const [currentIndex, setCurrentIndex] = useState(0)

  const currentToken = pageHistory[currentIndex] ?? null

  const goNext = (nextToken: string | null) => {
    if (!nextToken) return
    const newHistory = [...pageHistory.slice(0, currentIndex + 1), nextToken]
    setPageHistory(newHistory)
    setCurrentIndex(newHistory.length - 1)
  }

  const goPrev = () => {
    if (currentIndex === 0) return
    setCurrentIndex((i) => i - 1)
  }

  return {
    currentToken,
    goNext,
    goPrev,
    canGoNext: (nextToken: string | null) => !!nextToken,
    canGoPrev: currentIndex > 0,
  }
}
