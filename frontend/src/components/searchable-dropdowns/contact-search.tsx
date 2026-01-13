import { ReactNode, useEffect, useState } from 'react'
import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { createContact, getContactsForAppointment } from '@/api/contact'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'
import { AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { useTranslation } from "react-i18next"


type Props = {
  value: string
  onValueChange: (value: string) => void
  errorMessage?: string
  label?: string | ReactNode
  required?: boolean
  allowAdd?: boolean
  open?: boolean
}

// Rewritten hook to accept options
const useListContacts = (params: any, lang?: string, options?: any) => {
  return useQuery({
    queryKey: ['contacts', params, lang],
    queryFn: async () => getContactsForAppointment(params, lang),
    ...options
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
  allowAdd = false,
  open: controlledOpen,
}: Props) => {
  const [open, setOpen] = useState(false)
  const isDropdownOpen = controlledOpen !== undefined ? controlledOpen : open

  const [contactSearch, setContactSearch] = useState('')
  const [selectedContact, setSelectedContact] = useState<{
    label: string
    value: string
  } | null>(null)

  const debouncedSearchValue = useDebounce(contactSearch, 500)
  const { i18n } = useTranslation();
  const { data: contactsResponse, isLoading: contactsLoading, refetch } =
    useListContacts({
      name: debouncedSearchValue,
      limit: 20,
    }, i18n.language, {
      enabled: isDropdownOpen || debouncedSearchValue.length > 0 || !!value
    })

  // Fetch the selected contact if it's not in the current list
  useEffect(() => {
    if (!value) {
      setSelectedContact(null)
      return
    }

    // Check if the selected value exists in current results
    const existsInList = (contactsResponse as any[])?.find(
      (el: any) => el.id?.toString() == value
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
          console.error('Failed to fetch contact:', error)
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
    (contactsResponse as any[])?.forEach((el: any) => {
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

  const handleAddNewContact = async (searchQuery: string) => {
    try {
      // Parse the search query - assume format is "FirstName LastName"
      const nameParts = searchQuery.trim().split(' ')
      const firstName = nameParts[0] || searchQuery
      const lastName = nameParts.slice(1).join(' ') || ''

      // Create FormData with the contact details
      const formData = new FormData()
      formData.append('first_name', firstName)
      if (lastName) {
        formData.append('last_name', lastName)
      }
      formData.append('contact_created_from_opportunity', '1')

      // Call the API to create contact
      const newContact = await createContact(formData)

      // Automatically select the newly created contact
      onValueChange(newContact.id?.toString())

      // Refetch contacts to update the list
      await refetch()

      // Show success message
      toast.success(`Contact "${searchQuery}" created successfully!`, { duration: 3000 })

    } catch (error) {
      console.error('Failed to create contact:', error)
      toast.error('Failed to create contact. Please try again.', { duration: 3000 })
      throw error
    }
  }
  const { t } = useTranslation();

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
        placeholder={t("opportunity.add_opportunity.contact_select")}
        searchPlaceholder={t("opportunity.add_opportunity.search_placeholder")}
        emptyMessage={t("opportunity.add_opportunity.no_contact_found")}
        className={cn('w-full', errorMessage && 'border-destructive')}
        onSearch={async (searchValue) => {
          setContactSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions()}
        isLoading={contactsLoading}
        debounceMs={300}
        allowAdd={allowAdd}
        addNewLabel='Create New Contact'
        onAddNew={handleAddNewContact}
        open={isDropdownOpen}
        onOpenChange={setOpen}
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