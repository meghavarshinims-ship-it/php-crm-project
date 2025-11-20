import { ReactNode, useEffect, useState } from 'react'
import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { getContactsForAppointment } from '@/api/contact'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'
import { AlertCircle } from 'lucide-react'

type Props = {
  value: string
  onValueChange: (value: string) => void
  errorMessage?: string
  label?: string | ReactNode
  required?: boolean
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
  required,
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
    const optionsMap = new Map<string, { label: string; value: string }>()

    // Add selectedContact first (if present) so it stays at top
    if (selectedContact?.value) {
      optionsMap.set(selectedContact.value, selectedContact)
    }

    // Add search results, using id as the unique key
    contactsResponse?.forEach((el: any) => {
      const id = el?.id?.toString()
      if (!id) return
      if (!optionsMap.has(id)) {
        optionsMap.set(id, {
          label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
          value: id,
        })
      }
    })

    return Array.from(optionsMap.values())
  }

  // console.log('Merged Options:', mergedOptions())

  return (
    <div>
      {label ? (
        label
      ) : (
        <Label className='mb-1'>
          Contact {required && <span className='text-destructive'>*</span>}
        </Label>
      )}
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
        <div className='flex items-center gap-1 mt-1'>
          <AlertCircle className='h-4 w-4 text-destructive' />
          <p className='text-destructive mt-1 text-xs'>{errorMessage}</p>
        </div>
      )}
    </div>
  )
}
