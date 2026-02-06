import { useEffect, useState, useRef, useMemo } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { listTimezones, listTimezonesPaginated } from '@/features/calendar/api/list-timezone'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'
import { useTranslation } from "react-i18next";


type Props = {
  value: string
  onValueChange: (value: string) => void
  errorMessage?: string
  required?: boolean
  showLabel?: boolean
  useId?: boolean // NEW: Flag to determine if we use ID or name
}

const useListTimezonesInfinite = (params: any, lang: string, options?: { enabled: boolean }) => {
  return useInfiniteQuery({
    queryKey: ['timezones', params, lang],
    queryFn: async ({ pageParam = 1 }) => listTimezonesPaginated({ ...params, page: pageParam }, lang),
    getNextPageParam: (lastPage: any) => {
      if (lastPage?.meta?.current_page < lastPage?.meta?.last_page) {
        return lastPage.meta.current_page + 1
      }
      return undefined
    },
    initialPageParam: 1,
    enabled: options?.enabled
  })
}

const getTimezoneByIdOrName = async (value: string, useId: boolean, lang: string) => {
  const timezones = await listTimezones({
    [useId ? 'id' : 'name']: value,
    limit: 1,
  }, lang)
  if (timezones.length > 0) {
    return { data: timezones[0] }
  }
  return null
}

export const TimezoneSearch = ({
  value,
  onValueChange,
  errorMessage,
  required,
  showLabel = true,
  useId = false, // Default to false for backward compatibility
}: Props) => {
  const [timezoneSearch, setTimezoneSearch] = useState('')
  const [selectedTimezone, setSelectedTimezone] = useState<{
    label: string
    value: string
  } | null>(null)
  const { t, i18n } = useTranslation();

  const debouncedSearchValue = useDebounce(timezoneSearch, 500)

  const [isOpen, setIsOpen] = useState(false)

  const {
    data,
    isLoading: timezoneLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage
  } = useListTimezonesInfinite({
    name: debouncedSearchValue,
    limit: 20,
  }, i18n.language, { enabled: isOpen || !!debouncedSearchValue })

  const timezonesResponse = useMemo(() => data?.pages.flatMap(page => page.data) || [], [data])

  const fetchingValueRef = useRef<string | null>(null)

  // Fetch the selected timezone if it's not in the current list
  useEffect(() => {
    if (!value) {
      setSelectedTimezone(null)
      return
    }

    // Check if the selected value exists in current results
    const existsInList = timezonesResponse?.find((el) => {
      const compareValue = useId ? el.id?.toString() : el.name?.toString()
      return compareValue === value
    })

    if (existsInList) {
      const compareValue = useId ? existsInList.id?.toString() : existsInList.name?.toString()
      if (selectedTimezone?.value !== compareValue) {
        setSelectedTimezone({
          label: existsInList.name,
          value: compareValue,
        })
      }
      return
    }

    // If not in list and we don't have it cached, fetch it
    if ((!selectedTimezone || selectedTimezone.value !== value) && fetchingValueRef.current !== value) {
      fetchingValueRef.current = value
      getTimezoneByIdOrName(value, useId, i18n.language)
        .then((response) => {
          if (response?.data) {
            setSelectedTimezone({
              label: response.data.name || '',
              value: useId
                ? response.data.id?.toString() || value
                : response.data.name?.toString() || value,
            })
          }
        })
        .catch((error) => {
          console.error('Failed to fetch timezone:', error)
        })
        .finally(() => {
          fetchingValueRef.current = null
        })
    }
  }, [value, timezonesResponse, useId, i18n.language])

  // Merge selected timezone with search results to persist selection
  const mergedOptions = () => {
    const searchOptions =
      timezonesResponse?.map((el) => ({
        label: el.name,
        value: useId ? el.id?.toString() : el.name?.toString(),
      })) ?? []

    // If we have a selected timezone that's not in the search results, add it
    if (
      selectedTimezone &&
      !searchOptions.some((opt) => opt.value === selectedTimezone.value)
    ) {
      return [selectedTimezone, ...searchOptions]
    }

    return searchOptions
  }

  return (
    <div>
      {showLabel && (
        <Label>
          Timezone {required && <span className='text-destructive'>*</span>}
        </Label>
      )}
      <SearchableSelect
        open={isOpen}
        onOpenChange={setIsOpen}
        value={value}
        onValueChange={onValueChange}
        placeholder={t("bussiness_profile.placeholder_timezone")}
        searchPlaceholder={t("common.search_timezones")}
        emptyMessage='No timezone found.'
        className={cn('w-full', errorMessage && 'border-destructive')}
        onSearch={async (searchValue) => {
          setTimezoneSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions()}
        isLoading={timezoneLoading}
        debounceMs={300}
        hasNextPage={hasNextPage}
        isFetchingNextPage={isFetchingNextPage}
        onScrollEnd={() => fetchNextPage()}
      />
    </div>
  )
}