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
  setStatusAI?: (status: string) => void
}

// default value (optional)
const CommunityContext = createContext<CommunityContextType | undefined>(
  undefined
)

export const CommunityProvider = ({ children }: { children: ReactNode }) => {
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [status, setStatus] = useState('')
  const [statusAI, setStatusAI] = useState('')


  const {
    data: communities,
    isLoading: loadingCommunities,
    refetch: refetchCommunities,
  } = useListCommunity({
    page,
    q: searchQuery,
    status,
    statusAI
  })

  useEffect(() => {
    refetchCommunities()
  }, [searchQuery, page, status,statusAI])

  return (
    <CommunityContext.Provider
      value={{
        page,
        setPage,
        searchQuery,
        setSearchQuery,
        communities,
        loadingCommunities,
        status,
        statusAI,
        setStatus,
        setStatusAI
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
