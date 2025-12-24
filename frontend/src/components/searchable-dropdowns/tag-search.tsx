import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { Label } from '../ui/label'
import { SearchableSelect } from '../ui/searchable-dropdown'
import { SearchableMultiSelect } from '@/components/ui/searchable-dropdown'
import { AlertCircle } from 'lucide-react'
import { getTagById, getTags } from '@/api/contact'
import { useTranslation } from 'react-i18next'

type Props = {
    value: any;
    onValueChange: (value: any) => void
    errorMessage?: string
    label?: string | React.ReactNode
    required?: boolean
    hideLabel?: boolean
    placeholder?: string
    className?: string
}

const useListTags = (params: any, lang: string) => {
    return useQuery({
        queryKey: ['tags', params, lang],
        queryFn: async () => getTags(params, lang),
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
}: Props) => {
    const [tagSearch, setTagSearch] = useState('')
    const [selectedTag, setSelectedTag] = useState<{
        label: string
        value: string
    } | null>(null)
    const {i18n} = useTranslation();

    const debouncedSearchValue = useDebounce(tagSearch, 500)

    const { data: tagsResponse, isLoading: tagLoading } =
        useListTags({
            page: 1,
            limit: 20,
            is_active: 1,
            q: debouncedSearchValue,
        }, i18n.language)

    useEffect(() => {
        if (!value) {
            setSelectedTag(null)
            return
        }

        const existsInList = tagsResponse?.data?.find(
            (el: any) => el.id?.toString() === value
        )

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
            tagsResponse?.data?.map((el: any) => ({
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
    placeholder = 'Select..',
    className,
}: Props) => {
    const [tagSearch, setTagSearch] = useState('')
    const [cachedTags, setCachedTags] = useState<
        Map<string, { label: string; value: string }>
    >(new Map())
    const fetchingRef = useRef<Set<string>>(new Set())
    const {i18n} = useTranslation();
    const debouncedSearchValue = useDebounce(tagSearch, 500)

    const { data: tagsResponse, isLoading: tagLoading } =
        useListTags({
            page: 1,
            limit: 20,
            q: debouncedSearchValue,
        }, i18n.language)

    const searchOptions = useMemo(
        () =>
            tagsResponse?.data?.map((el: any) => ({
                label: el.name ?? 'Unknown',
                value: el.id?.toString(),
            })) ?? [],
        [tagsResponse]
    )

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
                !searchOptions.some((opt: any) => opt.value === val) &&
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
                        label: response?.data?.name ?? 'Unknown',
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

    return (
        <div className="flex flex-col gap-2 text-sm font-semibold">
            {!hideLabel &&
                (label ? (
                    label
                ) : (
                    <Label>
                        Tags{' '}
                        {required && <span className="text-destructive">*</span>}
                    </Label>
                ))}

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
            />

            {errorMessage && (
                <p className="text-destructive mt-1 text-sm">{errorMessage}</p>
            )}
        </div>
    )
}