import React, { useRef, useState, useEffect } from 'react';
import { getCountryCallingCode } from 'libphonenumber-js';
import { useTranslation } from "react-i18next";
import { FormField, FormControl, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { AlertCircle, ChevronDown } from 'lucide-react';
import PhoneInput from "react-phone-input-2";
import 'react-phone-input-2/lib/style.css';
import { DatePickerInputProps, FormInputProps, FormMultiSelectProps, FormSelectProps, FormTextareaProps, PhoneInputProps } from '../types/ContactFormTypes';
import { Label } from '@radix-ui/react-label';
import { countryPhoneRules } from '@/features/employees/add/phoneRules';
import { useController } from 'react-hook-form';
import { usePhoneCountrySyncField } from '@/components/phone/PhoneCountrySync';

export const FormInput: React.FC<FormInputProps> = ({
    control,
    name,
    label,
    placeholder,
    type = "text",
    onChangeFn,
    externalError,
}) => {
    const { t } = useTranslation();

    return (
        <FormField
            control={control}
            name={name}
            rules={{
                required:
                    ["first_name", "phone_no", "email"].includes(name)
                        ? t('form.validation.required', { field: label || t('form.validation.thisField') })
                        : false,
                pattern:
                    (name === "custom_fields.home_budget")
                        ? {
                            value: /^\d+(\.\d+)?$/,
                            message: t('form.validation.numbersOnly'),
                        }
                        : (name === "custom_fields.email" || name === "custom_fields.business_email")
                            ? {
                                value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                                message: t('form.validation.invalidEmail'),
                            }
                            : undefined
            }}
            render={({ field, fieldState: { error } }) => (
                <FormItem className="relative">
                    <Label className="text-sm font-medium mb-1 block">
                        <span className="inline-flex items-center gap-[2px]">
                            {label}
                            {label === "First Name" && (
                                <span className="text-red-500">*</span>
                            )}
                        </span>
                    </Label>

                    <FormControl>
                        <Input
                            type={type}
                            placeholder={placeholder}
                            {...field}
                            // maxLength={50}
                            value={typeof field.value === "string" ? field.value : ""}
                            className={`w-full`}
                            // onChange={(e) => {
                            //     field.onChange(e);
                            //     onChangeFn?.();
                            // }}
                            onChange={(e) => {
                                let value = e.target.value;

                                // ✅ Allow only numbers (and optional decimal) for home_budget
                                if (name === "custom_fields.home_budget") {
                                    value = value.replace(/[^0-9.]/g, "");

                                    if ((value.match(/\./g) || []).length > 1) {
                                        return;
                                    }
                                }

                                field.onChange(value);
                                onChangeFn?.();
                            }}
                        />
                    </FormControl>
                    {(error || externalError) && (
                        <div className='flex items-center gap-1 text-destructive'>
                            <AlertCircle className='h-4 w-4' />
                            <p className='text-xs'>{error?.message || externalError}</p>
                        </div>
                    )}
                </FormItem>
            )}
        />
    );
};

export const PhoneInputField: React.FC<PhoneInputProps> = ({
    control,
    name,
    label,
    placeholder,
    onCountryCodeChange,
    onIsoChange,
    onChangeOverride,
    onBlurOverride,
    validatorError,
    lastCountry,
    validatorKey,
    setLastCountry,
    clearError,
    defaultCountry = 'in'
}) => {
    const localDialCodeRef = useRef<string>("");
    const localIsoRef = useRef<string>("");
    const containerRef = useRef<HTMLDivElement>(null);
    const [openUp, setOpenUp] = useState(false);

    const { field } = useController({ control, name });
    const value = typeof field.value === "string" ? field.value : "";

    // Sync state for pre-populated fields
    useEffect(() => {
        if (defaultCountry && !localDialCodeRef.current) {
            try {
                localDialCodeRef.current = String(getCountryCallingCode(defaultCountry.toUpperCase() as any)).replace(/\D/g, "");
                localIsoRef.current = defaultCountry.toLowerCase();
            } catch (e) {
                // Ignore invalid defaultCountry
            }
        }
    }, [defaultCountry]);

    const syncField = usePhoneCountrySyncField({
        value,
        getLocalDialCode: () => localDialCodeRef.current,
        getLocalIsoCode: () => localIsoRef.current,
        setLocalCountry: ({ dialCode, isoCode }) => {
            if (typeof dialCode === "string") localDialCodeRef.current = dialCode;
            if (typeof isoCode === "string") localIsoRef.current = isoCode;
            if (dialCode) onCountryCodeChange?.(dialCode);
            if (isoCode) onIsoChange?.(isoCode);
        },
        setValue: (nextValue) => field.onChange(nextValue),
        defaultCountry,
    });

    const handleDropdownToggle = () => {
        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            // Standard dropdown height is ~300px with search
            setOpenUp(spaceBelow < 300 && rect.top > 300);
        }
    };

    return (
        <FormItem>
            <FormLabel>{label}</FormLabel>
            <FormControl>
                <div className="flex flex-col gap-1 w-full relative" ref={containerRef} onClick={handleDropdownToggle}>
                    <PhoneInput
                        country={syncField.getSyncedCountryProp() ?? defaultCountry}
                        enableSearch
                        dropdownClass={cn(openUp && "open-up-dropdown")}
                        inputProps={{
                            name,
                            placeholder,
                            autoFocus: false,
                        }}
                        inputClass={`flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${validatorError ? 'ring-1 ring-destructive border-red-500 focus-visible:ring-red-500/30 focus-within:ring-4' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
                        containerClass={`w-full`}
                        value={value}
                        onChange={(phoneStr, data) => {
                            const dialCode = (data as any)?.dialCode ? String((data as any).dialCode) : "";
                            const isoCode = (data as any)?.countryCode ? String((data as any).countryCode).toLowerCase() : "";
                            if (dialCode) localDialCodeRef.current = dialCode;
                            if (isoCode) localIsoRef.current = isoCode;

                            if (lastCountry && lastCountry !== isoCode) {
                                if (clearError && validatorKey) {
                                    clearError(validatorKey);
                                }
                            }
                            if (setLastCountry) {
                                setLastCountry(isoCode);
                            }

                            let newPhone = phoneStr;
                            if (isoCode) {
                                const rules = countryPhoneRules[isoCode.toUpperCase()];
                                if (rules) {
                                    const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules;
                                    const maxLen = dialCode.length + maxDigits;
                                    if (phoneStr.length > maxLen) {
                                        newPhone = phoneStr.substring(0, maxLen);
                                    }
                                }
                            }

                            if (newPhone !== phoneStr) {
                                field.onChange(phoneStr);
                                setTimeout(() => field.onChange(newPhone), 0);
                            } else {
                                field.onChange(newPhone);
                            }

                            if (dialCode || isoCode) {
                                syncField.onCountryChange({ dialCode, isoCode });
                            }

                            if (onChangeOverride) {
                                if (newPhone !== phoneStr) {
                                    onChangeOverride(phoneStr);
                                    setTimeout(() => onChangeOverride && onChangeOverride(newPhone), 0);
                                } else {
                                    onChangeOverride(newPhone);
                                }
                            }

                            if (onCountryCodeChange) {
                                if (newPhone === "") onCountryCodeChange("");
                                else onCountryCodeChange(dialCode);
                            }
                            if (onIsoChange) {
                                if (newPhone === "") onIsoChange("");
                                else onIsoChange(isoCode);
                            }
                        }}
                        onBlur={() => {
                            field.onBlur();
                            if (onBlurOverride) {
                                onBlurOverride(value);
                            }
                        }}
                    />
                    {validatorError && (
                        <p className="text-destructive text-xs mt-1">
                            {validatorError}
                        </p>
                    )}
                </div>
            </FormControl>
        </FormItem>
    );
};

export const DatePickerInput: React.FC<DatePickerInputProps> = ({
    control,
    name,
    label,
    placeholder,
}) => {
    const { t } = useTranslation();
    const defaultPlaceholder = placeholder || t('form.datePicker.placeholder');

    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => {
                const dateValue: Date | undefined = field.value instanceof Date
                    ? field.value
                    : typeof field.value === 'string' && field.value !== ''
                        ? new Date(field.value)
                        : undefined;

                return (
                    <FormItem className="flex flex-col">
                        <FormLabel>{label}</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            'w-full pl-3 text-left font-normal bg-white',
                                            !dateValue && 'text-muted-foreground'
                                        )}
                                    >
                                        {dateValue ? format(dateValue, 'PPP') : <span>{defaultPlaceholder}</span>}
                                        <img
                                            src="/images/clientdetail/calenderIcon.svg"
                                            alt={t('form.datePicker.iconAlt')}
                                            className="ml-auto h-4 w-4 opacity-50"
                                        />
                                    </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={dateValue}
                                    onSelect={field.onChange}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                );
            }}
        />
    );
};

export const FormSelect: React.FC<FormSelectProps> = ({
    control,
    name,
    label,
    placeholder,
    options
}) => {
    const { t } = useTranslation();

    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <Select onValueChange={field.onChange} value={typeof field.value === "string" ? field.value : ""}>
                        <FormControl>
                            <SelectTrigger className={`w-full [&>svg]:!text-black [&>svg]:opacity-100`}>
                                <SelectValue placeholder={placeholder} />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            {options.length > 0 ? (
                                options.map(option => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))
                            ) : (
                                <p className="p-2 text-sm text-muted-foreground text-center w-full">
                                    {t('form.noDataFound')}
                                </p>
                            )}
                        </SelectContent>
                    </Select>
                </FormItem>
            )}
        />
    );
};

export const FormMultiSelect: React.FC<FormMultiSelectProps> = ({
    control,
    name,
    label,
    placeholder,
    options,
}) => {
    const { t } = useTranslation();
    const [open, setOpen] = useState(false);

    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => {
                const selectedValues: any[] = Array.isArray(field.value) ? field.value : [];

                const toggleValue = (val: string) => {
                    let newValues;
                    if (selectedValues.includes(val)) {
                        newValues = selectedValues.filter((v) => v !== val);
                    } else {
                        newValues = [...selectedValues, val];
                    }
                    field.onChange(newValues);
                };

                const getDisplayText = () => {
                    if (selectedValues.length === 0) return placeholder;
                    if (selectedValues.length === 1)
                        return options.find((opt) => opt.value === selectedValues[0])?.label || "";
                    return t('form.multiSelect.selected', { count: selectedValues.length });
                };

                return (
                    <FormItem>
                        <FormLabel>{label}</FormLabel>
                        <FormControl>
                            <Popover open={open} onOpenChange={setOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        role="combobox"
                                        className="w-full justify-between bg-white"
                                    >
                                        {getDisplayText()}
                                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-100" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    style={{ width: 'var(--radix-popover-trigger-width)' }}
                                    className="p-2 max-h-[200px] overflow-y-auto z-0"
                                >
                                    <div className="flex flex-col gap-2">
                                        {options.length > 0 ? (
                                            options.map((option) => (
                                                <label
                                                    key={option.value}
                                                    className="flex items-center space-x-2 cursor-pointer"
                                                >
                                                    <Checkbox
                                                        checked={selectedValues.includes(option.value)}
                                                        onCheckedChange={() => toggleValue(option.value)}
                                                        className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                                                    />
                                                    <span>{option.label}</span>
                                                </label>
                                            ))
                                        ) : (
                                            <p className="p-2 text-sm text-muted-foreground text-center w-full">
                                                {t('form.noDataFound')}
                                            </p>
                                        )}
                                    </div>
                                </PopoverContent>
                            </Popover>
                        </FormControl>
                    </FormItem>
                );
            }}
        />
    );
};

export const FormTextarea: React.FC<FormTextareaProps> = ({
    control,
    name,
    label,
    placeholder
}) => (
    <FormField
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                    <Textarea
                        placeholder={placeholder}
                        {...field}
                        maxLength={300}
                        className={`resize-none h-10 w-full px-3 py-2 text-sm leading-tight`}
                        value={typeof field.value === 'string' ? field.value : ''}
                    />
                </FormControl>
            </FormItem>
        )}
    />
);