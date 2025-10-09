'use client';

import * as z from 'zod';
import { useForm,Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle } from 'lucide-react'
import { createModelHome,getModelHomesById,updateModelHome } from "@/api/modelHomes";
import {
  getCommunities,
  getHomeDesigns,
  getModelStatus,
} from "@/api/Dropdown";
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';
import { getCountries,getStatesByCountry,getCitiesByState } from '@/api/contact'
import { toast } from '@/lib/toast-utils'
import { getHomeDesignStories } from '@/api/Community';
import { getSalesAgent } from '@/api/Community';
import { getAllCommunityRegions } from '@/api/Community';
import { Separator } from '@/components/ui/separator';

// Validation schema
const formSchema = z.object({
  name: z.string().min(1, "Model Home Name is required"),
  model_home_id: z.string().regex(/^[a-zA-Z0-9]*$/, "Only alphanumeric allowed").optional(),
  floor_plan: z.string().optional(),
 // design_id: z.string().min(1, "Design is required"),
  community_id: z.string().min(1, "Community is required"),
  model_status: z.string(),

   design_id: z.string().optional(),


  status: z.number().optional(),

  home_address: z.string().optional(),
  region: z.string().optional(),
  city_id: z.string().optional(),
  state_id: z.string().optional(),
  country_id: z.string().optional(),
  zip_code: z.string().optional(),

longitude: z.coerce.number().nullable(),
latitude: z.coerce.number().nullable(),

area_sqft: z.number().optional(),
lot_size: z.number().optional(),
bedrooms: z.number().optional(),
bathrooms: z.number().optional(),
garage_capacity: z.number().optional(),

  stories: z.string().nullable().optional(),
 
  visiting_hours: z.string().optional(),
  sales_rep_id: z.string().nullable().optional(),
  marketing_description: z.string().optional(),
  virtual_tour_url: z.string()
    .refine((val) => val === "" || /^https?:\/\/.+$/.test(val), {
      message: "Enter a valid URL",
    })
    .optional(),
  video_url: z.string()
    .refine((val) => val === "" || /^https?:\/\/.+$/.test(val), {
      message: "Enter a valid URL",
    })
    .optional(),
});

interface Option {
  label: string;
  value: string;
}

interface OptionRegion {
  id: string;
  name: string;
}

