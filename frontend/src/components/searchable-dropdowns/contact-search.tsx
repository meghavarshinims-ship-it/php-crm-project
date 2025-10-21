import { ReactNode, useEffect, useState } from 'react'
import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { getContactsForAppointment } from '@/api/contact'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'

type Props = {
  value: string
  onValueChange: (value: string) => void
  errorMessage?: string
  label?: string | ReactNode
}

const useListContacts = (params: any) => {
  return useQuery({
    queryKey: ['contacts', params],
    queryFn: async () => getContactsForAppointment(params),
  })
}

const getContactById = async (id: string) => {
  const { data } = await axios.get(`/contacts/${id}`)
  return data
}

export const ContactSearch = ({
  value,
  onValueChange,
  errorMessage,
  label,
}: Props) => {
  const [contactSearch, setContactSearch] = useState('')
  const [selectedContact, setSelectedContact] = useState<{
    label: string
    value: string
  } | null>(null)

  const debouncedSearchValue = useDebounce(contactSearch, 500)

  const { data: contactsResponse, isLoading: contactsLoading } =
    useListContacts({
      name: debouncedSearchValue,
      limit: 20,
    })

  // Fetch the selected timezone if it's not in the current list
  useEffect(() => {
    if (!value) {
      setSelectedContact(null)
      return
    }

    // Check if the selected value exists in current results
    const existsInList = contactsResponse?.find(
      (el) => el.id?.toString() == value
    )

    if (existsInList) {
      setSelectedContact({
        label: `${existsInList.first_name ?? 'Unknown'} ${existsInList.last_name ?? ''}`,
        value: existsInList.id?.toString(),
      })
      return
    }

    // If not in list and we don't have it cached, fetch it
    if (!selectedContact || selectedContact.value !== value) {
      getContactById(value)
        .then((response) => {
          setSelectedContact({
            label: `${response?.data?.first_name ?? 'Unknown'} ${response?.data?.last_name ?? ''}`,
            value: value,
          })
        })
        .catch((error) => {
          console.error('Failed to fetch timezone:', error)
        })
    }
  }, [value, contactsResponse])

  // Merge selected contact with search results to persist selection
  const mergedOptions = () => {
    const searchOptions =
      contactsResponse?.map((el) => ({
        label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
        value: el.id?.toString(),
      })) ?? []

    // If we have a selected contact that's not in the search results, add it
    if (
      selectedContact &&
      !searchOptions.some((opt) => opt.value == selectedContact.value)
    ) {
      return [selectedContact, ...searchOptions]
    }

    return searchOptions
  }

  return (
    <div>
      {label ? label : <Label>Contact</Label>}
      <SearchableSelect
        value={value}
        onValueChange={onValueChange}
        placeholder={'Select Contact'}
        searchPlaceholder='Search contacts...'
        emptyMessage='No contacts found.'
        className={cn('w-full', errorMessage && 'border-destructive')}
        onSearch={async (searchValue) => {
          setContactSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions()}
        isLoading={contactsLoading}
        debounceMs={300}
      />
      {errorMessage && (
        <p className='text-destructive mt-1 text-sm'>{errorMessage}</p>
      )}
    </div>
  )
}
