import { getAllLanguages, getAllTime, getLoginEmployee, updateProfile, deleteProfilePictureApi } from '@/api/profile';
import { useProfilePhoneValidator } from './validators';
import { countryPhoneRules } from '@/features/employees/add/phoneRules';
import { TextEditorToolbar } from '@/components/commonTextEditorToolbar/RichTextEditor';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from '@/context/AuthContext';
import { calender, language } from "@/types/profile";
import { Separator } from "@radix-ui/react-separator";
import { AlertCircle, ChevronDown, Eye, EyeOff, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from 'sonner';
import { Upload, Trash2 } from "lucide-react"
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css';
import { parsePhoneNumber, getCountries as getLibCountries, getCountryCallingCode } from 'libphonenumber-js'
import fallbackLogo from '@/assets/user.png'
import {
    AlertDialog, AlertDialogTrigger, AlertDialogContent,
    AlertDialogHeader, AlertDialogTitle, AlertDialogDescription,
    AlertDialogFooter, AlertDialogCancel, AlertDialogAction
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { useNavigate, useParams } from '@tanstack/react-router';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { getAllCalendarsList } from '@/features/calendar-event-v2/api/get-calendar';
import { useDebounce } from '@/features/media-storage/hooks/useDebounce';
import { useTranslation } from "react-i18next"
import { Label } from "@/components/ui/label";
import { PhoneCountrySyncProvider, usePhoneCountrySyncField } from '@/components/phone/PhoneCountrySync'

// ✅ Defined OUTSIDE MyProfile so React never remounts them on re-render,
//    which caused focus loss after a single keystroke.

function MyProfileSkeleton() {
    return (
        <div className="p-4 sm:p-5">
            <Card className="w-full rounded-xl bg-white shadow-sm">
                <CardContent className="grid grid-cols-12 gap-6 p-6">
                    {[...Array(12)].map((_, i) => (
                        <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
                            <div className="h-5 w-24 bg-gray-300 rounded animate-pulse"></div>
                            <div className="h-10 w-full bg-gray-200 rounded-md animate-pulse"></div>
                        </div>
                    ))}
                    <div className="col-span-12 mt-6 flex justify-end gap-4">
                        <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
                        <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

interface MobilePhoneInputProps {
    phone: string
    setPhone: (v: string) => void
    phoneIsoMobile: string
    setPhoneIsoMobile: (v: string) => void
    phoneCountryCodeMobile: string
    setPhoneCountryCodeMobile: (v: string) => void
    defaultMobileCountry: string
    lastCountryMobile: React.MutableRefObject<string | null>
    phoneError: boolean
    setPhoneError: (v: boolean) => void
    validatorError: string | undefined
    clearError: (field: string) => void
    handleChange: (field: string, value: any, label?: string) => void
    placeholder: string
    setFormDataVal: React.Dispatch<React.SetStateAction<any>>
}

function MobilePhoneInput({
    phone,
    setPhone,
    phoneIsoMobile,
    setPhoneIsoMobile,
    phoneCountryCodeMobile,
    setPhoneCountryCodeMobile,
    defaultMobileCountry,
    lastCountryMobile,
    phoneError,
    setPhoneError,
    validatorError,
    clearError,
    handleChange,
    placeholder,
    setFormDataVal,
}: MobilePhoneInputProps) {
    const mobilePhoneSync = usePhoneCountrySyncField({
        value: phone,
        getLocalDialCode: () => phoneCountryCodeMobile,
        getLocalIsoCode: () => phoneIsoMobile,
        setLocalCountry: ({ dialCode, isoCode }) => {
            if (dialCode) setPhoneCountryCodeMobile(dialCode)
            if (isoCode) setPhoneIsoMobile(isoCode)
        },
        setValue: (nextValue) => setPhone(nextValue),
        defaultCountry: phoneIsoMobile || defaultMobileCountry,
    })

    return (
        <PhoneInput
            country={mobilePhoneSync.getSyncedCountryProp() ?? (phoneIsoMobile || defaultMobileCountry)}
            value={phone}
            onChange={(phoneVal, data: any) => {
                const isoCode = data?.countryCode || ""
                const dialCode = data?.dialCode || ""
                if (lastCountryMobile.current && lastCountryMobile.current !== isoCode) {
                    clearError('mobile_no')
                }
                lastCountryMobile.current = isoCode

                let newPhone = phoneVal
                if (isoCode) {
                    const rules = countryPhoneRules[isoCode.toUpperCase()]
                    if (rules) {
                        const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules
                        const dialCodeLen = dialCode ? dialCode.length : 0
                        const cleanVal = phoneVal.replace(/\D/g, "");
                        if (cleanVal.length > dialCodeLen + maxDigits) {
                            newPhone = cleanVal.substring(0, dialCodeLen + maxDigits);
                        }
                    }
                }

                if (newPhone !== phoneVal) {
                    setPhone(phoneVal)
                    setTimeout(() => {
                        setPhone(newPhone)
                        setFormDataVal((prev: any) => ({ ...prev, mobile_no: newPhone }))
                    }, 0)
                } else {
                    setPhone(newPhone)
                    setFormDataVal((prev: any) => ({ ...prev, mobile_no: newPhone }))
                }
                setPhoneError(false)
                setPhoneIsoMobile(isoCode)
                setPhoneCountryCodeMobile(dialCode)
                mobilePhoneSync.onCountryChange({ isoCode, dialCode })
            }}
            onBlur={() => {
                handleChange('mobile_no', phone)
            }}
            inputClass={`flex items-center border-2 border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${phoneError || validatorError ? 'ring-1 ring-destructive border-red-500 focus-within:ring-4 focus-visible:ring-red-500/30' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
            buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
            dropdownClass='overflow-auto top-8'
            inputStyle={{ width: '100% !important' }}
            containerClass='w-full'
            containerStyle={{ width: '100%' }}
            inputProps={{
                name: 'mobile_phone',
                placeholder,
                autoFocus: false,
            }}
            enableSearch
        />
    )
}

interface WorkPhoneInputProps {
    telephone: string
    settelePhone: (v: string) => void
    phoneIsoWork: string
    setPhoneIsoWork: (v: string) => void
    phoneCountryCodeWork: string
    setPhoneCountryCodeWork: (v: string) => void
    defaultTelephoneCountry: string
    lastCountryWork: React.MutableRefObject<string | null>
    validatorError: string | undefined
    clearError: (field: string) => void
    handleChange: (field: string, value: any, label?: string) => void
    placeholder: string
    setFormDataVal: React.Dispatch<React.SetStateAction<any>>
}

function WorkPhoneInput({
    telephone,
    settelePhone,
    phoneIsoWork,
    setPhoneIsoWork,
    phoneCountryCodeWork,
    setPhoneCountryCodeWork,
    defaultTelephoneCountry,
    lastCountryWork,
    validatorError,
    clearError,
    handleChange,
    placeholder,
    setFormDataVal,
}: WorkPhoneInputProps) {
    const workPhoneSync = usePhoneCountrySyncField({
        value: telephone,
        getLocalDialCode: () => phoneCountryCodeWork,
        getLocalIsoCode: () => phoneIsoWork,
        setLocalCountry: ({ dialCode, isoCode }) => {
            if (dialCode) setPhoneCountryCodeWork(dialCode)
            if (isoCode) setPhoneIsoWork(isoCode)
        },
        setValue: (nextValue) => settelePhone(nextValue),
        defaultCountry: phoneIsoWork || defaultTelephoneCountry,
    })

    return (
        <PhoneInput
            country={workPhoneSync.getSyncedCountryProp() ?? (phoneIsoWork || defaultTelephoneCountry)}
            value={telephone}
            onChange={(phoneVal, data: any) => {
                const isoCode = data?.countryCode || ""
                const dialCode = data?.dialCode || ""
                if (lastCountryWork.current && lastCountryWork.current !== isoCode) {
                    clearError('work_phone_no')
                }
                lastCountryWork.current = isoCode

                let newPhone = phoneVal
                if (isoCode) {
                    const rules = countryPhoneRules[isoCode.toUpperCase()]
                    if (rules) {
                        const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules
                        const dialCodeLen = dialCode ? dialCode.length : 0
                        const cleanVal = phoneVal.replace(/\D/g, "");
                        if (cleanVal.length > dialCodeLen + maxDigits) {
                            newPhone = cleanVal.substring(0, dialCodeLen + maxDigits);
                        }
                    }
                }

                if (newPhone !== phoneVal) {
                    settelePhone(phoneVal)
                    setTimeout(() => {
                        settelePhone(newPhone)
                        setFormDataVal((prev: any) => ({ ...prev, work_phone_no: newPhone }))
                    }, 0)
                } else {
                    settelePhone(newPhone)
                    setFormDataVal((prev: any) => ({ ...prev, work_phone_no: newPhone }))
                }
                setPhoneIsoWork(isoCode)
                setPhoneCountryCodeWork(dialCode)
                workPhoneSync.onCountryChange({ isoCode, dialCode })
            }}
            onBlur={() => {
                handleChange('work_phone_no', telephone)
            }}
            inputClass={`flex items-center border-2 border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${validatorError ? 'ring-1 ring-destructive border-red-500 focus-within:ring-4 focus-visible:ring-red-500/30' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
            buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
            dropdownClass='overflow-auto top-8'
            inputStyle={{ width: '100% !important' }}
            containerClass='w-full'
            containerStyle={{ width: '100%' }}
            inputProps={{
                name: 'work_phone',
                placeholder,
                autoFocus: false,
            }}
            enableSearch
        />
    )
}

const MyProfile = () => {
    const textRef = useRef<HTMLDivElement | null>(null)
    const [selectedImage, setSelectedImage] = useState<{ file: File | null; preview: string | null } | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [loadingStatic, setLoadingStatic] = useState(true);
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState("");
    const [phoneError, setPhoneError] = useState(false);
    const [toggleSignatureEnabled, setToggleSignatureEnabled] = useState<boolean>(false);
    const [toggleIncludeSignatureEnabled, setToggleIncludeSignatureEnabled] = useState<boolean>(false);
    const [languages, setLanguages] = useState<language[]>([]);
    const [selectedLanguage, setSelectedLanguage] = useState<language | null>(null);
    const [calendars, setCalendars] = useState<calender[]>([]);
    const [selectedCalendar, setSelectedCalendar] = useState<calender | null>(null);
    const [profileData, setProfileData] = useState<any | null>(null);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [signature, setSignature] = useState("");
    //const [attachements, setAttachements] = useState<{ file: File | null; preview: string | null } | null>(null);
    const [attachements, setAttachements] = useState<string | null>(null);
    console.log(attachements);
    const [errors, setErrors] = useState<{ firstName?: string; lastName?: string; email?: string; currentPassword?: string; newPassword?: string }>({});
    const { user, updateUser } = useAuth()
    const [loading, setLoading] = useState(false)
    const [timeZones, setTimeZones] = useState<any[]>([]);
    const [time] = useState(localStorage.getItem('current_time_zone_name') || '');
    const [selectedTimeZone, setSelectedTimeZone] = useState<string>("");
    const [passwordError, setPasswordError] = useState('')
    const [confirmPasswordError, setConfirmPasswordError] = useState('')
    const [showFallback, setShowFallback] = useState(true);
    const [selectedTimeZoneName, setSelectedTimeZoneName] = useState('');
    const [isTimezoneDropdownOpen, setIsTimezoneDropdownOpen] = useState(false);
    const [selectedLanguageName, setSelectedLanguageName] = useState('');
    const [isLanguageDropdownOpen, setIsLanguageDropdownOpen] = useState(false);
    const [, setFilteredLanguages] = useState(languages);
    const languageDropdownRef = useRef<HTMLDivElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const [selectedCalendarName, setSelectedCalendarName] = useState('');
    const [isCalendarDropdownOpen, setIsCalendarDropdownOpen] = useState(false);
    const [, setFilteredCalendars] = useState(calendars);
    const calendarDropdownRef = useRef<HTMLDivElement>(null);

    // Validator hook for phone numbers
    const [formDataVal, setFormDataVal] = useState<any>({
        mobile_no: '',
        work_phone_no: '',
    })
    // const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91')
    // const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91')
    // const [phoneIsoMobile, setPhoneIsoMobile] = useState("in")
    // const [phoneIsoWork, setPhoneIsoWork] = useState("in")
    const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>(localStorage.getItem('country_dial_code') || '91')
    const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>(localStorage.getItem('country_dial_code') || '91')
    const [phoneIsoMobile, setPhoneIsoMobile] = useState(localStorage.getItem('country_code')?.toLowerCase() || "in")
    const [phoneIsoWork, setPhoneIsoWork] = useState(localStorage.getItem('country_code')?.toLowerCase() || "in")
    const lastCountryMobile = useRef<string | null>(null)
    const lastCountryWork = useRef<string | null>(null)

    const { errors: validatorErrors, handleChange, clearError, validateAll: validatePhoneForm } = useProfilePhoneValidator(
        formDataVal, setFormDataVal, phoneCountryCodeMobile, phoneCountryCodeWork, phoneIsoMobile, phoneIsoWork
    )

    const [phone, setPhone] = useState<string>('')
    const [telephone, settelePhone] = useState<string>("");
    const [attachedFileData, setAttachedFileData] = useState<any[]>([])
    const [confirmDialog, setConfirmDialog] = useState(false);
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });
    const [defaultMobileCountry] = useState<string>(localStorage.getItem('country_code')?.toLowerCase() || 'in')
    const [defaultTelephoneCountry] = useState<string>(localStorage.getItem('country_code')?.toLowerCase() || 'in')



    const [calendarSelectOpen, setCalendarSelectOpen] = useState(false);
    const [calendarSearchTerm, setCalendarSearchTerm] = useState('');
    const calendarSearchRef = useRef<HTMLInputElement>(null);

    const [calendarPage, setCalendarPage] = useState(1);
    const [hasMoreCalendars, setHasMoreCalendars] = useState(true);
    const [isFetchingMoreCalendars, setIsFetchingMoreCalendars] = useState(false);
    const [isLoadingCalendars, setIsLoadingCalendars] = useState(false);
    const debouncedCalendarSearch = useDebounce(calendarSearchTerm, 500);

    const observer = useRef<IntersectionObserver | null>(null)

    async function fetchCalendars(page = 1) {
        try {
            if (page > 1) setIsFetchingMoreCalendars(true);
            else setIsLoadingCalendars(true);

            const items: any = await getAllCalendarsList(i18n.language, "asc", page, 10, debouncedCalendarSearch);

            let newCalendars: any[] = [];
            let meta: any = null;

            if (Array.isArray(items)) {
                newCalendars = items;
            } else if (items.data) {
                newCalendars = items.data;
                meta = items.meta;
            }

            setCalendars(prev => {
                if (page === 1) {
                    // Preserve selected item if not in new list
                    if (selectedCalendar?.id) {
                        const selectedId = selectedCalendar.id.toString();
                        const selectedInNew = newCalendars.some(c => c.id?.toString() === selectedId);
                        if (!selectedInNew) {
                            return [selectedCalendar, ...newCalendars];
                        }
                    }
                    return newCalendars;
                }
                const newIds = new Set(newCalendars.map(c => c.id));
                const filteredPrev = prev.filter(c => !newIds.has(c.id));
                return [...filteredPrev, ...newCalendars];
            });
            setCalendarPage(page);

            if (meta) {
                setHasMoreCalendars(meta.current_page < meta.last_page);
            } else {
                setHasMoreCalendars(false);
            }

        } catch (error) {
            console.error('fetchCalendars error:', error)
            if (page === 1) setCalendars([]);
        } finally {
            setIsFetchingMoreCalendars(false);
            setIsLoadingCalendars(false);
        }
    }

    const lastCalendarElementRef = useCallback((node: HTMLDivElement) => {
        if (isFetchingMoreCalendars) return
        if (observer.current) observer.current.disconnect()

        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMoreCalendars) {
                fetchCalendars(calendarPage + 1)
            }
        })

        if (node) observer.current.observe(node)
    }, [isFetchingMoreCalendars, hasMoreCalendars, calendarPage, debouncedCalendarSearch])

    useEffect(() => {
        if (calendarSelectOpen) {
            setCalendarPage(1);
            setHasMoreCalendars(true);
            fetchCalendars(1);
        }
    }, [debouncedCalendarSearch, calendarSelectOpen]);

    const [languageSelectOpen, setLanguageSelectOpen] = useState(false);
    const [languageSearchTerm, setLanguageSearchTerm] = useState('');
    const [isLoadingLanguages, setIsLoadingLanguages] = useState(false);
    const languageSearchRef = useRef<HTMLInputElement>(null);
    const filteredLanguages = languages.filter((l) =>
        l.name.toLowerCase().includes(languageSearchTerm.toLowerCase())
    );
    const [timezoneSelectOpen, setTimezoneSelectOpen] = useState(false);
    const [timezoneSearchTerm, setTimezoneSearchTerm] = useState('');
    const timezoneSearchRef = useRef<HTMLInputElement>(null);
    const filteredTimeZones = timeZones.filter((tz) =>
        tz.name.toLowerCase().includes(timezoneSearchTerm.toLowerCase())
    );

    const firstNameRef = useRef<HTMLInputElement>(null)
    const lastNameRef = useRef<HTMLInputElement>(null)
    const emailRef = useRef<HTMLInputElement>(null)
    const currentPasswordRef = useRef<HTMLInputElement>(null)
    const newPasswordRef = useRef<HTMLInputElement>(null)
    const confirmPasswordRef = useRef<HTMLInputElement>(null)

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;

            if (isTimezoneDropdownOpen &&
                dropdownRef.current &&
                !dropdownRef.current.contains(target)) {
                setIsTimezoneDropdownOpen(false);
            }

            if (isLanguageDropdownOpen &&
                languageDropdownRef.current &&
                !languageDropdownRef.current.contains(target)) {
                setIsLanguageDropdownOpen(false);
            }

            if (isCalendarDropdownOpen &&
                calendarDropdownRef.current &&
                !calendarDropdownRef.current.contains(target)) {
                setIsCalendarDropdownOpen(false)
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isTimezoneDropdownOpen, isLanguageDropdownOpen, isCalendarDropdownOpen]);

    // const handleTimezoneSearch = (value: any) => {
    //     setSelectedTimeZoneName(value);
    //     setFilteredTimeZones(
    //         timeZones.filter((tz) =>
    //             tz.name.toLowerCase().includes(value.toLowerCase())
    //         )
    //     );
    // };

    const handleSelectTimezone = (tz: any) => {
        setSelectedTimeZone(String(tz.id));
        setSelectedTimeZoneName(tz.name);
        setIsTimezoneDropdownOpen(false);
    };

    // const toggleTimezoneDropdown = () => {
    //     setIsTimezoneDropdownOpen((prev) => !prev);
    // };

    // const handleTimezoneFocus = () => {
    //     // setIsFocusedTimezone(true);
    //     setIsTimezoneDropdownOpen(true);
    //     setFilteredTimeZones(timeZones);
    // };

    useEffect(() => {
        if (selectedTimeZone && timeZones.length > 0) {
            const tz = timeZones.find(t => t.id.toString() === selectedTimeZone);
            setSelectedTimeZoneName(tz?.name || '');
        }
    }, [selectedTimeZone, timeZones]);

    const handleLanguageSearch = (value: string) => {
        setSelectedLanguageName(value);
        setFilteredLanguages(
            languages.filter((l) =>
                l.name.toLowerCase().includes(value.toLowerCase())
            )
        );
    };

    const handleSelectLanguage = (lan: any) => {
        setSelectedLanguage(lan);
        setSelectedLanguageName(lan.name);
        setIsLanguageDropdownOpen(false);
    };

    const toggleLanguageDropdown = () => {
        setIsLanguageDropdownOpen((prev) => !prev);
    };

    const handleLanguageFocus = () => {
        // setIsFocusedLanguage(true);
        setIsLanguageDropdownOpen(true);
        setFilteredLanguages(languages);
    };

    const handleCalendarSearch = (value: string) => {
        setSelectedCalendarName(value);
        setFilteredCalendars(
            calendars.filter((c) =>
                c.name.toLowerCase().includes(value.toLowerCase())
            )
        );
    };

    const handleSelectCalendar = (cal: any) => {
        setSelectedCalendar(cal);
        setSelectedCalendarName(cal.name);
        setIsCalendarDropdownOpen(false);
    };

    const toggleCalendarDropdown = () => {
        setIsCalendarDropdownOpen((prev) => !prev);
    };

    const handleCalendarFocus = () => {
        // setIsFocusedCalendar(true);
        setIsCalendarDropdownOpen(true);
        setFilteredCalendars(calendars);
    };

    useEffect(() => {
        getLoginApi();
    }, []);

    const onUserDetails = (user_details: any) => {
        setProfileData(user_details);
        setFirstName(user_details.first_name || user_details.name || "");
        setLastName(user_details.last_name || "");
        setEmail(user_details.personal_email || user_details.work_email || "");
        let formattedPhone = (user_details?.mobile_no?.toString());
        setPhone(formattedPhone ? (formattedPhone.startsWith('+') ? formattedPhone : `+${formattedPhone}`) : "");
        let formattedTelephone = (user_details?.work_phone_no?.toString());
        settelePhone(formattedTelephone ? (formattedTelephone.startsWith('+') ? formattedTelephone : `+${formattedTelephone}`) : "");
        if (user_details?.profile_picture) {
            setSelectedImage({ file: null, preview: user_details.profile_picture });
        } else {
            setSelectedImage(null);
        }
        setSelectedTimeZone(user_details?.timezone?.id ? String(user_details.timezone.id) : "");
        setSelectedTimeZoneName(user_details?.timezone?.name ? String(user_details?.timezone?.name) : "");
        setSignature(user_details?.signature_description || "");
        setToggleSignatureEnabled(user_details?.is_signature_enabled || false);
        setAttachements(user_details?.signature || "")
        const selectedCal = {
            id: user_details?.calendar_id ? Number(user_details?.calendar_id) : 0,
            name: user_details?.calendar?.name || user_details?.preferred_calendar || "Default Calendar",
        };
        setSelectedCalendar(selectedCal);
        setSelectedCalendarName(selectedCal.name);
        setCalendars(prev => {
            const idToMatch = selectedCal.id;
            if (idToMatch && !prev.some(c => c.id === idToMatch)) {
                return [selectedCal, ...prev];
            }
            return prev;
        });

        const selectedLang = {
            id: user_details?.language_id ? Number(user_details?.language_id) : 0,
            name: user_details?.language?.name || user_details?.preferred_language || "",
        };
        setSelectedLanguage(selectedLang);
        setSelectedLanguageName(selectedLang.name);
        setLanguages(prev => {
            const idToMatch = selectedLang.id;
            if (idToMatch && idToMatch !== 0 && !prev.some(l => l.id === idToMatch)) {
                return [selectedLang, ...prev];
            }
            return prev;
        });

        setFormDataVal({
            mobile_no: user_details.mobile_no || "",
            work_phone_no: user_details.work_phone_no || "",
        });

        // Extract country and dial code from phone numbers for validation
        const handlePhonePrefill = (phoneNo: string, setIso: (v: string) => void, setCode: (v: string) => void) => {
            if (!phoneNo) return;
            try {
                const phoneWithPlus = phoneNo.startsWith('+') ? phoneNo : `+${phoneNo}`;
                const parsed = parsePhoneNumber(phoneWithPlus);
                if (parsed?.country) {
                    setIso(parsed.country.toLowerCase());
                    let code: string = parsed.countryCallingCode;
                    // If NANP (code 1) and not US/CA, use the area code as part of the dial code for consistency with react-phone-input-2
                    if (code === '1' && !['US', 'CA'].includes(parsed.country.toUpperCase()) && parsed.nationalNumber.length >= 3) {
                        code = '1' + parsed.nationalNumber.substring(0, 3);
                    }
                    setCode(code as any);
                    return;
                }
            } catch (e) {
                // fallback to manual check if just a dial code
                const countriesList = getLibCountries();
                const cleanVal = phoneNo.replace(/\D/g, "");
                for (const country of countriesList) {
                    const callingCode = getCountryCallingCode(country);
                    if (cleanVal === callingCode) {
                        setIso(country.toLowerCase());
                        setCode(callingCode);
                        return;
                    }
                }
            }
        };

        handlePhonePrefill(user_details.mobile_no, setPhoneIsoMobile, setPhoneCountryCodeMobile);
        handlePhonePrefill(user_details.work_phone_no, setPhoneIsoWork, setPhoneCountryCodeWork);

        // Detect location defaults if needed
        // const fetchLocationDefaults = async () => {
        //     try {
        //         const res = await getUserLocation()
        //         if (res?.timezone?.name) {
        //             setTime(res.timezone.name)
        //         }
        //         // Only set default country if no phone numbers exist
        //         const detectedCountry = res?.country?.iso_code ? String(res.country.iso_code).toLowerCase() : 'in'
        //         
        //         if (!formattedPhone) {
        //             setDefaultMobileCountry(detectedCountry)
        //         }
        //         if (!formattedTelephone) {
        //             setDefaultTelephoneCountry(detectedCountry)
        //         }
        //     } catch (error) {
        //         console.warn('Failed to detect user location', error)
        //     }
        // }
        // fetchLocationDefaults()
    }

    const getLoginApi = async () => {
        const user_role = user?.role;
        if (user_role) {
            getLoginEmployee().then((res) => {
                if (res && res.id) {
                    onUserDetails(res);

                    if (res.profile_picture) {
                        localStorage.setItem("profile_picture", res.profile_picture);

                        window.dispatchEvent(new Event("profile-updated"));
                    }
                    if (selectedImage?.preview) {
                        setShowFallback(false);
                    }
                }
            }).finally(() => {
                setLoadingStatic(false)
            });
        } else {
            setLoadingStatic(false)
        }
    }

    const getAllApis = async () => {
        fetchCalendars(1);
        setIsLoadingLanguages(true);
        getAllLanguages().then((langs) => {
            setLanguages(langs);
        }).finally(() => {
            setIsLoadingLanguages(false);
        });
        getAllTime().then(setTimeZones);
    }

    useEffect(() => {
        getAllApis();
    }, []);

    // Password validation function - returns only ONE error at a time
    const validatePassword = (password: string) => {
        if (password.length === 0) {
            return '' // No error when empty
        }
        if (password.length < 8) {
            return t('employee.validation.password_min')
        }
        if (password.length > 15) {
            return t('employee.validation.password_length')
        }
        if (!/(?=.*[A-Z])/.test(password)) {
            return t('employee.validation.password_upper')
        }
        if (!/(?=.*[a-z])/.test(password)) {
            return t('employee.validation.password_lower')
        }
        if (!/(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(password)) {
            return t('employee.validation.password_special')
        }
        return '' // No errors - all requirements met
    }

    // Handle password change
    const handlePasswordChange = (password: string) => {
        setNewPassword(password)
        const error = validatePassword(password)
        setPasswordError(error)
        setErrors((prev) => ({
            ...prev,
            newPassword: ''
        }));
        if (confirmPassword && password !== confirmPassword) {
            setConfirmPasswordError(t('employee.validation.password_match'))
        } else if (confirmPassword && (password.length < 8 || password.length > 15)) {
            setConfirmPasswordError(password.length < 8 ? t('employee.validation.password_min') : t('employee.validation.password_length'))
        } else {
            setConfirmPasswordError('')
        }
    }

    // Handle confirm password change
    const handleConfirmPasswordChange = (password: string) => {
        setConfirmPassword(password)
        if (newPassword !== password) {
            setConfirmPasswordError(t('employee.validation.password_match'))
        } else if (password.length > 0 && (password.length < 8 || password.length > 15)) {
            setConfirmPasswordError(password.length < 8 ? t('employee.validation.password_min') : t('employee.validation.password_length'))
        } else {
            setConfirmPasswordError('')
        }
    }

    const handleUpdateProfile = async () => {
        setLoading(true)
        if (!profileData) {
            setLoading(false)
            return;
        }

        if (!validateEmail(email)) {
            setEmailError(" is required");
            //toast.error("Email id is required", { duration: 3000 });

            setTimeout(() => {
                setLoading(false)
            }, 2000);
        } else {
            setEmailError("");
        }
        const isFirstNameValid = validateField("firstName", firstName);
        // const isLastNameValid = validateField("lastName", lastName);
        if (!isFirstNameValid) {
            // toast.error("First name and last name are required", { duration: 3000 });

            setTimeout(() => {
                setLoading(false)
            }, 2000);
            return;
        }



        const isPhoneValid = validatePhoneForm();
        if (!isPhoneValid) {
            setLoading(false);
            return;
        }

        const formData = new FormData();

        const cleanMobile = phone.replace(/\D/g, "");
        const cleanTelephone = telephone.replace(/\D/g, "");

        // If the cleaned phone matches exactly the country code or is empty, consider it empty
        const isMobileEffectivelyEmpty = cleanMobile === phoneCountryCodeMobile || cleanMobile === "";
        const isTelephoneEffectivelyEmpty = cleanTelephone === phoneCountryCodeWork || cleanTelephone === "";

        formData.append("id", String(profileData.id));
        formData.append("first_name", firstName.trim());
        formData.append("last_name", lastName.trim());
        formData.append("personal_email", email);
        formData.append("mobile_no", isMobileEffectivelyEmpty ? "" : phone);
        formData.append("work_phone_no", isTelephoneEffectivelyEmpty ? "" : telephone);

        if (selectedImage?.file) {
            formData.append("profile_picture", selectedImage.file);
            formData.append("remove_profile_picture", "0");
        } else if (!selectedImage) {
            formData.append("remove_profile_picture", "1");
        } else {
            formData.append("remove_profile_picture", "0");
        }

        if (selectedLanguage?.id) {
            formData.append(
                "language_id",
                selectedLanguage?.id ? String(selectedLanguage.id) : ""
            );
        }

        if (selectedTimeZone) {
            formData.append("timezone_id", selectedTimeZone ? String(selectedTimeZone) : "");
        }

        if (selectedCalendar?.id) {
            formData.append("calendar_id", selectedCalendar?.id ? String(selectedCalendar.id) : "");
        }

        if (currentPassword) formData.append("current_password", String(currentPassword));
        if (newPassword) {
            formData.append("password", String(newPassword));
            if (confirmPassword) formData.append("password_confirmation", String(confirmPassword));
        }

        // Always save description (whether toggle ON or OFF)
        formData.append("signature_description", signature ?? "");

        // Save toggle state
        formData.append("is_signature_enabled", toggleSignatureEnabled ? "1" : "0");

        // Attachment Handling
        if (attachedFileData.length > 0) {
            // New file uploaded
            if (attachedFileData.length > 1) {
                toast.error(t('user_profile.attachment_error'), { duration: 3000 })
                setLoading(false);
                return;
            }

            attachedFileData.forEach((file) => {
                formData.append("signature", file);
            });

            formData.append("remove_signature", "0");
        }
        else if (attachements === null) {
            // User explicitly removed the file
            formData.append("remove_signature", "1");
        }

        formData.append("include_signature_in_replies", toggleIncludeSignatureEnabled ? "1" : "0");
        formData.append("is_include_signature_enabled", toggleIncludeSignatureEnabled ? "1" : "0");
        formData.append("is_signature_quoted", toggleIncludeSignatureEnabled ? "1" : "0");

        try {
            const updated = await updateProfile(formData);
            setProfileData(updated);
            if (updated) {
                setProfileData((prev: any) => ({
                    ...prev,
                    ...updated,
                }));

                updateUser({
                    name: `${firstName} ${lastName}`,
                    email: email,
                    timezone: selectedTimeZoneName,
                });

                toast.success(t('user_profile.user_profile_updated'), { duration: 3000 })
                getLoginApi();
                setAttachedFileData([]);

                // Redirect to dashboard after successful update
                setTimeout(() => {
                    navigate({ to: `/${identifier}` });
                }, 1500); // 1.5s delay to allow user to see the success message
            }
        } catch (err: any) {
            const message = err?.response?.data?.message;
            toast.error(message, { duration: 3000 });
            if (message?.toLowerCase().includes("current password")) {
                // toast.error(message, { duration: 3000 });
                setErrors((prev) => ({ ...prev, currentPassword: message }));
            }
            if (message?.toLowerCase().includes("password")) {
                // toast.error(message, { duration: 3000 });
                setErrors((prev) => ({ ...prev, newPassword: message }));
            }
        }
        finally {
            setLoading(false)
        }
    };

    const handleButtonClick = () => {
        fileInputRef.current?.click();
    };

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        // ✅ Allowed file types
        const allowedTypes = ["image/jpeg", "image/png"];

        // ✅ Validate file type
        if (!allowedTypes.includes(file.type)) {
            toast.error(t('product_list.validation.image_type'), { duration: 3000 })
            event.target.value = ""; // reset the input
            return;
        }

        // ✅ Validate file size (<= 2MB)
        if (file.size > 2 * 1024 * 1024) {
            toast.error(t('product_list.validation.image_size'), { duration: 3000 })
            event.target.value = "";
            return;
        }

        // ✅ Set preview if valid
        setSelectedImage({
            file,
            preview: URL.createObjectURL(file),
        });
    };

    const validateEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setEmail(value);
        setEmailError(validateEmail(value) ? "" : t("user_profile.email_required"));
    };

    const validateField = (field: "firstName" | "lastName", value: string) => {
        if (!value.trim()) {
            setErrors((prev) => ({ ...prev, [field]: `${field === "firstName" ? "First" : "Last"} name is required` }));
            return false;
        } else {
            setErrors((prev) => ({ ...prev, [field]: "" }));
            return true;
        }
    };

    const [showPassword, setShowPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [currentPassword, setIsChangingPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const validateFieldName = (fieldNameValidate: any, value: any) => {
        const newErrors = { ...errors };

        switch (fieldNameValidate) {
            case "firstName":
                if (!value.trim()) {
                    newErrors.firstName = t('email_account.validation.first_name_required');
                } else if (!/^[A-Za-z\s]+$/.test(value)) {
                    newErrors.firstName = t('email_account.validation.first_name_alphabetic_characters');
                } else if (value.length > 50) {
                    newErrors.firstName = t('email_account.validation.first_name_50_characters');
                } else {
                    delete newErrors.firstName;
                }
                break;

            case "lastName":
                if (!value.trim()) {
                    newErrors.lastName = t('email_account.validation.last_name_required');
                } else if (!/^[A-Za-z\s]+$/.test(value)) {
                    newErrors.lastName = t('email_account.validation.last_name_alphabetic_characters');
                } else if (value.length > 50) {
                    newErrors.lastName = t('email_account.validation.last_name_50_characters');
                } else {
                    delete newErrors.lastName;
                }
                break;
            // ... other validations
        }
        setErrors(newErrors);
    };

    useEffect(() => {
        if (textRef.current && textRef.current.innerHTML !== signature) {
            textRef.current.innerHTML = signature || "";
        }
    }, [signature]);

    const deleteProfilePicture = async (employeeId?: number) => {
        try {
            await deleteProfilePictureApi(employeeId);
            setSelectedImage(null);
            setShowFallback(true);
            if (fileInputRef.current) {
                fileInputRef.current.value = ""
            }
            toast.success(t('user_profile.profile_removed'), { duration: 3000 })
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to delete profile picture", { duration: 3000 });
        }
    };

    const focusFirstError = () => {
        if (errors.firstName) {
            firstNameRef.current?.focus()
            return
        }

        if (errors.lastName) {
            lastNameRef.current?.focus()
            return
        }

        if (emailError) {
            emailRef.current?.focus()
            return
        }

        if (errors.currentPassword) {
            currentPasswordRef.current?.focus()
            return
        }

        if (errors.newPassword) {
            newPasswordRef.current?.focus()
            return
        }

        if (confirmPasswordError) {
            confirmPasswordRef.current?.focus()
            return
        }
    }

    const hasValidationErrors = () => {
        return (
            errors.firstName ||
            errors.lastName ||
            emailError ||
            validatorErrors.mobile_no ||
            validatorErrors.work_phone_no ||
            errors.currentPassword ||
            errors.newPassword ||
            confirmPasswordError
        )
    }

    if (loadingStatic) return <MyProfileSkeleton />

    return (
        // <PhoneCountrySyncProvider initialIsoCode={phoneIsoMobile || defaultMobileCountry} initialDialCode={phoneCountryCodeMobile}>
        <PhoneCountrySyncProvider key={profileData?.id || 'empty'} initialIsoCode={phoneIsoMobile || defaultMobileCountry} initialDialCode={phoneCountryCodeMobile}>
            <div className="p-4 sm:p-6">
                {/* Image Upload */}
                <div className="mb-5 flex flex-col sm:flex-row sm:items-start sm:space-x-6 space-y-4 sm:space-y-0">
                    <div className='flex justify-center sm:block'>
                        <Avatar className="w-20 h-20 sm:w-[80px] sm:h-[80px]">
                            {selectedImage?.preview ? (
                                <AvatarImage
                                    src={selectedImage.preview}
                                    alt="Profile"
                                    className="object-cover"
                                />
                            ) : selectedImage === null && showFallback ? (
                                <AvatarImage
                                    src={fallbackLogo}
                                    alt="Profile"
                                    className="object-cover"
                                />
                            ) : null}
                            {showFallback && !selectedImage?.preview && (
                                <AvatarFallback>
                                    {profileData?.first_name?.[0]?.toUpperCase() || profileData?.name?.[0]?.toUpperCase() || ''}
                                    {profileData?.last_name?.[0]?.toUpperCase() || ''}
                                </AvatarFallback>
                            )}
                        </Avatar>
                    </div>

                    <div className="flex flex-col space-y-3 ms-0 sm:ms-5 mt-3">
                        <div className="flex flex-col sm:flex-row gap-3">
                            <Button onClick={handleButtonClick} className="bg-[#455DE4] text-white  hover:bg-[#455DE4]">
                                <Upload className="h-4 w-4" />
                                {t("user_profile.upload")}
                            </Button>
                            <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
                            <AlertDialog>  <AlertDialogTrigger asChild>
                                <Button
                                    disabled={
                                        (!selectedImage?.preview && !profileData?.company?.logo)
                                    }
                                    className="bg-light hover:bg-[#CBD5E1] text-dark border border-2px-dark"
                                >
                                    <Trash2 className="h-4 w-4" />
                                    {t("user_profile.remove")}
                                </Button>
                            </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Remove Profile Picture?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This action will permanently remove the profile picture.
                                            Are you sure you want to continue?
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction
                                            onClick={() => deleteProfilePicture(profileData?.id)}
                                            className="bg-red-600 hover:bg-red-700 text-white"
                                        >
                                            Yes, Remove
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </div>
                        <p className="text-xs text-[#64748B] ">{t("user_profile.image_support")}</p>
                    </div>
                </div>

                {/* Name Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 lg:gap-6 mb-8">                    {/* First Name */}
                    <div className="w-full">
                        <label
                            className={'block text-sm font-medium mb-1 '}
                        >
                            {t("user_profile.first_name")}<span className='text-destructive'>*</span>
                        </label>
                        <Input
                            placeholder={t("user_profile.placeholder_first_name")}
                            className={`w-full text-xs sm:text-sm rounded-md border py-4.5
                                        !text-sm placeholder:text-xs  !placeholder:text-xs
                    ${errors.firstName ? "border-red-500 focus-visible:ring-red-200" : ""}`}
                            value={firstName}
                            ref={firstNameRef}
                            maxLength={50}
                            onChange={(e) => {
                                const value = e.target.value;
                                // Allow only alphabetic characters and spaces
                                if (value === '' || /^[A-Za-z\s]+$/.test(value)) {
                                    setFirstName(value);
                                    validateFieldName("firstName", value);
                                }
                            }}
                            onBlur={() => {
                                validateFieldName("firstName", firstName);
                                // setIsFocusedFname(false);
                            }}
                        // onFocus={() => setIsFocusedFname(true)}
                        />
                        {errors.firstName && (
                            <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                <AlertCircle className='h-4 w-4' />
                                {errors.firstName}
                            </p>
                        )}
                    </div>

                    {/* Last Name */}
                    <div className="w-full">
                        <label
                            className={`block text-sm font-medium mb-1 `}
                        >
                            {t("user_profile.last_name")}<span className='text-destructive'>*</span>
                        </label>
                        <Input
                            placeholder={t("user_profile.placeholder_last_name")}
                            className={`w-full text-xs sm:text-sm rounded-md border py-4.5 
                                        !text-sm placeholder:text-xs !placeholder:text-xs ${errors.lastName ? "border-red-500 focus-visible:ring-red-200" : ""}`}
                            value={lastName}
                            maxLength={50}
                            ref={lastNameRef}
                            onChange={(e) => {
                                const value = e.target.value;
                                // Allow only alphabetic characters and spaces
                                if (value === '' || /^[A-Za-z\s]+$/.test(value)) {
                                    setLastName(value);
                                    validateFieldName("lastName", value);
                                }
                            }}
                            onBlur={() => {
                                validateFieldName("lastName", lastName);

                            }}
                        />
                        {errors.lastName && (
                            <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                                <AlertCircle className='h-4 w-4' />
                                {errors.lastName}
                            </p>
                        )}
                    </div>
                </div>

                <Separator className="my-6 bg-gray-300 h-[1px]" />

                {/* Accordion: Account Details */}
                <h2 className='block text-md  font-medium text-[#030712]'> {t("user_profile.account_detail")}</h2>
                <Separator className="my-4" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:grid-cols-4 sm:gap-8 md:gap-4 lg:gap-6 mb-8">
                    {/* Email */}
                    <div className="mt-0">
                        {/* <label className="block text-xs font-medium text-[#030712] mb-1">Email</label> */}
                        <label
                            className={`block text-sm font-medium mb-1 `}
                        >
                            {t("user_profile.label_email")}<span className='text-destructive'>*</span>
                        </label>
                        <Input
                            type="email"
                            placeholder={t("contact.placeholder_email_addr")}
                            value={email}
                            ref={emailRef}
                            onChange={handleEmailChange}
                            className={`w-full text-xs sm:text-sm rounded-md border py-4.5
                                        !text-sm placeholder:text-xs !placeholder:text-xs ${emailError ? "border-red-500 focus-visible:ring-red-200" : " "}`}
                        />
                        {emailError &&
                            <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                                <AlertCircle className='h-4 w-4' />
                                {emailError}
                            </p>
                        }
                    </div>

                    {/* Phone */}
                    <div>
                        <label
                            className={`block text-sm font-medium mb-1 `}
                        >
                            {t("user_profile.label_mobile")}<span className='text-red-500'>*</span>
                        </label>
                        <div>
                            <MobilePhoneInput
                                phone={phone}
                                setPhone={setPhone}
                                phoneIsoMobile={phoneIsoMobile}
                                setPhoneIsoMobile={setPhoneIsoMobile}
                                phoneCountryCodeMobile={phoneCountryCodeMobile}
                                setPhoneCountryCodeMobile={setPhoneCountryCodeMobile}
                                defaultMobileCountry={defaultMobileCountry}
                                lastCountryMobile={lastCountryMobile}
                                phoneError={phoneError}
                                setPhoneError={setPhoneError}
                                validatorError={validatorErrors.mobile_no}
                                clearError={clearError}
                                handleChange={handleChange}
                                placeholder={t("user_profile.placeholder_mobile")}
                                setFormDataVal={setFormDataVal}
                            />
                        </div>
                        {(phoneError || validatorErrors.mobile_no) && (
                            <p className="text-destructive mt-1.5 flex items-start gap-1 text-xs">
                                <AlertCircle className='h-4 w-4' />
                                {phoneError ? t("user_profile.placeholder_mobile_required") : validatorErrors.mobile_no}
                            </p>
                        )}
                    </div>

                    {/* Telephone */}
                    <div>
                        <label
                            className={`block text-sm font-medium mb-1 `}
                        >
                            {t("user_profile.label_phone")}
                        </label>
                        <WorkPhoneInput
                            telephone={telephone}
                            settelePhone={settelePhone}
                            phoneIsoWork={phoneIsoWork}
                            setPhoneIsoWork={setPhoneIsoWork}
                            phoneCountryCodeWork={phoneCountryCodeWork}
                            setPhoneCountryCodeWork={setPhoneCountryCodeWork}
                            defaultTelephoneCountry={defaultTelephoneCountry}
                            lastCountryWork={lastCountryWork}
                            validatorError={validatorErrors.work_phone_no}
                            clearError={clearError}
                            handleChange={handleChange}
                            placeholder={t("user_profile.placeholder_phone")}
                            setFormDataVal={setFormDataVal}
                        />
                        {validatorErrors.work_phone_no && (
                            <p className="text-destructive mt-1.5 flex items-start gap-1 text-xs">
                                <AlertCircle className='h-4 w-4' />
                                {validatorErrors.work_phone_no}
                            </p>
                        )}
                    </div>
                </div>
                <Separator className="my-6 bg-gray-300 h-[1px]" />
                {/* Accordion: Language and Date */}
                <h2 className='block text-md font-medium  text-[#030712]'>  {t("user_profile.language_and_event_detail")}</h2>
                <Separator className="my-4" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5 lg:gap-6">
                    <div className="space-y-2">
                        <Label className="text-sm font-medium">
                            {t("user_profile.calendar")}
                        </Label>
                        <Select
                            value={selectedCalendar?.id?.toString()}
                            open={calendarSelectOpen}
                            onOpenChange={(open) => {
                                setCalendarSelectOpen(open);
                                if (!open) setCalendarSearchTerm('');
                                if (open) setTimeout(() => calendarSearchRef.current?.focus(), 30);
                            }}
                            onValueChange={(value) => {
                                const cal = calendars.find(c => c.id.toString() === value);
                                if (cal) handleSelectCalendar(cal);
                            }}
                        >
                            <SelectTrigger className="w-full text-xs sm:text-sm [&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={t("user_profile.placeholder_calendar")} />
                            </SelectTrigger>
                            <SelectContent side="bottom">
                                {/* 🔍 Search */}
                                <div className="sticky top-0 z-10 bg-white px-3 py-2">
                                    <input
                                        ref={calendarSearchRef}
                                        className="w-full rounded border px-2 py-1 text-sm"
                                        placeholder={t("common.searching")}
                                        value={calendarSearchTerm}
                                        onChange={(e) => setCalendarSearchTerm(e.target.value)}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => {
                                            e.stopPropagation();
                                            if (e.key === 'Escape') setCalendarSelectOpen(false);
                                        }}
                                    />
                                </div>
                                {/* 📋 List */}
                                <div className="max-h-64 overflow-y-auto">
                                    {calendars.length > 0 ? (
                                        <>
                                            {calendars.map((cal, index) => (
                                                <SelectItem
                                                    key={cal.id}
                                                    value={cal.id.toString()}
                                                    className="text-xs sm:text-sm cursor-pointer"
                                                    ref={index === calendars.length - 1 ? lastCalendarElementRef : null}
                                                >
                                                    {cal.name}
                                                </SelectItem>
                                            ))}
                                            {isFetchingMoreCalendars && (
                                                <div className="flex justify-center p-2">
                                                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="px-4 py-2 text-sm text-muted-foreground">
                                            {isLoadingCalendars ? (
                                                <div className="flex justify-center">
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                </div>
                                            ) : (
                                                t("common.no_data_found")
                                            )}
                                        </div>
                                    )}
                                </div>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="relative mb-3 hidden" ref={calendarDropdownRef}>
                        <label
                            className={`block text-sm font-medium mb-1 `}
                        >
                            {t("user_profile.calendar")}
                        </label>

                        <div className="relative">
                            <Input
                                placeholder={t("user_profile.placeholder_calendar")}
                                value={selectedCalendarName}
                                onChange={(e) => handleCalendarSearch(e.target.value)}
                                onFocus={handleCalendarFocus}
                                autoComplete="off"
                                className="w-full pr-20 text-xs sm:text-sm rounded-md border py-4.5
                                             !text-sm placeholder:text-xs !placeholder:text-xs"
                            />
                            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={toggleCalendarDropdown}
                                    className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600"
                                >
                                    <ChevronDown
                                        className={`w-4 h-4 transition-transform ${isCalendarDropdownOpen ? "rotate-180" : ""
                                            }`}
                                    />
                                </button>
                            </div>

                            {isCalendarDropdownOpen && (
                                <div className="absolute z-[9] mt-1 w-full bg-white border border-gray-200 rounded-md shadow-md max-h-60 overflow-auto text-sm">
                                    {calendars.length > 0 ? (
                                        calendars.map((cal: any) => (
                                            <div
                                                key={cal.id}
                                                className={`px-3 py-2 hover:bg-blue-50 cursor-pointer flex justify-between items-center ${selectedCalendar?.id === cal.id ? "bg-blue-50" : ""
                                                    }`}
                                                onMouseDown={(e) => {
                                                    e.preventDefault();
                                                    handleSelectCalendar(cal);
                                                }}
                                            >
                                                <span>{cal.name}</span>
                                                {selectedCalendar?.id === cal.id && (
                                                    <span className="text-blue-500 font-bold">✔</span>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <div className="px-3 py-2 text-gray-400">{t("user_profile.no_results")}</div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label className="text-sm font-medium">
                            {t("user_profile.label_platform")}
                        </Label>
                        <Select
                            value={selectedLanguage?.id?.toString()}
                            open={languageSelectOpen}
                            onOpenChange={(open) => {
                                setLanguageSelectOpen(open);
                                if (!open) setLanguageSearchTerm('');
                                if (open) setTimeout(() => languageSearchRef.current?.focus(), 30);
                            }}
                            onValueChange={(value) => {
                                const lang = languages.find(l => l.id.toString() === value);
                                if (lang) handleSelectLanguage(lang);
                            }}
                        >
                            <SelectTrigger className="w-full text-xs sm:text-sm [&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={t("user_profile.placeholder_language")}>
                                    {selectedLanguage?.name || t("user_profile.placeholder_language")}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent side="bottom">
                                {/* 🔍 Search input */}
                                <div className="sticky top-0 z-10 bg-white px-3 py-2">
                                    <input
                                        ref={languageSearchRef}
                                        className="w-full rounded border px-2 py-1 text-sm"
                                        placeholder={t("common.searching")}
                                        value={languageSearchTerm}
                                        onChange={(e) => setLanguageSearchTerm(e.target.value)}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => {
                                            e.stopPropagation();
                                            if (e.key === 'Escape') setLanguageSelectOpen(false);
                                        }}
                                    />
                                </div>
                                {/* 📋 List */}
                                <div className="max-h-64 overflow-y-auto">
                                    {filteredLanguages.length > 0 ? (
                                        filteredLanguages.map((lang) => (
                                            <SelectItem
                                                key={lang.id}
                                                value={lang.id.toString()}
                                                className="text-xs sm:text-sm cursor-pointer"
                                            >
                                                {lang.name}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <div className="px-4 py-2 text-sm text-muted-foreground">
                                            {isLoadingLanguages ? (
                                                <div className="flex justify-center">
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                </div>
                                            ) : (
                                                t("common.no_data_found")
                                            )}
                                        </div>
                                    )}
                                </div>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="relative hidden" ref={languageDropdownRef}>
                        <label
                            className={`block text-sm font-medium mb-1 `}
                        >
                            {t("user_profile.label_platform")}
                        </label>
                        <div className="relative">
                            <Input
                                placeholder={t("user_profile.placeholder_language")}
                                value={selectedLanguageName}
                                onChange={(e) => handleLanguageSearch(e.target.value)}
                                onFocus={handleLanguageFocus}
                                autoComplete="off"
                                className="w-full pr-20 text-xs sm:text-sm rounded-md border py-4.5
                                            !text-sm placeholder:text-xs !placeholder:text-xs"
                            />
                            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={toggleLanguageDropdown}
                                    className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600"
                                >
                                    <ChevronDown
                                        className={`w-4 h-4 transition-transform ${isLanguageDropdownOpen ? "rotate-180" : ""
                                            }`}
                                    />
                                </button>
                            </div>
                            {isLanguageDropdownOpen && (
                                <div className="absolute z-[9] mt-1 w-full bg-white border border-gray-200 rounded-md shadow-md max-h-60 overflow-auto text-sm">
                                    {filteredLanguages.length > 0 ? (
                                        filteredLanguages.map((lan) => (
                                            <div
                                                key={lan.id}
                                                className={`px-3 py-2 hover:bg-blue-50 cursor-pointer flex justify-between items-center ${selectedLanguage?.id === lan.id ? "bg-blue-50" : ""
                                                    }`}
                                                onMouseDown={(e) => {
                                                    e.preventDefault(); // prevents blur before selection
                                                    handleSelectLanguage(lan);
                                                }}
                                            >
                                                <span>{lan.name}</span>
                                                {selectedLanguage?.id === lan.id && (
                                                    <span className="text-blue-500 font-bold">✔</span>
                                                )}
                                            </div>
                                        ))
                                    ) : (
                                        <div className="px-3 py-2 text-gray-400">{t("user_profile.no_results")}</div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    {/* Time Zone */}

                    <div className="space-y-2">
                        <Label className="text-sm font-medium">
                            {t("user_profile.time_zone")}
                        </Label>
                        <Select
                            value={selectedTimeZone}
                            open={timezoneSelectOpen}
                            onOpenChange={(open) => {
                                setTimezoneSelectOpen(open);
                                if (!open) setTimezoneSearchTerm('');
                                if (open) setTimeout(() => timezoneSearchRef.current?.focus(), 30);
                            }}
                            onValueChange={(value) => {
                                const tz = timeZones.find(t => String(t.id) === value);
                                if (tz) handleSelectTimezone(tz);
                            }}
                        >
                            <SelectTrigger className="w-full text-xs sm:text-sm [&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={time ? time : t("user_profile.placeholder_timezone")}>
                                    {selectedTimeZoneName || t("user_profile.placeholder_timezone")}
                                </SelectValue>
                            </SelectTrigger>
                            <SelectContent side="bottom">
                                {/* 🔍 Search */}
                                <div className="sticky top-0 z-10 bg-white px-3 py-2">
                                    <input
                                        ref={timezoneSearchRef}
                                        className="w-full rounded border px-2 py-1 text-sm"
                                        placeholder={t("common.searching")}
                                        value={timezoneSearchTerm}
                                        onChange={(e) => setTimezoneSearchTerm(e.target.value)}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => {
                                            e.stopPropagation();
                                            if (e.key === 'Escape') setTimezoneSelectOpen(false);
                                        }}
                                    />
                                </div>
                                {/* 🌍 Timezone list */}
                                <div className="max-h-64 overflow-y-auto">
                                    {filteredTimeZones.length > 0 ? (
                                        filteredTimeZones.map((tz) => (
                                            <SelectItem
                                                key={tz.id}
                                                value={tz.id.toString()}
                                                className="text-xs sm:text-sm cursor-pointer"
                                            >
                                                {tz.name}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <div className="px-4 py-2 text-sm text-muted-foreground">
                                            {t("common.no_data_found")}
                                        </div>
                                    )}
                                </div>
                            </SelectContent>
                        </Select>
                    </div>

                </div>
                <Separator className="my-6 bg-gray-300 h-[1px]" />
                {/* Accordion: Password */}
                <h2 className='block text-base font-medium  text-[#030712]'>{t("user_profile.header_account")}</h2>
                <Separator className="my-4" />
                <div className="mt-4">
                    {/* Password fields in a grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 md:gap-12 lg:gap-6 mb-8">
                        {/* Current Password */}
                        <div className="relative">
                            <label
                                className={`block text-sm font-medium mb-1 `}
                            >
                                {t("user_profile.label_password")}
                            </label>
                            <div className="relative overflow-visible">
                                <Input
                                    type={showPassword ? "text" : "password"}
                                    onChange={(e) => setIsChangingPassword(e.target.value)}
                                    placeholder={t("user_profile.placeholder_password")}
                                    name="current-password"
                                    ref={currentPasswordRef}
                                    autoComplete="new-password"
                                    className="w-full text-xs sm:text-sm rounded-md border pr-10 py-4.5
                                                !text-sm placeholder:text-xs !placeholder:text-xs"

                                />
                                {errors.currentPassword && (
                                    <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                                        <AlertCircle className='h-4 w-4' />
                                        {errors.currentPassword}
                                    </p>
                                )}
                                <button
                                    type="button"
                                    className="absolute inset-y-0 right-0 pr-3 flex items-center z-8 h-[36px]"
                                    onClick={() => setShowPassword(!showPassword)}
                                >
                                    {showPassword ? (
                                        <Eye className="w-4 h-4 text-[#64748B]" />

                                    ) : (
                                        <EyeOff className="w-4 h-4 text-[#64748B]" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* New Password */}
                        <div className='relative'>
                            <label
                                className={` mb-1 block text-sm font-medium`}
                            >
                                {t("user_profile.label_new_password")}
                            </label>
                            <div className='relative overflow-visible'>
                                <Input
                                    type={showNewPassword ? 'text' : 'password'}
                                    placeholder={t("user_profile.placeholder_new_password")}
                                    value={newPassword}
                                    ref={newPasswordRef}
                                    onChange={(e) => handlePasswordChange(e.target.value)}
                                    className={`pr-10  !placeholder:text-xs w-full rounded-md border !text-sm text-xs py-4.5 placeholder:text-xs sm:text-sm ${passwordError && newPassword.length > 0 ? 'border-red-500' : newPassword.length > 0 && !passwordError ? 'border-green-500' : 'border-gray-300'}`}
                                />
                                <button
                                    type='button'
                                    className='absolute inset-y-0 right-0 flex items-center pr-3 z-8 h-[36px]'
                                    onClick={() => setShowNewPassword(!showNewPassword)}
                                >
                                    {showNewPassword ? (
                                        <Eye className='h-4 w-4 text-[#64748B]' />
                                    ) : (
                                        <EyeOff className='h-4 w-4 text-[#64748B]' />
                                    )}
                                </button>
                                {/* Password strength indicator */}
                                {errors.newPassword && (
                                    <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                                        <AlertCircle className='h-4 w-4' />
                                        {errors.newPassword}
                                    </p>
                                )}
                                {newPassword.length > 0 && (
                                    <div className="absolute -bottom-1 left-0 right-0 h-1 bg-gray-200 rounded-full">
                                        <div
                                            className={`h-1 rounded-full transition-all duration-300 ${passwordError ? 'bg-red-500' :
                                                newPassword.length >= 8 && !passwordError ? 'bg-green-500' :
                                                    'bg-yellow-500'
                                                }`}
                                            style={{
                                                width: passwordError ? '100%' :
                                                    `${Math.min((newPassword.length / 15) * 100, 100)}%`
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                            {/* Password requirements checklist */}
                            {newPassword.length > 0 && (
                                <div className="mt-2 space-y-1">
                                    {/* <div className={`flex items-center text-xs ${newPassword.length >= 8 && newPassword.length <= 15 ? 'text-green-600' : 'text-red-600'}`}>
                                        <span className="mr-1">•</span>
                                        {t("user_profile.requirements")}
                                    </div> */}
                                    {/* <div className={`flex items-center text-xs ${/(?=.*[A-Z])(?=.*[a-z])(?=.*[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?])/.test(newPassword) ? 'text-green-600' : 'text-red-600'}`}>
                                        <span className="mr-1">•</span>
                                        {t("user_profile.requirements_char")}
                                    </div> */}
                                </div>
                            )}
                            {/* Single Password Error Message */}
                            {passwordError && (
                                <p className=' mt-1 flex items-start text-xs text-red-500 gap-1'>
                                    <AlertCircle className='h-4 w-4' />
                                    {passwordError}
                                </p>
                            )}
                        </div>

                        {/* Confirm Password */}
                        <div className='relative'>
                            <label
                                className={` mb-1 block text-sm font-medium`}
                            >
                                {t("user_profile.label_confirm")}
                            </label>
                            <div className='relative overflow-visible'>
                                <Input
                                    type={showConfirmPassword ? 'text' : 'password'}
                                    placeholder={t("user_profile.placeholder_confirm")}
                                    value={confirmPassword}
                                    ref={confirmPasswordRef}
                                    onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                                    className={`pr-12  !placeholder:text-xs w-full rounded-md border !text-sm text-xs py-4.5 placeholder:text-xs sm:text-sm ${confirmPasswordError ? 'border-red-500' : (confirmPassword.length > 0 && !confirmPasswordError && !passwordError) ? 'border-green-500' : 'border-gray-300'}`}
                                />
                                <button
                                    type='button'
                                    className='absolute inset-y-0 right-0 flex items-center pr-4 z-8 h-[36px]'
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                >
                                    {showConfirmPassword ? (
                                        <Eye className='h-4 w-4 text-[#64748B]' />
                                    ) : (
                                        <EyeOff className='h-4 w-4 text-[#64748B]' />
                                    )}
                                </button>
                                {/* Match indicator */}
                                {confirmPassword.length > 0 && newPassword.length > 0 && (
                                    <div className="absolute -bottom-1 left-0 right-0 h-1 bg-gray-200 rounded-full">
                                        <div
                                            className={`h-1 rounded-full transition-all duration-300 ${confirmPasswordError ? 'bg-red-500' : 'bg-green-500'
                                                }`}
                                            style={{ width: '100%' }}
                                        />
                                    </div>
                                )}
                            </div>
                            {/* Match status text */}
                            {confirmPassword.length > 0 && newPassword.length > 0 && (
                                <p className={`mt-1 flex items-center gap-1 text-xs ${confirmPasswordError ? 'text-red-500' : 'text-green-600'}`}>
                                    {/* {confirmPasswordError ? '✗ Passwords do not match' : '✓ Passwords match'} */}
                                </p>
                            )}
                            {/* Confirm Password Error Message */}
                            {confirmPasswordError && newPassword.length > 0 && (
                                <p className=' text-destructive mt-1 flex items-start gap-1 text-xs'>
                                    <AlertCircle className='h-4 w-4' />
                                    {confirmPasswordError}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
                <Separator className="my-6 bg-gray-300 h-[1px]" />
                {/* Accordion: Signature */}
                <h2 className='block text-md font-medium  text-[#030712] '> {t("user_profile.label_signature")}</h2>
                <Separator className="my-6" />
                <div className="mt-4 space-y-4 ">
                    <div className="flex items-center space-x-3">
                        <button
                            onClick={() => setToggleSignatureEnabled(!toggleSignatureEnabled)}
                            className={`relative w-[28px] h-[16px] rounded-full transition-colors ${toggleSignatureEnabled ? 'bg-[#455DE4]' : 'bg-gray-300'}`}
                        >
                            <span
                                className={`absolute top-[2px] left-0.5 h-[12px] w-[12px] bg-white rounded-full transition-transform duration-300 ${toggleSignatureEnabled ? 'translate-x-[12px]' : 'translate-x-[0px]'}`}
                            />
                        </button>
                        <span className="text-xs  text-[#030712]"> {t("user_profile.enable_all")}</span>
                    </div>
                    <div
                        className="border border-gray-300
                            focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] rounded-md p-2 "
                    >
                        {/* Attachments Preview */}
                        <div
                            ref={textRef}
                            contentEditable={toggleSignatureEnabled}
                            onInput={(e: React.FormEvent<HTMLDivElement>) => {
                                if (!toggleSignatureEnabled) return
                                setSignature(e.currentTarget.innerHTML)
                            }}
                            className={`
                                empty:before:content-[attr(data-placeholder)]
                                empty:before:text-muted-foreground
                                empty:before:pointer-events-none
                                min-h-[300px] max-h-[400px]
                                overflow-y-auto overflow-x-auto
                                whitespace-pre-wrap break-words
                                border rounded-md p-2
                                ${!toggleSignatureEnabled
                                    ? "bg-gray-100 cursor-not-allowed opacity-60"
                                    : "bg-white"}
                            `}
                            suppressContentEditableWarning
                            data-placeholder={t("user_profile.body_text")}
                        />
                        {/* Attachments Preview Area */}
                        {((attachements && typeof attachements === 'string' && attachements.length > 0) || attachedFileData.length > 0) && (
                            <div className="mt-3 flex flex-wrap gap-2 px-1">
                                {/* Existing saved attachment */}
                                {toggleSignatureEnabled && attachements && typeof attachements === 'string' && attachements.length > 0 && (
                                    <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-md px-3 py-1.5 text-sm shadow-sm animate-in fade-in slide-in-from-bottom-1">
                                        <div className="flex items-center gap-2 text-blue-700">
                                            <span className="truncate max-w-[180px] font-medium">
                                                {attachements.split('/').pop()}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1 ml-1 border-l border-blue-200 pl-2">
                                            <a
                                                href={attachements}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="p-1 hover:bg-blue-100 rounded-full transition-colors text-blue-600"
                                                title="View File"
                                            >
                                                <Eye className="h-4 w-4" />
                                            </a>
                                            <button
                                                onClick={() => setAttachements(null)}
                                                className="p-1 hover:bg-red-100 rounded-full transition-colors text-red-500"
                                                title="Remove File"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* New unsaved uploads */}
                                {attachedFileData.map((file, index) => (
                                    <div
                                        key={`new-${index}`}
                                        className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-md px-3 py-1.5 text-sm shadow-sm animate-in fade-in slide-in-from-bottom-1"
                                    >
                                        <div className="flex items-center gap-2 text-gray-700">
                                            <span className="truncate max-w-[180px] font-medium">{file.name}</span>
                                            <span className="text-[10px] text-gray-400">
                                                ({Math.round(file.size / 1024)} KB)
                                            </span>
                                        </div>
                                        <button
                                            onClick={() =>
                                                setAttachedFileData((prev) =>
                                                    prev.filter((_, i) => i !== index)
                                                )
                                            }
                                            className="ml-1 p-1 hover:bg-gray-200 rounded-full transition-colors text-gray-500 hover:text-red-500 border-l border-gray-200"
                                            title="Remove"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {toggleSignatureEnabled && (
                            <TextEditorToolbar
                                targetRef={textRef}
                                setFile={setAttachedFileData}
                                onContentChange={() => setSignature(textRef.current?.innerHTML || "")}
                            />
                        )}
                    </div>
                    <div className="flex items-center space-x-3">
                        <button
                            onClick={() => setToggleIncludeSignatureEnabled(!toggleIncludeSignatureEnabled)}
                            className={`relative w-[28px] h-[16px] rounded-full transition-colors ${toggleIncludeSignatureEnabled ? 'bg-[#455DE4]' : 'bg-gray-300'}`}
                        >
                            <span
                                className={`absolute top-[2px] left-0.5 h-[12px] w-[12px] bg-white rounded-full transition-transform duration-300 ${toggleIncludeSignatureEnabled ? 'translate-x-[12px]' : 'translate-x-[0px]'}`}
                            />
                        </button>
                        <span className="text-xs  text-[#030712]">{t("user_profile.include_before_quoted")}</span>
                    </div>
                </div>
            </div>

            {/* Update button with call */}
            <div className="mt-6 flex justify-end pr-4 sm:pr-6">
                {/* <Button className="bg-[var(--crm-btn-color)] text-white  px-3 py-3 text-sm rounded" onClick={() => setConfirmDialog(true)}> */}
                <Button
                    variant="default"
                    onClick={() => {
                        const isPhoneValid = validatePhoneForm();
                        if (!isPhoneValid || hasValidationErrors()) {
                            focusFirstError()
                            return
                        }

                        // No errors → open confirm dialog
                        setConfirmDialog(true)
                    }}
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {t("common.updating")}
                        </>
                    ) : (
                        t("user_profile.apply_changes")
                    )}
                </Button>
            </div>
            <Dialog open={confirmDialog} onOpenChange={setConfirmDialog}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>{t("user_profile.label_signature")}</DialogTitle>
                        <DialogDescription>
                            {t("user_profile.prompt_apply_changes")}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" disabled={loading}>
                                {t("common.cancel")}
                            </Button>
                        </DialogClose>
                        <Button
                            variant="default"
                            onClick={() => {
                                handleUpdateProfile();
                                setConfirmDialog(false);
                            }}
                            disabled={loading}
                        >
                            {loading ? t("common.updating") : t("user_profile.confirm_button")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </PhoneCountrySyncProvider>
    )
}
export default MyProfile;