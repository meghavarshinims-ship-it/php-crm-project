import { useState } from "react"
import { useTranslation } from "react-i18next"
import { SearchableSelect } from "@/components/ui/searchable-dropdown"
import { FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form"
import type { UseFormReturn, FieldError, Path } from "react-hook-form"
import { CustomFormMessage } from "@/features/contacts/form/FormMessage"

interface Option {
    label: string
    value: string
}

interface Props {
    name: Path<any>
    label: string
    placeholder: any
    options: Option[]
    form: UseFormReturn<any>
    className?: string
    onValueChange?: (val: string) => void
    rules?: any
    loading?: boolean
}

export const SearchableSelectField = ({
    name,
    label,
    placeholder,
    options,
    form,
    rules,
    loading,
    onValueChange,
}: Props) => {
    const { t } = useTranslation()
    const [searchQuery, setSearchQuery] = useState('')

    // Filter options based on search query
    const filteredOptions = searchQuery
        ? options.filter(opt =>
            opt.label.toLowerCase().includes(searchQuery.toLowerCase())
        )
        : options

    return (
        <FormField
            control={form.control}
            name={name}
            rules={rules}
            render={({ field, fieldState: { error } }) => (
                <FormItem className="flex flex-col">
                    <FormLabel className="text-foreground font-semibold gap-0">
                        <span className="text-black">{label.replace("*", "")}</span>
                        {label.includes("*") && (
                            <span className="text-destructive">*</span>
                        )}
                    </FormLabel>
                    <FormControl>
                        <div className="relative">
                            <SearchableSelect
                                value={field.value || ''}
                                onValueChange={(val) => {
                                    field.onChange(val)
                                    onValueChange?.(val)
                                }}
                                placeholder={placeholder}
                                searchPlaceholder={t('common.search')}
                                emptyMessage={t('common.no_data_found')}
                                className={error ? ' border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30' : ''}
                                onSearch={async (searchValue) => {
                                    setSearchQuery(searchValue)
                                    // No need for async simulation since we're filtering client-side
                                    return filteredOptions
                                }}
                                searchResults={filteredOptions}
                                isLoading={loading}
                                debounceMs={300}
                            />
                            <CustomFormMessage error={error as FieldError} />
                        </div>
                    </FormControl>
                </FormItem>
            )}
        />
    )
}