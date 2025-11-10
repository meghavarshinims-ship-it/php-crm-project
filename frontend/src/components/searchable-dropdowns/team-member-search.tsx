import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import {
  getTeamMemberById,
  listTeamMembers,
} from '@/features/calendar/api/list-team-members'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'

type Props = {
  value: string | number | (string | number)[];
  onValueChange: (value: string) => void
  errorMessage?: string
  label?: string | React.ReactNode
  required?: boolean
  hideLabel?: boolean // 👈 NEW prop
  placeholder?: string // 👈 NEW prop
}

const useListTeamMembers = (params: any) => {
  return useQuery({
    queryKey: ['team-members', params],
    queryFn: async () => listTeamMembers(params),
  })
}

export const TeamMemberSearch = ({
  value,
  onValueChange,
  errorMessage,
  label,
  required,
  hideLabel = false, // 👈 default: show label
  placeholder = 'Select Team Member', // 👈 default: show label
}: Props) => {
  const [teamMemberSearch, setTeamMemberSearch] = useState('')
  const [selectedTeamMember, setSelectedTeamMember] = useState<{
    label: string
    value: string
  } | null>(null)

  const debouncedSearchValue = useDebounce(teamMemberSearch, 500)

  const { data: teamMembersResponse, isLoading: teamMemberLoading } =
    useListTeamMembers({
      page: 1,
      limit: 20,
      q: debouncedSearchValue,
    })

  useEffect(() => {
    if (!value) {
      setSelectedTeamMember(null)
      return
    }

    const existsInList = teamMembersResponse?.data?.find(
      (el) => el.id?.toString() === value
    )

    if (existsInList) {
      setSelectedTeamMember({
        label: `${existsInList.first_name ?? 'Unknown'} ${existsInList.last_name ?? ''}`,
        value: existsInList.id?.toString(),
      })
      return
    }

    if (!selectedTeamMember || selectedTeamMember.value !== value) {
      getTeamMemberById((value as any).toString())
        .then((response) => {
          setSelectedTeamMember({
            label: `${response?.data?.first_name ?? 'Unknown'} ${response?.data?.last_name ?? ''}`,
            value: value as any,
          })
        })
        .catch((error) => {
          console.error('Failed to fetch team member:', error)
        })
    }
  }, [value, teamMembersResponse])

  const mergedOptions = () => {
    const searchOptions =
      teamMembersResponse?.data?.map((el) => ({
        label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
        value: el.id?.toString(),
      })) ?? []

    if (
      selectedTeamMember &&
      !searchOptions.some((opt) => opt.value === selectedTeamMember.value)
    ) {
      return [selectedTeamMember, ...searchOptions]
    }

    return searchOptions
  }

  return (
    <>
      {/* 👇 Conditionally hide label */}
      {!hideLabel && (
        label ? (
          label
        ) : (
          <Label className='mb-1'>
            Team Member {required && <span className='text-destructive'>*</span>}
          </Label>
        )
      )}

      <SearchableSelect
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        searchPlaceholder='Search team members...'
        emptyMessage='No team member found.'
        className={cn('w-full', errorMessage && 'border-destructive')}
        onSearch={async (searchValue) => {
          setTeamMemberSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions()}
        isLoading={teamMemberLoading}
        debounceMs={300}
      />

      {errorMessage && (
        <p className='text-destructive mt-1 text-sm'>{errorMessage}</p>
      )}
    </>
  )
}
