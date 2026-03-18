import React, { useEffect, useState, useMemo } from "react"
import { z } from "zod"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useNavigate, useParams } from "@tanstack/react-router"
import { AlertCircle, Eye, EyeOff, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { TFunction } from "i18next"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/ui/page-header"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { Main } from "@/components/layout/main"
import { useCreateCompany, useCompany, useUpdateCompany, useResellers } from "../hooks/useCompany"
import { useAuth } from "@/context/AuthContext"
import { CompanyCreatePayload } from "../api/companyApi"
import userPlaceholder from '@/assets/user.png';
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { parsePhoneNumberFromString, getCountries as getLibCountries, getCountryCallingCode } from 'libphonenumber-js';
import { useCategories, Category } from "@/lib/api"
import { useCompanyPhoneValidator } from "./validators"
import { getUserLocation } from "@/api/Employee"
import { useRef } from "react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { SearchableSelectField } from "@/components/searchable-dropdowns/SearchableSelectField"
import { countryPhoneRules } from "@/features/employees/add/phoneRules"
import { PhoneCountrySyncProvider } from "@/components/phone/PhoneCountrySync"
import { usePhoneCountrySyncField } from "@/components/phone/PhoneCountrySync"
//import { useQuery } from "@tanstack/react-query"
//import { getCompanyContacts, getCompanyLoginUrl } from "../api/companyApi"


export function AddCompanySkeleton() {
  return (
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
  )
}

const passwordRegex = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[!@#$%^&*])/;

export const createCompanySchema = (t: TFunction) =>
  z
    .object({
      name: z
        .string()
        .nonempty(t("company.form.validation.name_required", { defaultValue: "Company name is required" }))
        .min(3, t("company.form.validation.name_min", { defaultValue: "Company name must be at least 3 characters" }))
        .max(50, t("company.form.validation.name_max", { defaultValue: "Company name must be at most 50 characters" })),
      email: z
        .string()
        .trim()
        .min(1, t("company.form.validation.email_required", { defaultValue: "Company email address is required" }))
        .max(100, t("company.form.validation.email_max", { defaultValue: "Email must be less than 100 characters" }))
        .email(t("company.form.validation.email_required", { defaultValue: "Company email address is required" }))
        .email(t("company.form.validation.email_invalid", { defaultValue: "Company email address is invalid" }))
        .regex(
          /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/,
          t("company.form.validation.email_invalid", {
            defaultValue: "Company email address is invalid",
          })
        )
        .refine(
          (val) =>
            !val.startsWith(".") &&
            !val.endsWith(".") &&
            !val.includes(".."),
          {
            message: t("company.form.validation.email_invalid", {
              defaultValue: "Company email address is invalid",
            }),
          }
        )
        .transform((val) => val.toLowerCase()),
      phone: z
        .string()
        .nonempty(t("company.form.validation.phone_required", { defaultValue: "Phone number is required" }))
        .transform((val) => val.replace(/\D/g, "")),
      // .refine(
      //   (val) => val.length >= 7 && val.length <= 15,
      //   {
      //     message: t("company.form.validation.phone_length", {
      //       defaultValue: "Phone number must be between 7 and 15 digits",
      //     }),
      //   }
      // ),
      address: z
        .string()
        .nonempty(t("company.form.validation.address_required", { defaultValue: "Company address is required" }))
        .min(3, t("company.form.validation.address_min", { defaultValue: "Company address must be at least 3 characters" })),
      password: z
        .string()
        .max(50, t("company.form.validation.password_max", { defaultValue: "Password cannot exceed 50 characters" }))
        .optional()
        .refine(
          (val) => !val || passwordRegex.test(val),
          t("company.form.validation.password_strength", {
            defaultValue:
              "Password must contain at least one uppercase letter, one lowercase letter, and one special character",
          })
        ),
      confirmPassword: z.string().optional(),
      reseller: z.string().optional(),
      reseller_id: z.number().optional(),
      crm_type: z.string().optional(),
      contact_person: z
        .string()
        .nonempty(t("company.form.validation.contact_required", { defaultValue: "Contact person is required" }))
        .min(3, t("company.form.validation.contact_min", { defaultValue: "Contact person must be at least 3 characters" }))
        .max(50, t("company.form.validation.contact_max", { defaultValue: "Contact person must be at most 50 characters" })),
      status: z.string().optional(),
      timezone_id: z.number().optional(),

      logo: z
        .any()
        .optional()
        .refine(
          (file) => {
            if (!file || typeof file === "string") return true

            const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/gif"]
            return allowedTypes.includes(file.type)
          },
          { message: t("company.form.validation.logo_type", { defaultValue: "Logo must be a PNG, JPG, or GIF file" }) }
        )
        .refine(
          (file) => {
            if (!file || typeof file === "string") return true
            return file.size <= 2 * 1024 * 1024
          },
          { message: t("company.form.validation.logo_size", { defaultValue: "Logo size must not exceed 2MB" }) }
        ),
      favicon: z
        .any()
        .optional()
        .refine(
          (file) => {
            if (!file || typeof file === "string") return true
            const allowedTypes = ["image/png", "image/jpeg", "image/jpg", "image/x-icon", "image/vnd.microsoft.icon"]
            return allowedTypes.includes(file.type)
          },
          { message: t("company.form.validation.favicon_type", { defaultValue: "Favicon must be a PNG or ICO file" }) }
        )
        .refine(
          (file) => {
            if (!file || typeof file === "string") return true
            return file.size <= 512 * 1024
          },
          { message: t("company.form.validation.favicon_size", { defaultValue: "Favicon size must not exceed 512KB" }) }
        ),
    })
    .refine(
      (data) => !data.password || data.password === data.confirmPassword,
      {
        message: t("company.form.validation.password_match", { defaultValue: "Passwords do not match" }),
        path: ["confirmPassword"],
      }
    )

export const allowEmailCharacters =
  (value?: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedRegex = /^[A-Za-z0-9.@]$/;
    const isControlKey = [
      "Backspace",
      "Delete",
      "Tab",
      "ArrowLeft",
      "ArrowRight",
    ].includes(e.key);

    if (isControlKey) return;

    // Prevent space anywhere
    if (e.key === " ") {
      e.preventDefault();
      return;
    }

    // Allow only valid email characters
    if (!allowedRegex.test(e.key)) {
      e.preventDefault();
    }

    // Prevent multiple @
    if (e.key === "@" && value?.includes("@")) {
      e.preventDefault();
    }
  };

type CompanyFormValues = z.infer<ReturnType<typeof createCompanySchema>>

export const allowLettersOnly = (value: string | undefined) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  const isLetter = /^[A-Za-z0-9./\-&,'() ]$/.test(e.key);
  const isSpace = e.key === " ";
  const isControlKey = ["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key);
  if ((value?.length ?? 0) === 0 && isSpace) {
    e.preventDefault();
    return;
  }
  if (isControlKey) return;
  if (!isLetter && !isSpace) {
    e.preventDefault();
  }
};
export const preventLeadingSpace = (value?: string) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  if (["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key)) return;
  if ((value?.length ?? 0) === 0 && e.key === " ") {
    e.preventDefault();
  }
};

// ─── Top-level components ────────────────────────────────────────────────────
// Defined OUTSIDE AddCompanyForm so React never remounts them on re-render,
// which would cause focus loss after a single keystroke (phone) or broken
// hook calls (logo / favicon render props).

interface CompanyPhoneInputProps {
  field: any
  phoneIso: string
  setPhoneIso: (v: string) => void
  phoneCountryCode: string
  setPhoneCountryCode: (v: string) => void
  lastCountry: React.MutableRefObject<string | null>
  validatorError: string | undefined
  clearError: (field: string) => void
  handleChange: (field: string, value: any, label?: string) => void
  phonePlaceholder: string
  phoneLabel: string
  setFormDataVal: React.Dispatch<React.SetStateAction<any>>
}

function CompanyPhoneInput({
  field,
  phoneIso,
  setPhoneIso,
  phoneCountryCode,
  setPhoneCountryCode,
  lastCountry,
  validatorError,
  clearError,
  handleChange,
  phonePlaceholder,
  phoneLabel,
  setFormDataVal,
}: CompanyPhoneInputProps) {
  const syncField = usePhoneCountrySyncField({
    value: field.value || "",
    getLocalDialCode: () => phoneCountryCode,
    getLocalIsoCode: () => phoneIso,
    setLocalCountry: ({ dialCode, isoCode }) => {
      if (dialCode) setPhoneCountryCode(dialCode)
      if (isoCode) setPhoneIso(isoCode)
    },
    setValue: (nextValue) => field.onChange(nextValue),
    defaultCountry: phoneIso,
  })

  return (
    <PhoneInput
      country={(phoneIso || syncField.getSyncedCountryProp() || "in").toLowerCase()}
      enableSearch
      inputProps={{
        name: field.name,
        required: true,
        placeholder: phonePlaceholder,
        autoFocus: false,
      }}
      inputClass={`flex items-center border-2 border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90 ${validatorError ? 'ring-1 ring-destructive border-red-500 focus-within:ring-4 focus-visible:ring-red-500/30' : 'focus-within:ring-2 focus-within:ring-ring/90'}`}
      containerClass={`w-full ${validatorError ? "border-red-500 ring-1 ring-red-500 rounded-md" : ""}`}
      value={field.value}
      onChange={(phone: string, data: any) => {
        const isoCode = data?.countryCode || ""
        const dialCode = data?.dialCode || ""
        if (lastCountry.current && lastCountry.current !== isoCode) {
          clearError('phone')
        }
        lastCountry.current = isoCode

        let newPhoneValue = phone;
        if (isoCode) {
          const rules = countryPhoneRules[isoCode.toUpperCase()];
          if (rules) {
            const maxDigits = Array.isArray(rules) ? Math.max(...rules) : rules;
            const dialCodeLen = dialCode ? dialCode.length : 0;
            const cleanVal = phone.replace(/\D/g, "");
            if (cleanVal.length > dialCodeLen + maxDigits) {
              newPhoneValue = cleanVal.substring(0, dialCodeLen + maxDigits);
            }
          }
        }

        if (newPhoneValue !== phone) {
          field.onChange(phone)
          setTimeout(() => {
            field.onChange(newPhoneValue)
            setFormDataVal((prev: any) => ({ ...prev, phone: newPhoneValue }))
          }, 0)
        } else {
          field.onChange(newPhoneValue)
          setFormDataVal((prev: any) => ({ ...prev, phone: newPhoneValue }))
        }

        // field.onChange(newPhone)
        setPhoneIso(isoCode)
        setPhoneCountryCode(dialCode)
        syncField.onCountryChange({ isoCode, dialCode })
      }}
      onBlur={() => {
        handleChange('phone', field.value, phoneLabel)
      }}
    />
  )
}

// Extracted from the FormField render prop — hooks (useState/useEffect) cannot
// be called inside a plain render callback; they require a real component.
interface ImageUploadFieldProps {
  field: any
  formState: any
  altText: string
  label: string
  helpText: string
  fallback: string
}

function ImageUploadField({ field, formState, altText, label, helpText, fallback }: ImageUploadFieldProps) {
  const [filePreview, setFilePreview] = React.useState<string | null>(null)
  const isFile = field.value instanceof File
  const fieldError = formState.errors[field.name]

  React.useEffect(() => {
    if (isFile) {
      const url = URL.createObjectURL(field.value)
      setFilePreview(url)
      return () => URL.revokeObjectURL(url)
    } else {
      setFilePreview(null)
    }
  }, [field.value, isFile])

  const imageSrc = filePreview || field.value || fallback

  return (
    <div>
      <FormItem className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full overflow-hidden border flex items-center justify-center flex-shrink-0">
          <img src={imageSrc} alt={altText} className="object-cover w-full h-full" />
        </div>
        <div className="flex flex-col w-full">
          <FormLabel className="text-sm font-medium text-gray-800">{label}</FormLabel>
          <div className="flex items-center gap-2 mt-1 w-full">
            <label className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-gray-50 transition text-sm w-full justify-start bg-[#F1F1F1]">
              <Upload className="h-4 w-4" />
              Upload
              <input type="file" accept="image/*" onChange={(e) => field.onChange(e.target.files?.[0])} className="hidden" />
            </label>
            {field.value && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" onClick={() => field.onChange(null)} className="p-2 border rounded-md hover:bg-red-50 text-red-600 transition">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent><p>Remove</p></TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-1">{helpText}</p>
        </div>
      </FormItem>
      {fieldError && <FormMessage className="text-xs" />}
    </div>
  )
}
// ─────────────────────────────────────────────────────────────────────────────

const AddCompanyForm: React.FC = () => {
  const { id, identifier } = useParams({ strict: false }) as { id?: string; identifier: string }
  const isEditMode = id && id !== "add" ? Number(id) : null
  const navigate = useNavigate()
  const { t, i18n } = useTranslation()
  const { company } = useAuth()
  const { data: existingCompany, isLoading: loadingCompany } = useCompany(Number(id))
  const createCompanyMutation = useCreateCompany()
  const updateCompanyMutation = useUpdateCompany()

  const { data: categories = [], isLoading: isLoadingCategories, isError: isErrorCategories } = useCategories();

  const sortedCategories: Category[] = useMemo(() => {
    const allCategories = [...categories];

    // Add pseudo-categories if they don't exist in the data from API
    if (!allCategories.find(c => c.name === 'General')) {
      allCategories.push({ id: 'general', name: 'General', group: 'Basic' } as unknown as Category);
    }
    if (!allCategories.find(c => c.name === 'Home Builder')) {
      allCategories.push({ id: 'homeBuilder', name: 'Home Builder', group: 'Basic' } as unknown as Category);
    }

    return allCategories.sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
  }, [categories]);

  const { data: resellers = [], isLoading: isLoadingResellers, isError: isErrorResellers } = useResellers(i18n.language);
  // DEBUG: Check resellers data
  console.log("DATA DEBUG: Resellers loaded:", resellers.length, resellers);

  const [resellerSearchTerm, setResellerSearchTerm] = React.useState("")
  const filteredResellers = React.useMemo(() => {
    if (!resellerSearchTerm) return resellers
    return resellers.filter((r) => r.name.toLowerCase().includes(resellerSearchTerm.toLowerCase()))
  }, [resellerSearchTerm, resellers])

  // Get contacts
  // const { data: contacts = [], isLoading: isLoadingContacts } = useQuery({
  //   queryKey: ["companyContacts", id],
  //   queryFn: () => getCompanyContacts(Number(id)),
  //   enabled: !!isEditMode && !!id,
  // })

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(createCompanySchema(t)),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      address: "",
      password: "",
      confirmPassword: "",
      reseller: "",
      contact_person: "",
      crm_type: "",
      logo: null,
      favicon: null,
    },
  })

  const [phoneCountryCode, setPhoneCountryCode] = useState<string>('91')
  const [phoneIso, setPhoneIso] = useState<string>('in')
  const lastCountry = useRef<string | null>(null)
  // Validator hook for phone numbers
  const [formDataVal, setFormDataVal] = useState<any>({
    phone: '',
  })

  const { errors: validatorErrors, validateAll: validatePhoneForm, handleChange, clearError } = useCompanyPhoneValidator(
    formDataVal, setFormDataVal, phoneCountryCode, phoneIso
  )

  useEffect(() => {
    const detectUserCountry = async () => {
      // 1. If in Edit mode, only detect location if the phone is currently empty in the database
      if (isEditMode) {
        if (loadingCompany || existingCompany?.phone) return;
      }
      try {
        const data = await getUserLocation()
        if (data?.country) {
          const detectedCountry = data.country.iso_code?.toLowerCase() || 'in'
          setPhoneIso(detectedCountry)
          if (data.country.phone_code) {
            setPhoneCountryCode(String(data.country.phone_code).replace('+', ''))
          }
        }
      } catch (error) {
        // Silently fail country detection
      }
    }
    detectUserCountry()
  }, [isEditMode, loadingCompany, existingCompany])

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  // Track if form has been initialized for the current ID to prevent clearing
  const formInitialized = React.useRef(false);
  const lastIdRef = React.useRef(id);

  if (lastIdRef.current !== id) {
    formInitialized.current = false;
    lastIdRef.current = id;
  }

  useEffect(() => {
    if (isEditMode && existingCompany && !formInitialized.current) {

      const newValues = {
        name: existingCompany.name || "",
        email: existingCompany.email || "",
        phone: existingCompany.phone ? existingCompany.phone.toString() : "",
        address: existingCompany.address || "",
        reseller: existingCompany.reseller_id ? String(existingCompany.reseller_id) : "",
        reseller_id: existingCompany.reseller_id || undefined,
        crm_type: existingCompany.crm_type || "",
        contact_person: existingCompany.contact_person || "",
        status: existingCompany.status || "active",
        timezone_id: existingCompany.timezone_id || 1,
        logo: existingCompany.logo || null,
        favicon: existingCompany.favicon || null,
      };

      // Extract country and dial code from phone before reset
      if (existingCompany.phone) {
        const phoneStr = existingCompany.phone.toString();
        const handlePhonePrefill = (phoneNo: string, setIso: (v: string) => void, setCode: (v: string) => void) => {
          if (!phoneNo) return;
          try {
            const phoneWithPlus = phoneNo.startsWith('+') ? phoneNo : `+${phoneNo}`;
            const parsed = parsePhoneNumberFromString(phoneWithPlus);
            if (parsed?.country) {
              setIso(parsed.country.toLowerCase());
              setCode(parsed.countryCallingCode);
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
        handlePhonePrefill(phoneStr, setPhoneIso, setPhoneCountryCode);
      }
      form.reset(newValues);
      setFormDataVal({
        phone: existingCompany.phone ? existingCompany.phone.toString() : "",
      });
      formInitialized.current = true;
    }
  }, [existingCompany, isEditMode, form]);

  // 🔄 Force update Reseller value when options load (fixes "API delay" issue)
  useEffect(() => {
    if (isEditMode && existingCompany?.reseller_id && resellers.length > 0) {
      const targetValue = String(existingCompany.reseller_id);

      // Delay the check slightly to allow form reset/init to settle
      const timer = setTimeout(() => {
        const currentVal = form.getValues("reseller");
        if (!currentVal || currentVal !== targetValue) {
          form.setValue("reseller", targetValue);
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [resellers, existingCompany, isEditMode, form]);

  // 🔄 Force update Industry value when categories load
  // 🔄 Force update Industry value when categories load
  useEffect(() => {
    if (isEditMode && existingCompany?.crm_type && categories.length > 0) {
      const targetValue = existingCompany.crm_type;

      const timer = setTimeout(() => {
        const currentVal = form.getValues("crm_type");
        if (!currentVal || currentVal !== targetValue) {
          form.setValue("crm_type", targetValue);
        }
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [categories, existingCompany, isEditMode, form]);




  const onSubmit = async (data: CompanyFormValues) => {
    if (!validatePhoneForm()) {
      toast.error('Please fix the errors in the form.', { duration: 3000 })
      return
    }
    try {

      let payload: CompanyCreatePayload | FormData;

      if (data.logo instanceof File || data.favicon instanceof File) {
        // Create FormData for file upload
        const formData = new FormData();
        formData.append("name", data.name);
        formData.append("email", data.email);
        formData.append("phone", data.phone);
        formData.append("address", data.address);
        formData.append("identifier", data.name.toLowerCase().replace(/\s+/g, ""));
        formData.append("crm_type", data.crm_type || "default");
        formData.append("contact_person", data.contact_person);
        formData.append("status", "active");

        formData.append("reseller_id", String(data.reseller ? Number(data.reseller) : company?.reseller_id));
        if (data.password) formData.append("password", data.password);
        if (data.logo instanceof File) formData.append("logo", data.logo);
        if (data.favicon instanceof File) formData.append("favicon", data.favicon);
        payload = formData;
      } else {
        // Send as JSON when no file
        payload = {
          name: data.name,
          email: data.email,
          phone: data.phone,
          address: data.address,
          identifier: data.name.toLowerCase().replace(/\s+/g, ""),
          crm_type: data.crm_type || "default",
          contact_person: data.contact_person,
          status: "active",

          reseller_id: data.reseller && data.reseller !== "0" ? Number(data.reseller) : company?.reseller_id ?? null,
          password: data.password,
        };
      }

      // Create or Update
      if (isEditMode && id) {
        await updateCompanyMutation.mutateAsync({ id: Number(id), company: payload });
      } else {
        await createCompanyMutation.mutateAsync(payload);
        form.reset();
      }

      navigate({ to: `/${identifier}/company` });
    } catch (error: any) {
      const response = error?.response?.data;
      if (response?.errors) {
        Object.entries(response.errors).forEach(([field, messages]) => {
          form.setError(field as keyof CompanyFormValues, {
            type: "server",
            message: (messages as string[])[0],
          });
        });
        return;
      }
      toast.error(response?.message || t("common.operation_failed", { defaultValue: "Operation failed." }), { duration: 3000 });
    }
  };

  /* const handleViewCompany = async () => {
     try {
       if (!id) return
       const url = await getCompanyLoginUrl(Number(id))
       window.open(url, '_blank')
     } catch (_error) {
       toast.error(t("company.form.login_url_failed", { defaultValue: "Failed to get company login URL" }))
     }
   }
 */
  return (
    <>
      <PageHeader className="border-b" showBackButton backTo={`/${identifier}/company`}>
        <p className="text-lg font-semibold">
          {isEditMode
            ? t("company.form.title_edit", { defaultValue: "Edit Company" })
            : t("company.form.title_add", { defaultValue: "Add Company" })}
        </p>
      </PageHeader>

      <Main className="rounded-xl bg-white px-4 py-6">
        {isEditMode && loadingCompany ? (
          <AddCompanySkeleton />
        ) : (
          <>
            <div className='px-2 pr-4 pb-4 block sm:hidden'>
              <h1 className="text-lg md:text-lg lg:text-xl font-bold ">
                {isEditMode
                  ? t("company.form.title_edit", { defaultValue: "Edit Company" })
                  : t("company.form.title_add", { defaultValue: "Add Company" })}
              </h1>
            </div>
            <PhoneCountrySyncProvider initialIsoCode={phoneIso} initialDialCode={phoneCountryCode}>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-12 gap-6" noValidate autoComplete="off">
                  {/* 🔐 Autofill Trap Fields */}
                  <input type="text" name="fake-username" autoComplete="username" className="hidden" tabIndex={-1} />
                  <input type="password" name="fake-password" autoComplete="new-password" className="hidden" tabIndex={-1} />

                  <div className="col-span-12 grid grid-cols-12 gap-6">
                    {/* Main Info Column (8 cols in Edit, 12 cols in Add) */}
                    <div className={`col-span-12 ${isEditMode ? "md:col-span-12" : "md:col-span-12"} grid grid-cols-12 gap-6 content-start`}>

                      {/* Logo */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <FormField
                          control={form.control}
                          name="logo"
                          render={({ field, formState }) => (
                            <ImageUploadField
                              field={field}
                              formState={formState}
                              altText={t("company.form.logo_alt", { defaultValue: "Company Logo" })}
                              label={t("company.form.logo_label", { defaultValue: "Company Logo" })}
                              helpText={t("company.form.logo_help", { defaultValue: "Support PNG, JPG, GIF under 2MB." })}
                              fallback={userPlaceholder}
                            />
                          )}
                        />
                      </div>

                      {/* Favicon */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <FormField
                          control={form.control}
                          name="favicon"
                          render={({ field, formState }) => (
                            <ImageUploadField
                              field={field}
                              formState={formState}
                              altText={t("company.form.favicon_alt", { defaultValue: "Company Favicon" })}
                              label={t("company.form.favicon_label", { defaultValue: "Company Favicon" })}
                              helpText={t("company.form.favicon_help", { defaultValue: "Support PNG, JPG, GIF under 512KB." })}
                              fallback={userPlaceholder}
                            />
                          )}
                        />
                      </div>

                    </div>
                    <div className={`col-span-12 ${isEditMode ? "md:col-span-12" : "md:col-span-12"} grid grid-cols-12 gap-6 content-start`}>
                      {/* Reseller */}
                      {!company?.reseller_id && (
                        <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                          <FormField
                            control={form.control}
                            name="reseller"
                            render={({ field }) => {
                              console.log("RENDER DEBUG: Reseller Field", { value: field.value, type: typeof field.value });
                              return (
                                <FormItem>
                                  <FormLabel>{t("company.form.reseller_label", { defaultValue: "Reseller Name" })}</FormLabel>
                                  <FormControl>
                                    <Select
                                      key={resellers.length}
                                      value={field.value ? String(field.value) : ""}
                                      onValueChange={field.onChange}
                                      disabled={isLoadingResellers || isErrorResellers}
                                    >
                                      <SelectTrigger className="w-full [&>svg]:!text-black [&>svg]:opacity-100">
                                        <SelectValue placeholder={t("company.form.reseller_placeholder", { defaultValue: "Select Reseller" })} />
                                      </SelectTrigger>
                                      <SelectContent className="max-h-80 overflow-y-auto">
                                        {!isLoadingResellers && !isErrorResellers && resellers?.length > 0 && (
                                          <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                            <input type="text" placeholder={t("company.form.reseller_search", { defaultValue: "Search Reseller..." })} className="w-full px-2 py-1 border rounded" value={resellerSearchTerm} onChange={(e) => setResellerSearchTerm(e.target.value)} />
                                          </div>
                                        )}
                                        {isLoadingResellers && <SelectItem value="loading" disabled>{t("company.form.reseller_loading", { defaultValue: "Loading resellers..." })}</SelectItem>}
                                        {isErrorResellers && <SelectItem value="error" disabled>{t("company.form.reseller_error", { defaultValue: "Failed to load resellers" })}</SelectItem>}
                                        {!isLoadingResellers && !isErrorResellers && filteredResellers.length > 0
                                          ? filteredResellers.map((r) => <SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>)
                                          : !isLoadingResellers && !isErrorResellers && <SelectItem value="na" disabled>{t("company.form.reseller_empty", { defaultValue: "No resellers available" })}</SelectItem>}
                                      </SelectContent>
                                    </Select>
                                  </FormControl>
                                </FormItem>
                              )
                            }}
                          />
                        </div>
                      )}

                      {/* Company Name */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field, formState }) => {
                            const fieldError = formState.errors[field.name]
                            return (
                              <FormItem>
                                <FormLabel className="gap-1">{t("company.form.fields.name.label", { defaultValue: "Company Name" })} <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <Input placeholder={t("company.form.fields.name.placeholder", { defaultValue: "Enter Company Name" })} {...field} onKeyDown={allowLettersOnly(field.value)} />
                                </FormControl>
                                {fieldError && <FormMessage className="text-xs" />}
                              </FormItem>
                            )
                          }}
                        />
                      </div>

                      {/* Email */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <FormField
                          control={form.control}
                          name="email"
                          render={({ field, formState }) => {
                            const fieldError = formState.errors[field.name]
                            return (
                              <FormItem>
                                <FormLabel className="gap-1">{t("company.form.fields.email.label", { defaultValue: "Company Email" })} <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  {/* <Input type="email" placeholder={t("company.form.fields.email.placeholder", { defaultValue: "Enter Company Email" })} {...field} name="company_email" autoComplete="off" inputMode="email" disabled={!!isEditMode} className="disabled:bg-gray-300 disabled:text-black disabled:cursor-not-allowed" onKeyDown={preventLeadingSpace(field.value)} /> */}
                                  <Input
                                    type="email"
                                    placeholder={t("company.form.fields.email.placeholder", {
                                      defaultValue: "Enter Company Email",
                                    })}
                                    {...field}
                                    name="company_email"
                                    autoComplete="off"
                                    inputMode="email"
                                    disabled={!!isEditMode}
                                    className="disabled:bg-gray-300 disabled:text-black disabled:cursor-not-allowed"
                                    onKeyDown={allowEmailCharacters(field.value)}
                                    onBlur={(e) => {
                                      field.onChange(e.target.value.trim().toLowerCase());
                                    }}
                                  />
                                </FormControl>
                                {fieldError && <FormMessage className="text-xs" />}
                              </FormItem>
                            )
                          }}
                        />
                      </div>

                      {/* Contact Person */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <FormField
                          control={form.control}
                          name="contact_person"
                          render={({ field, formState }) => {
                            const fieldError = formState.errors[field.name]
                            return (
                              <FormItem>
                                <FormLabel className="gap-1">{t("company.form.fields.contact_person.label", { defaultValue: "Contact Person" })} <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <Input placeholder={t("company.form.fields.contact_person.placeholder", { defaultValue: "Enter Contact Person" })} {...field} onKeyDown={allowLettersOnly(field.value)} />
                                </FormControl>
                                {fieldError && <FormMessage className="text-xs" />}
                              </FormItem>
                            )
                          }}
                        />
                      </div>

                      {/* Phone */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <FormField
                          control={form.control}
                          name="phone"
                          render={({ field, formState }) => {
                            const fieldError = formState.errors[field.name]
                            return (
                              <FormItem>
                                <FormLabel className="gap-1">{t("company.form.fields.phone.label", { defaultValue: "Phone Number" })} <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <div className="flex flex-col gap-1 w-full relative">
                                    <CompanyPhoneInput
                                      field={field}
                                      phoneIso={phoneIso}
                                      setPhoneIso={setPhoneIso}
                                      phoneCountryCode={phoneCountryCode}
                                      setPhoneCountryCode={setPhoneCountryCode}
                                      lastCountry={lastCountry}
                                      validatorError={validatorErrors.phone}
                                      clearError={clearError}
                                      handleChange={handleChange}
                                      phonePlaceholder={t("company.form.fields.phone.placeholder", { defaultValue: "Enter Phone Number" })}
                                      phoneLabel={t("company.form.fields.phone.label", { defaultValue: "Phone Number" })}
                                      setFormDataVal={setFormDataVal}
                                    />
                                    {validatorErrors.phone && (
                                      <p className="text-destructive mt-1.5 flex items-start gap-1 text-xs">
                                        <AlertCircle className='h-4 w-4' />
                                        {validatorErrors.phone}
                                      </p>
                                    )}
                                  </div>
                                </FormControl>
                                {fieldError && <FormMessage className="text-xs" />}
                              </FormItem>
                            )
                          }}
                        />
                      </div>

                      {/* Address */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <FormField
                          control={form.control}
                          name="address"
                          render={({ field, formState }) => {
                            const fieldError = formState.errors[field.name]
                            return (
                              <FormItem>
                                <FormLabel className="gap-1">{t("company.form.fields.address.label", { defaultValue: "Company Address" })} <span className="text-red-500">*</span></FormLabel>
                                <FormControl>
                                  <Input placeholder={t("company.form.fields.address.placeholder", { defaultValue: "Enter Company Address" })} {...field} onKeyDown={preventLeadingSpace(field.value)} />
                                </FormControl>
                                {fieldError && <FormMessage className="text-xs" />}
                              </FormItem>
                            )
                          }}
                        />
                      </div>

                      {/* Industry */}
                      <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                        <SearchableSelectField
                          name="crm_type"
                          label={t("company.form.fields.industry.label", { defaultValue: "Industry" })}
                          placeholder={isLoadingCategories ? "Loading..." : "Select Industry"}
                          options={sortedCategories.map((cat) => ({
                            label: cat.name,
                            value: cat.id.toString(),
                          }))}
                          form={form}
                          loading={isLoadingCategories || isErrorCategories}
                        />
                      </div>

                      {/* Passwords */}
                      {!isEditMode && (
                        <>
                          <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                            <FormField
                              control={form.control}
                              name="password"
                              render={({ field, formState }) => {
                                const fieldError = formState.errors[field.name]
                                return (
                                  <FormItem>
                                    <FormLabel className="gap-1">{t("company.form.fields.password.label", { defaultValue: "Password" })} <span className="text-red-500">*</span></FormLabel>
                                    <FormControl>
                                      <div className="relative">
                                        <Input className="pr-10" type={showPassword ? "text" : "password"} placeholder={t("company.form.fields.password.placeholder", { defaultValue: "Enter Password" })} {...field} onKeyDown={preventLeadingSpace(field.value)} name="company_password" autoComplete="new-password" />
                                        <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute top-2.5 right-3 text-gray-500">
                                          {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                                        </button>
                                      </div>
                                    </FormControl>
                                    {fieldError && (
                                      <FormMessage className="text-xs" />
                                    )}
                                  </FormItem>
                                )
                              }}
                            />
                          </div>
                          <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                            <FormField
                              control={form.control}
                              name="confirmPassword"
                              render={({ field, formState }) => {
                                const fieldError = formState.errors[field.name]
                                return (
                                  <FormItem>
                                    <FormLabel className="gap-1">{t("company.form.fields.confirm_password.label", { defaultValue: "Confirm Password" })} <span className="text-red-500">*</span></FormLabel>
                                    <FormControl>
                                      <div className="relative">
                                        <Input className="pr-10" type={showConfirmPassword ? "text" : "password"} placeholder={t("company.form.fields.confirm_password.placeholder", { defaultValue: "Enter Confirm Password" })} {...field} onKeyDown={preventLeadingSpace(field.value)} name="company_confirm_password" autoComplete="new-password" />
                                        <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute top-2.5 right-3 text-gray-500">
                                          {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                                        </button>
                                      </div>
                                    </FormControl>
                                    {fieldError && (
                                      <FormMessage className="text-xs" />
                                    )}
                                  </FormItem>
                                )
                              }}
                            />
                          </div>
                        </>
                      )}

                      {/* Buttons (Staying in 8-col section for alignment) */}
                      <div className="col-span-12 mt-4 flex justify-end gap-3">
                        <Button type="reset" variant="outline" onClick={() => navigate({ to: `/${identifier}/company` })}>
                          {t("common.cancel", { defaultValue: "Cancel" })}
                        </Button>
                        <Button type="submit" disabled={form.formState.isSubmitting || createCompanyMutation.isPending || updateCompanyMutation.isPending}>
                          {isEditMode ? updateCompanyMutation.isPending ? t("common.updating", { defaultValue: "Updating..." }) : t("common.update", { defaultValue: "Update" }) : createCompanyMutation.isPending ? t("common.submitting", { defaultValue: "Submitting..." }) : t("common.submit", { defaultValue: "Submit" })}
                        </Button>
                      </div>
                    </div>

                    {/* Contacts Column (Right Side - 4 cols, only in Edit Mode) */}
                    {/*isEditMode && (
                  <div className="col-span-12 md:col-span-4 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-800 text-lg">Contacts</h3>
                      
                    </div>
                    
                    <div className="flex flex-col gap-3">
                      {isLoadingContacts ? (
                        <div className="text-sm text-gray-500 text-center py-4">Loading contacts...</div>
                      ) : contacts.length > 0 ? (
                        contacts.map((contact) => (
                          <div key={contact.id} className="flex items-center gap-3 p-3 border rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                             <div className="w-10 h-10 rounded-full bg-white border flex items-center justify-center overflow-hidden flex-shrink-0">
                                {contact.profile_picture ? (
                                  <img src={contact.profile_picture} alt={contact.name} className="w-full h-full object-cover" />
                                ) : (
                                  <span className="text-gray-500 font-bold text-sm">
                                    {contact.name.charAt(0).toUpperCase()}
                                  </span>
                                )}
                             </div>
                             <div className="flex flex-col overflow-hidden">
                                <span className="font-medium text-sm text-gray-900 truncate" title={contact.name}>{contact.name}</span>
                                <div className="flex flex-col gap-0.5">
                                   {contact.email && <span className="text-xs text-gray-500 truncate" title={contact.email}>{contact.email}</span>}
                                   {contact.phone && <span className="text-xs text-gray-500 truncate">{contact.phone}</span>}
                                </div>
                             </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-sm text-gray-500 italic text-center py-4 bg-gray-50 rounded-lg border border-dashed">
                          No recent contacts found
                        </div>
                      )}
                    </div>
                    
                    <Button type="button" variant="outline" size="sm" onClick={handleViewCompany} className="w-full gap-2 mt-2">
                        <ExternalLink className="h-4 w-4" />
                        {t("company.form.view_company", { defaultValue: "View Company" })}
                    </Button>
                  </div>
                )*/}
                  </div>
                </form>
              </Form>
            </PhoneCountrySyncProvider>
          </>
        )}
      </Main>
    </>
  )
}

export default AddCompanyForm