import { ReactNode, useEffect, useState } from 'react'
import axios from 'axios'
import { useQuery } from '@tanstack/react-query'
import { createSource, getSourcesBySearch } from '@/api/Opportunity'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'
import { AlertCircle, PlusCircle } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useTranslation } from "react-i18next";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

type Props = {
  value: string
  onValueChange: (value: string) => void
  errorMessage?: string
  label?: string | ReactNode
  required?: boolean
  onSourceAdd?: () => void
  open?: boolean
}

const useListSources = (params: any, options?: any) => {
  const { i18n } = useTranslation();

  return useQuery({
    queryKey: ['sources', params, i18n.language],
    queryFn: async () => getSourcesBySearch(params, i18n.language),
    ...options
  })
}

const getSourceById = async (id: string) => {
  const { data } = await axios.get(`/lead-sources/${id}`)
  return data
}

export const SourceSearch = ({
  value,
  onValueChange,
  errorMessage,
  label,
  required,
  onSourceAdd,
  open: controlledOpen,
}: Props) => {
  const [sourceSearch, setSourceSearch] = useState('')
  const [selectedSource, setSelectedSource] = useState<{
    label: string
    value: string
  } | null>(null)

  // Dialog open state for adding new source
  const [open, setOpen] = useState(false)

  // Dropdown open state
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const isDropdownOpen = controlledOpen !== undefined ? controlledOpen : dropdownOpen

  const [newSource, setNewSource] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { t, i18n } = useTranslation();

  const debouncedSearchValue = useDebounce(sourceSearch, 500)

  const { data: sourcesResponse, isLoading: sourcesLoading, refetch }: any =
    useListSources({
      search: debouncedSearchValue,
      page: 1,
      limit: 20,
    }, {
      enabled: isDropdownOpen || debouncedSearchValue.length > 0
    })

  const handleAddSource = async () => {
    const trimmedSource = newSource.trim()

    if (!newSource.trim()) {
      setError(t('common.source_required'))
      return
    }

    if (trimmedSource.length > 25) {
      setError(t("contact.tags_max_length"))
      return
    }

    try {
      setLoading(true)
      setError('')
      const response = await createSource({ name: newSource, status: 'active' })

      // Update selected source with newly created source
      const newSourceId = response.id || response.name || newSource
      onValueChange(newSourceId.toString())

      setNewSource('')
      resetDialog()
      setOpen(false)
      onSourceAdd?.()
      refetch() // Refresh the sources list
      toast.success('Source created successfully', { duration: 3000 })
    } catch (error) {
      console.error('Failed to create source:', error)
      toast.error('Failed to create source', { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }

  // Fetch the selected source if it's not in the current list
  useEffect(() => {
    if (!value) {
      setSelectedSource(null)
      return
    }

    // Check if the selected value exists in current results
    const existsInList = sourcesResponse?.find(
      (el: any) => el.id?.toString() === value
    )

    if (existsInList) {
      setSelectedSource({
        label: existsInList.name ?? 'Unknown Source',
        value: existsInList.id?.toString(),
      })
      return
    }

    // If not in list and we don't have it cached, fetch it
    if (!selectedSource || selectedSource.value !== value) {
      getSourceById(value)
        .then((response) => {
          setSelectedSource({
            label: response?.data?.name ?? 'Unknown Source',
            value: value,
          })
        })
        .catch((error) => {
          console.error('Failed to fetch source:', error)
        })
    }
  }, [value, sourcesResponse, i18n.language])

  // Merge selected source with search results to persist selection
  const mergedOptions = () => {
    const optionsMap = new Map<string, { label: string; value: string }>()

    // Add selectedSource first (if present and not searching) so it stays at top
    //if (selectedSource?.value) {
    if (selectedSource?.value && !sourceSearch.trim()) {
      optionsMap.set(selectedSource.value, selectedSource)
    }

    // Add search results, using id as the unique key
    sourcesResponse?.forEach((el: any) => {
      const id = el?.id?.toString()
      if (!id) return
      if (!optionsMap.has(id)) {
        optionsMap.set(id, {
          label: el.name ?? 'Unknown Source',
          value: id,
        })
      }
    })

    return Array.from(optionsMap.values())
  }

  const resetDialog = () => {
    setNewSource('')
    setError('')
    setLoading(false)
  }

  return (
    <div>
      <div className='flex items-center justify-between w-full mb-1'>
        {label ? (
          label
        ) : (
          <Label className='font-medium'>
            {t("contact.source")} {required && <span className='text-destructive'>*</span>}
          </Label>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <PlusCircle
              className='text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]'
              onClick={() => setOpen(true)}
            />
          </TooltipTrigger>
          <TooltipContent>
            <p>{t("contact.add_contact_form.source_modal.title")}</p>
          </TooltipContent>
        </Tooltip>
      </div>

      <SearchableSelect
        value={value}
        onValueChange={onValueChange}
        placeholder={t("contact.select_source")}
        searchPlaceholder={t("contact.search_placeholder")}
        emptyMessage={t('common.no_data_found')}
        className={cn('w-full', errorMessage && 'border-destructive')}
        onSearch={async (searchValue) => {
          setSourceSearch(searchValue)
          return []
        }}
        searchResults={mergedOptions()}
        isLoading={sourcesLoading}
        debounceMs={300}
        open={isDropdownOpen}
        onOpenChange={setDropdownOpen}
      />

      {errorMessage && (
        <div className='flex items-center gap-1 mt-1'>
          <AlertCircle className='h-4 w-4 text-destructive' />
          <p className='text-destructive mt-1 text-xs'>{errorMessage}</p>
        </div>
      )}

      {/* Add Source Dialog */}
      <Dialog
        open={open}
        onOpenChange={(isOpen) => {
          setOpen(isOpen)
          if (!isOpen) {
            resetDialog()
          }
        }}
      >
        <DialogContent className='sm:max-w-[425px]'>
          <DialogHeader className='text-left'>
            <DialogTitle>{t("contact.add_new_source")}</DialogTitle>
            <DialogDescription className='hidden'>{t("contact.create_new_source")}</DialogDescription>
          </DialogHeader>

          <div className='grid gap-2 py-2'>
            <Label htmlFor='newSource' className=''>
              {t("contact.new_source")}<span className='text-red-500'>*</span>
            </Label>
            <Input
              id='newSource'
              placeholder={t("contact.placeholder_source")}
              value={newSource}
              onChange={(e) => {
                setNewSource(e.target.value)
                setError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddSource()
                }
              }}
              className={`${error
                ? 'border-red-500 focus-visible:ring-red-500'
                : 'focus-within:ring-2 focus-within:ring-ring/90'
                }`}
            />

            {error &&
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {error}
              </p>
            }
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant='outline'
                onClick={() => {
                  setNewSource('')
                  setError('')
                }}
              >
                {t("contact.cancel")}
              </Button>
            </DialogClose>
            <Button
              onClick={handleAddSource}
              className='bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]'
              disabled={loading}
            >
              {loading ? t("contact.details.task_tab.adding") : t("contact.add_tag")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}