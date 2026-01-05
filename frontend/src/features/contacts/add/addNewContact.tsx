import React, { useState, useRef, ChangeEvent, useEffect } from 'react'
import { AxiosError } from 'axios'
import {
  useForm,
  useFormContext,
  Controller,
} from 'react-hook-form'
import type { FieldError } from 'react-hook-form'
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
import { Contact } from '@/types/contact'
import { AlertCircle, Loader2, Upload } from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { getEmployees } from '@/api/Opportunity'
import { useTranslation } from "react-i18next"
import {
  createContact,
} from '@/api/contact'
import { usePermissionStore } from '@/stores/permissionStore'
import { toast } from '@/lib/toast-utils'
import { useAuth } from '@/context/AuthContext'
import { Avatar, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { Separator } from '@/components/ui/separator'
import { Card } from '@/components/ui/card'
import { InputField } from '../form/InputField'
import { SelectField } from '../form/SelectField'
import { getUserLocation } from '@/api/Employee'
import { DatePickerDOB } from '../components/datePickerContact'
import { getCustomFieldsMeta } from '@/features/custom-fields/api/custom-fields.api'
import { CustomField } from '@/features/custom-fields/types/custom-fields.types'
import { CheckboxField } from '../form/CheckboxField'
import { MultiSelectField } from '../form/Multiselect'

interface PhoneInputFieldProps {
  name: string
  label: string
  placeholder?: string
  onCountryCodeChange?: (countryCode: string) => void
  required?: boolean
}

export const PhoneInputField: React.FC<PhoneInputFieldProps> = ({
  name,
  label,
  placeholder,
  onCountryCodeChange,
  required = false,
}) => {
  const { control } = useFormContext()
  const [defaultCountry, setDefaultCountry] = useState<string>('in')
  const { t } = useTranslation()

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const resp = await fetch('https://ipinfo.io/json')
        const data = await resp.json()
        if (data?.country) {
          const detected = String(data.country).toLowerCase()
          setDefaultCountry(detected || 'in')
          if (data?.country_calling_code) {
            const dial = String(data.country_calling_code).replace('+', '')
            onCountryCodeChange?.(dial)
          }
        }
      } catch {
        console.warn('IP-based detection failed, falling back to server location')
      }
    }
    detectUserCountry()
  }, [onCountryCodeChange])

  useEffect(() => {
    getUserLocation().then((res) => {
      if (res?.country?.phone_code) {
        onCountryCodeChange?.(String(res.country.phone_code))
      }
      if (res?.country?.iso2) {
        setDefaultCountry(res.country.iso2.toLowerCase())
      }
    })
  }, [onCountryCodeChange])

  return (
    <div className='relative w-full gap-2'>
      <div className='flex items-center'>
        <label className='mb-2 text-sm font-semibold text-black'>{label}</label>
        {required && <span className='text-destructive'> *</span>}
      </div>
      <Controller
        control={control}
        name={name}
        rules={{
          required: required ? t('common.phone_no_required') : false,
          validate: (value) => {
            if (!value) return true
            const phoneRegex = /^[0-9]{7,15}$/
            return (
              phoneRegex.test(value.replace(/\D/g, '')) ||
              t('common.invalid_phone_number')
            )
          },
        }}
        render={({ field, fieldState }) => (
          <>
            <div>
              <PhoneInput
                country={defaultCountry}
                value={field.value || ''}
                onChange={(phone: string, data: any) => {
                  field.onChange(phone)
                  if (data?.dialCode) {
                    onCountryCodeChange?.(data.dialCode)
                  }
                }}
                inputClass='flex items-center border border-gray-300 rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-ring/90'
                buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
                dropdownClass='overflow-auto top-8'
                inputStyle={{ width: '100% !important' }}
                containerClass='w-full'
                containerStyle={{ width: '100%' }}
                inputProps={{
                  name,
                  placeholder,
                  autoFocus: false,
                }}
                enableSearch
              />
            </div>
            {fieldState.error && (
              <div className='text-destructive absolute bottom-[-20px] flex items-center gap-1 text-[12px]'>
                <AlertCircle className='h-4 w-4' />
                <span>{fieldState.error.message}</span>
              </div>
            )}
          </>
        )}
      />
    </div>
  )
}

type Employee = {
  id: number
  username: string
  employee_id: string
}

