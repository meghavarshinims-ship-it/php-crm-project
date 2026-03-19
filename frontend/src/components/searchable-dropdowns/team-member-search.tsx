import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import {
  getTeamMemberById,
  listTeamMembers,
} from '@/features/calendar/api/list-team-members'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'
import { SearchableMultiSelect } from '@/components/ui/searchable-dropdown'
import { AlertCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'


type Props = {
  value: any;
  onValueChange: (value: any) => void
  errorMessage?: string
  label?: string | React.ReactNode
  required?: boolean
  hideLabel?: boolean // 👈 NEW prop
  placeholder?: string // 👈 NEW prop
  className?: string
  disabled?: boolean
  excludeIds?: string[]
}

import { TeamMemberResponse } from '@/features/calendar/types'

const useListTeamMembers = (params: any, lang: string, options?: any) => {
  return useQuery<TeamMemberResponse>({
    queryKey: ['team-members', params, lang],
    queryFn: async () => listTeamMembers({ ...params, lang }),
    ...options
  })
}

export const TeamMemberSearch = ({
  value,
  onValueChange,
  errorMessage,
  label,
  required,
  hideLabel = false, // 👈 default: show label
  placeholder = 'Select..', // 👈 default: show label
  disabled = false,
  excludeIds = [],
}: Props) => {
  const { t } = useTranslation();
  const [teamMemberSearch, setTeamMemberSearch] = useState('')
  const [selectedTeamMember, setSelectedTeamMember] = useState<{
    label: string
    value: string
  } | null>(null)

  const debouncedSearchValue = useDebounce(teamMemberSearch, 500)
  const { i18n } = useTranslation();

  const [isOpen, setIsOpen] = useState(false);
  const { data: teamMembersResponse, isLoading: teamMemberLoading } =
    useListTeamMembers({
      page: 1,
      limit: 20,
      is_active: 1,
      q: debouncedSearchValue,
    }, i18n.language, {
      enabled: isOpen || debouncedSearchValue.length > 0 || !!value
    }) // Note: actual conditional fetching logic needs to be inside the hook or query options, but here passing options to hook is not fully supported by the custom hook wrapper properly without modifying it.
  // However, looking at useListTeamMembers implementation above:
  /*
  const useListTeamMembers = (params: any, lang: string) => {
    return useQuery({
      queryKey: ['team-members', params, lang],
      queryFn: async () => listTeamMembers({ ...params, lang }),
    })
  }
  */
  // We need to modify the hook usage to support 'enabled'. Since the custom hook doesn't accept options, we will modify the custom hook first.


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
            value: (value as any).toString(),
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

    // Always merge + deduplicate to avoid race-condition duplicates
    const combined = selectedTeamMember
      ? [selectedTeamMember, ...searchOptions]
      : searchOptions

    const seen = new Set<string>()
    return combined
      .filter((opt) => {
        const key = String(opt.value)
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })
      .filter(opt => !excludeIds.includes(opt.value))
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
        disabled={disabled}
        placeholder={placeholder}
        searchPlaceholder={t('common.search')}
        //emptyMessage={t('common.no_team_member_found')}
        emptyMessage={value && teamMemberSearch ? "No data found" : t('common.no_team_member_found')}
        className={cn('w-full', errorMessage && 'border-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30')}
        onSearch={async (searchValue) => {
          setTeamMemberSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions()}
        isLoading={teamMemberLoading}
        debounceMs={300}
        open={isOpen} // Pass current open state if prop exists in SearchableSelect
        onOpenChange={setIsOpen} // Pass handler if prop exists
      />

      {errorMessage && (
        <div className='flex items-center gap-1 text-destructive'>
          <AlertCircle className='h-4 w-4' />
          <p className='text-xs'>{errorMessage}</p>
        </div>
      )}
    </>
  )
}

export const TeamMemberMultiSelect = ({
  value = [],
  onValueChange,
  errorMessage,
  label,
  required,
  hideLabel = false,
  className,
  disabled = false,
  excludeIds = [],
  placeholder,
}: Props) => {
  const [teamMemberSearch, setTeamMemberSearch] = useState('')
  const [cachedMembers, setCachedMembers] = useState<
    Map<string, { label: string; value: string }>
  >(new Map())
  const fetchingRef = useRef<Set<string>>(new Set())
  const { t, i18n } = useTranslation();
  const debouncedSearchValue = useDebounce(teamMemberSearch, 500)
  const [isOpen, setIsOpen] = useState(false);

  const { data: teamMembersResponse, isLoading: teamMemberLoading } =
    useListTeamMembers({
      page: 1,
      limit: 20,
      q: debouncedSearchValue,
    }, i18n.language, {
      enabled: isOpen || debouncedSearchValue.length > 0
    })

  const searchOptions = useMemo(
    () =>
      teamMembersResponse?.data?.map((el) => ({
        label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
        value: el.id?.toString(),
      })) ?? [],
    [teamMembersResponse]
  )

  // Fetch missing team members
  useEffect(() => {
    // Ensure value is an array
    const valueArray = Array.isArray(value) ? value : []

    if (valueArray.length === 0) {
      return
    }

    // Convert values to strings for consistent comparison
    const stringValues = valueArray.map(v => String(v))

    // Find which selected values need to be fetched
    const missingValues = stringValues.filter(
      (val) =>
        !searchOptions.some((opt) => opt.value === val) &&
        !cachedMembers.has(val) &&
        !fetchingRef.current.has(val)
    )

    if (missingValues.length === 0) {
      return
    }

    // Mark as fetching
    missingValues.forEach((val) => fetchingRef.current.add(val))

    // Fetch missing team members
    Promise.all(
      missingValues.map((val) =>
        getTeamMemberById(val)
          .then((response) => ({
            label: `${response?.data?.first_name ?? 'Unknown'} ${response?.data?.last_name ?? ''}`,
            value: val,
          }))
          .catch((error) => {
            console.error('Failed to fetch team member:', error)
            return null
          })
      )
    ).then((fetchedMembers) => {
      setCachedMembers((prev) => {
        const newCache = new Map(prev)
        fetchedMembers.forEach((member) => {
          if (member) {
            newCache.set(member.value, member)
          }
        })
        return newCache
      })

      // Remove from fetching set
      missingValues.forEach((val) => fetchingRef.current.delete(val))
    })
  }, [value, searchOptions, cachedMembers, i18n.language])

  const mergedOptions = useMemo(() => {
    // Ensure value is an array
    const valueArray = Array.isArray(value) ? value : []
    const stringValues = valueArray.map(v => String(v))

    // Get cached members that are currently selected but not in search results
    const missingSelected: { label: string; value: string }[] = []

    stringValues.forEach((val) => {
      if (!searchOptions.some((opt) => opt.value === val)) {
        const cached = cachedMembers.get(val)
        if (cached) {
          missingSelected.push(cached)
        }
      }
    })

    // / [...missingSelected, ...searchOptions]
    return [...missingSelected, ...searchOptions].filter(opt => !excludeIds.includes(opt.value))
  }, [value, cachedMembers, searchOptions, excludeIds])
  //}, [value, cachedMembers, searchOptions])

  // Normalize the value before passing to SearchableMultiSelect
  const normalizedValue = useMemo(() => {
    const valueArray = Array.isArray(value) ? value : []
    return valueArray.map(v => String(v))
  }, [value])

  return (
    <div className="flex flex-col gap-2 text-sm font-semibold">
      {!hideLabel &&
        (label ? (
          label
        ) : (
          <Label>
            Team Members{' '}
            {required && <span className="text-destructive">*</span>}
          </Label>
        ))}

      <SearchableMultiSelect
        value={normalizedValue}
        onValueChange={onValueChange}
        disabled={disabled}
        placeholder={placeholder || t('common.search')}
        searchPlaceholder={t('common.search')}
        emptyMessage="No team members found."
        className={cn('w-full', errorMessage && 'border-destructive', className)}
        onSearch={async (searchValue) => {
          setTeamMemberSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions}
        isLoading={teamMemberLoading}
        debounceMs={300}
        open={isOpen}
        onOpenChange={setIsOpen}
      />

      {errorMessage && (
        <p className="text-destructive mt-1 text-xs">{errorMessage}</p>
      )}
    </div>
  )
}