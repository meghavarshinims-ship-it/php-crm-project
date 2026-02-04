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
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select"
import { Main } from "@/components/layout/main"
import { useCreateCompany, useCompany, useUpdateCompany, useResellers } from "../hooks/useCompany"
import { useAuth } from "@/context/AuthContext"
import { CompanyCreatePayload } from "../api/companyApi"
import userPlaceholder from '@/assets/user.png';
import { PhoneInputField } from "@/features/contacts/ClientDetail/form-fields/ContactFormFields"
import { useCategories, Category } from "@/lib/api"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"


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
        .email(t("company.form.validation.email_required", { defaultValue: "Company email address is required" }))
        .email(t("company.form.validation.email_invalid", { defaultValue: "Company email address is invalid" })),
      phone: z
        .string()
        .nonempty(t("company.form.validation.phone_required", { defaultValue: "Phone number is required" }))
        .transform((val) => val.replace(/\D/g, ""))
        .refine(
          (val) => val.length >= 7 && val.length <= 15,
          {
            message: t("company.form.validation.phone_length", {
              defaultValue: "Phone number must be between 7 and 15 digits",
            }),
          }
        ),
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

type CompanyFormValues = z.infer<ReturnType<typeof createCompanySchema>>

export const allowLettersOnly = (value: string | undefined) => (e: React.KeyboardEvent<HTMLInputElement>) => {
  const isLetter = /^[A-Za-z0-9]$/.test(e.key);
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

  const groupedCategories: Record<string, Category[]> = useMemo(() => {
    return categories.reduce((acc, cat) => {
      if (!acc[cat.group]) acc[cat.group] = [];
      acc[cat.group].push(cat);
      return acc;
    }, {} as Record<string, Category[]>);
  }, [categories]);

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
      crm_type: "default",
      logo: null,
      favicon: null,
    },
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  useEffect(() => {
    if (isEditMode && existingCompany) {
      form.reset({
        name: existingCompany.name || "",
        email: existingCompany.email || "",
        phone: existingCompany.phone || "",
        address: existingCompany.address || "",
        reseller_id: existingCompany.reseller_id || undefined,
        crm_type: existingCompany.crm_type || "default",
        contact_person: existingCompany.contact_person || "",
        status: existingCompany.status || "active",
        timezone_id: existingCompany.timezone_id || 1,
        logo: existingCompany.logo || null,
        favicon: existingCompany.favicon || null,
      });
    }
  }, [existingCompany, isEditMode, form]);

  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === 'crm_type') {
        console.log('CRM Type changed:', value.crm_type);
      }
    });
    return () => subscription.unsubscribe();
  }, [form.watch]);


  const onSubmit = async (data: CompanyFormValues) => {
    try {
      console.log('Submitting form with CRM Type:', data.crm_type);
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
        formData.append("timezone_id", "1");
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
          timezone_id: 1,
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
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-12 gap-6" noValidate autoComplete="off">
              {/* 🔐 Autofill Trap Fields (Chrome will autofill these instead) */}
              <input
                type="text"
                name="fake-username"
                autoComplete="username"
                className="hidden"
                tabIndex={-1}
              />
              <input
                type="password"
                name="fake-password"
                autoComplete="new-password"
                className="hidden"
                tabIndex={-1}
              />
              <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                <FormField
                  control={form.control}
                  name="logo"
                  render={({ field, formState }) => {
                    const [filePreview, setFilePreview] = React.useState<string | null>(null);
                    const isFile = field.value instanceof File;
                    const fieldError = formState.errors[field.name];
                    // Generate preview for uploaded file and cleanup object URL
                    React.useEffect(() => {
                      if (isFile) {
                        const url = URL.createObjectURL(field.value);
                        setFilePreview(url);

                        return () => URL.revokeObjectURL(url); // cleanup
                      } else {
                        setFilePreview(null);
                      }
                    }, [field.value, isFile]);

                    // Final image source: uploaded file > existing URL > placeholder
                    const imageSrc = filePreview || field.value || userPlaceholder;

                    return (
                      <div>
                        <FormItem className="flex items-center gap-4">
                          {/* Image Preview */}
                          <div className="w-12 h-12 rounded-full overflow-hidden border flex items-center justify-center flex-shrink-0">
                            <img
                              src={imageSrc}
                              alt={t("company.form.logo_alt", { defaultValue: "Company Logo" })}
                              className="object-cover w-full h-full"
                            />
                          </div>

                          <div className="flex flex-col w-full">
                            <FormLabel className="text-sm font-medium text-gray-800">
                              {t("company.form.logo_label", { defaultValue: "Company Logo" })}
                            </FormLabel>

                            {/* Upload + Remove */}
                            <div className="flex items-center gap-2 mt-1 w-full">
                              {/* Upload Button */}
                              <label className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-gray-50 transition text-sm w-full justify-start bg-[#F1F1F1]">
                                <Upload className="h-4 w-4" />
                                {t("common.upload", { defaultValue: "Upload" })}
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => field.onChange(e.target.files?.[0])}
                                  className="hidden"
                                />
                              </label>

                              {/* Remove Button */}
                              {field.value && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <button
                                        type="button"
                                        onClick={() => field.onChange(null)}
                                        className="p-2 border rounded-md hover:bg-red-50 text-red-600 transition"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Remove</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              {t("company.form.logo_help", { defaultValue: "Support PNG, JPG, GIF under 2MB." })}
                            </p>
                          </div>
                        </FormItem>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500 mt-1">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs" />
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
              </div>

              <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                <FormField
                  control={form.control}
                  name="favicon"
                  render={({ field, formState }) => {
                    const [filePreview, setFilePreview] = React.useState<string | null>(null);
                    const isFile = field.value instanceof File;
                    const fieldError = formState.errors[field.name];
                    // Generate preview for uploaded file and cleanup object URL
                    React.useEffect(() => {
                      if (isFile) {
                        const url = URL.createObjectURL(field.value);
                        setFilePreview(url);

                        return () => URL.revokeObjectURL(url); // cleanup
                      } else {
                        setFilePreview(null);
                      }
                    }, [field.value, isFile]);

                    // Final image source: uploaded file > existing URL > placeholder
                    const imageSrc = filePreview || field.value || userPlaceholder;

                    return (
                      <div>
                        <FormItem className="flex items-center gap-4">
                          {/* Image Preview */}
                          <div className="w-12 h-12 rounded-full overflow-hidden border flex items-center justify-center flex-shrink-0">
                            <img
                              src={imageSrc}
                              alt={t("company.form.favicon_alt", { defaultValue: "Company Favicon" })}
                              className="object-cover w-full h-full"
                            />
                          </div>

                          <div className="flex flex-col w-full">
                            <FormLabel className="text-sm font-medium text-gray-800">
                              {t("company.form.favicon_label", { defaultValue: "Company Favicon" })}
                            </FormLabel>

                            {/* Upload + Remove */}
                            <div className="flex items-center gap-2 mt-1 w-full">
                              {/* Upload Button */}
                              <label className="inline-flex items-center gap-1 px-3 py-1.5 border rounded-md cursor-pointer hover:bg-gray-50 transition text-sm w-full justify-start bg-[#F1F1F1]">
                                <Upload className="h-4 w-4" />
                                {t("common.upload", { defaultValue: "Upload" })}
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => field.onChange(e.target.files?.[0])}
                                  className="hidden"
                                />
                              </label>

                              {/* Remove Button */}
                              {field.value && (
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <button
                                        type="button"
                                        onClick={() => field.onChange(null)}
                                        className="p-2 border rounded-md hover:bg-red-50 text-red-600 transition"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </TooltipTrigger>
                                  <TooltipContent>
                                    <p>Remove</p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-1">
                              {t("company.form.favicon_help", {
                                defaultValue: "Support PNG, JPG, GIF under 512KB.",
                              })}
                            </p>
                          </div>
                        </FormItem>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500 mt-1">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs" />
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
              </div>


              {/* Reseller */}
              {!company?.reseller_id && (
                <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                  <FormField
                    control={form.control}
                    name="reseller"
                    render={({ field }) => {
                      const { data: resellers = [], isLoading, isError } = useResellers(i18n.language);
                      const [searchTerm, setSearchTerm] = React.useState("")

                      const filteredResellers = React.useMemo(() => {
                        if (!searchTerm) return resellers
                        return resellers.filter((r) =>
                          r.name.toLowerCase().includes(searchTerm.toLowerCase())
                        )
                      }, [searchTerm, resellers])

                      return (
                        <FormItem>
                          <FormLabel>
                            {t("company.form.reseller_label", { defaultValue: "Reseller Name" })}
                          </FormLabel>
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange} disabled={isLoading || isError}>
                              <SelectTrigger className="w-full">
                                <SelectValue
                                  placeholder={t("company.form.reseller_placeholder", { defaultValue: "Select Reseller" })}
                                />
                              </SelectTrigger>

                              <SelectContent className="max-h-80 overflow-y-auto">
                                {/* Sticky Search Input */}
                                {!isLoading && !isError && resellers?.length > 0 && (
                                  <div className="sticky top-[-5px] z-10 bg-white px-2 pt-1 pb-2 border-b">
                                    <input
                                      type="text"
                                      placeholder={t("company.form.reseller_search", { defaultValue: "Search Reseller..." })}
                                      className="w-full px-2 py-1 border rounded"
                                      value={searchTerm}
                                      onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                  </div>
                                )}
                                {isLoading && (
                                  <SelectItem value="loading" disabled>
                                    {t("company.form.reseller_loading", { defaultValue: "Loading resellers..." })}
                                  </SelectItem>
                                )}
                                {isError && (
                                  <SelectItem value="error" disabled>
                                    {t("company.form.reseller_error", { defaultValue: "Failed to load resellers" })}
                                  </SelectItem>
                                )}

                                {!isLoading && !isError && filteredResellers.length > 0
                                  ? filteredResellers.map((r) => (
                                    <SelectItem key={r.id} value={String(r.id)}>
                                      {r.name}
                                    </SelectItem>
                                  ))
                                  : !isLoading && !isError && (
                                    <SelectItem value="na" disabled>
                                      {t("company.form.reseller_empty", { defaultValue: "No resellers available" })}
                                    </SelectItem>
                                  )}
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
                        <FormLabel className="gap-1">
                          {t("company.form.fields.name.label", { defaultValue: "Company Name" })} <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t("company.form.fields.name.placeholder", { defaultValue: "Enter Company Name" })}
                            {...field}
                            onKeyDown={allowLettersOnly(field.value)}
                          />
                        </FormControl>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs" />
                          </div>
                        )}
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
                        <FormLabel className="gap-1">
                          {t("company.form.fields.email.label", { defaultValue: "Company Email" })} <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder={t("company.form.fields.email.placeholder", { defaultValue: "Enter Company Email" })}
                            {...field}
                            name="company_email"
                            autoComplete="off"
                            inputMode="email"
                            disabled={!!isEditMode}
                            className="disabled:bg-gray-300 disabled:text-black disabled:cursor-not-allowed"
                            onKeyDown={preventLeadingSpace(field.value)}
                          />
                        </FormControl>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs" />
                          </div>
                        )}
                      </FormItem>
                    )
                  }}
                />
              </div>


              {/* Contact Person (Added Field) */}
              <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                <FormField
                  control={form.control}
                  name="contact_person"
                  render={({ field, formState }) => {
                    const fieldError = formState.errors[field.name]
                    return (
                      <FormItem>
                        <FormLabel className="gap-1">
                          {t("company.form.fields.contact_person.label", { defaultValue: "Contact Person" })} <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t("company.form.fields.contact_person.placeholder", {
                              defaultValue: "Enter Contact Person",
                            })}
                            {...field}
                            onKeyDown={allowLettersOnly(field.value)}
                          />
                        </FormControl>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs" />
                          </div>
                        )}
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
                        <FormControl>
                          <PhoneInputField
                            {...(field as any)}
                            control={form.control as any}
                            label={
                              <span className="gap-1">
                                {t("company.form.fields.phone.label", { defaultValue: "Phone Number" })}{" "}
                                <span className="text-red-500">*</span>
                              </span>
                            }
                            placeholder={t("company.form.fields.phone.placeholder", { defaultValue: "Enter Contact Number" })}
                          />
                        </FormControl>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs" />
                          </div>
                        )}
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
                        <FormLabel className="gap-1">
                          {t("company.form.fields.address.label", { defaultValue: "Company Address" })} <span className="text-red-500">*</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={t("company.form.fields.address.placeholder", {
                              defaultValue: "Enter Company Address",
                            })}
                            {...field}
                            onKeyDown={preventLeadingSpace(field.value)}
                          />
                        </FormControl>
                        {fieldError && (
                          <div className="flex items-center gap-1 text-red-500">
                            <AlertCircle className="h-4 w-4 flex-shrink-0" />
                            <FormMessage className="text-xs" />
                          </div>
                        )}
                      </FormItem>
                    )
                  }}
                />
              </div>


              {/* Industry (crm_type) */}
              <div className="col-span-12 sm:col-span-6 md:col-span-6 lg:col-span-4">
                <FormField
                  control={form.control}
                  name="crm_type"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>
                        {t("company.form.fields.industry.label", { defaultValue: "Industry" })}
                      </FormLabel>
                      <FormControl>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className="data-[size=default]:h-[36px] w-full border rounded-md focus:outline-none  transition-colors">
                            <SelectValue
                              placeholder={
                                isLoadingCategories
                                  ? "Loading categories..."
                                  : isErrorCategories
                                    ? "Error loading categories"
                                    : t("company.form.fields.industry.placeholder", { defaultValue: "Select Industry" })
                              }
                            />
                          </SelectTrigger>
                          <SelectContent className="w-full max-h-80 overflow-y-auto">
                            <SelectItem value="default">
                              {t("company.form.fields.industry.general", { defaultValue: "General" })}
                            </SelectItem>
                            <SelectItem value="homeBuilder">
                              {t("company.form.fields.industry.home_builder", { defaultValue: "Home Builder" })}
                            </SelectItem>

                            {isErrorCategories && <SelectItem value="error" disabled>Error loading categories</SelectItem>}

                            {!isLoadingCategories &&
                              Object.entries(groupedCategories).map(([groupName, items]) => (
                                <SelectGroup key={groupName}>
                                  <SelectLabel>{groupName}</SelectLabel>
                                  {items.map((cat) => (
                                    <SelectItem key={cat.id} value={cat.id.toString()}>
                                      {cat.name}
                                    </SelectItem>
                                  ))}
                                </SelectGroup>
                              ))}
                            {/* {!isLoadingCategories && categories.length === 0 && (
                              <SelectItem value="default" disabled>No categories available</SelectItem>
                            )} */}
                          </SelectContent>
                        </Select>
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>

              {/* Passwords only in Add mode */}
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
                            <FormLabel className="gap-1">
                              {t("company.form.fields.password.label", { defaultValue: "Password" })} <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  className="pr-10"
                                  type={showPassword ? "text" : "password"}
                                  placeholder={t("company.form.fields.password.placeholder", { defaultValue: "Enter Password" })}
                                  {...field}
                                  onKeyDown={preventLeadingSpace(field.value)}
                                  name="company_password"
                                  autoComplete="new-password"
                                />
                                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute top-2.5 right-3 text-gray-500">
                                  {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                                </button>
                              </div>
                            </FormControl>
                            {fieldError && (
                              <div className="flex items-center gap-1 text-red-500 ">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs" />
                              </div>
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
                            <FormLabel className="gap-1">
                              {t("company.form.fields.confirm_password.label", { defaultValue: "Confirm Password" })} <span className="text-red-500">*</span>
                            </FormLabel>
                            <FormControl>
                              <div className="relative">
                                <Input
                                  className="pr-10"
                                  type={showConfirmPassword ? "text" : "password"}
                                  placeholder={t("company.form.fields.confirm_password.placeholder", { defaultValue: "Confirm Password" })}
                                  {...field}
                                  onKeyDown={preventLeadingSpace(field.value)}
                                  name="company_confirm_password"
                                  autoComplete="new-password"
                                />
                                <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute top-2.5 right-3 text-gray-500">
                                  {showConfirmPassword ? <Eye size={18} /> : <EyeOff size={18} />}
                                </button>
                              </div>
                            </FormControl>
                            {fieldError && (
                              <div className="flex items-center gap-1 text-red-500">
                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                <FormMessage className="text-xs" />
                              </div>
                            )}
                          </FormItem>
                        )
                      }}
                    />
                  </div>
                </>
              )}

              {/* Buttons */}
              <div className="col-span-12 mt-4 flex justify-end gap-3">
                <Button type="reset" variant="outline" onClick={() => navigate({ to: `/${identifier}/company` })}>
                  {t("common.cancel", { defaultValue: "Cancel" })}
                </Button>
                <Button
                  type="submit"
                  disabled={
                    form.formState.isSubmitting ||
                    createCompanyMutation.isPending ||
                    updateCompanyMutation.isPending
                  }
                >
                  {isEditMode
                    ? updateCompanyMutation.isPending
                      ? t("common.updating", { defaultValue: "Updating..." })
                      : t("common.update", { defaultValue: "Update" })
                    : createCompanyMutation.isPending
                      ? t("common.submitting", { defaultValue: "Submitting..." })
                      : t("common.submit", { defaultValue: "Submit" })}
                </Button>
              </div>
            </form>
          </Form>
          </>
        )}
      </Main>
    </>
  )
}

export default AddCompanyForm