function AddContact(): React.ReactElement {
  const { identifier } = useParams({ strict: false })
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profileImage, setProfileImage] = useState<string>(
    '/images/formAvatar.png'
  )
  const [hasCustomImage, setHasCustomImage] = useState<boolean>(false)
  const [employees, setEmployees] = useState<Employee[]>([])
  const permission = usePermissionStore((state) => state.industryType)
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const [customFields, setCustomFields] = useState<CustomField[]>([])
  const [openDropdown, setOpenDropdown] = useState<any>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const fetchCustomFields = async () => {
      try {
        const response: any = await getCustomFieldsMeta({ type: 'contact' })
        if (response?.data) {
          setCustomFields(response.data)
        }
      } catch (err) {
        console.error('Failed to load custom fields:', err)
      }
    }
    fetchCustomFields()
  }, [i18n.language])

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await getEmployees(i18n.language)
        setEmployees(data)
        if (data && data.length > 0 && !form.getValues('custom_fields.owner_id')) {
          form.setValue(
            'custom_fields.owner_id',
            permission !== 'homeBuilder'
              ? String(user?.id)
              : data[0].id.toString(),
            { shouldValidate: true }
          )
        }
      } catch (error) {
        console.error('Failed to fetch employees', error)
      }
    }
    fetchEmployees()
  }, [i18n.language, permission, user?.id])

  const form = useForm<Contact>({
    defaultValues: {
      profilePicture: null,
      custom_fields: {} as Record<string, any>,
    },
    mode: 'onChange',
  })

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error(t("common.validation_logo_size"))
        return
      }
      form.setValue('profilePicture', file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setProfileImage(reader.result as string)
        setHasCustomImage(true)
      }
      reader.readAsDataURL(file)
    }
  }

  const removeProfilePicture = (): void => {
    setProfileImage('/images/formAvatar.png')
    setHasCustomImage(false)
    form.setValue('profilePicture', null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const onSubmit = async (data: Contact): Promise<void> => {
    setIsSubmitting(true)
    try {
      const formData = new FormData()
      if (data.profilePicture) {
        formData.append('profile_picture', data.profilePicture);
      }
      Object.entries(data.custom_fields || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          if (Array.isArray(value)) {
            value.forEach((v) => formData.append(`${key}[]`, v))
          } else {
            formData.append(key, value.toString())
          }
        }
      })
      formData.append('is_email_verified', '1')
      formData.append('is_business_email_verified', '1')

      await createContact(formData)
      toast.success(t('common.contact_created_success'), { duration: 3000 })
      setIsSubmitting(false)
      form.reset()
      navigate({ to: `/${identifier}/contacts/` })
    } catch (error) {
      const err = error as AxiosError<any>
      const responseMessage = err.response?.data?.message || t('common.something_went_wrong_submit')
      toast.error(`${responseMessage}`, { duration: 3000 })
      setIsSubmitting(false)
    }
  }

  const handleInputTrim = (value: string): string => {
    return value.replace(/^\s+/, '').replace(/\s{2,}/g, ' ')
  }

  useEffect(() => {
    if (form.formState.errors && Object.keys(form.formState.errors).length > 0) {
      form.trigger()
    }
  }, [i18n.language, form])

  const CustomFormMessage = ({ error, isFileUpload = false }: { error: FieldError | undefined, isFileUpload?: boolean }) => {
    if (!error) return null
    return (
      <div className={`text-destructive flex items-center gap-1 text-[12px] ${isFileUpload ? 'mt-1' : 'absolute bottom-[-20px]'}`}>
        <AlertCircle className='h-4 w-4' />
        <span>{error.message}</span>
      </div>
    )
  }

  return (
    <>
      {isSubmitting && (
        <div className='bg-opacity-60 fixed inset-0 z-50 flex flex-col items-center justify-center bg-white'>
          <div className='h-6 w-6 animate-spin rounded-full border-b-2 border-gray-900'></div>
          <p className='mt-2 text-sm text-gray-600'>{t("contact.add_contact_form.submitting")}</p>
        </div>
      )}
      <section className='mt-8 mb-20'>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4' autoComplete='off'>
            <div className="space-y-8">
              {Object.entries(
                customFields.reduce((acc, field) => {
                  const folderId = field.folder_id || 'no-folder'
                  if (!acc[folderId]) acc[folderId] = {
                    folder: field.custom_folder || field.folder,
                    fields: []
                  }
                  acc[folderId].fields.push(field)
                  return acc
                }, {} as Record<string, { folder: any, fields: CustomField[] }>)
              ).map(([folderId, { folder, fields }]) => {
                const industryType = permission === 'homeBuilder' ? 'homeBuilder' : 'default'
                const folderIndustryTypes = folder?.fields?.industry_type || []
                if (folderIndustryTypes.length > 0 && !folderIndustryTypes.includes(permission)) {
                  return null
                }

                return (
                  <Card key={folderId} className="p-6">
                    <div className="space-y-4">
                      {folder && (
                        <div>
                          <h2 className="text-lg font-semibold mb-2">
                            {folder?.fields?.labels?.[industryType] || folder?.fields?.label || folder?.key || t("custom_fields.title")}
                          </h2>
                          <Separator className="mb-4" />
                        </div>
                      )}
                      <div className='grid grid-cols-1 gap-4 lg:gap-6 md:grid-cols-3 lg:grid-cols-3 items-start'>
                        {folderId === 'no-folder' && (
                          <div className='flex flex-col items-center gap-4 text-center sm:flex-col sm:text-center md:col-span-1 md:flex-row md:text-left lg:col-span-1 lg:h-16 lg:text-left'>
                            <Avatar className='h-16 w-16'>
                              <AvatarImage src={profileImage} alt='Profile left' />
                            </Avatar>
                            <div className='relative'>
                              <p className='mb-2 text-xs font-semibold'>{t("contact.add_contact_form.profile_picture")}</p>
                              <div className='flex items-center justify-center gap-2 sm:justify-center md:justify-start lg:justify-start'>
                                {!hasCustomImage && (
                                  <Button type='button' variant='outline' size='sm' onClick={() => fileInputRef.current?.click()}>
                                    <Upload className='mr-1 h-4 w-4' />
                                    {t("contact.add_contact_form.upload")}
                                  </Button>
                                )}
                                {hasCustomImage && (
                                  <Button type='button' variant='outline' size='sm' onClick={removeProfilePicture}>
                                    {t("contact.add_contact_form.remove")}
                                  </Button>
                                )}
                              </div>
                              <input ref={fileInputRef} type='file' accept='image/jpeg,image/png' onChange={handleFileUpload} className='hidden' />
                              {form.formState.errors.profilePicture && (
                                <CustomFormMessage error={form.formState.errors.profilePicture as any} isFileUpload={true} />
                              )}
                            </div>
                          </div>
                        )}

                        {fields
                          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
                          .map((field) => {
                            const fieldName = `custom_fields.${field.key}`
                            const fieldLabel = field.fields?.label || field.key
                            const fieldPlaceholder = field.fields?.placeholder || ""
                            const isRequired = field.fields?.required || false

                            switch (field.field_type) {
                              case 'single_line':
                              case 'number':
                              case 'monetary':
                                return (
                                  <InputField
                                    key={field.id}
                                    name={fieldName as any}
                                    label={fieldLabel}
                                    placeholder={fieldPlaceholder}
                                    type={field.field_type === 'number' || field.field_type === 'monetary' ? 'number' : 'text'}
                                    form={form}
                                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
                                    handleInputTrim={handleInputTrim}
                                  />
                                )
                              case 'phone':
                                return (
                                  <PhoneInputField
                                    key={field.id}
                                    name={fieldName as any}
                                    label={fieldLabel}
                                    placeholder={fieldPlaceholder}
                                    required={isRequired}
                                    onCountryCodeChange={(code) => form.setValue(`${fieldName}_country_code` as any, code)}
                                  />
                                )
                              case 'multi_line':
                                return (
                                  <InputField
                                    key={field.id}
                                    name={fieldName as any}
                                    label={fieldLabel}
                                    placeholder={fieldPlaceholder}
                                    as="textarea"
                                    form={form}
                                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
                                    handleInputTrim={handleInputTrim}
                                  />
                                )
                              case 'dropdown_single':
                              case 'radio_select':
                                return (
                                  <SelectField
                                    key={field.id}
                                    name={fieldName as any}
                                    label={fieldLabel}
                                    placeholder={fieldPlaceholder}
                                    options={(field.options || []).map(opt => ({ label: opt.name, value: opt.name }))}
                                    form={form}
                                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
                                  />
                                )
                              case 'dropdown_multiple':
                                return (
                                  <MultiSelectField
                                    key={field.id}
                                    name={fieldName as any}
                                    label={fieldLabel}
                                    placeholder={fieldPlaceholder}
                                    options={(field.options || []).map(opt => ({ label: opt.name, value: opt.name }))}
                                    form={form}
                                    openDropdown={openDropdown}
                                    setOpenDropdown={setOpenDropdown}
                                  />
                                )
                              case 'checkbox':
                                return (
                                  <div key={field.id} className="flex items-center pt-8">
                                    <CheckboxField
                                      name={fieldName as any}
                                      label={fieldLabel}
                                      form={form}
                                      required={isRequired}
                                    />
                                  </div>
                                )
                              case 'date_picker':
                                return (
                                  <DatePickerDOB
                                    key={field.id}
                                    label={fieldLabel}
                                    placeholder={fieldPlaceholder}
                                    value={form.watch(fieldName as any) || ''}
                                    onChange={(val) => form.setValue(fieldName as any, val)}
                                  />
                                )
                              default:
                                return null
                            }
                          })}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
            <div className='flex justify-end gap-2 pt-6'>
              <Button type='button' variant='outline' onClick={() => navigate({ to: `/${identifier}/contacts/` })}>
                {t("contact.add_contact_form.cancel_button")}
              </Button>
              <Button type='submit' disabled={isSubmitting} className='bg-[var(--crm-btn-color)]'>
                {isSubmitting ? <Loader2 className='mr-2 h-4 w-4 animate-spin' /> : t("contact.add_contact_form.submit_button")}
              </Button>
            </div>
          </form>
        </Form>
      </section>
    </>
  )
}

export default AddContact
