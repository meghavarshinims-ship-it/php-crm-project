import React, { useEffect, useState } from 'react';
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
import { ChevronDown } from 'lucide-react';
import PhoneInput from "react-phone-input-2";
import 'react-phone-input-2/lib/style.css';
import { DatePickerInputProps, FormInputProps, FormMultiSelectProps, FormSelectProps, FormTextareaProps, PhoneInputProps } from '../types/ContactFormTypes';
import { getUserLocation } from '@/api/Employee';

export const FormInput: React.FC<FormInputProps> = ({
    control,
    name,
    label,
    placeholder,
    type = "text",
    rules = {},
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
                    ["first_name", "last_name"].includes(name)
                        ? t('form.validation.required', { field: label || t('form.validation.thisField') })
                        : false,
                pattern:
                    (name === "home_budget")
                        ? {
                            value: /^\d+(\.\d+)?$/,
                            message: t('form.validation.numbersOnly'),
                        }
                        : (name === "email" || name === "business_email")
                            ? {
                                value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                                message: t('form.validation.invalidEmail'),
                            }
                            : undefined,
                ...rules
            }}
            render={({ field, fieldState: { error } }) => (
                <FormItem className="space-y-1 mb-4">
                    {label && (
                        <FormLabel className="text-sm font-medium text-gray-700">
                            {label} {rules?.required && <span className="text-red-500">*</span>}
                        </FormLabel>
                    )}
                    <FormControl>
                        <Input
                            type={type}
                            placeholder={placeholder}
                            {...field}
                            maxLength={50}
                            value={typeof field.value === "string" ? field.value : ""}
                            className={`w-full ${error ? "border-destructive focus:border-destructive" : ""}`}
                            // onChange={(e) => {
                            //     field.onChange(e);
                            //     onChangeFn?.();
                            // }}
                            onChange={(e) => {
                                let value = e.target.value;

                                // ✅ Allow only numbers (and optional decimal) for home_budget
                                if (name === "home_budget") {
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
                        <div className="text-destructive text-xs">
                            {error?.message || externalError}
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
    rules = {},
    onCountryCodeChange,
}) => {
    const { t } = useTranslation();
    const [defaultCountry, setDefaultCountry] = useState<string>('in');

    // Detect user's country from IP first
    useEffect(() => {
        const detectUserCountry = async () => {
            try {
                const resp = await fetch('https://ipinfo.io/json?token=168765ae763d56');
                const data = await resp.json();
                if (data?.country) {
                    const detected = String(data.country).toLowerCase();
                    setDefaultCountry(detected || 'in');
                    if (data?.country_calling_code) {
                        const dial = String(data.country_calling_code).replace('+', '');
                        onCountryCodeChange?.(dial);
                    }
                }
            } catch {
                console.warn(t('form.console.ipDetectionFailed'));
            }
        };
        detectUserCountry();
    }, [onCountryCodeChange, t]);

    // Fallback: getUserLocation from backend if available
    useEffect(() => {
        getUserLocation().then((res) => {
            if (res?.country?.phone_code) {
                onCountryCodeChange?.(String(res.country.phone_code));
            }
            if (res?.country?.iso2) {
                setDefaultCountry(res.country.iso2.toLowerCase());
            }
        });
    }, [onCountryCodeChange]);

    return (
        <FormField
            control={control}
            name={name}
            rules={rules}
            render={({ field, fieldState: { error } }) => {
                const { value, onChange } = field;

                return (
                    <FormItem>
                        <FormLabel>
                            {label} {rules?.required && <span className="text-red-500">*</span>}
                        </FormLabel>
                        <FormControl>
                            <PhoneInput
                                country={defaultCountry}
                                enableSearch
                                inputProps={{
                                    name,
                                    required: false,
                                    placeholder,
                                    autoFocus: false,
                                }}
                                inputClass="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                                containerClass="w-full"
                                value={typeof value === "string" ? value : ""}
                                onChange={(value, data) => {
                                    onChange(value);
                                    if (onCountryCodeChange && data && typeof data === "object") {
                                        const dialCode = (data as any).dialCode || "";
                                        onCountryCodeChange(dialCode);
                                    }
                                }}
                            />
                        </FormControl>
                        {error && (
                            <div className="text-destructive text-xs">
                                {error.message}
                            </div>
                        )}
                    </FormItem>
                );
            }}
        />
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
                            <SelectTrigger className={`w-full`}>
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
                                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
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