function AddHomeDesignSkeleton() {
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

export default function ModelHomesForm() {
  // const router = useRouter();
  const navigate = useNavigate();
  const { id, identifier } = useParams({ strict: false });
  
   

  // State for loading, errors, dropdown data
  const [loading, setLoading] = useState(false);
  const [dropdownLoading, setDropdownLoading] = useState(true);
  // const [formError, setFormError] = useState<string | null>(null);

  const [communities, setCommunities] = useState<{ id: string, name: string }[]>([]);
  const [designs, setDesigns] = useState<{ id: string, name: string }[]>([]);
  const [modelStatuses, setModelStatuses] = useState<{ id: string, name: string }[]>([]);
  
    const [agents, setAgents] = useState<Option[]>([]);
     const [searchAgent, setAgentSearch] = useState('')
     const [communityRegion, setCommunityRegion] = useState<OptionRegion[]>([]);
  
   
  // Fetch dropdown data with error handling
  useEffect(() => {
    const fetchOptions = async () => {
      setDropdownLoading(true);
      // setFormError(null);
      try {
        const [c, d, e] = await Promise.all([
          getCommunities(),
          getHomeDesigns(),
          getModelStatus(),
        //  getSalesRep(),
       //   getStories(),
        ]);
   

        setCommunities(c);
        setDesigns(d);
        setModelStatuses(e);
       
      } catch (err: any) {
        // setFormError("Failed to load dropdown options. Please refresh.");
      } finally {
        setDropdownLoading(false);
      }
    };
    fetchOptions();
    fetchHomeDesignStories()
      getAllCommunityRegions().then((res: any) => {
    
        
              setCommunityRegion(res)
            })
  }, []);


  
       const fetchAgents = async () => {
          try {
          const data = await getSalesAgent(searchAgent);
              const formattedOptions = [
              { label: "Choose Sales Agent", value: null }, 
              ...data.map((item: any) => ({
                label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
                value: String(item.id),
              })),
            ];
           setAgents(formattedOptions)
     
          } catch (error) {
            //handleApiError(error, "Failed to fetch agent");
          }
        };
          useEffect(() => {
           fetchAgents()
        },[searchAgent])




        const fetchHomeDesignStories = async () => {
          try {
          const data = await getHomeDesignStories();
         
          const formattedOptions = [
        { label: "Choose Stories", value: null }, 
        ...data.map((item: any) => ({
          label: item.title,
          value: String(item.id),
        })),
      ];
  
        setHomeDesignOptionsStories(formattedOptions);
        
          } catch (error) {
          //  handleApiError(error, "Failed to fetch matrix");
          }
        };

  // Form hook with zod validation
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      model_home_id: "",
      floor_plan: "",
      design_id: "",
      community_id: "",
      model_status: "open",
      status: 1,
      visiting_hours: "",
      sales_rep_id: null,
      marketing_description: "",
      virtual_tour_url: "",
      video_url: "",
      home_address: "",
      region: '',
      latitude: null,
      longitude: null,
      stories: null,
      city_id: "",
      state_id: "",
      country_id: "",
      zip_code: "",
      area_sqft: undefined,
      lot_size: undefined,
      bedrooms: undefined,
      bathrooms: undefined,
      garage_capacity: undefined,
    },
  });

   const {
      //  register,
      //  handleSubmit,
        setValue,
      //  watch,
       // formState: { errors },
      } = form


   const [countries, setCountries] = useState<{ label: string; value: string }[]>([]);
    const [states, setStates] = useState<{ label: string; value: string }[]>([]);
    const [cities, setCities] = useState<{ label: string; value: string }[]>([]);
      const [homeDesignOptionsStories, setHomeDesignOptionsStories] = useState<Option[]>([]);
  
    const [countrySearch, setCountrySearch] = useState("");
    const [stateSearch, setStateSearch] = useState("");
    const [citySearch, setCitySearch] = useState("");
  
  
  
    const selectedCountryId = form.watch("country_id");
    const selectedStateId = form.watch("state_id");

   
  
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
  
    // ------------------ Fetch States when country changes ------------------
    useEffect(() => {
      if (!selectedCountryId) {
        setStates([]);
        setCities([]);
        setValue("state_id", "");
        setValue("city_id", "");
        return;
      }
  
      const fetchStates = async () => {
        try {
          const res = await getStatesByCountry(Number(selectedCountryId));
          const statesData = res.map((s: any) => ({ label: s.name, value: String(s.id) }));
          setStates(statesData);
  
          const currentState = form.getValues("state_id");
          if (currentState && !statesData.some((s:any) => s.value === currentState)) {
            setValue("state_id", "");
            setValue("city_id", "");
            setCities([]);
          }
        } catch {
          toast.error("Failed to load states.");
        }
      };
      fetchStates();
    }, [selectedCountryId, setValue, form]);
  
    // ------------------ Fetch Cities when state changes ------------------
    useEffect(() => {
      if (!selectedStateId) {
        setCities([]);
        setValue("city_id", "");
        return;
      }
  
      const fetchCities = async () => {
        try {
          const res = await getCitiesByState(Number(selectedStateId));
          const citiesData = res.map((c: any) => ({ label: c.name, value: String(c.id) }));
          setCities(citiesData);
  
          const currentCity = form.getValues("city_id");
          if (currentCity && !citiesData.some((c: any) => c.value === currentCity)) {
            setValue("city_id", "");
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

  // Form submission handler
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setLoading(true);
    // setFormError(null);
    // try {
    const payload = {
      ...values,
    city_id:  values.city_id !== "" ? Number(values.city_id) : null,
    state_id:  values.state_id !== "" ? Number(values.state_id) : null,
    country_id:  values.country_id !== "" ? Number(values.country_id) : null,
    design_id:  values.design_id !== "" ? Number(values.design_id) : null,
    latitude: values?.latitude ? Number(values.latitude) : null,
    longitude: values?.longitude ? Number(values.longitude) : null,
    sales_rep_id:  values.sales_rep_id !== "" ? values.sales_rep_id : null,
    };

    try {
      if(id){
        await updateModelHome(id,payload);
          toast.success('Model homes updated successfully', { duration: 3000 })
      } else {
         
        await createModelHome(payload);
        toast.success('Model homes added successfully', { duration: 3000 })
      }
      
      navigate({ to: `/${identifier}/model-homes` });
    } catch (error: any) {
      if (error.response && error.response.status === 422 && error.response.data) {
        const { errors } = error.response.data;
        // Set field errors for each invalid field
        if (errors) {
          Object.entries(errors).forEach(([key, messages]) => {
            form.setError(key as keyof typeof payload, {
              type: "server",
              message: Array.isArray(messages) ? messages[0] : messages
            });
          });
        }
        // setFormError(message || "Validation error. Please check your input.");
      } else {
        // Fallback for other errors
        // setFormError(error.message || "Submission error.");
      }
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };


  
   useEffect(() => {

 const fetchDataByID = async () => {
  if (!id) return;

  try {
   const data = await getModelHomesById(Number(id));
  
// Numeric fields that should be numbers in the form
const numericFields: (keyof z.infer<typeof formSchema>)[] = [
  "area_sqft",
  "bedrooms",
  "bathrooms",
  "garage_capacity",
  "lot_size",
  "stories", // if numeric
];

numericFields.forEach((field) => {
  form.setValue(
    field,
    data?.[field] !== undefined && data?.[field] !== null ? Number(data[field]) : null
  );
});

// Latitude/Longitude (if schema is string → transform)
form.setValue("latitude", data?.latitude !== null ? data.latitude : "");
form.setValue("longitude", data?.longitude !== null ? data.longitude : "");

// Text fields
const stringFields: (keyof z.infer<typeof formSchema>)[] = [
  "name",
  "home_address",
  "design_id",
  "floor_plan",
  "marketing_description",
  "virtual_tour_url",
  "video_url",
  "model_home_id",
  'sales_rep_id',
];

stringFields.forEach((field) => {
  form.setValue(field, data?.[field] != null ? String(data[field]) : "");
});

form.setValue(
  "visiting_hours",
  data?.visiting_hours != null ? String(data.visiting_hours) : ""
);

// IDs / codes
const idFields: (keyof z.infer<typeof formSchema>)[] = [
  "community_id",
  "country_id",
  "zip_code",
];



idFields.forEach((field) => {
  form.setValue(field, data?.[field] ?? "");
});

// Status fields
form.setValue("status", data?.status ?? 1);
form.setValue("model_status", data?.model_status ?? "open");

form.setValue("region", data?.region ?? "");

   if (data.country_id) {
        const statesRes = await getStatesByCountry(data.country_id);
        const statesData = statesRes.map((s: any) => ({ label: s.name, value: String(s.id) }));
        setStates(statesData);

        if (data.state_id && statesData.some((s:any) => s.value === String(data.state_id))) {
          setValue("state_id", String(data.state_id));

          // Load cities
          const citiesRes = await getCitiesByState(data.state_id);
          const citiesData = citiesRes.map((c: any) => ({ label: c.name, value: String(c.id) }));
          setCities(citiesData);

          if (data.city_id && citiesData.some((c:any) => c.value === String(data.city_id))) {
            setValue("city_id", String(data.city_id));
          }
        }
      }
  


  } catch (error) {
    console.error("Failed to fetch model home data:", error);
  }
};

fetchDataByID()


     }, [id]);



  if (dropdownLoading) return <AddHomeDesignSkeleton />;
  // Main render logic
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
        <>
          <section className="space-y-6">
            <h2 className="text-md font-semibold text-[#111322] mb-0">Basic Information</h2>
            <Separator className="mb-5 mt-3" />
            <div className="grid md:grid-cols-3 gap-4">

              <FormField
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Model Home Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Model Home Name" {...field} />
                    </FormControl>
                    {fieldState.error && (
                      <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                        <AlertCircle className="w-4 h-4" /> {fieldState.error.message}
                      </p>
                    )}
                  </FormItem>
                )}
              />


              <FormField
                control={form.control}
                name="model_home_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model ID / Code</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter Model ID" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

             

                  <FormItem>
                          <FormLabel>Home Designs</FormLabel>
                          <FormControl>
                            <Controller
                              name="design_id"
                              control={form.control}
                              render={({ field }) => (
                                <Select  onValueChange={field.onChange} value={field.value || ''}>
                                  <SelectTrigger className="w-[100%]">
                                    <SelectValue placeholder="Choose Design" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {designs?.map(option => (
                                      <SelectItem key={option.id} value={option.id.toString()}>
                                        {option.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </FormControl>
                        </FormItem>
            

                      <FormItem>
                    <FormLabel>Community</FormLabel>
                    <FormControl>
                      <Controller
                        name="community_id"
                        control={form.control}
                        render={({ field }) => (
                          <Select onValueChange={field.onChange} value={field.value || ''}>
                            <SelectTrigger className="w-[100%]">
                              <SelectValue placeholder="Select Community" />
                            </SelectTrigger>
                            <SelectContent>
                              {communities.map((c) => (
                                <SelectItem key={c.id} value={String(c.id)}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </FormControl>
              
                    {form.formState.errors.community_id && (
                    <p className='flex items-center gap-1 text-xs text-destructive mt-1'>
                        <AlertCircle className="w-4 h-4" /> {form.formState.errors.community_id.message?.toString()}
                      </p>
                    )}
                  </FormItem>


                      


               <FormItem>
                          <FormLabel>Model Status</FormLabel>
                          <FormControl>
                            <Controller
                              name="model_status"
                              control={form.control}
                              render={({ field }) => (
                                <Select  onValueChange={field.onChange} value={field.value || ''}>
                                  <SelectTrigger className="w-[100%]">
                                    <SelectValue placeholder="Select Status" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {modelStatuses.map(ms => (
                          <SelectItem key={ms.id} value={ms.id}>{ms.name}</SelectItem>
                        ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </FormControl>
                        </FormItem>
            

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <FormControl>
                      <RadioGroup
                       onValueChange={(val) => field.onChange(val === "active" ? 1 : 0)} // map to number
          value={field.value === 1 ? "active" : "inactive"} // display correctly
                       
                       className="flex gap-6">
                        <FormItem className="flex items-center space-x-2">
                          <RadioGroupItem value="active" />
                          <FormLabel>Active</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2">
                          <RadioGroupItem value="inactive" />
                          <FormLabel>Inactive</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>
          <section className="space-y-6">
            <h2 className="text-md font-semibold text-[#111322] mb-0">Location Details</h2>
              <Separator className="mb-5 mt-3" />
            <div className="grid md:grid-cols-3 gap-4">
              <FormField control={form.control} name="home_address" render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl><Textarea placeholder="Enter address" {...field} /></FormControl>
                </FormItem>
              )} />
             
             
             <div className="space-y-2">
       <FormItem><FormLabel>Country</FormLabel>
        <Controller
          name="country_id"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
              onValueChange={(val) => {
                field.onChange(val);
              }}
            >
              <SelectTrigger className="w-full">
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
        </FormItem>
      </div>

      {/* State */}
      <div className="space-y-2">
        <FormItem><FormLabel>State</FormLabel>
        <Controller
          name="state_id"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
            //  disabled={!selectedCountryId}
              onValueChange={(val) => field.onChange(val)}
            >
              <SelectTrigger className="w-full">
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
        </FormItem>
      </div>

      {/* City */}
      <div className="space-y-2">
        <FormItem><FormLabel>Zipcode</FormLabel>
        <Controller
          name="city_id"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
           //   disabled={!selectedStateId}
              onValueChange={(val) => field.onChange(val)}
            >
              <SelectTrigger className="w-full">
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
         </FormItem>
      </div>


              <FormField control={form.control} name="zip_code" render={({ field }) => (
                <FormItem><FormLabel>Zipcode</FormLabel><FormControl><Input placeholder='Enter ZipCode' {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="latitude" render={({ field }) => (
                <FormItem><FormLabel>Latitude</FormLabel><FormControl>
                  
                  <Input
          type="number"
          {...field}
          value={field.value ?? ""} // 👈 convert null → ""
          onChange={(e) =>
            field.onChange(e.target.value === "" ? null : Number(e.target.value))
          }
          placeholder='Enter Latitude'
        />
                  </FormControl></FormItem>
              )} />
              <FormField control={form.control} name="longitude" render={({ field }) => (
                <FormItem><FormLabel>Longitude</FormLabel><FormControl>
                  
                 <Input
          type="number"
          {...field}
          value={field.value ?? ""} // 👈 convert null → ""
          onChange={(e) =>
            field.onChange(e.target.value === "" ? null : Number(e.target.value))
          }
           placeholder='Enter Longitude'
        />
                  
                  
                  </FormControl></FormItem>
              )} />
              
              
        
   
               <FormItem>
                          <FormLabel>Region</FormLabel>
                          <FormControl>
                            <Controller
                              name="region"
                              control={form.control}
                              render={({ field }) => (
                                <Select  onValueChange={field.onChange} value={field.value || ''}>
                                  <SelectTrigger className="w-[100%]">
                                    <SelectValue placeholder="Choose Region" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {communityRegion?.map(option => (
                                      <SelectItem key={option.id} value={option.id.toString()}>
                                        {option.name}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </FormControl>
                        </FormItem>
            






            </div>
          </section>

           <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1'>
              <Card className="w-full p-4">
                {form.watch('latitude') && form.watch('longitude') ? (
                  <iframe
                    width="100%"
                    height="200"
                    style={{ border: 0 }}
                    src={`https://www.google.com/maps?q=${form.watch('latitude')},${form.watch('longitude')}&hl=en&z=14&output=embed`}
                    allowFullScreen
                  />
                ) : (
                  <div className="text-gray-500 text-center py-20">
                    Enter coordinates to preview map
                  </div>
                )}
              </Card>

            </div>

          <section className="space-y-6">
            <h2 className="text-md font-semibold text-[#111322] mb-0">Specifications</h2>
            <Separator className="mb-5 mt-3" />
            <div className="grid md:grid-cols-3 gap-4">
                <FormField
            control={form.control}
            name="area_sqft"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Square Footage</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                    placeholder='Enter Square Footage'
                  />
                </FormControl>
              </FormItem>
            )}
          />

              <FormField
                control={form.control}
                name="bedrooms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bedrooms</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                        placeholder='Enter Bedrooms'
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="bathrooms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bathrooms</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                        placeholder='Enter Bathrooms'
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="garage_capacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Garage Capacity</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        value={field.value ?? ''}
                        onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                        placeholder='Enter Garage Capacity'
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

             
               <FormItem>
                          <FormLabel>Stories</FormLabel>
                          <FormControl>
                            <Controller
                              name="stories"
                              control={form.control}
                              render={({ field }) => (
                                <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                                  <SelectTrigger className="w-[100%]">
                                    <SelectValue placeholder="Choose Stories" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {homeDesignOptionsStories?.map(option => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                            />
                          </FormControl>
                        </FormItem>


                  <FormField
            control={form.control}
            name="lot_size"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Lot Size</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : null)}
                    placeholder='Enter Lot Size'
                  />
                </FormControl>
              </FormItem>
            )}
          />


            </div>
          </section>

          <section className="space-y-6">
            <h2 className="text-md font-semibold text-[#111322] mb-0">Sales & Marketing</h2>
            <Separator className="mb-5 mt-3" />
            <div className="grid md:grid-cols-3 gap-4">

              <FormField control={form.control} name="visiting_hours" render={({ field }) => (
                <FormItem><FormLabel>Visiting Hours</FormLabel><FormControl><Input placeholder="Mon - 10 AM to 4 PM, Tue - 10 AM to 4 PM" {...field} /></FormControl></FormItem>
              )} />

              


              <FormItem>
                          <FormLabel>Sales Agent</FormLabel>
                          <FormControl>
                         <Controller
                    name="sales_rep_id"
                    control={form.control}
                    render={({ field }) => (
                      <Select
                        {...field}
                        onValueChange={field.onChange}
                        value={field.value || ''}
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Choose Sales Agent" />
                        </SelectTrigger>
              
                        <SelectContent>
                          {/* Search input inside dropdown */}
                          <div className="p-2">
                            <Input
                              placeholder="Search Agents..."
                              value={searchAgent}
                              onChange={(e) => setAgentSearch(e.target.value)}
                              className="mb-2 w-full"
                            />
                          </div>
              
                          {/* Filtered options */}
                          {agents.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    />
                          </FormControl>
                        </FormItem>
            </div>



          
            <div className="grid md:grid-cols-3 gap-4">
              <FormField control={form.control} name="virtual_tour_url" render={({ field }) => (
                <FormItem><FormLabel>Virtual Tour URL</FormLabel><FormControl>
                  <Input type="url" placeholder='Paste the Virtual Tour URL' {...field} /></FormControl></FormItem>
              )} />
              <FormField control={form.control} name="video_url" render={({ field }) => (
                <FormItem><FormLabel>Video URL</FormLabel><FormControl>
                  <Input placeholder='Paste the Video URL' type="url" {...field} /></FormControl>
                  </FormItem>
              )} />
            </div>

              <FormField control={form.control} name="marketing_description" render={({ field }) => (
              <FormItem><FormLabel>Marketing Description</FormLabel><FormControl><Textarea placeholder="Enter Description" {...field} /></FormControl></FormItem>
            )} />

          </section>
        </>

        {/* Submit Buttons */}
        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" className="w-[155px] h-[48px]">
            Cancel
          </Button>
          <Button
            type="submit"
            className="w-[155px] h-[48px] bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
            disabled={loading}
          >
            {loading ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </form>
    </Form>
  );
}