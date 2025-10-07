
import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useForm,Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod';

import {  useNavigate, useParams } from '@tanstack/react-router'
import {
  getAllCommunityHomeDesigns,
  getAllCommunityModalHome,
  getAllCommunityRegions,
  getAllCommunityStatus,
  getAllPropertyTypeCategory,
  getIndividualCommunity,
  saveCommunity,
  updateCommunity,
} from '@/api/Community'
import { Button } from '@/components/ui/button'
//import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { getCountries,getStatesByCountry,getCitiesByState } from '@/api/contact'
import { toast } from '@/lib/toast-utils'
import { Separator } from '@/components/ui/separator'
import { AlertCircle } from 'lucide-react'
import PhoneInput from "react-phone-input-2";
import 'react-phone-input-2/lib/style.css';


import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
//import GoogleMap from '@/components/googleMap/googleMap';

interface FormProps {
  id: string;
}

type Option = {
  id: string | number | null;
  name: string;
};

type OptionStatus = {
  value: string | number | null;
  label: string;
};

type OptionCommunity  = {
  id: string | number | null;
  status: string;
};

interface PhoneInputFieldProps {
  name: string;
 // label: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  onCountryCodeChange?: (code: string) => void;
  required?: boolean;
}

interface MultiSelectWithLabelProps {
 label: string
  name: string
  options: OptionStatus[]
  value: string[]
  setValue: any
  error?: string
  required?: boolean
}

