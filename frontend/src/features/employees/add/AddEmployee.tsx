import {
    getCitiesByState,
    getCountries,
    getStatesByCountry,
} from "@/api/contact";
import { createEmployee, getAllRoleId, getAllTime, getEmployeeById, updateEmployee, updateEmployeeProfile } from "@/api/Employee";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useNavigate, useParams } from "@tanstack/react-router";
import { AxiosError } from "axios";
import { format } from "date-fns";
import { AlertCircle, EyeIcon, EyeOffIcon, Pencil, X } from "lucide-react";
import { SetStateAction, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
// import { useSearch } from "@tanstack/react-router";
import PhoneInput from "react-phone-input-2";
import 'react-phone-input-2/lib/style.css';


interface DatePickerFieldProps {
    label: string;
    value: string; // stored as YYYY-MM-DD
    onChange: (value: string) => void;
    error?: string;
    placeholder?: string;
}

export function DatePickerField({
    label,
    value,
    onChange,
    error,
    placeholder = "Pick a date",
}: DatePickerFieldProps) {
    const dateValue = value ? new Date(value) : undefined;
    const normalizeDate = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
    function toLocalYYYYMMDD(d: Date): string {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }
    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <Popover>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className={cn(
                            "w-full pl-3 text-left font-normal",
                            !dateValue && "text-muted-foreground"
                        )}
                    >
                        {dateValue ? format(dateValue, "PPP") : <span>{placeholder}</span>}
                        <img
                            src="/images/clientdetail/calenderIcon.svg"
                            alt="calendar icon"
                            className="ml-auto h-4 w-4 opacity-50"
                        />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0 flex justify-center items-center hide-caption-icons" align="start">
                    <style>
                        {`
             .rdp-caption_dropdowns svg {
                display: none !important;
                }
    `}
                    </style>
                    <div className="p-4 w-full">

                        <Calendar
                            mode="single"
                            selected={dateValue}
                            onSelect={(date) => {
                                if (date && date <= new Date()) {
                                    onChange(toLocalYYYYMMDD(date));
                                }
                            }}
                            disabled={(date) => {
                                const d = normalizeDate(date);
                                const today = normalizeDate(new Date());
                                return d > today;
                            }}
                            captionLayout="dropdown"
                            toYear={new Date().getFullYear()}
                        // disabled={(date) => date > new Date()}
                        />
                    </div>
                </PopoverContent>

            </Popover>
            {error && (
                <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                </p>
            )}
        </div>
    );
}


function AddEmployeeSkeleton() {
    return (
        <Card className="w-full rounded-xl shadow-sm bg-white">
            <CardContent className="p-6 space-y-6">
                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div>
                    <Skeleton className="h-6 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                </div>

                <div className="flex justify-end mt-4">
                    <Skeleton className="h-10 w-24 rounded-md" />
                    <Skeleton className="h-10 w-24 rounded-md ml-4" />
                </div>
            </CardContent>
        </Card>
    );
}

