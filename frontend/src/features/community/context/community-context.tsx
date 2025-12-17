// src/context/CommunityContext.tsx
import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react'
import useListCommunity from '../hooks/useListCommunity'
import { CommunityResponse } from '../types'
import { useTranslation } from 'react-i18next'

type CommunityContextType = {
  page: number
  setPage: (page: number) => void
  communities?: CommunityResponse
  searchQuery: string
  setSearchQuery: (query: string) => void
  loadingCommunities?: boolean

  status?: string
  setStatus?: (status: string) => void
  statusAI?: string
  setStatusAI?: (statusAI: string) => void

  region?: string
  setRegion?: (region: string) => void

  agent?: string
  setAgent?: (agent: string) => void

}

// default value (optional)
const CommunityContext = createContext<CommunityContextType | undefined>(
  undefined
)

export const CommunityProvider = ({ children }: { children: ReactNode }) => {
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusAI, setStatusAI] = useState('')
  const [agent, setAgent] = useState('')
  const { i18n } = useTranslation()


  const {
    data: communities,
    isLoading: loadingCommunities,
    refetch: refetchCommunities,
  } = useListCommunity({
    page,
    q: searchQuery,
    statusAI,
    agent, 
    lang: i18n.language,
  })

  useEffect(() => {
    refetchCommunities()
  }, [searchQuery, page,statusAI,agent, i18n.language])

  return (
    <CommunityContext.Provider
      value={{
        page,
        setPage,
        searchQuery,
        setSearchQuery,
        communities,
        loadingCommunities,
        statusAI,
        setStatusAI,
        setAgent,
        agent,
      }}
    >
      {children}
    </CommunityContext.Provider>
  )
}

// custom hook for easier usage
export const useCommunity = () => {
  const context = useContext(CommunityContext)
  if (!context) {
    throw new Error('useCommunity must be used within a CommunityProvider')
  }
  return context
}