const MultiSelectWithLabel = ({
  label,
  name,
  options,
  value,
  setValue,
  error,
  required = false,
}: MultiSelectWithLabelProps) => {
  const handleSelectChange = (selectedValue: string) => {
    const newValue = value.includes(selectedValue)
      ? value.filter((v: string) => v !== selectedValue)
      : [...value, selectedValue]
    setValue(name, newValue, { shouldValidate: true })
  }

  const removeCommunity = (val: string) => {
    setValue(
      name,
      value.filter((v: string) => v !== val),
      { shouldValidate: true }
    )
  }

  return (
    <div className='space-y-2'>
      <Label>
        {label}
        {required && <span className='ml-1 text-red-500'>*</span>}
      </Label>

      {value.length > 0 && (
        <div className='mb-2 flex flex-wrap gap-2'>
          {value.map((val: string) => {
            const opt = options.find((o) => o.value === val)
            return (
              <div
                key={val}
                className='flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-800'
              >
                {opt?.label}
                <button
                  type='button'
                  onClick={() => removeCommunity(val)}
                  className='ml-1 text-blue-600 hover:text-blue-800'
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>
      )}

      <Select onValueChange={handleSelectChange}>
        <SelectTrigger className='w-full'>
          <SelectValue   placeholder={`Select ${label}`} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem
              key={opt.value}
              value={String(opt.value)}
              disabled={value.includes(String(opt.value))}
            >
              {opt.label} {value.includes(String(opt.value)) && '✓'}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && <p className='text-sm text-red-500'>{error}</p>}
    </div>
  )
}



const PhoneInputField: React.FC<PhoneInputFieldProps> = ({
  name,
  placeholder,
  value,
  onChange,
  onCountryCodeChange,
  required = false,
}) => {
  return (
 
      <PhoneInput
        country="in"
        value={value}
        onChange={(val, data) => {
          onChange(val);
          if (onCountryCodeChange) {
            onCountryCodeChange((data as any)?.dialCode || "");
          }
        }}
        inputClass="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300"
        buttonClass="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white"
        dropdownClass="overflow-auto top-8"
        containerClass="w-full"
        inputProps={{
          name,
          placeholder,
          required,
        }}
        enableSearch
      />
 
  );
};

const generateDesignCode = (name: string) => {
  if (!name) return ''

  const cleanName = name.replace(/\s+/g, '') // remove spaces
  if (cleanName.length < 3) return '' // must be at least 3 chars

  const year = new Date().getFullYear().toString().slice(-2) // e.g. "25"
  const prefix = cleanName.slice(0, 2).toUpperCase() // first 2 chars
  const lastChar = cleanName.slice(-1).toUpperCase() // last char

  return `${prefix}${lastChar}${year}` // e.g. HOY254839
}


const schema = z.object({
  communityName: z.string().trim().min(1, 'Community Name is required'),
 communityCode: z.string().optional(),
  builderName: z.string().optional(),


  // propertyType always string[]
  propertyType: z.array(z.string()).optional(),  // always array or undefined
  modelHomes: z.array(z.string()).optional(),   // always array or undefined

  status: z.string().trim().min(1, 'Status is required'),
  region: z.string().trim().min(1, 'Region is required'),
  startPrice: z.string().trim().min(1, 'Start Price is required'),
  
  
  status_c: z.number().optional(),
  address: z.string().optional(),
  phoneNumber: z.string().optional(),
  nearbyLandmarks: z.string().nullable().optional(),
  coordinates: z.string().optional(),
  hoaFees: z.string().nullable().optional(),
  hoaCoverage: z.string().optional(),
  amenities: z.string().optional(),
  educationZone: z.string().optional(),
  hospital: z.string().optional(),
  supermarket: z.string().optional(),
  parks: z.string().nullable().optional(),
  hoaCompanyContact: z.string().optional(),
  hoaCompany: z.string().optional(),

  latitude: z.string().nullable().optional(),
  longitude: z.string().nullable().optional(),

  availableLots: z.string().nullable().optional(),
  
  homeDesign: z.string().optional(),
  amenitiesLifestyle: z.string().optional(),
  amenitiesGuarantee: z.string().optional(),
  amenitiesFeatures: z.string().optional(),
  communityWebsite: z.string().optional(),
  description: z.string().optional(),
  imageGallery: z.any().optional(),
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
  zip_code: z.string().nullable().optional(),
  phone_number_country_code: z.string().optional(),
});



type FormValues = z.infer<typeof schema>



const Form: React.FC<FormProps> = ({ id }) => {


    let communityId: any
    if (id !== 'add') {
    communityId = id
    }
    const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
    communityName: '',
    communityCode: '',
    builderName: '',
    propertyType: [],    // matches schema array
    modelHomes: [],      // matches schema array
    status: '',
    status_c:1,
    region: '',
    startPrice: '',
    address: '',
    phoneNumber: '',
    nearbyLandmarks: '',
    coordinates: '',
    hoaFees: '',
    hoaCoverage: '',
    amenities: '',
    educationZone: '',
    hospital: '',
    supermarket: '',
    parks: '',
    hoaCompanyContact: '',
    hoaCompany: '',
    latitude: null,
    longitude: null,
    availableLots: null,
    homeDesign: '',
    amenitiesLifestyle: '',
    amenitiesGuarantee: '',
    amenitiesFeatures: '',
    communityWebsite: '',
    description: '',
    imageGallery: undefined,
    country: '',
    state: '',
    city: '',
    zip_code: null,
    phone_number_country_code: '91',
    },
    })
    const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    } = form
  
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const [countries, setCountries] = useState<{ label: string; value: string }[]>([]);
    const [states, setStates] = useState<{ label: string; value: string }[]>([]);
    const [cities, setCities] = useState<{ label: string; value: string }[]>([]);
    const [countrySearch, setCountrySearch] = useState("");
    const [stateSearch, setStateSearch] = useState("");
    const [citySearch, setCitySearch] = useState("");
    const [propertyTypeOptions, setPropertyTypeOptions] = useState<OptionStatus[]>([]);
    const [communityStatus, setCommunityStatus] =useState<OptionCommunity[]>([]);
    const [communityModalHome, setCommunityModalHome] = useState<OptionStatus[]>([]);
    const [communityHomeDesign, setCommunityHomeDesign] =  useState<Option[]>([]);
    const [communityRegion, setCommunityRegion] = useState([])
    
    const selectedCountryId = form.watch("country");
    const selectedStateId = form.watch("state");
    const watchedName = watch('communityName')


    
      useEffect(() => {
        if (watchedName) {
          const newCode = generateDesignCode(watchedName.trim())
          setValue('communityCode', newCode, { shouldValidate: true })
        }
      }, [watchedName, setValue])


    useEffect(() => {
    const fetchCountries = async () => {
      try {
        const res = await getCountries();
        setCountries(res.map((c: any) => ({ label: c.name, value: String(c.id) })));
      } catch {
        toast.error("Failed to load countries.");
      }
    };
    fetchCountries();
  }, []);

  useEffect(() => {
    if (!selectedCountryId) {
      setStates([]);
      setCities([]);
      setValue("state", "");
      setValue("city", "");
      return;
    }

    const fetchStates = async () => {
      try {
        const res = await getStatesByCountry(Number(selectedCountryId));
        const statesData = res.map((s: any) => ({ label: s.name, value: String(s.id) }));
        setStates(statesData);

        const currentState = form.getValues("state");
        if (currentState && !statesData.some((s:any) => s.value === currentState)) {
          setValue("state", "");
          setValue("city", "");
          setCities([]);
        }
      } catch {
        toast.error("Failed to load states.");
      }
    };
    fetchStates();
  }, [selectedCountryId, setValue, form]);

  useEffect(() => {
    if (!selectedStateId) {
      setCities([]);
      setValue("city", "");
      return;
    }

    const fetchCities = async () => {
      try {
        const res = await getCitiesByState(Number(selectedStateId));
        const citiesData = res.map((c: any) => ({ label: c.name, value: String(c.id) }));
        setCities(citiesData);

        const currentCity = form.getValues("city");
        if (currentCity && !citiesData.some((c: any) => c.value === currentCity)) {
          setValue("city", "");
        }
      } catch {
        toast.error("Failed to load cities.");
      }
    };
    fetchCities();
  }, [selectedStateId, setValue, form]);


  const filteredCountries = countries.filter((c) =>
    c.label.toLowerCase().includes(countrySearch.toLowerCase())
  );
  const filteredStates = states.filter((s) =>
    s.label.toLowerCase().includes(stateSearch.toLowerCase())
  );
  const filteredCities = cities.filter((c) =>
    c.label.toLowerCase().includes(citySearch.toLowerCase())
  );


   useEffect(() => {
         if (!communityId) return

           const loadCommunity = async () => {
    try {
    
        const res = await getIndividualCommunity(communityId);
    
          setValue('communityName', res.name || '')
          setValue('communityCode', res.code || '')
          setValue('builderName', res.marketing_name || '')
          setValue('status', res.status_id?.toString() || '')
          setValue('startPrice', res.starting_price || '')
          setValue('propertyType', res.product_type_category)
          setValue('modelHomes',  res.plan_style)
          setValue('description', res.description || '')
          setValue('phoneNumber', res.phone || '')
          setValue('address', res.address || '')
          setValue('region', res.region_id?.toString() || '')
          setValue('latitude', res?.latitude ? String(res.latitude) : null);
          setValue('longitude', res?.latitude ? String(res.longitude) : null);
       
          setValue('status_c', res.status_c)
          setValue('amenities', res.community_amenities || '')
          setValue('hoaCompany', res.hoa_company || '')
          setValue('hoaCoverage', res.hoa_coverage || '')
          setValue('educationZone', res.nearest_school || '')
          setValue('supermarket', res.nearest_supermarket || '')
          setValue('hospital', res.hospitals || '')
          setValue('zip_code', res.zip_code || '')
          setValue("country", res.country_id?.toString() || "");
          setValue("state", "");
          setValue("city", ""); 
          setValue('communityWebsite', res.page_url || '')
          setValue('hoaCompanyContact', res.hoa_contact || '')

        
          setValue('nearbyLandmarks', res.nearby_landmarks)
          setValue('hoaFees', res.hoa_fees)
          setValue('availableLots', res?.available_lots ? String(res.available_lots) : null)
           setValue('parks', res.parks)



       if (res.country_id) {
        const statesRes = await getStatesByCountry(res.country_id);
        const statesData = statesRes.map((s: any) => ({ label: s.name, value: String(s.id) }));
        setStates(statesData);

        if (res.state_id && statesData.some((s:any) => s.value === String(res.state_id))) {
          setValue("state", String(res.state_id));

          // Load cities
          const citiesRes = await getCitiesByState(res.state_id);
          const citiesData = citiesRes.map((c: any) => ({ label: c.name, value: String(c.id) }));
          setCities(citiesData);

          if (res.city_id && citiesData.some((c:any) => c.value === String(res.city_id))) {
            setValue("city", String(res.city_id));
          }
        }
      }

      
          if (Array.isArray(res.homeDesigns) && res.homeDesigns.length > 0) {
            setValue('homeDesign', String(res.homeDesigns[0].id))
          }
    
           } catch {
      toast.error("Failed to load community data.");
    }
  };

         loadCommunity();

      }, [communityId, setValue])



      const onSubmit = (data: any) => {
        const formData = new FormData()
        formData.append('name', data.communityName)
        formData.append('status_id', data.status)
        if (data.logoFile) {
          formData.append('logo', data.logoFile) // File object
        }
        if (data.builderName) {
          formData.append('marketing_name', data.builderName)
        }
        if (data.pageUrl) {
          formData.append('seo_keywords', data.pageUrl)
          formData.append('hoa_due', data.pageUrl) // reused pageUrl
        }

        if (data.propertyType)
          formData.append('product_type_category_id', data.propertyType)
        if (data.modelHomes)
          formData.append('plan_style', data.modelHomes ==='null' ? null : data.modelHomes)
        if (data.communityCode) formData.append('code', data.communityCode)
        if (data.startPrice) formData.append('starting_price', data.startPrice)
        if (data.priceRangeId) formData.append('price_range_id', data.priceRangeId)
        if (data.overview) formData.append('overview', data.overview)
        if (data.description) formData.append('description', data.description)
        if (data.phoneNumber) formData.append('phone', data.phoneNumber)
        if (data.fax) formData.append('fax', data.fax)
        if (data.address) formData.append('address', data.address)
        if (data.city) formData.append('city_id', data.city)
        if (data.country) formData.append('country_id', data.country)
        if (data.state) formData.append('state_id', data.state)
        if (data.zip_code) formData.append('zip_code', data.zip_code)
        if (data.region) formData.append('region_id', data.region)
        if (data.latitude) formData.append('latitude', data.latitude)
        if (data.longitude) formData.append('longitude', data.longitude)
        if (data.drivingDirections)
          formData.append('driving_directions', data.drivingDirections)
        if (data.keySellingPoints)
          formData.append('key_selling_points', data.keySellingPoints)
        if (data.amenities) formData.append('community_amenities', data.amenities)
        if (data.hoaCompany) formData.append('hoa_company', data.hoaCompany)
        if (data.hoaCoverage) formData.append('hoa_coverage', data.hoaCoverage)
        if (data.hoaCompanyContact) formData.append('hoa_contact', data.hoaCompanyContact)
        if (data.nearbyLandmarks) formData.append('nearby_landmarks', data.nearbyLandmarks)
        if (data.hoaFees) formData.append('hoa_fees', data.hoaFees)
        if (data.availableLots) formData.append('available_lots', data.availableLots)
        if (data.parks) formData.append('parks', data.parks)
        if (data.status_c) formData.append('status_c', data.status_c)
        if (data.educationZone)
          formData.append('nearest_school', data.educationZone)
        if (data.supermarket)
          formData.append('nearest_supermarket', data.supermarket)
        if (data.hospital) formData.append('hospitals', data.hospital)
        if (data.propertyTaxRate)
          formData.append('property_tax_rate', data.propertyTaxRate)
        if (data.propertyConditionsDescription)
          formData.append(
            'property_conditions_description',
            data.propertyConditionsDescription
          )
        if (data.communityTermsDescription)
          formData.append(
            'community_terms_description',
            data.communityTermsDescription
          )
    
        if (data.communityWebsite)
          formData.append('page_url', data.communityWebsite)

        // File if you have a file for property_conditions_file
        if (data.propertyConditionsFile) {
          formData.append('property_conditions_file', data.propertyConditionsFile)
        }
        if (communityId) formData.append('_method', 'PUT')
        // Arrays
        if (Array.isArray(data.other_communities)) {
          data.other_communities.forEach((item: string | Blob, index: any) => {
            formData.append(`other_communities[${index}]`, item)
          })
        }
    
        if (Array.isArray(data.community_types)) {
          data.community_types.forEach((item: string | Blob, index: any) => {
            formData.append(`community_types[${index}]`, item)
          })
        }
    
        if (data.homeDesign && data.homeDesign !='null') {
          const homeDesignArray = data.homeDesign
            .split(',')
            .map((id: string) => id.trim())
    
         homeDesignArray.forEach((item: string, index: number) => {
            formData.append(`home_designs[${index}]`, item)
          })
        } 
    
    
        if (communityId) {
          updateCommunity(communityId, formData, 'form-data').then((res:any)=>{
            if(res){
               navigate({ to: `/${identifier}/community` })
            }
          })  .catch((err: any) => {
          const errorData = err?.response?.data;

          if (errorData?.message) {
            toast.error(errorData.message);
          } else {
            toast.error("Something went wrong");
          }
        });

        } else {
          saveCommunity(formData, 'form-data').then((res: any) => {
            if (res) {
              navigate({ to: `/${identifier}/community` })
            } 
          }).catch((err: any) => {
              const errorData = err?.response?.data;

              if (errorData?.message) {
                toast.error(errorData.message);
              } else {
                toast.error("Something went wrong");
              }
            });
        }
    
       
      }
    

      useEffect(() => {
        getAllPropertyTypeCategory().then((res: any) => {
        setPropertyTypeOptions(
            res.map((item: any) => ({
              value: String(item.id), // ensure consistent type
              label: item.name,
            }))
          );

        })
    
        getAllCommunityStatus().then((res: any) => {
          setCommunityStatus(res)
        })
    
        getAllCommunityModalHome().then((res: any) => {
        
          setCommunityModalHome( res.map((item: any) => ({
              value: String(item.id), // ensure consistent type
              label: item.name,
            })))

        })
        getAllCommunityHomeDesigns().then((res: any) => {
          setCommunityHomeDesign([
              { id: null, name: "Select Home Designs" },
              ...res
            ])
        })
        getAllCommunityRegions().then((res: any) => {
          setCommunityRegion(res)
        })
      }, [])
    


  return (
   <div className="bg-white px-0 py-4">
    
     <form onSubmit={handleSubmit(onSubmit)} className='w-full'>
          {/* Basic Information */}
          <div className='space-y-6'>
            <h3 className='text-md font-semibold text-[#111322] mb-3'>
              About this Community
            </h3>
            <Separator className="mb-5" />
            <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label>Community Name<span className='text-destructive'>*</span></Label>
                <Input
                  placeholder='Enter Community Name'
                  {...register('communityName')}
                  className='font-funnel w-full  '
                />
                {errors.communityName && (
                  <p className='flex items-center gap-1 text-xs text-destructive mt-1'>
                    <AlertCircle className="w-4 h-4" /> {errors.communityName.message}
                  </p>
                )}

              </div>
              <div className='space-y-2'>
                <Label>Community Code</Label>
                <Input
                  placeholder='Enter Community Code'
                  {...register('communityCode')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
                <Label>Builder Name</Label>
                <Input
                  placeholder='Enter Builder Name'
                  {...register('builderName')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
              
               

            <Controller
                  control={form.control}
                  name="propertyType"
                  render={({ field }) => (
                    <MultiSelectWithLabel
                      label="Home Type"
                      name="propertyType"
                      options={propertyTypeOptions}
                      value={field.value || []}
                      setValue={setValue}
                    />
                  )}
                />
                
              </div>
               <div className='space-y-2'>
                <Label>Community Status <span className='text-destructive'>*</span></Label>
            
                <Controller
                name="status"
                control={form.control}
                render={({ field }) => (
                  <Select
                    value={field.value || ''}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='font-funnel w-full mb-0'>
                      <SelectValue placeholder='Select Status' />
                    </SelectTrigger>
                    <SelectContent>
                      {communityStatus.map((item, index) => (
                        <SelectItem key={index} value={String(item.id)}>
                          {item.status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />

              {form.formState.errors.status && (
                <p className='flex items-center gap-1 text-xs text-destructive mt-1'>
                  <AlertCircle className="w-4 h-4" /> {form.formState.errors.status.message}
                </p>
              )}

              </div>


            <Controller
                  control={form.control}
                  name="status_c"
                  render={({ field }) => (
                    <div className="flex flex-col gap-2">
                      <label className="font-medium text-sm">Status</label>
                      <RadioGroup
                        value={field.value === 1 ? "active" : "inactive"}
                        onValueChange={(val) => field.onChange(val === "active" ? 1 : 0)}
                        className="flex gap-6"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="active" className="h-4 w-4" />
                          <span className="text-sm">Active</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="inactive" className="h-4 w-4" />
                          <span className="text-sm">Inactive</span>
                        </div>
                      </RadioGroup>
                    </div>
                  )}
                />



            </div>
          </div>
          {/* Location Details */}
          <div className='space-y-6'>
            <h3 className='text-md font-semibold text-[#111322] mb-3 mt-5'>
              Location Info
            </h3>
            <Separator/>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label>Address</Label>
                <Textarea
                  placeholder='Enter Site Address'
                  {...register('address')}
                  className='font-funnel w-full  '
                />
              </div>
            


 <div className="space-y-2">
        <Label>Country</Label>
        <Controller
          name="country"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
              onValueChange={(val) => {
                field.onChange(val);
              }}
            >
              <SelectTrigger className="w-full mb-0">
                <SelectValue placeholder="Select Country" />
              </SelectTrigger>
              <SelectContent>
                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                  <input
                    placeholder="Search..."
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    className="w-full border rounded p-1 text-sm"
                  />
                </div>
                {filteredCountries.length
                  ? filteredCountries.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))
                  : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      No data found
                    </div>
                  )}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      {/* State */}
      <div className="space-y-2">
        <Label>State</Label>
        <Controller
          name="state"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
            //  disabled={!selectedCountryId}
              onValueChange={(val) => field.onChange(val)}
            >
              <SelectTrigger className="w-full mb-0">
                <SelectValue placeholder="Select State" />
              </SelectTrigger>
              <SelectContent>
                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                  <input
                    placeholder="Search..."
                    value={stateSearch}
                    onChange={(e) => setStateSearch(e.target.value)}
                    className="w-full border rounded p-1 text-sm"
                  />
                </div>
                {filteredStates.length
                  ? filteredStates.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))
                  : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      No data found
                    </div>
                  )}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      {/* City */}
      <div className="space-y-2">
        <Label>City</Label>
        <Controller
          name="city"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
           //   disabled={!selectedStateId}
              onValueChange={(val) => field.onChange(val)}
            >
              <SelectTrigger className="w-full mb-0">
                <SelectValue placeholder="Select City" />
              </SelectTrigger>
              <SelectContent>
                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                  <input
                    placeholder="Search..."
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    className="w-full border rounded p-1 text-sm"
                  />
                </div>
                {filteredCities.length
                  ? filteredCities.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))
                  : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      No data found
                    </div>
                  )}
              </SelectContent>
            </Select>
          )}
        />
      </div>


 <div className='space-y-2'>
                <Label>Zip Code</Label>
                <Input
                  placeholder='Enter Zip Code'
                  {...register('zip_code')}
                  className='font-funnel w-full  '
                />
              </div>



                <div className='space-y-2'>
                <Label>Region <span className='text-destructive'>*</span></Label>
               <Controller
                name="region"
                control={form.control}
                rules={{ required: 'Region is required' }} // optional if using zod resolver
                render={({ field }) => (
                  <Select
                    value={field.value || ''}
                    onValueChange={(val) => field.onChange(val)}
                  >
                    <SelectTrigger className='font-funnel w-full mb-0'>
                      <SelectValue placeholder='Select Region' />
                    </SelectTrigger>
                    <SelectContent>
                      {communityRegion.map((item: any) => (
                        <SelectItem key={item.id} value={String(item.id)}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />

              {form.formState.errors.region && (
                <p className='flex items-center gap-1 text-xs text-destructive mt-1'>
                  <AlertCircle className="w-4 h-4" /> {form.formState.errors.region.message}
                </p>
              )}

              </div>

             

          
            </div>

            <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
              
              <div className='space-y-2'>
                 <Label>Phone Number</Label>
                <PhoneInputField
                  name="phoneNumber" // map to the same form field
                  placeholder="Enter Primary Number"
                  value={form.watch("phoneNumber") || ''} // get current value from RHF
                  onChange={(val) => form.setValue("phoneNumber", val)} // update RHF
                  onCountryCodeChange={(code) => form.setValue("phone_number_country_code", code)}
                  required
                />
              </div>
              
                    <div className='space-y-2'>
                <Label>Nearby Landmarks</Label>
                <Input
                  placeholder='Enter Nearby Landmarks'
                   {...register("nearbyLandmarks")}
                  className='font-funnel w-full  '
                />
              </div>

                      
                          <div className="space-y-2">
              <Label>Latitude</Label>
              <Input
                placeholder="e.g. 40.7608"
                {...register("latitude")}
                value={watch("latitude") ?? ""} // show empty string if null
                onChange={(e) => {
                  const val = e.target.value;
                  setValue("latitude", val ? val  : null); // convert empty to null
                }}
                className="font-funnel w-full"
              />
            </div>

              <div className="space-y-2">
                <Label>Longitude</Label>
                <Input
                  placeholder="e.g. 111.8910"
                  {...register("longitude")}
                  value={watch("longitude") ?? ""} // show empty string if null
                  onChange={(e) => {
                    const val = e.target.value;
                    setValue("longitude", val ? val : null); // convert empty to null
                  }}
                  className="font-funnel w-full"
                />
              </div>
        
            </div>

           <div className="grid grid-cols-1 gap-4 md:grid-cols-1 lg:grid-cols-1">
          {/*  <Card className="w-full p-4">
               
           <GoogleMap
              latitude={watch("latitude") || 20.5937}
              longitude={watch("longitude") || 78.9629}
              onChange={({ latitude, longitude }) => {
                setValue("latitude", latitude, { shouldValidate: true, shouldDirty: true });
                setValue("longitude", longitude, { shouldValidate: true, shouldDirty: true });
              }}
            />
    

            </Card>*/}

            </div>

   
          </div>

          {/* Pricing & Availability */}
          <div className='space-y-6'>
            <h3 className='text-md font-semibold text-[#111322] mb-3 mt-7'>
              Pricing & Availability
            </h3>
              <Separator/>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label>Start Price <span className='text-destructive'>*</span></Label>
                <Input
                  type='number'
                  placeholder='Enter price'
                  {...register('startPrice')}
                  className='font-funnel w-full  '
                />
                 
                 {errors.startPrice && (
                  <p className='flex items-center gap-1 text-xs text-destructive mt-1'>
                    <AlertCircle className="w-4 h-4" /> {errors.startPrice.message}
                  </p>
                )}

              </div>
              <div className='space-y-2'>
                <Label>HOA Fees</Label>
                <Input
                  type='number'
                  placeholder='Enter HOA Fees'
                  {...register('hoaFees')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
            
              <Controller
              control={form.control}
              name="modelHomes"
              render={({ field }) => (
                <MultiSelectWithLabel
                  label="Model Homes"
                  name="modelHomes"
                  options={communityModalHome}
                  value={field.value || []}
                  setValue={setValue}
                />
              )}
            />

              </div>
              <div className='space-y-2'>
                <Label>Home Design</Label>
                <Select
                  value={watch('homeDesign')}
                  onValueChange={(val) => setValue('homeDesign', val)}
                >
                  <SelectTrigger className='font-funnel w-full mb-0 '>
                    <SelectValue placeholder='Select Home Designs' />
                  </SelectTrigger>
                  <SelectContent>
                    {communityHomeDesign.map((item: any) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label>HOA Coverage</Label>
                <Input
                  type='text'
                  placeholder='Enter HOA Coverage'
                  {...register('hoaCoverage')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
                <Label>HOA Company</Label>
                <Input
                  type='text'
                  placeholder='Enter HOA Company'
                  {...register('hoaCompany')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
                <Label>HOA Company Contact</Label>
                <Input
                  type='number'
                  placeholder='Enter HOA Company Contact'
                  {...register('hoaCompanyContact')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
                <Label>Available Lots</Label>
                <Input
                  type='number'
                  placeholder='Enter Available Lots'
                  {...register('availableLots')}
                  className='font-funnel w-full  '
                />
              </div>
            </div>
          </div>
          {/* Community Features */}
          <div className='space-y-6'>
            <h3 className='text-md font-semibold text-[#111322] mb-3 mt-7'>
              Amenities & Factilities
            </h3>
            <Separator/>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label>Amenities</Label>
                <Input
                  type='text'
                  placeholder='Enter Amenities (separated by commas)'
                  {...register('amenities')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
                <Label>Education Zone</Label>
                <Input
                  type='text'
                  placeholder='Enter Education Zone'
                  {...register('educationZone')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
                <Label>Hospital</Label>
                <Input
                  type='text'
                  placeholder='Enter Hospital'
                  {...register('hospital')}
                  className='font-funnel w-full  '
                />
              </div>
               <div className='space-y-2'>
                <Label>Supermarket</Label>
                <Input
                  type='text'
                  placeholder='Enter Supermarket'
                  {...register('supermarket')}
                  className='font-funnel w-full  '
                />
              </div>
              <div className='space-y-2'>
                <Label>Parks</Label>
                <Input
                  type='number'
                  placeholder='Enter Parks'
                  {...register('parks')}
                  className='font-funnel w-full  '
                />
              </div>
            </div>
          </div>
          {/* Sales & Marketing */}
          <h3 className='text-md font-semibold text-[#111322] mb-3 mt-5'>
                Sales & Marketing
              </h3>
              <Separator/>
          <div className='grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-3 mt-5'>
            <div className='space-y-6'>
              <div className='space-y-2'>
                <Label>Community Website</Label>
                <Input
                  placeholder='Enter Page URL'
                  {...register('communityWebsite')}
                  className=' w-full '
                />
              </div>
            </div>
          </div>
     
          {/* Description */}
          <div className='space-y-2 mt-4'>
            <Label>Description</Label>
            <Textarea
              placeholder='Description'
              {...register('description')}
              className='font-funnel w-full  '
            />
          </div>
       
          {/* Actions */}
          <div className='mt-5 flex flex-col items-center justify-end gap-3 pt-2 sm:flex-row'>
            <Button type='reset' variant='outline' className='w-full sm:w-auto' onClick={() =>   navigate({ to: `/${identifier}/community` }) }>
              Cancel
            </Button>
            <Button
              type='submit'
              className='w-full bg-blue-600 hover:bg-blue-700 sm:w-auto'
            >
              Submit
            </Button>
          </div>
        </form>
 </div>
  );
};

export default Form;