export default function EmployeeForm({ type = "add" }: { type: string }) {

    let params: any;
    let employeeId: any;
    if (type === "edit") {
        params = useParams({ from: "/$identifier/_authenticated/employees/edit/$employeeId" });
        employeeId = params.employeeId ? Number(params.employeeId) : null;
    }

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false }); // to build the path if needed

    const [formData, setFormData] = useState({
        username: "",
        password: "",
        first_name: "",
        last_name: "",
        work_email: "",
        personal_email: "",
        mobile_no: "",
        work_phone_no: "",
        employee_id: "",
        country: "",
        state: "",
        city: "",
        address: "",
        timezone_id: '',
        role_id: '',
        dob: "",
        job_title: "",
        employee_role: "",
        salary_type: "",
        current_pay: "",
        salary_effective_date: "",
        emergency_first_name: "",
        emergency_last_name: "",
        emergency_email: "",
        emergency_mobile_no: "",
        emergency_relationship: "",
        profile_picture: "",
        calendar_id: "",
        language_id: "",
        signature_description: "",
        is_signature_enabled: "",
        is_signature_quoted: "",
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [loadingStatic, setLoadingStatic] = useState(true);

    // Options for selects
    const [countries, setCountries] = useState<{ label: string; value: string }[]>([]);
    const [states, setStates] = useState<{ label: string; value: string }[]>([]);
    const [cities, setCities] = useState<{ label: string; value: string }[]>([]);

    // Selected ids for dynamic fetching
    const [selectedCountryId, setSelectedCountryId] = useState<string>("");
    const [selectedStateId, setSelectedStateId] = useState<string>("");
    const [profileFile, setProfileFile] = useState<File | null>(null); // actual file for API
    // const [preview, setPreview] = useState<string | null>(null)
    const [currentEmployeeId, setCurrentEmployeeId] = useState<number | null>(employeeId);
    // const [initialFormData, setInitialFormData] = useState<typeof formData | null>(null);
    const [removeProfile, setRemoveProfile] = useState(false);
    const [countrySearchTerm, setCountrySearchTerm] = useState('');
    const [stateSearchTerm, setStateSearchTerm] = useState('');
    const [citySearchTerm, setCitySearchTerm] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [countrySelectOpen, setCountrySelectOpen] = useState(false);
    const [stateSelectOpen, setStateSelectOpen] = useState(false);
    const [citySelectOpen, setCitySelectOpen] = useState(false);
    const [selectedTimeZone, setSelectedTimeZone] = useState<Array<any>>([] as any);
    const [selectedRoleId, setSelectedRoleId] = useState<Array<any>>([] as any)


    // Filtered arrays for options
    const filteredStates = states.filter(s =>
        s.label.toLowerCase().includes(stateSearchTerm.toLowerCase())
    );
    const filteredCities = cities.filter(c =>
        c.label.toLowerCase().includes(citySearchTerm.toLowerCase())
    );


    const filteredCountries = countries.filter(c =>
        c.label.toLowerCase().includes(countrySearchTerm.toLowerCase())
    );

    useEffect(() => {
        getAllTime().then((timeZones: SetStateAction<any[]>) => {
            setSelectedTimeZone(timeZones)
        })
        getAllRoleId().then((roleIds: SetStateAction<any[]>) => {
            setSelectedRoleId(roleIds)
        })
    }, [])

    useEffect(() => {
        setCurrentEmployeeId(employeeId);
    }, [employeeId]);

    // Load static options (countries)
    useEffect(() => {
        const fetchStaticOptions = async () => {
            try {
                const countriesRes = await getCountries();
                setCountries(
                    countriesRes.map((c: { id: number; name: string }) => ({
                        label: c.name,
                        value: String(c.id),
                    }))
                );
            } catch (err) {
                toast.error("Failed to load countries.", { duration: 3000 });
            } finally {
                setLoadingStatic(false);
            }
        };
        fetchStaticOptions();
    }, []);

    // Load states dynamically when country changes
    // useEffect(() => {
    //     if (!selectedCountryId) {
    //         setStates([]);
    //         setCities([]);
    //         // setFormData((prev) => ({ ...prev, state: "", city: "" }));
    //         return;
    //     }
    //     const fetchStates = async () => {
    //         try {
    //             const res = await getStatesByCountry(Number(selectedCountryId));
    //             setStates(
    //                 res.map((s: { id: number; name: string }) => ({
    //                     label: s.name,
    //                     value: String(s.id),
    //                 }))
    //             );
    //             setCities([]);
    //             // setFormData((prev) => ({ ...prev, state: "", city: "" }));
    //         } catch {
    //             toast.error("Failed to load states.", { duration: 3000 });
    //         }
    //     };
    //     fetchStates();
    // }, [selectedCountryId]);

    // // Load cities dynamically when state changes
    // useEffect(() => {
    //     if (!selectedStateId) {
    //         setCities([]);
    //         // setFormData((prev) => ({ ...prev, city: "" }));
    //         return;
    //     }
    //     const fetchCities = async () => {
    //         try {
    //             const res = await getCitiesByState(Number(selectedStateId));
    //             setCities(
    //                 res.map((c: { id: number; name: string }) => ({
    //                     label: c.name,
    //                     value: String(c.id),
    //                 }))
    //             );
    //             // setFormData((prev) => ({ ...prev, city: "" }));
    //         } catch {
    //             toast.error("Failed to load cities.", { duration: 3000 });
    //         }
    //     };
    //     fetchCities();
    // }, [selectedStateId]);

    useEffect(() => {
        if (!currentEmployeeId) return;

        const loadEmployeeAndCascadeData = async () => {
            setLoading(true);
            try {
                const emp = await getEmployeeById(currentEmployeeId);

                const empData = {
                    username: emp.username || "",
                    password: "",
                    first_name: emp.first_name || "",
                    last_name: emp.last_name || "",
                    work_email: emp.work_email || "",
                    personal_email: emp.personal_email || "",
                    mobile_no: emp.mobile_no || "",
                    work_phone_no: emp.work_phone_no || "",
                    employee_id: emp.employee_id || "",
                    country: emp.country_id ? String(emp.country_id) : "",
                    state: emp.state_id ? String(emp.state_id) : "",
                    city: emp.city_id ? String(emp.city_id) : "",
                    address: emp.address || "",
                    timezone_id: emp.timezone_id || '',
                    role_id: emp.role_id ? String(emp.role_id) : '',
                    dob: emp.date_of_birth ? emp.date_of_birth.split("T")[0] : "",
                    job_title: emp.job_title || "",
                    employee_role: emp.employee_role || "",
                    salary_type: emp.salary_type || "",
                    current_pay: emp.current_pay || "",
                    salary_effective_date: emp.salary_effective_date ? emp.salary_effective_date.split("T")[0] : "",
                    emergency_first_name: emp.emergency_first_name || "",
                    emergency_last_name: emp.emergency_last_name || "",
                    emergency_email: emp.emergency_email || "",
                    emergency_mobile_no: emp.emergency_mobile_no || "",
                    emergency_relationship: emp.emergency_relationship || "",
                    profile_picture: emp.profile_picture || "",
                    calendar_id: emp.calendar_id || "",
                    language_id: emp.language_id || "",
                    signature_description: emp.signature_description || '',
                    is_signature_enabled: emp.is_signature_enabled ? 1 : 0,
                    is_signature_quoted: emp.is_signature_quoted ? 1 : 0,
                };

                // Load cascade data sequentially and set form data at the end
                if (empData.country) {
                    console.log('Loading states for country:', empData.country);
                    try {
                        const statesRes = await getStatesByCountry(Number(empData.country));
                        const statesData = statesRes.map((s: { id: number; name: string }) => ({
                            label: s.name,
                            value: String(s.id),
                        }));
                        setStates(statesData);
                        console.log('States loaded:', statesData);

                        if (empData.state) {
                            console.log('Loading cities for state:', empData.state);
                            try {
                                const citiesRes = await getCitiesByState(Number(empData.state));
                                const citiesData = citiesRes.map((c: { id: number; name: string }) => ({
                                    label: c.name,
                                    value: String(c.id),
                                }));
                                setCities(citiesData);
                                console.log('Cities loaded:', citiesData);
                            } catch (error) {
                                console.error('Error loading cities:', error);
                                toast.error("Failed to load cities.", { duration: 3000 });
                            }
                        }
                    } catch (error) {
                        console.error('Error loading states:', error);
                        toast.error("Failed to load states.", { duration: 3000 });
                    }
                }

                // Set form data AFTER all options are loaded
                setFormData(empData as any);

                // Set selected IDs
                setSelectedCountryId(empData.country);
                setSelectedStateId(empData.state);

                console.log('Form data set with values - Country:', empData.country, 'State:', empData.state, 'City:', empData.city);

            } catch (error) {
                console.error('Error loading employee:', error);
                toast.error("Failed to load employee data.", { duration: 3000 });
            } finally {
                setLoading(false);
            }
        };

        loadEmployeeAndCascadeData();
    }, [currentEmployeeId]);



    // useEffect(() => {
    //     if (formData.country && countries.length && selectedCountryId !== formData.country) {
    //         setSelectedCountryId(formData.country);
    //     }
    // }, [formData.country, countries, selectedCountryId]);

    // useEffect(() => {
    //     if (formData.state && states.length && !selectedStateId) {
    //         setSelectedStateId(formData.state);
    //     }
    // }, [formData.state, states, selectedStateId]);
    useEffect(() => {
        // Force re-render of Select components when states are loaded and we have a state value
        if (currentEmployeeId && states.length > 0 && formData.state && !selectedStateId) {
            setSelectedStateId(formData.state);
            console.log('Setting selected state ID from form data:', formData.state);
        }
    }, [states, formData.state, currentEmployeeId, selectedStateId]);

    useEffect(() => {
        // Force re-render of Select components when cities are loaded and we have a city value
        if (currentEmployeeId && cities.length > 0 && formData.city) {
            console.log('Cities loaded, form city value:', formData.city);
            // Verify that the city exists in the loaded cities
            const cityExists = cities.some(city => city.value === formData.city);
            console.log('City exists in options:', cityExists);
        }
    }, [cities, formData.city, currentEmployeeId]);

    useEffect(() => {
        if (!selectedCountryId) {
            setStates([]);
            setCities([]);
            return;
        }

        // Skip if this is the initial load in edit mode and we already have states
        if (currentEmployeeId && states.length > 0 && formData.country === selectedCountryId) {
            return;
        }

        const fetchStates = async () => {
            try {
                console.log('Fetching states for country:', selectedCountryId); // Debug log
                const res = await getStatesByCountry(Number(selectedCountryId));
                const statesData = res.map((s: { id: number; name: string }) => ({
                    label: s.name,
                    value: String(s.id),
                }));
                setStates(statesData);

                // Only clear form data if not in edit mode or if country actually changed
                if (!currentEmployeeId || formData.country !== selectedCountryId) {
                    setCities([]);
                    setFormData((prev) => ({ ...prev, state: "", city: "" }));
                }
            } catch (error) {
                console.error('Error in country change:', error);
                toast.error("Failed to load states.", { duration: 3000 });
            }
        };

        fetchStates();
    }, [selectedCountryId]);

    // Handle state changes - FIXED to work in both add and edit mode
    useEffect(() => {
        if (!selectedStateId) {
            setCities([]);
            return;
        }

        // Skip if this is the initial load in edit mode and we already have cities
        if (currentEmployeeId && cities.length > 0 && formData.state === selectedStateId) {
            return;
        }

        const fetchCities = async () => {
            try {
                console.log('Fetching cities for state:', selectedStateId); // Debug log
                const res = await getCitiesByState(Number(selectedStateId));
                const citiesData = res.map((c: { id: number; name: string }) => ({
                    label: c.name,
                    value: String(c.id),
                }));
                setCities(citiesData);

                // Only clear form data if not in edit mode or if state actually changed
                if (!currentEmployeeId || formData.state !== selectedStateId) {
                    setFormData((prev) => ({ ...prev, city: "" }));
                }
            } catch (error) {
                console.error('Error in state change:', error);
                toast.error("Failed to load cities.", { duration: 3000 });
            }
        };

        fetchCities();
    }, [selectedStateId]);

    useEffect(() => {
        if (cities.length) {
            const cityExists = cities.some((c) => c.value === formData.city);
            if (!cityExists) {
                setFormData((prev) => ({ ...prev, city: "" }));
            }
        }
        // else {
        //     setFormData((prev) => ({ ...prev, city: "" }));
        // }
    }, [cities, formData.city]);

    // useEffect(() => {
    //     if (currentEmployeeId) {
    //         setLoading(true);
    //         getEmployeeById(currentEmployeeId)
    //             .then((emp) => {
    //                 const empData = {
    //                     username: emp.username || "",
    //                     password: "",
    //                     first_name: emp.first_name || "",
    //                     last_name: emp.last_name || "",
    //                     work_email: emp.work_email || "",
    //                     personal_email: emp.personal_email || "",
    //                     mobile_no: emp.mobile_no || "",
    //                     work_phone_no: emp.work_phone_no || "",
    //                     employee_id: emp.employee_id || "",
    //                     country: emp.country_id ? String(emp.country_id) : "",
    //                     state: emp.state_id ? String(emp.state_id) : "",
    //                     city: emp.city_id ? String(emp.city_id) : "",
    //                     address: emp.address || "",
    //                     dob: emp.date_of_birth ? emp.date_of_birth.split("T")[0] : "",
    //                     job_title: emp.job_title || "",
    //                     employee_role: emp.employee_role || "",
    //                     salary_type: emp.salary_type || "",
    //                     current_pay: emp.current_pay || "",
    //                     salary_effective_date: emp.salary_effective_date ? emp.salary_effective_date.split("T")[0] : "",
    //                     emergency_first_name: emp.emergency_first_name || "",
    //                     emergency_last_name: emp.emergency_last_name || "",
    //                     emergency_email: emp.emergency_email || "",
    //                     emergency_mobile_no: emp.emergency_mobile_no || "",
    //                     emergency_relationship: emp.emergency_relationship || "",
    //                     profile_picture: emp.profile_picture || "",
    //                     calendar_id: emp.calendar_id || "",
    //                     language_id: emp.language_id || "",
    //                     signature_description: emp.signature_description || '',
    //                     is_signature_enabled: emp.is_signature_enabled ? 1 : 0,
    //                     is_signature_quoted: emp.is_signature_quoted ? 1 : 0,
    //                 };
    //                 setFormData(empData as any);
    //                 // setInitialFormData(empData);
    //                 setLoading(false);
    //                 if (emp.country) {
    //                     setSelectedCountryId(emp.country.id);
    //                     setSelectedStateId(emp.state.id);
    //                 }
    //             })
    //             .catch(() => {
    //                 toast.error("Failed to load employee data.", { duration: 3000 });
    //                 setLoading(false);
    //             });
    //     } else {
    //         // resetForm();
    //         // setInitialFormData(null);
    //     }
    // }, [currentEmployeeId]);


    const fieldRequiredMessages: Record<string, string> = {
        // username: "Username is required.",
        // password: "Password is required.",
        first_name: 'First name is required.',
        last_name: 'Last name is required.',
        work_email: 'Primary email is required.',
        personal_email: 'Secondary email is required.',
        // employee_id: "Employee ID is required.",
        // country: "Country selection is required.",
        // state: "State selection is required.",
        // city: "City selection is required.",
        // address: "Address is required.",
        mobile_no: 'Primary number is required.',
        work_phone_no: 'Secondary number is required.',
        emergency_mobile_no: 'Mobile number is required.',
        // job_title: "Job title is required."
    };

    const validateField = (field: string, value: string): boolean => {
        let error = "";

        if ([
            // "username",
            // "password",
            'first_name',
            'last_name',
            'work_email',
            'personal_email',
            // "employee_id",
            // "country",
            // "state",
            // "city",
            // "address",
            'mobile_no',
            'work_phone_no',
            'emergency_mobile_no',
            // "job_title",
        ].includes(field)) {
            if (!value.trim()) {
                error = fieldRequiredMessages[field] || "This field is required.";
            }
        }

        if (
            field.endsWith("email") &&
            value &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ) {
            error = "Please enter a valid email address.";
        }
        if (field === "password") {
            if (!value.trim()) {
                setErrors(prev => ({ ...prev, password: "Password is required." }));
                return false;
            }

            if (!/[A-Z]/.test(value)) {
                setErrors(prev => ({ ...prev, password: "Include at least one uppercase letter." }));
                return false;
            }
            if (!/[a-z]/.test(value)) {
                setErrors(prev => ({ ...prev, password: "Include at least one lowercase letter." }));
                return false;
            }
            if (!/\d/.test(value)) {
                setErrors(prev => ({ ...prev, password: "Include at least one number." }));
                return false;
            }
            if (!/[!@#$%^&*()_+\-=[\]{};':\"\\|,.<>/?]/.test(value)) {
                setErrors(prev => ({ ...prev, password: "Include at least one special character." }));
                return false;
            }
            if (value.length < 8) {
                setErrors(prev => ({ ...prev, password: "Password must be at least 8 characters long." }));
                return false;
            }
            setErrors(prev => ({ ...prev, password: "" }));
            return true;
        }

        if (
            (field.endsWith("mobile_no") || field === "work_phone_no") &&
            value
        ) {
            const numericLength = value.replace(/\D/g, "").length;
            if (numericLength < 10 || numericLength > 15) {
                error = "Please enter a valid phone number.";
            }
        }
        if (field.endsWith("mobile_no") || field.endsWith("work_phone_no")) {
            const numericLength = value.replace(/\D/g, "").length;
            if (numericLength < 10 || numericLength > 15) {
                error = "Please enter a valid phone number.";
            }
        }
        // if (
        //     (field.endsWith("mobile_no") || field === "work_phone_no") &&
        //     value &&
        //     value.replace(/\D/g, "").length !== 10
        // ) {
        //     error = "Please enter a 10-digit phone number.";
        // }
        setErrors((prev) => ({ ...prev, [field]: error }));
        return !error;
    };

    const validateForm = (): boolean => {
        let isValid = true;
        const newErrors: Record<string, string> = {};

        // Define required fields based on mode
        let requiredFields = [
            "username",
            "password",
            // "first_name",
            // "last_name",
            "work_email",
            // "personal_email",
            // "country",
            // "state",
            // "city",
            // "address",
            "mobile_no",
            // "work_phone_no",
            // "job_title"
        ];

        // Add employee_id to required fields ONLY in add mode
        if (employeeId) {
            requiredFields.push("employee_id");
            requiredFields = requiredFields.filter(field => field !== "password");

        }

        // Validate required fields
        requiredFields.forEach(field => {
            const value = formData[field as keyof typeof formData];
            if (!value || (typeof value === 'string' && value.trim() === '')) {
                newErrors[field] = fieldRequiredMessages[field] || `${field} is required`;
                isValid = false;
            }
        });

        // Email format validation
        if (formData.work_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.work_email)) {
            newErrors.work_email = "Please enter a valid secondary email address";
            isValid = false;
        }

        if (formData.personal_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.personal_email)) {
            newErrors.personal_email = "Please enter a valid primary email address";
            isValid = false;
        }

        // Check if emails are the same
        if (formData.work_email && formData.personal_email &&
            formData.work_email.trim() === formData.personal_email.trim()) {
            newErrors.work_email = "secondary email and primary email cannot be the same";
            newErrors.personal_email = "secondary email and primary email cannot be the same";
            isValid = false;
        }

        // Phone validation
        if (formData.mobile_no) {
            const numericLength = formData.mobile_no.replace(/\D/g, "").length;
            if (numericLength < 10 || numericLength > 15) {
                newErrors.mobile_no = "Please enter a valid primary number";
                isValid = false;
            }
        }

        if (formData.work_phone_no) {
            const numericLength = formData.work_phone_no.replace(/\D/g, "").length;
            if (numericLength < 10 || numericLength > 15) {
                newErrors.work_phone_no = "Please enter a valid secondary phone number";
                isValid = false;
            }
        }

        // Password validation (required for add mode, optional for edit)
        if (!employeeId && formData.password) {
            const password = formData.password;
            if (password.length < 8) {
                newErrors.password = "Password must be at least 8 characters long";
                isValid = false;
            } else if (!/[A-Z]/.test(password)) {
                newErrors.password = "Include at least one uppercase letter";
                isValid = false;
            } else if (!/[a-z]/.test(password)) {
                newErrors.password = "Include at least one lowercase letter";
                isValid = false;
            } else if (!/\d/.test(password)) {
                newErrors.password = "Include at least one number";
                isValid = false;
            } else if (!/[!@#$%^&*()_+\-=[\]{};':\"\\|,.<>/?]/.test(password)) {
                newErrors.password = "Include at least one special character";
                isValid = false;
            }
        }

        // Name validation
        const nameRegex = /^[A-Za-z\s'-]+$/;
        if (formData.first_name && !nameRegex.test(formData.first_name)) {
            newErrors.first_name = "First name must contain alphabetic characters only";
            isValid = false;
        }

        if (formData.last_name && !nameRegex.test(formData.last_name)) {
            newErrors.last_name = "Last name must contain alphabetic characters only";
            isValid = false;
        }

        // Employee ID validation (only for add mode)
        // const alphanumericRegex = /^[a-zA-Z0-9]+$/;
        // if (!employeeId && formData.employee_id && !alphanumericRegex.test(formData.employee_id)) {
        //     newErrors.employee_id = "Employee ID must be alphanumeric only";
        //     isValid = false;
        // }

        // Emergency email validation (optional)
        if (formData.emergency_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.emergency_email)) {
            newErrors.emergency_email = "Please enter a valid emergency email address";
            isValid = false;
        }

        // Emergency phone validation (optional)
        if (formData.emergency_mobile_no) {
            const numericLength = formData.emergency_mobile_no.replace(/\D/g, "").length;
            if (numericLength < 10 || numericLength > 15) {
                newErrors.emergency_mobile_no = "Please enter a valid emergency mobile number";
                isValid = false;
            }
        }

        setErrors(newErrors);

        console.log('Form validation result:', isValid);
        console.log('Validation errors:', newErrors);
        // console.log('Employee ID (edit mode):', employeeId);

        return isValid;
    };

    const nameRegex = /^[A-Za-z\s'-]+$/;
    const validateNameField = (fieldName: string, value: string): string | null => {
        if (!value) return null;
        if (!nameRegex.test(value)) {
            return `${fieldName} must contain alphabetic characters only.`;
        }
        return null;
    };
    // const alphanumericRegex = /^[a-zA-Z0-9]+$/;


    const handleChange = (field: string, value: string) => {
        setFormData(prev => {
            const newFormData = { ...prev, [field]: value };

            // Handle country change
            if (field === "country") {
                setSelectedCountryId(value);
                // Reset state and city when country changes (except during initial load)
                if (!currentEmployeeId || prev.country !== value) {
                    newFormData.state = "";
                    newFormData.city = "";
                    setSelectedStateId("");
                }
            }

            // Handle state change  
            if (field === "state") {
                setSelectedStateId(value);
                // Reset city when state changes (except during initial load)
                if (!currentEmployeeId || prev.state !== value) {
                    newFormData.city = "";
                }
            }

            // Rest of your existing handleChange logic...
            if (errors[field]) {
                if (value.trim().length > 0) {
                    setErrors(prevErrors => {
                        const newErrors = { ...prevErrors };
                        delete newErrors[field];
                        return newErrors;
                    });
                }
            }

            // Email validation logic...
            if (
                (field === "work_email" || field === "personal_email") &&
                newFormData.work_email.trim() !== '' &&
                newFormData.personal_email.trim() !== '' &&
                newFormData.work_email.trim() === newFormData.personal_email.trim()
            ) {
                setErrors(prevErrors => ({
                    ...prevErrors,
                    work_email: 'secondary email and primary email cannot be the same',
                    personal_email: 'secondary email and primary email cannot be the same',
                }));
            } else {
                setErrors(prevErrors => {
                    const newErrors = { ...prevErrors };
                    delete newErrors.work_email;
                    delete newErrors.personal_email;
                    return newErrors;
                });
            }

            return newFormData;
        });

        // Employee ID validation
        // if (field === "employee_id") {
        //     if (!alphanumericRegex.test(value) && value !== "") {
        //         setErrors(prev => ({ ...prev, employee_id: "Employee ID must be alphanumeric only" }));
        //     } else {
        //         setErrors(prev => {
        //             const { employee_id, ...rest } = prev;
        //             return rest;
        //         });
        //     }
        // }

        // Name validation
        if (field === "first_name" || field === "last_name") {
            const errorMsg = validateNameField(field === "first_name" ? "First name" : "Last name", value);
            setErrors(prevErrors => {
                const newErrors = { ...prevErrors };
                if (errorMsg) {
                    newErrors[field] = errorMsg;
                } else {
                    delete newErrors[field];
                }
                return newErrors;
            });
        }

    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!["image/jpeg", "image/png"].includes(file.type)) {
            toast.error("Please upload a valid JPEG or PNG image", { duration: 3000 });
            return;
        }
        setRemoveProfile(false);
        setProfileFile(file);

        const previewUrl = URL.createObjectURL(file);
        // setPreview(previewUrl);

        setFormData((prev) => ({
            ...prev,
            profile_picture: previewUrl,
        }));
    };

    // const removeProfilePicture = () => {
    //     setFormData((prev) => ({ ...prev, profile_picture: "" }));
    //     if (fileInputRef.current) fileInputRef.current.value = "";
    // };

    const resetForm = () => {
        navigate({ to: `/${identifier}/employees` });
        // setFormData({
        //     username: "",
        //     password: "",
        //     first_name: "",
        //     last_name: "",
        //     work_email: "",
        //     personal_email: "",
        //     mobile_no: "",
        //     work_phone_no: "",
        //     employee_id: "",
        //     country: "",
        //     state: "",
        //     city: "",
        //     address: "",
        //     dob: "",
        //     job_title: "",
        //     employee_role: "",
        //     salary_type: "",
        //     current_pay: "",
        //     salary_effective_date: "",
        //     emergency_first_name: "",
        //     emergency_last_name: "",
        //     emergency_email: "",
        //     emergency_mobile_no: "",
        //     emergency_relationship: "",
        //     profile_picture: "",
        // });
        // setErrors({});
    };
    // const inputRef = useRef<HTMLInputElement>(null);
    // const validateEmails = () => {
    //     if (workEmail.trim() && personalEmail.trim() && workEmail.trim() === personalEmail.trim()) {
    //         setError('secondary email and personal email cannot be the same.');
    //         return false;
    //     }
    //     setError('');
    //     return true;
    // };


    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        console.log('Form submission started, employeeId:', employeeId);
        console.log('Form data:', formData);

        if (!validateForm()) {
            console.log('Form validation failed');
            console.log('Current errors:', errors);
            return;
        }

        setLoading(true);

        try {
            if (employeeId) {
                console.log('Updating employee with ID:', employeeId);

                const allFields: Record<string, any> = {
                    username: formData.username,
                    first_name: formData.first_name,
                    last_name: formData.last_name,
                    work_email: formData.work_email,
                    personal_email: formData.personal_email,
                    mobile_no: formData.mobile_no,
                    work_phone_no: formData.work_phone_no,
                    country_id: formData.country ? Number(formData.country) : undefined,
                    state_id: formData.state ? Number(formData.state) : undefined,
                    city_id: formData.city ? Number(formData.city) : undefined,
                    role_id: formData.role_id ? Number(formData.role_id) : undefined,
                    timezone_id: formData.timezone_id ? Number(formData.timezone_id) : undefined,
                    language_id: formData.language_id ? Number(formData.language_id) : undefined,
                    address: formData.address,
                    date_of_birth: formData.dob || undefined,
                    job_title: formData.job_title,
                    employee_role: formData.employee_role || undefined,
                    salary_type: formData.salary_type || undefined,
                    current_pay: formData.current_pay ? Number(formData.current_pay) : undefined,
                    salary_effective_date: formData.salary_effective_date || undefined,
                    emergency_first_name: formData.emergency_first_name || undefined,
                    emergency_last_name: formData.emergency_last_name || undefined,
                    emergency_email: formData.emergency_email || undefined,
                    emergency_mobile_no: formData.emergency_mobile_no || undefined,
                    emergency_relationship: formData.emergency_relationship || undefined,
                };

                // Add password only if provided
                if (formData.password && formData.password.trim()) {
                    allFields.password = formData.password;
                }

                // Remove undefined/null/empty values
                Object.keys(allFields).forEach(key => {
                    const val = allFields[key];
                    if (val === undefined || val === null || (typeof val === "string" && val.trim() === "")) {
                        delete allFields[key];
                    }
                });

                console.log('Calling updateEmployee API with fields:', allFields);
                await updateEmployee(employeeId, allFields);

                // Handle profile picture separately if needed
                if (profileFile || removeProfile) {
                    console.log('Updating profile picture');
                    const profilePayload = new FormData();

                    profilePayload.append('employee_id', String(employeeId));
                    // profilePayload.append('employee_id', formData.employee_id || '');
                    profilePayload.append('first_name', formData.first_name || '');
                    profilePayload.append('last_name', formData.last_name || '');

                    if (profileFile) {
                        profilePayload.append('profile_picture', profileFile);
                    }
                    profilePayload.append('remove_profile_picture', '1');

                    // if (removeProfile) {
                    //     profilePayload.append('remove_profile_picture', '1');
                    // }

                    await updateEmployeeProfile(profilePayload);
                }

                toast.success("Employee updated successfully!", { duration: 3000 });
                navigate({ to: `/${identifier}/employees` });
            } else {
                // ADD MODE
                console.log('Creating new employee');

                const formDataPayload = new FormData();

                // Add all form fields
                Object.entries(formData).forEach(([key, value]) => {
                    if (value !== "" && value !== null && value !== undefined && key !== 'profile_picture') {
                        console.log(`Adding field ${key}:`, value);
                        formDataPayload.append(key, String(value));
                    }
                });

                // Add location IDs
                if (formData.country) {
                    console.log('Adding country_id:', formData.country);
                    formDataPayload.append("country_id", formData.country);
                }
                if (formData.state) {
                    console.log('Adding state_id:', formData.state);
                    formDataPayload.append("state_id", formData.state);
                }
                if (formData.city) {
                    console.log('Adding city_id:', formData.city);
                    formDataPayload.append("city_id", formData.city);
                }

                // Add profile picture if exists
                if (profileFile) {
                    console.log('Adding profile picture file');
                    formDataPayload.append("profile_picture", profileFile);
                }

                // Debug: Log all FormData entries
                console.log('FormData entries:');
                for (let [key, value] of formDataPayload.entries()) {
                    console.log(key, ':', value);
                }

                console.log('Calling createEmployee API');
                const response = await createEmployee(formDataPayload);
                console.log('Employee created successfully:', response);

                toast.success("Employee created successfully!", { duration: 3000 });
                navigate({ to: `/${identifier}/employees` });
            }
        } catch (err: any) {
            const error = err as AxiosError<any>;
            console.error("Form submission failed:", error);
            console.error("Error response:", error.response?.data);

            const responseMessage = error.response?.data?.message || "Something went wrong while submitting the form.";
            const fieldErrors = error.response?.data?.errors;

            if (fieldErrors && typeof fieldErrors === 'object') {
                console.log('Field errors:', fieldErrors);
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === 'string');

                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg, { duration: 3000 }));
                } else {
                    toast.error(responseMessage, { duration: 3000 });
                }
            } else {
                toast.error(responseMessage, { duration: 3000 });
            }
        } finally {
            setLoading(false);
        }
    };
    const submitButtonLabel = loading
        ? "Saving..."
        : currentEmployeeId
            ? "Update"
            : "Submit";

    const personalDetailsFields = [
        // Only include Employee ID field in add mode
        // ...(type === "edit" ? [{ label: "Employee ID", field: "employee_id", required: true }] : []),
        { label: "First Name", field: "first_name", required: false },
        { label: "Last Name", field: "last_name", required: false },
        { label: "Primary Email", field: "work_email", required: true },
        { label: "Secondary Email", field: "personal_email", required: false },
        { label: "Primary Number", field: "mobile_no", required: true },
        { label: "Secondary Number", field: "work_phone_no", required: false },
    ];

    if (loadingStatic) return <AddEmployeeSkeleton />;

    return (
        <form className="space-y-6 py-4" onSubmit={handleSubmit} noValidate>
            <section className="px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">
                    Login Details
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>
                            User Name<span className="text-destructive">*</span>
                        </Label>
                        <Input
                            placeholder="Enter User Name"
                            value={formData.username}
                            onChange={(e) => handleChange("username", e.target.value)}
                            aria-invalid={!!errors.username}
                            aria-describedby="username-error"
                        />
                        {errors.username && (
                            <p
                                id="username-error"
                                className="flex items-center gap-1 text-xs text-destructive mt-1"
                            >
                                <AlertCircle className="w-4 h-4" />
                                {errors.username}
                            </p>
                        )}
                    </div>
                    {/* <div className="space-y-2">
                        <div className="flex items-center gap-1">
                            <Label>Password<span className="text-destructive">*</span></Label>
                        </div>
                        <div className="relative">
                            <Input
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter Password"
                                value={formData.password}
                                // onChange={e => handleChange("password", e.target.value)}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    handleChange("password", val);
                                    validateField("password", val);
                                }}
                                aria-invalid={!!errors.password}
                                aria-describedby="password-error"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(prev => !prev)}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>
                        {errors.password && (
                            <p id="password-error" className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-4 h-4" />
                                {errors.password}
                            </p>
                        )}
                    </div> */}

                    <div className="space-y-2">
                        <div className="flex items-center gap-1">
                            <Label>Password</Label>
                            {type != "edit" && <span className="text-destructive">*</span>}
                        </div>

                        <div className="relative">
                            <Input
                            type={showPassword ? "text" : "password"}
                            placeholder="Enter Password"
                            value={formData.password}
                            onChange={(e) => {
                                const val = e.target.value;
                                handleChange("password", val);
                                if (type != "edit") {
                                validateField("password", val);
                                }
                            }}
                            aria-invalid={type != "edit" && !!errors.password}
                            aria-describedby="password-error"
                            required={type != "edit"}
                            autoComplete={type != "edit" ? "off" : "new-password"}
                            />

                            <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 transform -translate-y-1/2"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                            </button>
                        </div>

                        {type != "edit" && errors.password && (
                            <p
                            id="password-error"
                            className="flex items-center gap-1 text-xs text-destructive mt-1"
                            >
                            <AlertCircle className="w-4 h-4" />
                            {errors.password}
                            </p>
                        )}
                        </div>

                </div>
            </section>

            <section className="px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">
                    Personal Details
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="flex flex-col md:flex-row gap-4 items-center md:items-start col-start-1 col-span-2">
                        <div className="relative w-16 h-16">
                            <Avatar className="w-16 h-16 rounded-full border bg-[#FFCC8A]">
                                <AvatarImage
                                    src={formData.profile_picture || "/images/formAvatar.png"}
                                    alt="Profile"
                                />
                            </Avatar>

                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute bottom-0 right-0 bg-white rounded-full p-1 shadow"
                            >
                                <Pencil className="w-4 h-4 text-gray-600" />
                                {formData.profile_picture && !removeProfile && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setRemoveProfile(true);
                                            setProfileFile(null);
                                            setFormData((prev) => ({ ...prev, profile_picture: "" }));
                                            if (fileInputRef.current) fileInputRef.current.value = "";
                                        }}
                                        className="absolute top-0 right-0 bg-white p-1 rounded-full shadow"
                                    >
                                        <X className="w-4 h-4 text-red-600" />
                                    </button>
                                )}
                            </button>
                        </div>

                        <div className="text-center md:text-left">
                            <p className="text-sm font-medium">
                                {formData.first_name || formData.last_name
                                    ? `${formData.first_name || ''} ${formData.last_name || ''}`.trim()
                                    : "Full Name"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {formData.work_email || formData.personal_email || "Email Address"}
                            </p>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png"
                            onChange={handleFileUpload}
                            className="hidden"
                        />
                    </div>

                    {personalDetailsFields.map(({ label, field, required }) => (
                        <div key={field} className={`space-y-2`}>
                            <Label>
                                {label}
                                {required && <span className="text-destructive">*</span>}
                            </Label>
                            {(field === "mobile_no" || field === "work_phone_no") ? (
                                <PhoneInput
                                    country={"in"}
                                    value={formData[field] || ""}
                                    onChange={(phone: string) => handleChange(field, phone)}
                                    inputProps={{
                                        name: field,
                                        required,
                                        autoFocus: false,
                                    }}
                                    containerClass="w-full"
                                    inputClass="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300"
                                    buttonClass="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white"
                                    dropdownClass="overflow-auto top-8"
                                    enableSearch={true}
                                />
                            ) : (
                                <Input
                                    placeholder={`Enter ${label}`}
                                    value={formData[field as keyof typeof formData] || ""}
                                    onChange={(e) => handleChange(field, e.target.value)}
                                    disabled={field === "employee_id" && type === "edit"}
                                    aria-invalid={!!errors[field]}
                                    aria-describedby={`${field}-error`}
                                    maxLength={50}
                                    minLength={5}

                                />
                            )}
                            {errors[field] && (
                                <p
                                    id={`${field}-error`}
                                    className="flex items-center gap-1 text-xs text-destructive mt-1"
                                >
                                    <AlertCircle className="w-4 h-4" />
                                    {errors[field]}
                                </p>
                            )}
                        </div>
                    ))}
                    <div className="space-y-2">
                        <Label>
                            Country<span className="text-destructive"></span>
                        </Label>
                        <Select
                            value={formData.country}
                            open={countrySelectOpen}
                            onOpenChange={(open) => {
                                setCountrySelectOpen(open);
                                if (!open) {
                                    setCountrySearchTerm(''); // Clear search when dropdown closes
                                }
                            }}
                            onValueChange={(val) => {
                                handleChange("country", val);
                                setSelectedCountryId(val);
                                setCountrySearchTerm('');
                                setCountrySelectOpen(false);
                            }}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Country" />
                            </SelectTrigger>
                            <SelectContent side="bottom">
                                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                                    <input
                                        className="w-full border rounded p-1 text-sm"
                                        placeholder="Search..."
                                        value={countrySearchTerm}
                                        onChange={(e) => {
                                            e.stopPropagation();
                                            setCountrySearchTerm(e.target.value);
                                        }}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => {
                                            e.stopPropagation();
                                            if (e.key === 'Escape') {
                                                setCountrySelectOpen(false);
                                            }
                                        }}
                                        onFocus={(e) => e.stopPropagation()}
                                        autoFocus={false}
                                    />
                                </div>
                                {filteredCountries.length > 0 ? (
                                    filteredCountries.map((c) => (
                                        <SelectItem key={c.value} value={c.value}>
                                            {c.label}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="px-4 py-2 text-muted-foreground text-sm">No data found</div>
                                )}
                            </SelectContent>
                        </Select>
                        {errors.country && (
                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-4 h-4" />
                                {errors.country}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label>
                            State<span className="text-destructive"></span>
                        </Label>
                        <Select
                            value={formData.state}
                            open={stateSelectOpen}
                            onOpenChange={(open) => {
                                setStateSelectOpen(open);
                                if (!open) {
                                    setStateSearchTerm(''); // Clear search when dropdown closes
                                }
                            }}
                            onValueChange={(val) => {
                                handleChange("state", val);
                                setSelectedStateId(val);
                                setStateSearchTerm('');
                                setStateSelectOpen(false);
                            }}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select State" />
                            </SelectTrigger>
                            <SelectContent side="bottom">
                                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                                    <input
                                        className="w-full border rounded p-1 text-sm"
                                        placeholder="Search..."
                                        value={stateSearchTerm}
                                        onChange={(e) => {
                                            e.stopPropagation();
                                            setStateSearchTerm(e.target.value);
                                        }}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => {
                                            e.stopPropagation();
                                            if (e.key === 'Escape') {
                                                setStateSelectOpen(false);
                                            }
                                        }}
                                        onFocus={(e) => e.stopPropagation()}
                                        autoFocus={false}
                                    />
                                </div>
                                {filteredStates.length > 0 ? (
                                    filteredStates.map((s) => (
                                        <SelectItem key={s.value} value={s.value}>
                                            {s.label}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="px-4 py-2 text-muted-foreground text-sm">No data found</div>
                                )}
                            </SelectContent>
                        </Select>
                        {errors.state && (
                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-4 h-4" />
                                {errors.state}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label>
                            City<span className="text-destructive"></span>
                        </Label>
                        <Select
                            value={formData.city}
                            open={citySelectOpen}
                            onOpenChange={(open) => {
                                setCitySelectOpen(open);
                                if (!open) {
                                    setCitySearchTerm(''); // Clear search when dropdown closes
                                }
                            }}
                            onValueChange={(val) => {
                                handleChange("city", val);
                                setCitySearchTerm('');
                                setCitySelectOpen(false);
                            }}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select City" />
                            </SelectTrigger>
                            <SelectContent side="bottom">
                                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                                    <input
                                        className="w-full border rounded p-1 text-sm"
                                        placeholder="Search..."
                                        value={citySearchTerm}
                                        onChange={(e) => {
                                            e.stopPropagation();
                                            setCitySearchTerm(e.target.value);
                                        }}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        onKeyDown={(e) => {
                                            e.stopPropagation();
                                            if (e.key === 'Escape') {
                                                setCitySelectOpen(false);
                                            }
                                        }}
                                        onFocus={(e) => e.stopPropagation()}
                                        autoFocus={false}
                                    />
                                </div>
                                {filteredCities.length > 0 ? (
                                    filteredCities.map((c) => (
                                        <SelectItem key={c.value} value={c.value}>
                                            {c.label}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="px-4 py-2 text-muted-foreground text-sm">No data found</div>
                                )}
                            </SelectContent>
                        </Select>
                        {errors.city && (
                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-4 h-4" />
                                {errors.city}
                            </p>
                        )}
                    </div>

                    {/* <DatePickerField
                        placeholder="Select Date of Birth"
                        label="Date of Birth"
                        value={formData.dob}
                        onChange={(val) => handleChange("dob", val)}
                        error={errors.dob}
                        
                    /> */}

                    <div className="space-y-2">
                        <Label>
                            Address<span className="text-destructive"></span>
                        </Label>
                        <Textarea
                            placeholder="Enter Address"
                            value={formData.address}
                            onChange={(e) => handleChange("address", e.target.value)}
                            className={`resize-none h-10 w-full px-3 py-2 text-sm leading-tight `}
                            aria-invalid={!!errors.address}
                            aria-describedby="address-error"
                            maxLength={300}
                        />
                        {errors.address && (
                            <p
                                id="address-error"
                                className="flex items-center gap-1 text-xs text-destructive mt-1"
                            >
                                <AlertCircle className="w-4 h-4" />
                                {errors.address}
                            </p>
                        )}
                    </div>
                    <div className='space-y-2'>
                        <Label>Timezone</Label>
                        <Select
                            value={formData.timezone_id}
                            onValueChange={(val) => handleChange('timezone_id', val)}
                        >
                            <SelectTrigger className='w-full'>
                                <SelectValue placeholder='Choose Timezone' />
                            </SelectTrigger>
                            <SelectContent className='scrollbar-thin z-50 max-h-60 overflow-y-auto'>
                                {selectedTimeZone.map((time) => (
                                    <SelectItem key={time.id} value={time.id.toString()}>
                                        {time.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {errors.timezone && (
                            <p
                                id='timezone-error'
                                className='text-destructive mt-1 flex items-center gap-1 text-xs'
                            >
                                <AlertCircle className='h-4 w-4' />
                                {errors.timezone}
                            </p>
                        )}
                    </div>
                </div>
            </section>

            <section className="px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">
                    Work Details
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>
                            Job Title<span className="text-destructive"></span>
                        </Label>
                        <Input
                            placeholder="Enter Job Title"
                            value={formData.job_title}
                            onChange={(e) => handleChange("job_title", e.target.value)}
                            aria-invalid={!!errors.job_title}
                            aria-describedby="job_title-error"
                        />
                        {errors.job_title && (
                            <p
                                id="job_title-error"
                                className="flex items-center gap-1 text-xs text-destructive mt-1"
                            >
                                <AlertCircle className="w-4 h-4" />
                                {errors.job_title}
                            </p>
                        )}
                    </div>
                    <div className='space-y-2'>
                        <Label>Employee Role</Label>
                        <Select
                            value={formData.role_id}
                            onValueChange={(val) => handleChange('role_id', val)}
                        >
                            <SelectTrigger className='w-full'>
                                <SelectValue placeholder='Choose Employee Role' />
                            </SelectTrigger>
                            <SelectContent className='scrollbar-thin z-50 max-h-60 overflow-y-auto'>
                                {selectedRoleId.map((role) => (
                                    <SelectItem key={role.id} value={role.id.toString()}>
                                        {role.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </section>

            <section className="px-2 hidden">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">
                    Pay Details
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Salary Type</Label>
                        <Select
                            value={formData.salary_type}
                            onValueChange={(val) => handleChange("salary_type", val)}
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Salary Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectItem value="Monthly">Monthly</SelectItem>
                                    <SelectItem value="Hourly">Hourly</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Current Pay</Label>
                        <Input
                            placeholder="Enter Current Pay"
                            type="number"
                            inputMode="decimal"
                            step="any"
                            value={formData.current_pay}
                            onChange={e => handleChange('current_pay', e.target.value)}
                        />
                    </div>

                    <DatePickerField
                        placeholder="Select Salary Effective Date"
                        label="Salary Effective Date"
                        value={formData.salary_effective_date}
                        onChange={(val) => handleChange("salary_effective_date", val)}
                    />
                </div>
            </section>

            <section className="px-2 hidden">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">
                    Emergency Contact
                </h2>
                <div className="grid md:grid-cols-2 gap-6">
                    {[
                        { label: "First Name", field: "emergency_first_name" },
                        { label: "Last Name", field: "emergency_last_name" },
                        { label: "Email", field: "emergency_email" },
                        { label: "Mobile No", field: "emergency_mobile_no" },
                        { label: "Relationship", field: "emergency_relationship" },
                    ].map(({ label, field }) => (
                        <div className="space-y-2" key={field}>
                            <Label>{label}</Label>

                            {field === "emergency_mobile_no" ? (
                                <PhoneInput
                                    country={"in"}
                                    value={formData[field as keyof typeof formData] || ""}
                                    onChange={(phone: string) => handleChange(field, phone)}
                                    inputProps={{
                                        name: field,
                                        required: true,
                                        autoFocus: false,
                                    }}
                                    containerClass="w-full"
                                    // inputClass="w-full px-3 py-2 border border-gray-300 rounded text-sm"
                                    inputClass="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300"
                                    buttonClass="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white"
                                    dropdownClass="overflow-auto top-8"
                                    enableSearch={true}
                                />
                            ) : (
                                <Input
                                    placeholder={`Enter ${label}`}
                                    value={formData[field as keyof typeof formData]}
                                    onChange={(e) => handleChange(field, e.target.value)}
                                    aria-invalid={!!errors[field]}
                                    aria-describedby={`${field}-error`}
                                />
                            )}

                            {/* {errors[field] && (
                                <p
                                    id={`${field}-error`}
                                    className="flex items-center gap-1 text-xs text-destructive mt-1"
                                >
                                    <AlertCircle className="w-4 h-4" />
                                    {errors[field]}
                                </p>
                            )} */}
                        </div>
                    ))}
                </div>
            </section>

            <div className="flex justify-end gap-4">
                <Button
                    type="button"
                    variant="outline"
                    className="px-6 w-[155px] h-[48px]"
                    onClick={resetForm}
                    disabled={loading}
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    className="px-4 py-2  text-white rounded-md w-[155px] h-[48px] bg-[var(--crm-btn-color)]"
                    disabled={loading}
                >
                    {submitButtonLabel}
                </Button>
            </div>
        </form>
    );
}
