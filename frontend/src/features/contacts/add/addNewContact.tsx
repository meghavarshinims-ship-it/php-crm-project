import React, { useState, useRef, ChangeEvent } from 'react'
// import { useParams } from '@tanstack/react-router'
import { Separator } from '@/components/ui/separator'
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
//   FormMessage
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem
} from '@/components/ui/select'
import { Avatar, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { useForm, FieldError, ControllerRenderProps, useWatch } from 'react-hook-form'
import { AlertCircle, Upload, ChevronDown, Eye, EyeOff } from 'lucide-react'
import { RegisterOptions } from 'react-hook-form'

interface FormData {
  firstName: string
  lastName: string
  email: string
  nickName: string
  gender: string
  cellPhone: string
  homePhone: string
  password: string
  address: string
  officeNo: string
  city: string
  state: string
  zipCode: string
  preferredCommunities: string[]
  preferredRegion: string[]
  preferredHomeDesign: string[]
  priceRange: string
  tag: string
  preferredCities: string[]
  financialFit: string
  secondaryFirstName: string
  secondaryLastName: string
  secondaryEmail: string
  secondaryPhone: string
  secondaryRelationship: string
  realtorFirstName: string
  realtorLastName: string
  realtorEmail: string
  realtorPhone: string
  realtor: string
  brokerage: string
  comment: string
  profilePicture: File | null
  isPreferredRealtor: boolean
  SellThrough: boolean
  LeaseThrough: boolean
}

interface SelectOption {
  value: string
  label: string
}

function AddContact(): React.ReactElement {
//   const { identifier } = useParams({ strict: false })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profileImage, setProfileImage] = useState<string>("https://www.svgrepo.com/show/382109/male-avatar-boy-face-man-user-7.svg")
  const [hasCustomImage, setHasCustomImage] = useState<boolean>(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)
  // const [showPreferredFields, setShowPreferredFields] = useState<boolean>(false)

  const form = useForm<FormData>({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      nickName: '',
      gender: '',
      cellPhone: '',
      homePhone: '',
      password: '',
      address: '',
      officeNo: '',
      city: '',
      state: '',
      zipCode: '',
      preferredCommunities: [],
      preferredRegion: [],
      preferredHomeDesign: [],
      priceRange: '',
      tag: '',
      preferredCities: [],
      financialFit: '',
      secondaryFirstName: '',
      secondaryLastName: '',
      secondaryEmail: '',
      secondaryPhone: '',
      secondaryRelationship: '',
      realtorFirstName: '',
      realtorLastName: '',
      realtorEmail: '',
      realtorPhone: '',
      realtor: '',
      brokerage: '',
      comment: '',
      profilePicture: null,
      isPreferredRealtor: false,
      SellThrough: false,
      LeaseThrough: false
    },
    mode: 'onChange',
    reValidateMode: 'onChange',
  })

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    if (!file) return
    // alert(file.name)
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      form.setError('profilePicture', { message: 'Please upload a valid image file (JPEG or PNG)' })
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      form.setError('profilePicture', { message: 'File must be under 2MB' })
      return
    }

    const img = new Image()
    img.onload = (): void => {
      form.clearErrors('profilePicture')
      form.setValue('profilePicture', file)
      setProfileImage(URL.createObjectURL(file))
      setHasCustomImage(true)
    }
    
    img.onerror = (): void => {
      form.setError('profilePicture', { message: 'Invalid image file' })
    }
    
    img.src = URL.createObjectURL(file)
  }

  const removeProfilePicture = (): void => {
    form.setValue('profilePicture', null)
    form.clearErrors('profilePicture')
    setProfileImage("https://www.svgrepo.com/show/382109/male-avatar-boy-face-man-user-7.svg")
    setHasCustomImage(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const onSubmit = (): void => {
    // const onSubmit = (data: FormData): void => {
    // console.log('Form submitted with data:', data, showPreferredFields)
    form.reset()
    if (!showPreferredFields) {
      form.resetField('realtorFirstName')
      form.resetField('realtorLastName')
      form.resetField('realtorEmail')
      form.resetField('realtorPhone')
    }
    setProfileImage("https://www.svgrepo.com/show/382109/male-avatar-boy-face-man-user-7.svg")
    setHasCustomImage(false)
    setPasswordError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const CustomFormMessage = ({ error, isFileUpload = false }: { error?: FieldError; isFileUpload?: boolean }): React.ReactElement | null => {
    if (!error) return null
    
    return (
      <div className={`flex items-center gap-1 text-destructive text-sm ${isFileUpload ? 'absolute bottom-[-25px] text-[12px]' : 'absolute bottom-[-23px]'}`}>
        <AlertCircle className="w-4 h-4" />
        <span>{error.message}</span>
      </div>
    )
  }

  const handleTogglePasswordVisibility = (): void => {
    setIsPasswordVisible(prev => !prev)
  }

  const handlePasswordChange = (
  e: React.ChangeEvent<HTMLInputElement>,
  field: ControllerRenderProps<FormData, 'password'>
): void => {
  const value = e.target.value.replace(/\s/g, '') 
  field.onChange(value)
  
  form.clearErrors('password')
  
  if (value === '') {
    setPasswordError('')
  } else if (!/[A-Z]/.test(value)) {
    setPasswordError('Needs 1 uppercase letter')
  } else if (!/[!@#$%^&*]/.test(value)) {
    setPasswordError('Needs 1 special character.')
  } else if (!/\d/.test(value)) {
    setPasswordError('Needs 1 number.')
  } else if (value.length < 8) {
    setPasswordError('Min 8 characters.')
  } else {
    setPasswordError(null)
  }
}

  const handleInputTrim = (value: string): string => {
    const trimmedValue = value.replace(/^\s+/, '')
    
    if (trimmedValue.length > 0) {
      return value.replace(/^\s+/, '')
    }
    
    return trimmedValue
  }

  const renderInput = (
    name: keyof FormData,
    label: string,
    placeholder: string,
    rules: RegisterOptions<FormData> = {},
    type: string = 'text'
  ): React.ReactElement => {
    const isPasswordField = name === 'password'
    const passwordRules = isPasswordField ? {} : rules 
    
    return (
      <FormField
        control={form.control}
        name={name}
        rules={{
          ...passwordRules,
          validate: {
            ...passwordRules.validate,
            notEmpty: (value: string | boolean | string[] | File | null) => {
              if (rules.required && typeof value === 'string' && value.trim() === '') {
                return 'This field cannot be empty'
              }
              return true
            }
          }
        }}
        render={({ field, fieldState: { error } }) => (
          <FormItem className="relative">
            <FormLabel className="font-semibold gap-0">
              <span className='text-black'>{label.replace('*', '')}</span>
              {label.includes('*') && <span className="text-destructive">*</span>}
            </FormLabel>
            <FormControl>
              <div className="relative">
                <Input
                  type={name === 'password' ? (isPasswordVisible ? 'text' : 'password') : type}
                  placeholder={placeholder}
                  {...field}
                  onKeyDown={(e) => {
                    if (
                      (name === 'cellPhone' || name === 'homePhone' || name === 'zipCode' || name === 'realtorPhone' || name === 'secondaryPhone') &&
                      (e.key === 'ArrowUp' || e.key === 'ArrowDown')
                    ) {
                      e.preventDefault()
                    }

                    if (['cellPhone', 'homePhone', 'zipCode', 'realtorPhone', 'secondaryPhone'].includes(name) && 
                      ['e', 'E', '+', '-', '.', ' '].includes(e.key)) {
                        e.preventDefault()
                    }
                  }}
                  onChange={(e) => {
                    let value = e.target.value

                    if (name === 'password') {
                    value = value.replace(/\s/g, '') // disallow all spaces
                    handlePasswordChange({ ...e, target: { ...e.target, value } }, field as ControllerRenderProps<FormData, 'password'>)
                    } else {
                      // For other fields, apply trimming logic
                      value = handleInputTrim(value)
                      
                      if (['cellPhone', 'homePhone', 'zipCode', 'realtorPhone', 'secondaryPhone'].includes(name)) {
                        value = value.replace(/\D/g, '')
                      }
                      
                      field.onChange(value)
                    }
                  }}
                  maxLength={50}
                  minLength={2}
                  value={typeof field.value === 'string' || typeof field.value === 'number' ? field.value : ''}
                  className={`w-full ${error ? 'border-destructive focus:border-destructive' : ''} ${name === 'password' ? 'pr-10' : ''}`}
                />
                {name === 'password' && (
                  <button 
                    type="button" 
                    onClick={handleTogglePasswordVisibility} 
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {isPasswordVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </FormControl>
            {name === 'password' && passwordError && (
              <div className="flex items-center gap-1 text-destructive text-sm absolute bottom-[-23px]">
                <AlertCircle className="w-4 h-4" />
                <span>{passwordError}</span>
              </div>
            )}
            {name && <CustomFormMessage error={error} />}
          </FormItem>
        )}
      />
    )
  }

  const renderSelect = (
    name: keyof FormData, 
    label: string, 
    placeholder: string, 
    options: SelectOption[] = []
  ): React.ReactElement => (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState: { error } }) => (
        <FormItem>
          <FormLabel className="text-foreground font-normal">
            {label.replace('*', '')}
            {label.includes('*') && <span className="text-destructive ml-1">*</span>}
          </FormLabel>
          <FormControl>
            <Select onValueChange={field.onChange} value={typeof field.value === 'string' ? field.value : undefined}>
              <SelectTrigger className={`w-full ${error ? 'border-destructive focus:border-destructive' : ''}`}>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
              <SelectContent>
                {options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormControl>
          <CustomFormMessage error={error} />
        </FormItem>
      )}
    />
  )

const renderMultiSelect = (
  name: keyof FormData,
  label: string,
  placeholder: string,
  options: SelectOption[] = []
): React.ReactElement => (
  <FormField
    control={form.control}
    name={name}
    render={({ field, fieldState: { error } }) => {
      const selectedValues: string[] = Array.isArray(field.value) ? field.value : []
      const isOpen = openDropdown === name

      const toggleOption = (value: string) => {
        const updatedValues = selectedValues.includes(value)
          ? selectedValues.filter(v => v !== value)
          : [...selectedValues, value]
        field.onChange(updatedValues)
      }

      const handleButtonClick = (e: React.MouseEvent) => {
        e.preventDefault()
        e.stopPropagation()
        setOpenDropdown(isOpen ? null : name)
      }
      // const selectedLabels = options
      //     .filter(opt => selectedValues.includes(opt.value))
      //     .map(opt => opt.label)
      //     .join(', ') || 'Select options'

      const getDisplayText = () => {
        if (selectedValues.length === 0) return placeholder
        if (selectedValues.length === 1)
          return options.find(opt => opt.value === selectedValues[0])?.label || ''
        return `${selectedValues.length} selected`
      }

      return (
        <FormItem className="relative">
          <FormLabel className="text-foreground font-normal">
            {label.replace('*', '')}
            {/* {label.includes('*') && <span className="text-destructive ml-1">*</span>} */}
          </FormLabel>

          <FormControl>
            <div className="relative">
              <button
                type="button"
                onClick={handleButtonClick}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm border rounded-md bg-background text-left ${
                  error ? 'border-destructive focus:border-destructive' : 'border-input'
                }`}
              >
                <span className={selectedValues.length === 0 ? 'text-muted-foreground text-sm' : ''}>
                  <span 
                  className='text-sm'
                  // className={`truncate ${selectedValues.length === 0 ? 'text-muted-foreground text-sm' : 'text-foreground text-sm'}`}
                  >
                    {getDisplayText()}
                    {/* {selectedLabels} */}
                  </span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {isOpen && (
                <div className="absolute z-10 mt-1 w-full bg-background border rounded-md shadow-lg max-h-60 overflow-y-auto">
                  {options.map(option => (
                    <div
                      key={option.value}
                      className="flex items-center px-3 py-2 hover:bg-accent cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedValues.includes(option.value)}
                        className="mr-2 text-sm"
                        onCheckedChange={() => toggleOption(option.value)}
                      />
                      <span className='text-sm'>{option.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </FormControl>

          <CustomFormMessage error={error} />
        </FormItem>
      )
    }}
  />
)

const renderCheckbox = (
  name: keyof FormData,
  label: string,
  required = false,
  triggerFields?: (keyof FormData)[]
): React.ReactElement => (
  <FormField
    control={form.control}
    name={name}
    rules={
      required
        ? {
            validate: (val) => (val as boolean) || 'This checkbox is required',
          }
        : undefined
    }
    render={({ field, fieldState: { error } }) => (
      <FormItem className="flex flex-row items-start space-y-0 relative">
        <FormControl>
          <Checkbox
            checked={field.value as boolean}
            onCheckedChange={(val) => {
              field.onChange(val)
              if (triggerFields && triggerFields.length > 0) {
                form.trigger(triggerFields)
              }
              // setShowPreferredFields(val as boolean)
              form.setValue('isPreferredRealtor', val as boolean)
              if (!val) {
                form.resetField('realtorFirstName')
                form.resetField('realtorLastName')
                form.resetField('realtorEmail')
                form.resetField('realtorPhone')
              }
            }}
          />
        </FormControl>
        <FormLabel className="text-foreground font-normal cursor-pointer">
          {label}
        </FormLabel>
        <CustomFormMessage error={error} />
      </FormItem>
    )}
  />
)



const showPreferredFields = useWatch({
  control: form.control,
  name: 'isPreferredRealtor',
})

  return (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="bg-white p-4 rounded-md ctl-block-border space-y-6">
              <section>
                <h1 className="text-lg font-semibold mb-2">Primary Contact</h1>
                <Separator className="mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <div className="md:col-span-1 lg:col-span-1 flex flex-col sm:flex-col md:flex-row gap-4 items-center text-center sm:text-center md:text-left lg:text-left lg:h-16">
                    <Avatar className="w-16 h-16">
                      <AvatarImage
                        src={profileImage}
                        alt="Profile left"
                      />
                    </Avatar>
                    <div className="relative">
                      <p className="font-semibold text-xs">Profile Picture</p>
                      <p className="text-xs text-muted-foreground xl:whitespace-nowrap">Image size should be 512×512px</p>
                      <p className="text-xs text-muted-foreground xl:whitespace-nowrap mb-1">No bigger than 2MB</p>
                      <div className="flex gap-2 items-center justify-center lg:justify-start md:justify-start sm:justify-center">
                        {!hasCustomImage && <Button 
                          type="button" 
                          variant="outline" 
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <Upload className="w-4 h-4 mr-1" />
                          Upload
                        </Button>}
                        {hasCustomImage && (
                          <Button 
                            type="button" 
                            variant="outline" 
                            size="sm"
                            onClick={removeProfilePicture}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      {form.formState.errors.profilePicture && (
                        <CustomFormMessage error={form.formState.errors.profilePicture} isFileUpload={true} />
                      )}
                    </div>
                  </div>

                  {renderInput('firstName', 'First Name*', 'Enter First Name', {
                    required: 'First name is required',                    
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'First name can only contain letters and spaces' },
                  })}
                  {renderInput('lastName', 'Last Name*', 'Enter Last Name', { 
                    required: 'Last name is required',                    
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Last name can only contain letters and spaces' },
                  })}
                  {renderSelect('gender', 'Gender', 'Select Gender', [
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'other', label: 'Other' }
                  ])}
                  {renderInput('nickName', 'Nick Name', 'Enter Nick Name')}
                  {renderInput('email', 'Email*', 'Enter Email', {
                    required: 'Email is required',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter a valid email.' },
                  })}
                  {renderInput('cellPhone', 'Cell Phone*', 'Enter Cell Phone', {
                    required: 'Cell number required',
                    pattern: { value: /^\d{10}$/, message: 'Cell phone must be 10 digits.' },
                  },'number')}
                  {renderInput('password', 'Password*', 'Enter Password', {
                    required: 'Password is required',
                    pattern: {
                      value: /^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*])[A-Za-z\d!@#$%^&*]{8,}$/,
                      message: 'Password is required',
                    },
                  }, 'password')}
                  {renderInput('homePhone', 'Home Phone*', 'Enter Home Phone', {
                    required: 'Home phone required',
                    pattern: { value: /^\d{10}$/, message: 'Home phone must be 10 digits.' },
                  }, 'number')}
                  {renderInput('address', 'Address', 'Enter Address')}
                  {renderInput('officeNo', 'Office No*', 'Enter Office No',{
                    required: 'Office number is required',
                  })}
                  {renderSelect('city', 'City', 'Select City',[
                    { value: 'Los Angeles', label: 'Los Angeles' }, 
                    { value: 'Houston', label: 'Houston' }, 
                    { value: 'New York', label: 'New York' }
                  ])}
                  {renderSelect('state', 'State', 'Select State',[
                    { value: 'CA', label: 'California' }, 
                    { value: 'TX', label: 'Texas' }, 
                    { value: 'NY', label: 'New York' }
                  ])}
                  {renderInput('zipCode', 'Zip Code', 'Enter Zip Code', {
                    pattern: { value: /^\d{5}$/, message: 'Zip code must be 5 digits.' },
                  },'number')}
                  {renderSelect('priceRange', 'Price Range', 'Select Price Range',[
                    { value: '100000-200000', label: '$100,000 - $200,000' }, 
                    { value: '200000-300000', label: '$200,000 - $300,000' }, 
                    { value: '300000-400000', label: '$300,000 - $400,000' }
                  ])}
                  {renderMultiSelect('preferredCommunities', 'Preferred Communities', 'Select Communities',[
                    { value: 'Community A', label: 'Community A' }, 
                    { value: 'Community B', label: 'Community B' }, 
                    { value: 'Community C', label: 'Community C' }
                  ])}
                  {renderSelect('tag', 'Tag', 'Select Tag',[
                    { value: 'VIP', label: 'VIP' }, 
                    { value: 'New', label: 'New' }, 
                    { value: 'Returning', label: 'Returning' }
                  ])}
                  {renderMultiSelect('preferredCities', 'Preferred Cities', 'Select Tag',[
                    { value: 'Los Angeles', label: 'Los Angeles' },
                      { value: 'Houston', label: 'Houston' },
                      { value: 'New York', label: 'New York' }
                  ])}
                  {renderMultiSelect('preferredRegion', 'Preferred Region*', 'Select Region', [
                    { value: 'North', label: 'North' },
                    { value: 'South', label: 'South' },
                    { value: 'East', label: 'East' },
                    { value: 'West', label: 'West' }
                  ])}
                  {renderMultiSelect('preferredHomeDesign', 'Preferred Home Design', 'Select Home Design', [
                    { value: 'Modern', label: 'Modern' }, 
                    { value: 'Traditional', label: 'Traditional' }, 
                    { value: 'Contemporary', label: 'Contemporary' }
                  ])}
                  {renderSelect('financialFit', 'Financial fit', 'Select Status', [
                    { value: 'Excellent', label: 'Excellent' }, 
                    { value: 'Good', label: 'Good' }, 
                    { value: 'Fair', label: 'Fair' }
                  ])}
                </div>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-2">Secondary Contact</h2>
                <Separator className="mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {renderInput('secondaryFirstName', 'First Name*', 'Enter First Name', {
                    required: 'Secondary first name is required',
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'First name only letters & spaces.' },
                  })}
                  {renderInput('secondaryLastName', 'Last Name*', 'Enter Last Name', { 
                    required: 'Secondary last name is required',
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Last name can only contain letters and spaces' },
                  })}
                  {renderInput('secondaryRelationship', 'Relationship', 'Enter Relationship')}
                  {renderInput('secondaryEmail', 'Email*', 'Enter Email', {
                    required: 'Secondary email is required',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Please enter a valid email address' },
                  })}
                  {renderInput('secondaryPhone', 'Cell Phone*', 'Enter Cell Phone', {
                    required: 'Secondary phone number is required',
                    pattern: { value: /^\d{10}$/, message: 'Phone number must be exactly 10 digits' },
                  },'number')}
                </div>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-2">Realtor Info</h2>
                <Separator className="mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 items-center">
                  {renderCheckbox('isPreferredRealtor', 'Is Preferred Realtor')}
                  
                  {renderSelect('realtor', 'Realtor', 'Select Realtor', [
                    { value: 'Realtor A', label: 'Realtor A' }, 
                    { value: 'Realtor B', label: 'Realtor B' }, 
                    { value: 'Realtor C', label: 'Realtor C' }
                  ])}

                  {renderInput('realtorFirstName', 'First Name*', 'Enter First Name', {
                    validate: {
                      required: (value) => {
                        if (
                          showPreferredFields &&
                          (typeof value !== 'string' || !value.trim())
                        ) {
                          return 'Realtor first name is required';
                        }
                        return true;
                      },
                      pattern: (value) => {
                        if (typeof value === 'string' && value && !/^[A-Za-z\s]+$/.test(value)) {
                          return 'First name can only contain letters and spaces';
                        }
                        return true;
                      },
                    },
                  })}

                  {renderInput('realtorLastName', 'Last Name*', 'Enter Last Name', {
                    validate: {
                      required: (value) => {
                        if (
                          showPreferredFields &&
                          (typeof value !== 'string' || !value.trim())
                        ) {
                          return 'Realtor last name is required';
                        }
                        return true;
                      },
                      pattern: (value) => {
                        if (typeof value === 'string' && value && !/^[A-Za-z\s]+$/.test(value)) {
                          return 'Last name can only contain letters and spaces';
                        }
                        return true;
                      },
                    },
                  })}


                  {renderInput('brokerage', 'Brokerage', 'Enter Brokerage')}

                  {renderInput('realtorEmail', 'Email*', 'Enter Email', {
                    validate: {
                      required: (value) => {
                        if (showPreferredFields && (typeof value !== 'string' || !value.trim())) {
                          return 'Realtor email is required';
                        }
                        return true;
                      },
                      pattern: (value) => {
                        if (typeof value === 'string' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                          return 'Please enter a valid email address';
                        }
                        return true;
                      },
                    },
                  })}

                  {renderInput('realtorPhone', 'Phone No*', 'Enter Phone No', {
                    validate: {
                      required: (value) => {
                        if (showPreferredFields && (typeof value !== 'string' || !value.trim())) {
                          return 'Realtor phone number is required';
                        }
                        return true;
                      },
                      pattern: (value) => {
                        if (typeof value === 'string' && value && !/^\d{10}$/.test(value)) {
                          return 'Phone number must be exactly 10 digits';
                        }
                        return true;
                      },
                    },
                  }, 'number')}
         
                  {renderInput('comment', 'Comment', 'Enter Comment')}
                </div>
              </section>

              <section>
                <h2 className="text-lg font-semibold mb-2">Smart Move Advantage</h2>
                <Separator className="mb-4" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {renderCheckbox('SellThrough', 'Sell through')}
                  {renderCheckbox('LeaseThrough', 'Lease through')}
                </div>
              </section>

              <div className="flex justify-end gap-2 pt-6">
                <Button type="button" variant="outline">Cancel</Button>
                <Button type="submit">Submit</Button>
              </div>
            </div>
          </form>
        </Form>
  )
}

export default AddContact