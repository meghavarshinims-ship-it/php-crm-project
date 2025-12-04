import { useState, useMemo } from 'react'
import { Lead, RoutePlan } from '../types'
import { STATIC_LEADS } from '../constants'

export type MapType = 'standard' | 'satellite' | 'street'

export function useRoutePlanner() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLeads, setSelectedLeads] = useState<string[]>([])
  const [currentRoute, setCurrentRoute] = useState<RoutePlan | null>(null)
  const [aiInsight, setAiInsight] = useState<string | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  const [hoveredLeadId, setHoveredLeadId] = useState<string | null>(null)
  const [mapType, setMapType] = useState<MapType>('standard')
  const [timeFilter, setTimeFilter] = useState<'all' | 'morning' | 'afternoon'>('all')
  const [sortBy, setSortBy] = useState<'default' | 'time' | 'name'>('default')

  // Filter leads based on search query
  const filteredLeads = useMemo(() => {
    if (!searchQuery.trim()) {
      return STATIC_LEADS
    }

    const query = searchQuery.toLowerCase()
    return STATIC_LEADS.filter(
      (lead) =>
        lead.name.toLowerCase().includes(query) ||
        lead.company.toLowerCase().includes(query) ||
        lead.address.toLowerCase().includes(query)
    )
  }, [searchQuery])

  const toggleLeadSelection = (leadId: string) => {
    setSelectedLeads((prev) => {
      if (prev.includes(leadId)) {
        return prev.filter((id) => id !== leadId)
      } else {
        return [...prev, leadId]
      }
    })
  }

  const clearSelection = () => {
    setSelectedLeads([])
    setCurrentRoute(null)
    setAiInsight(null)
  }

  return {
    // State
    searchQuery,
    selectedLeads,
    currentRoute,
    aiInsight,
    filteredLeads,
    isCalculating,
    hoveredLeadId,
    mapType,
    timeFilter,
    sortBy,
    // Actions
    setSearchQuery,
    toggleLeadSelection,
    clearSelection,
    setCurrentRoute,
    setAiInsight,
    setIsCalculating,
    setHoveredLeadId,
    setMapType,
    setTimeFilter,
    setSortBy,
  }
}

