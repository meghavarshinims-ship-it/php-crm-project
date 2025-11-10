import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { listTimezones } from '@/features/calendar/api/list-timezone'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'

type Props = {
  value: string
  onValueChange: (value: string) => void
  errorMessage?: string
  required?: boolean
  showLabel?: boolean
}

const useListTimezones = (params: any) => {
  return useQuery({
    queryKey: ['timezones', params],
    queryFn: async () => listTimezones(params),
  })
}

const getTimezoneById = async (name: string) => {
  const timezones = await listTimezones({
    name,
    limit: 1,
  })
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
}: Props) => {
  const [timezoneSearch, setTimezoneSearch] = useState('')
  const [selectedTimezone, setSelectedTimezone] = useState<{
    label: string
    value: string
  } | null>(null)

  const debouncedSearchValue = useDebounce(timezoneSearch, 500)

  const { data: timezonesResponse, isLoading: timezoneLoading } =
    useListTimezones({
      name: debouncedSearchValue,
      limit: 20,
    })

  // Fetch the selected timezone if it's not in the current list
  useEffect(() => {
    if (!value) {
      setSelectedTimezone(null)
      return
    }

    // Check if the selected value exists in current results
    const existsInList = timezonesResponse?.find(
      (el) => el.name?.toString() == value
    )

    if (existsInList) {
      setSelectedTimezone({
        label: existsInList.name,
        value: existsInList.name?.toString(),
      })
      return
    }

    // If not in list and we don't have it cached, fetch it
    if (!selectedTimezone || selectedTimezone.value !== value) {
      getTimezoneById(value)
        .then((response) => {
          setSelectedTimezone({
            label: response?.data?.name || '',
            value: value,
          })
        })
        .catch((error) => {
          console.error('Failed to fetch timezone:', error)
        })
    }
  }, [value, timezonesResponse])

  // Merge selected timezone with search results to persist selection
  const mergedOptions = () => {
    const searchOptions =
      timezonesResponse?.map((el) => ({
        label: el.name,
        value: el.name?.toString(),
      })) ?? []

    // If we have a selected timezone that's not in the search results, add it
    if (
      selectedTimezone &&
      !searchOptions.some((opt) => opt.value == selectedTimezone.value)
    ) {
      return [selectedTimezone, ...searchOptions]
    }

    return searchOptions
  }

  return (
    <div>
      <Label>
        {showLabel && ( // <--- Only show if showLabel is true
        <Label>
          Timezone {required && <span className='text-destructive'>*</span>}
        </Label>
      )}
      </Label>
      <SearchableSelect
        value={value}
        onValueChange={onValueChange}
        placeholder={'Select Timezone'}
        searchPlaceholder='Search timezones...'
        emptyMessage='No timezone found.'
        className={cn('w-full', errorMessage && 'border-destructive')}
        onSearch={async (searchValue) => {
          setTimezoneSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions()}
        isLoading={timezoneLoading}
        debounceMs={300}
      />
    </div>
  )
}
