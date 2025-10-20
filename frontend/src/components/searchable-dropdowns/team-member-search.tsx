import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import {
  getTeamMemberById,
  listTeamMembers,
} from '@/features/calendar/api/list-team-members'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableMultiSelect, SearchableSelect } from '../ui/searchable-dropdown'

type Props = {
  label?: string
  value: string
  onValueChange: (value: string) => void
  errorMessage?: string
  isMultiSelect?: boolean
}

const useListTeamMembers = (params: any) => {
  return useQuery({
    queryKey: ['team-members', params],
    queryFn: async () => listTeamMembers(params),
  })
}

export const TeamMemberSearch = ({
  label = 'Team Member',
  value,
  onValueChange,
  errorMessage,
  isMultiSelect = false,
}: Props) => {
  const [teamMemberSearch, setTeamMemberSearch] = useState('')
  const [selectedTeamMember, setSelectedTeamMember] = useState<{
    label: string
    value: string
  } | null>(null)
  const [selectedMembers, setSelectedMembers] = useState<string[]>([])

  const debouncedSearchValue = useDebounce(teamMemberSearch, 500)

  const { data: teamMembersResponse, isLoading: teamMemberLoading } =
    useListTeamMembers({
      page: 1,
      limit: 20,
      q: debouncedSearchValue,
    })

  // Fetch the selected team member if it's not in the current list
  useEffect(() => {
    if (!value) {
      setSelectedTeamMember(null)
      return
    }

    // Check if the selected value exists in current results
    const existsInList = teamMembersResponse?.data?.find(
      (el) => el.id?.toString() == value
    )

    if (existsInList) {
      setSelectedTeamMember({
        label: `${existsInList.first_name ?? 'Unknown'} ${existsInList.last_name ?? ''}`,
        value: existsInList.id?.toString(),
      })
      return
    }

    // If not in list and we don't have it cached, fetch it
    if (!selectedTeamMember || selectedTeamMember.value !== value) {
      getTeamMemberById(value)
        .then((response) => {
          setSelectedTeamMember({
            label: `${response?.data?.first_name ?? 'Unknown'} ${response?.data?.last_name ?? ''}`,
            value: value,
          })
        })
        .catch((error) => {
          console.error('Failed to fetch team member:', error)
        })
    }
  }, [value, teamMembersResponse])

  // Merge selected team member with search results to persist selection
  const mergedOptions = () => {
    const searchOptions =
      teamMembersResponse?.data?.map((el) => ({
        label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
        value: el.id?.toString(),
      })) ?? []

    // If we have a selected team member that's not in the search results, add it
    if (
      selectedTeamMember &&
      !searchOptions.some((opt) => opt.value == selectedTeamMember.value)
    ) {
      return [selectedTeamMember, ...searchOptions]
    }

    return searchOptions
  }

  return (
    <>
      <Label>{label}</Label>
      {isMultiSelect ?
        (
          <SearchableMultiSelect
            value={selectedMembers}
            onValueChange={setSelectedMembers}
            placeholder={`Select ${label}`}
            searchPlaceholder={`Search ${label}...`}
            emptyMessage={`No ${label} found.`}
            className={cn('w-full', errorMessage && 'border-destructive')}
            onSearch={async (searchValue) => {
              setTeamMemberSearch(searchValue)
              return []
            }}
            searchResults={mergedOptions()}
            isLoading={teamMemberLoading}
            debounceMs={300}
          />
        ) : (
          <SearchableSelect
            value={value}
            onValueChange={onValueChange}
            placeholder={`Select ${label}`}
            searchPlaceholder={`Search ${label}...`}
            emptyMessage={`No ${label} found.`}
            className={cn('w-full', errorMessage && 'border-destructive')}
            onSearch={async (searchValue) => {
              setTeamMemberSearch(searchValue)
              return []
            }}
            searchResults={mergedOptions()}
            isLoading={teamMemberLoading}
            debounceMs={300}
          />
        )
    }
      {errorMessage && (
        <p className='text-destructive mt-1 text-sm'>{errorMessage}</p>
      )}
    </>
  )
}
