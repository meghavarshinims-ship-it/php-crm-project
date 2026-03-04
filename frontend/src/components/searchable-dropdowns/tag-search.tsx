import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'
import { SearchableMultiSelect } from '@/components/ui/searchable-dropdown'
import { AlertCircle, Loader2, PlusCircle } from 'lucide-react'
import { createTag, getTagById, getTags } from '@/api/contact'
import { useTranslation } from 'react-i18next'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from '../ui/button'
import { toast } from 'sonner'
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"

type Props = {
    value: any;
    onValueChange: (value: any) => void
    errorMessage?: string
    label?: string | React.ReactNode
    required?: boolean
    hideLabel?: boolean
    placeholder?: string
    className?: string
    open?: boolean
}

const useListTags = (params: any, lang: string, options?: any) => {
    return useQuery({
        queryKey: ['tags', params, lang],
        queryFn: async () => getTags(params, lang, "asc"),
        ...options
    })
}

export const TagSearch = ({
    value,
    onValueChange,
    errorMessage,
    label,
    required,
    hideLabel = false,
    placeholder = 'Select..',
    open: controlledOpen,
}: Props) => {
    const [tagSearch, setTagSearch] = useState('')
    const [selectedTag, setSelectedTag] = useState<{
        label: string
        value: string
    } | null>(null)
    const { i18n } = useTranslation();
    const [dropdownOpen, setDropdownOpen] = useState(false)
    const isDropdownOpen = controlledOpen !== undefined ? controlledOpen : dropdownOpen

    const debouncedSearchValue = useDebounce(tagSearch, 500)

    const { data: tagsResponse, isLoading: tagLoading } =
        useListTags({
            page: 1,
            limit: 20,
            is_active: 1,
            q: debouncedSearchValue,
        }, i18n.language, {
            enabled: isDropdownOpen || debouncedSearchValue.length > 0
        })

    useEffect(() => {
        if (!value) {
            setSelectedTag(null)
            return
        }

        const list = (tagsResponse as any)?.data || (tagsResponse as any)
        const existsInList = Array.isArray(list) ? list.find(
            (el: any) => el.id?.toString() === value
        ) : undefined

        if (existsInList) {
            setSelectedTag({
                label: existsInList.name ?? 'Unknown',
                value: existsInList.id?.toString(),
            })
            return
        }

        if (!selectedTag || selectedTag.value !== value) {
            getTagById((value as any).toString())
                .then((response) => {
                    setSelectedTag({
                        label: response?.data?.name ?? 'Unknown',
                        value: value as any,
                    })
                })
                .catch((error) => {
                    console.error('Failed to fetch tag:', error)
                })
        }
    }, [value, tagsResponse])

    const mergedOptions = () => {
        const searchOptions =
            ((tagsResponse as any)?.data || (tagsResponse as any))?.map((el: any) => ({
                label: el.name ?? 'Unknown',
                value: el.id?.toString(),
            })) ?? []

        if (
            selectedTag &&
            !searchOptions.some((opt: any) => opt.value === selectedTag.value)
        ) {
            return [selectedTag, ...searchOptions]
        }

        return searchOptions
    }

    return (
        <>
            {!hideLabel && (
                label ? (
                    label
                ) : (
                    <Label className='mb-1'>
                        Tag {required && <span className='text-destructive'>*</span>}
                    </Label>
                )
            )}

            <SearchableSelect
                value={value}
                onValueChange={onValueChange}
                placeholder={placeholder}
                searchPlaceholder={`Search...`}
                emptyMessage='No tag found.'
                className={cn('w-full', errorMessage && 'border-destructive')}
                onSearch={async (searchValue) => {
                    setTagSearch(searchValue)
                    return []
                }}
                searchResults={mergedOptions()}
                isLoading={tagLoading}
                debounceMs={300}
                open={isDropdownOpen}
                onOpenChange={setDropdownOpen}
            />

            {errorMessage && (
                <div className='flex items-center gap-1 text-destructive mt-1'>
                    <AlertCircle className='h-4 w-4' />
                    <p className='text-xs'>{errorMessage}</p>
                </div>
            )}
        </>
    )
}

