import React, { useState, useRef, ChangeEvent } from 'react'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import EmployeesProvider from '@/features/employees/context/employees-context'
import { useParams } from '@tanstack/react-router'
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
import { useForm, FieldError } from 'react-hook-form'
import { AlertCircle, Upload, ChevronDown } from 'lucide-react'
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
}

interface SelectOption {
  value: string
  label: string
}

function AddContact(): React.ReactElement {
  const { identifier } = useParams({ strict: false })
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [profileImage, setProfileImage] = useState<string>("https://www.svgrepo.com/show/382109/male-avatar-boy-face-man-user-7.svg")
  const [hasCustomImage, setHasCustomImage] = useState<boolean>(false)
  
  const [openDropdown, setOpenDropdown] = useState<string | null>(null)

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
      isPreferredRealtor: false
    },
    mode: 'onChange'
  })

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0]
    if (!file) return
    alert(file.name);
    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      form.setError('profilePicture', { message: 'Enter valid input1' })
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      form.setError('profilePicture', { message: 'Enter valid input2' })
      return
    }

    const img = new Image()
    img.onload = (): void => {
    //   if (img.width !== 512 || img.height !== 512) {
    //     form.setError('profilePicture', { message: 'Enter valid input3' })
    //     return
    //   }
      
      form.clearErrors('profilePicture')
      form.setValue('profilePicture', file)
      setProfileImage(URL.createObjectURL(file))
      setHasCustomImage(true)
    }
    
    img.onerror = (): void => {
      form.setError('profilePicture', { message: 'Enter valid input4' })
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

  const onSubmit = (data: FormData): void => {
    console.log('Form submitted with data:', data)
    // alert('Form submitted successfully!')
    
    form.reset()
    setProfileImage("https://www.svgrepo.com/show/382109/male-avatar-boy-face-man-user-7.svg")
    setHasCustomImage(false)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const CustomFormMessage = ({ error }: { error?: FieldError }): React.ReactElement | null => {
    if (!error) return null
    
    return (
      <div className="flex items-center gap-1 text-destructive text-sm absolute bottom-[-23px]">
        <AlertCircle className="w-4 h-4" />
        <span>{error.message}</span>
      </div>
    )
  }

const renderInput = (
  name: keyof FormData,
  label: string,
  placeholder: string,
  rules: RegisterOptions<FormData> = {},
  type: string = 'text'
): React.ReactElement => (
  <FormField
    control={form.control}
    name={name}
    rules={{
      ...rules,
      validate: {
        ...rules.validate,
        notEmpty: (value: string | boolean | string[] | File | null) => {
          if (rules.required) {
            if (typeof value !== 'string' || value.trim() === '') {
              return 'This field cannot be empty';
            }
          }
          return true;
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
          <Input
            type={type}
            placeholder={placeholder}
            {...field}
            onKeyDown={(e) => {
            if ((name === 'cellPhone' || name === 'homePhone' || name === 'zipCode' || name === 'realtorPhone' || name === 'secondaryPhone') &&
                (e.key === 'ArrowUp' || e.key === 'ArrowDown')
            ) {
                e.preventDefault();
            }

            if (name === 'cellPhone' || name === 'homePhone' || name === 'zipCode' || name === 'realtorPhone' || name === 'secondaryPhone') {
                const invalidKeys = ['e', 'E', '+', '-', '.', ' '];
                if (invalidKeys.includes(e.key)) {
                e.preventDefault();
                }
            }
            }}

            onChange={(e) => {
              let value = e.target.value;

              if (name === 'cellPhone' || name === 'homePhone' || name === 'zipCode'|| name === 'realtorPhone' || name === 'secondaryPhone') {
                value = value.replace(/\D/g, '');
              } else {
                value = value.trim();
              }

              field.onChange(value);
            }}
            value={
              typeof field.value === 'string' || typeof field.value === 'number'
                ? field.value
                : ''
            }
            className={`w-full ${
              error ? 'border-destructive focus:border-destructive' : ''
            }`}
          />
        </FormControl>
        <CustomFormMessage error={error} />
      </FormItem>
    )}
  />
);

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
        const selectedValues = Array.isArray(field.value) ? field.value : []
        const isOpen = openDropdown === name
        
        const toggleOption = (optionValue: string) => {
          const newValues = selectedValues.includes(optionValue)
            ? selectedValues.filter(v => v !== optionValue)
            : [...selectedValues, optionValue]
          field.onChange(newValues)
        }

        const getDisplayText = () => {
          if (selectedValues.length === 0) return placeholder
          if (selectedValues.length === 1) return options.find(opt => opt.value === selectedValues[0])?.label || ''
          return `${selectedValues.length} selected`
        }

        const handleButtonClick = (e: React.MouseEvent) => {
          e.preventDefault()
          e.stopPropagation()
          setOpenDropdown(isOpen ? null : name)
        }

        const handleOptionClick = (e: React.MouseEvent, optionValue: string) => {
          e.preventDefault()
          e.stopPropagation()
          toggleOption(optionValue)
        }

        return (
          <FormItem>
            <FormLabel className="text-foreground">
              {label.replace('*', '')}
              {label.includes('*') && <span className="text-destructive ml-1">*</span>}
            </FormLabel>
            <FormControl>
              <div className="relative">
                <button
                  type="button"
                  onClick={handleButtonClick}
                  className={`w-full flex items-center justify-between px-3 py-2 border rounded-md bg-background text-left ${
                    error ? 'border-destructive focus:border-destructive' : 'border-input'
                  }`}
                >
                  <span className={selectedValues.length === 0 ? 'text-muted-foreground' : ''}>
                    {getDisplayText()}
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                
                {isOpen && (
                  <div className="absolute z-50 w-full mt-1 bg-background border rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {options.map((option) => (
                      <div
                        key={option.value}
                        className="flex items-center px-3 py-2 hover:bg-accent cursor-pointer"
                        onClick={(e) => handleOptionClick(e, option.value)}
                      >
                        <Checkbox
                          checked={selectedValues.includes(option.value)}
                          className="mr-2"
                        //   readOnly
                        />
                        <span>{option.label}</span>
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
    label: string
  ): React.ReactElement => (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className="flex flex-row items-start space-y-0">
          <FormControl>
            <Checkbox
              checked={field.value as boolean}
              onCheckedChange={field.onChange}
            />
          </FormControl>
          <FormLabel className="text-foreground font-normal cursor-pointer">
            {label}
          </FormLabel>
        </FormItem>
      )}
    />
  )

  React.useEffect(() => {
    const handleClickOutside = () => {
      setOpenDropdown(null)
    }
    
    if (openDropdown) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [openDropdown])

  return (
    <EmployeesProvider>
      <PageHeader showBackButton backTo={`/${identifier}/contacts/`}>
        <p className="text-lg font-semibold">Add New Contact</p>
      </PageHeader>

      <Main className="pt-6 px-4 py-4 bg-gray-100">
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
                    <div>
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
                        <CustomFormMessage error={form.formState.errors.profilePicture} />
                      )}
                    </div>
                  </div>

                  {renderInput('firstName', 'First Name*', 'Enter First Name', {
                    required: 'Enter valid input',                    
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('lastName', 'Last Name*', 'Enter Last Name', { 
                    required: 'Enter valid input',                    
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Enter valid input' },
                  })}
                  {renderSelect('gender', 'Gender', 'Select Gender', [
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                    { value: 'other', label: 'Other' }
                  ])}
                  {renderInput('nickName', 'Nick Name', 'Enter Nick Name')}
                  {renderInput('email', 'Email*', 'Enter Email', {
                    required: 'Enter valid Email input',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('cellPhone', 'Cell Phone*', 'Enter Cell Phone', {
                    required: 'Enter valid Cell Number',
                    pattern: { value: /^\d{10}$/, message: 'Enter valid input' },
                  },'number')}
                  {renderInput('password', 'Password', 'Enter Password', {}, 'password')}
                  {renderInput('homePhone', 'Home Phone*', 'Enter Home Phone', {
                    required: 'Enter valid input',
                    pattern: { value: /^\d{10}$/, message: 'Enter valid input' },
                  }, 'number')}
                  {renderInput('address', 'Address', 'Enter Address')}
                  {renderInput('officeNo', 'Office No*', 'Enter Office No',{
                    required: 'Enter valid input',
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
                    pattern: { value: /^\d{5}$/, message: 'Enter valid input' },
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
                  {renderMultiSelect('preferredCities', 'Preferred Cities', 'Select Cities',[
                    { value: 'Los Angeles', label: 'Los Angeles' }, 
                    { value: 'Houston', label: 'Houston' }, 
                    { value: 'New York', label: 'New York' }
                  ])}
                  {renderMultiSelect('preferredRegion', 'Preferred Region', 'Select Region', [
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
                    required: 'Enter valid input',
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('secondaryLastName', 'Last Name*', 'Enter Last Name', { 
                    required: 'Enter valid input',
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('secondaryRelationship', 'Relationship', 'Enter Relationship')}
                  {renderInput('secondaryEmail', 'Email*', 'Enter Email', {
                    required: 'Enter valid input',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('secondaryPhone', 'Cell Phone*', 'Enter Cell Phone', {
                    required: 'Enter valid input',
                    pattern: { value: /^\d{10}$/, message: 'Enter valid input' },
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
                    required: 'Enter valid input',
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('realtorLastName', 'Last Name*', 'Enter Last Name', { 
                    required: 'Enter valid input',
                    pattern: { value: /^[A-Za-z\s]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('brokerage', 'Brokerage', 'Enter Brokerage')}
                  {renderInput('realtorEmail', 'Email*', 'Enter Email', {
                    required: 'Enter valid input',
                    pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Enter valid input' },
                  })}
                  {renderInput('realtorPhone', 'Phone No*', 'Enter Phone No', {
                    required: 'Enter valid input',
                    pattern: { value: /^\d{10}$/, message: 'Enter valid input' },
                  },'number')}
                  {renderInput('comment', 'Comment', 'Enter Comment')}
                </div>
              </section>

              <div className="flex justify-end gap-2 pt-6">
                <Button type="button" variant="outline">Cancel</Button>
                <Button type="submit">Submit</Button>
              </div>
            </div>
          </form>
        </Form>
      </Main>
    </EmployeesProvider>
  )
}

export default AddContact