export const TagMultiSelect = ({
    value = [],
    onValueChange,
    errorMessage,
    label,
    required,
    hideLabel = false,
    placeholder = 'Select ',
    className,
    open: controlledOpen,
}: Props) => {
    const [tagSearch, setTagSearch] = useState('')
    const [cachedTags, setCachedTags] = useState<
        Map<string, { label: string; value: string }>
    >(new Map())
    const [open, setOpen] = useState(false) // Dialog open
    const [newTag, setNewTag] = useState("")
    const [error, setError] = useState("")
    const [localTags, setLocalTags] = useState([])
    const [loading, setLoading] = useState(false)
    const { t } = useTranslation();
    const fetchingRef = useRef<Set<string>>(new Set())
    const { i18n } = useTranslation();
    const debouncedSearchValue = useDebounce(tagSearch, 500)
    const queryClient = useQueryClient();

    // Dropdown open state
    const [dropdownOpen, setDropdownOpen] = useState(false)
    const isDropdownOpen = controlledOpen !== undefined ? controlledOpen : dropdownOpen

    const { data: tagsResponse, isLoading: tagLoading } =
        useListTags({
            page: 1,
            limit: 20,
            q: debouncedSearchValue,
        }, i18n.language, {
            enabled: isDropdownOpen || debouncedSearchValue.length > 0
        })

    const searchOptions = useMemo(
        () =>
            ((tagsResponse as any)?.data || (tagsResponse as any))?.map((el: any) => ({
                label: el.name ?? 'Unknown',
                value: el.id?.toString(),
            })) ?? [],
        [tagsResponse]
    )

    const handleAddTag = async () => {
        const trimmedTag = newTag.trim()
        if (!newTag.trim()) {
            setError(t("contact.tags_required"))
            return
        }

        if (trimmedTag.length > 25) {
            setError(t("contact.tags_max_length"))
            return
        }

        setLoading(true)

        try {
            setError("")
            const response = await createTag(newTag)
            const updated = [...localTags, { value: response.id, label: response.name }]
            setLocalTags(updated as any)
            toast.success("Tag created successfully!", { duration: 3000 })
            queryClient.invalidateQueries({ queryKey: ['tags'] })
            resetDialog()
            setOpen(false)
            setNewTag("")
        } catch (error) {
            console.error(error)
            toast.error("Failed to create tag", { duration: 3000 })
        } finally {
            setLoading(false)
        }
    }

    // Fetch missing tags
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
                !searchOptions.some((opt: any) => opt.name === val) &&
                !cachedTags.has(val) &&
                !fetchingRef.current.has(val)
        )

        if (missingValues.length === 0) {
            return
        }

        // Mark as fetching
        missingValues.forEach((val) => fetchingRef.current.add(val))

        // Fetch missing tags
        Promise.all(
            missingValues.map((val: any) =>
                getTagById(val)
                    .then((response) => ({
                        label: response?.name ?? 'Unknown',
                        value: val,
                    }))
                    .catch((error) => {
                        console.error('Failed to fetch tag:', error)
                        return null
                    })
            )
        ).then((fetchedTags) => {
            setCachedTags((prev) => {
                const newCache = new Map(prev)
                fetchedTags.forEach((tag) => {
                    if (tag) {
                        newCache.set(tag.value, tag)
                    }
                })
                return newCache
            })

            // Remove from fetching set
            missingValues.forEach((val) => fetchingRef.current.delete(val))
        })
    }, [value, searchOptions, cachedTags])

    const mergedOptions = useMemo(() => {
        // Ensure value is an array
        const valueArray = Array.isArray(value) ? value : []
        const stringValues = valueArray.map(v => String(v))

        // Get cached tags that are currently selected but not in search results
        const missingSelected: { label: string; value: string }[] = []

        stringValues.forEach((val) => {
            if (!searchOptions.some((opt: any) => opt.value === val)) {
                const cached = cachedTags.get(val)
                if (cached) {
                    missingSelected.push(cached)
                }
            }
        })

        return [...missingSelected, ...searchOptions]
    }, [value, cachedTags, searchOptions])

    // Normalize the value before passing to SearchableMultiSelect
    const normalizedValue = useMemo(() => {
        const valueArray = Array.isArray(value) ? value : []
        return valueArray.map(v => String(v))
    }, [value])

    const resetDialog = () => {
        setNewTag("")
        setError("")
        setLoading(false)
    }

    return (
        <div>
            <div className='flex items-center justify-between w-full mb-1'>
                {!hideLabel &&
                    (label ? (
                        label
                    ) : (
                        <Label>
                            {t("contact.tags")}
                            {required && <span className="text-destructive">*</span>}
                        </Label>
                    ))}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <PlusCircle
                            className='text-[var(--crm-btn-color)] h-5 w-5 cursor-pointer hover:text-[var(--crm-btnHover-color)]'
                            onClick={() => setOpen(true)}
                        />
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>{t("contact.add_tags")}</p>
                    </TooltipContent>
                </Tooltip>
            </div>

            <SearchableMultiSelect
                value={normalizedValue}
                onValueChange={onValueChange}
                placeholder={placeholder}
                searchPlaceholder="Search..."
                emptyMessage="No tags found."
                className={cn('w-full', errorMessage && 'border-destructive', className)}
                onSearch={async (searchValue) => {
                    setTagSearch(searchValue)
                    return []
                }}
                searchResults={mergedOptions}
                isLoading={tagLoading}
                debounceMs={300}
                open={isDropdownOpen}
                onOpenChange={setDropdownOpen}
            />

            {errorMessage && (
                <p className="text-destructive mt-1 text-xs">{errorMessage}</p>
            )}
            <Dialog
                open={open}
                onOpenChange={(isOpen) => {
                    setOpen(isOpen)
                    if (!isOpen) {
                        resetDialog()
                    }
                }}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{t("contact.add_new_tag")}</DialogTitle>
                        <DialogDescription>{t("contact.create_and_save")}</DialogDescription>
                    </DialogHeader>

                    <div className="grid gap-2 py-2">
                        <Label htmlFor="newTag" className="">{t("contact.tag_name")}<span className='text-red-500'>*</span></Label>
                        <Input
                            id="newTag"
                            placeholder={t("contact.enter_tag_name")}
                            value={newTag}
                            onChange={(e) => {
                                setNewTag(e.target.value)
                                setError("")
                            }}
                            className={
                                error
                                    ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30"
                                    : "focus-within:ring-2 focus-within:ring-ring/90"
                            }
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
                            <Button variant="outline">{t("contact.cancel")} </Button>
                        </DialogClose>
                        <Button
                            onClick={handleAddTag}
                            disabled={loading}
                            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                        >
                            {loading ? (
                                <>
                                    {t("common.loading")}
                                    <Loader2 className="ml-2 h-4 w-4 animate-spin" />
                                </>
                            ) : (
                                t("contact.add_tag")
                            )}

                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}