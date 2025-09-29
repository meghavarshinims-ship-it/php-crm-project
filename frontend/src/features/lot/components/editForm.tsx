import React,{ useState, useEffect,useRef } from 'react';
import { useForm, Controller, SubmitHandler, useWatch  } from 'react-hook-form';
import { Form, FormItem, FormLabel, FormControl } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { FormDatePicker } from './FormDatePicker';
import { toast } from 'sonner'
import { useNavigate, useParams,useSearch} from "@tanstack/react-router";
import { formatFloatValue } from '@/utils/numberFormat';


import { getHomeDesign,getHomeDesignStories, getLotStatus,getLotInfo, updateLot,getContacts,getSalesAgent, getSupervisor } from '@/api/lot';

interface HomeDesign {
  id: number;
  name: string;
  number_of_bedrooms: number | null;
  number_of_bathrooms: number | null;
  garage_capacity: number | null;
  home_design_story_id: number | null;
  square_footage: number | null;
}

interface IFormInput {
  lot_number: string;
  community_name: string;
  home_design_id: string;
  phase: string;
  lot_status_id:string;

  buyer_id: string;
  sales_agent_id: string;
  contract_date: Date | null;
  closing_date: Date | null;
  address: string;
  lot_size: string;
  ct_st_city: string;
  lot_facing: string | null;

  bedrooms:string;
  bathrooms:string,
  garage_capacity:string;
  home_design_story_id :string | null;

  base_price: string;
  lot_premium_price: string;
  total_price: string;
  reservation_fee: string;
  hoa_fees: string;

  construction_meeting_scheduled:Date | null;
  construction_meeting_held:Date | null;
  redesign_start_date:Date | null;
  redesign_finish_date:Date | null;
  projected_packet_prep_date:Date | null;
  packet_prep_completed_date:Date | null;


  permit_number:string;
  permit_issued_date: Date | null;
  construction_start_date: Date | null;
  supervisor_id: string;

  dig:string;
  footing:string;
  foundation:string;
  roofing:string;
  four_way:string;
  city_final:string;
  finishing:string;
  
  community_id:string;
    is_qmi: number;

}

interface Option {
  label: string;
  value: string;
}

const lotFacingOptions = [
  { label: 'North', value: 'north' },
  { label: 'South', value: 'south' },
   { label: 'East', value: 'east' },
    { label: 'West', value: 'west' },
];


 const EditForm: React.FC = () => {

  const navigate = useNavigate();
  const { identifier } = useParams({ strict: false });
  const { id,community_id }: any = useSearch({ from: '/$identifier/_authenticated/lot/editLot' })
  
  const form = useForm<IFormInput>({
    defaultValues: {
      lot_number: '',      
      community_id:community_id,
      community_name: '',
      home_design_id: '',
      phase: '',
      lot_status_id:'',
      address: '',
      lot_size: '',
      lot_facing: null,
      ct_st_city: '',
      bedrooms:'',
      bathrooms:'',
      garage_capacity:'',
        home_design_story_id :null,
      base_price: '',
      lot_premium_price: '',
      total_price: '',
      reservation_fee: '',
      hoa_fees: '',
      buyer_id: '',
      sales_agent_id: '',
      contract_date: null, 
      closing_date: null,
      construction_meeting_scheduled:null,
      construction_meeting_held:null,
      redesign_start_date:null,
      redesign_finish_date:null,
      projected_packet_prep_date:null,
      packet_prep_completed_date:null,
      permit_number:'',
      permit_issued_date:null,
      construction_start_date:null,
      supervisor_id:'',
      dig:'',
      footing:'',
      foundation:'',
      roofing:'',
      four_way:'',
      city_final:'',
      finishing:'',  
      is_qmi:0,
    },
  });



  const [homeDesignOptions, setHomeDesignOptions] = useState<Option[]>([]);
  const [homeDesignOptionsStories, setHomeDesignOptionsStories] = useState<Option[]>([]);
  const [lotStatusOptions, setLotStatusOptions] = useState<Option[]>([]);
  const [lotID, setLotID] = useState<string>(id);
  const [homeDesigns, setHomeDesigns] = useState<HomeDesign[]>([]);
   const [buyers, setBuyers] = useState<Option[]>([]);
   const [searchBuyer, setBuyerSearch] = useState('')
   const [agents, setAgents] = useState<Option[]>([]);
   const [searchAgent, setAgentSearch] = useState('')

   const [supervisor, setSupervisor] = useState<Option[]>([]);
   const [searchSupervisor, setSupervisorSearch] = useState('')

 
  
const toApiDate = (date?: Date | string | null) => {
  if (!date) return null;
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return null;

  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`; // ✅ YYYY-MM-DD format
};

const normalizeNumber = (value: string | number | undefined): number =>
  value === '' || value === undefined ? 0 : Number(value);


  const onSubmit: SubmitHandler<IFormInput> = async (data) => {

     
      const payload = {
    ...data,
     home_design_story_id : data.home_design_story_id  ? parseInt(data.home_design_story_id as unknown as string, 10) : null,
     buyer_id : data.buyer_id  ? parseInt(data.buyer_id as unknown as string, 10) : null,
    sales_agent_id : data.buyer_id  ? parseInt(data.sales_agent_id as unknown as string, 10) : null,
    

    is_qmi : data.is_qmi ===1 ? 1: 0,
    lot_facing: data.lot_facing ==='' ? null : data.lot_facing,
    home_design_id: data.home_design_id ==='' ? null : data.home_design_id,
    
    
    bedrooms: normalizeNumber(data.bedrooms),
    bathrooms: normalizeNumber(data.bathrooms),
    garage_capacity: normalizeNumber(data.garage_capacity),
    base_price: normalizeNumber(data.base_price),
    lot_premium_price: normalizeNumber(data.lot_premium_price),
    total_price: normalizeNumber(data.total_price),
    reservation_fee: normalizeNumber(data.reservation_fee),
    hoa_fees: normalizeNumber(data.hoa_fees),
    lot_size: normalizeNumber(data.lot_size),

  
    contract_date: toApiDate(data.contract_date),
    closing_date: toApiDate(data.closing_date),
      pre_construction_schedule: {
          construction_meeting_scheduled: toApiDate(data.construction_meeting_scheduled),
          construction_meeting_held: toApiDate(data.construction_meeting_held),
          redesign_start_date: toApiDate(data.redesign_start_date),
          redesign_finish_date: toApiDate(data.redesign_finish_date),
          projected_packet_prep_date: toApiDate(data.projected_packet_prep_date),
          packet_prep_completed_date: toApiDate(data.packet_prep_completed_date),
      },
        construction_tracking: {
            construction_status: 'planned',
            supervisor_id:data.supervisor_id  ? parseInt(data.supervisor_id as unknown as string, 10) : null,
            permit_number: data.permit_number,
            permit_issued_date:toApiDate(data.permit_issued_date),
            start_date: toApiDate(data.construction_start_date),
            dig_date: toApiDate(data.dig),
            footing_date: toApiDate(data.footing),
            foundation_date:toApiDate(data.foundation),
            roofing_date: toApiDate(data.roofing),
            four_way_date: toApiDate(data.four_way),
            city_final_date: toApiDate(data.city_final),
            finishing_date: toApiDate(data.finishing),
    },
   
  };
     
  try {
    await updateLot(lotID, payload);
     toast.success("Lot updated successfully!", { duration: 3000 });
     navigate({ to: `/${identifier}/community/${community_id}` });
   
  } catch (error) {
    handleApiError(error, "Failed to update lot");
  }


  };

   const handleApiError = (error: unknown, message: string) => {
      if (error instanceof Error) {
        toast.error(`${message}: ${error.message}`, { duration: 3000 });
      } else {
        toast.error(`${message}: Unknown error`, { duration: 3000 });
      }
    };

     const fetchHomeDesign = async () => {
        try {
        const data = await getHomeDesign();
       const formattedOptions = [
      { label: "Choose Home Design", value: null }, 
      ...data.map((item: any) => ({
        label: item.name,
        value: String(item.id),
      })),
    ];
      setHomeDesigns(data)
      setHomeDesignOptions(formattedOptions);
      
        } catch (error) {
          handleApiError(error, "Failed to fetch matrix");
        }
      };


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
          handleApiError(error, "Failed to fetch matrix");
        }
      };

          const fetchLotStatus = async () => {
        try {
        const data = await getLotStatus();
        
            const formattedOptions = [
            { label: "Choose Status", value: null }, 
            ...data.map((item: any) => ({
              label: item.name,
              value: String(item.id),
            })),
          ];

          setLotStatusOptions(formattedOptions);
      
        } catch (error) {
          handleApiError(error, "Failed to fetch Lot status");
        }
      };



       const fetchLotInfo = async () => {
        try {
        const data = await getLotInfo(lotID);
       
      form.setValue('lot_number', data.lot_number || '');
      form.setValue('community_name', data.community?.name || '');
      form.setValue('home_design_id', data.home_design_id || '');
      form.setValue('lot_status_id', data.lot_status_id || '');
      form.setValue('phase', data.phase || '');
      form.setValue('buyer_id', data.buyer_id || '');
      form.setValue('sales_agent_id', data.sales_agent_id || '');
      form.setValue('lot_size', formatFloatValue(data.lot_size) || '');
      form.setValue('address', data.address || '');
      form.setValue('bedrooms', formatFloatValue(data.bedrooms) || '');
      form.setValue('bathrooms', formatFloatValue(data.bathrooms) || '');
      form.setValue('garage_capacity', formatFloatValue(data.garage_capacity) || '');
      form.setValue('home_design_story_id', data.home_design_story_id  || '');
      form.setValue('contract_date', data.contract_date || '');
      form.setValue('closing_date', data.closing_date || '');
      form.setValue('base_price', formatFloatValue(data.base_price) || '');
      form.setValue('lot_premium_price', formatFloatValue(data.lot_premium_price) || '');
      form.setValue('total_price', formatFloatValue(data.total_price) || '');
      form.setValue('reservation_fee', formatFloatValue(data.reservation_fee) || '');
      form.setValue('hoa_fees', formatFloatValue(data.hoa_fees) || '');
     

      form.setValue('permit_number', data.construction_tracking?.permit_number || '');
      form.setValue('permit_issued_date', data.construction_tracking?.permit_issued_date || '');
      form.setValue('construction_start_date', data.construction_tracking?.start_date || '');
      form.setValue('dig', data.construction_tracking?.dig_date || '');
      form.setValue('footing', data.construction_tracking?.footing_date || '');
      form.setValue('foundation', data.construction_tracking?.foundation_date || '');
      form.setValue('roofing', data.construction_tracking?.roofing_date || '');
      form.setValue('four_way', data.construction_tracking?.four_way_date || '');
      form.setValue('city_final', data.construction_tracking?.city_final_date || '');
      form.setValue('finishing', data.construction_tracking?.finishing_date || '');
      form.setValue('supervisor_id', data.construction_tracking?.supervisor_id || '');

    
      form.setValue('construction_meeting_scheduled', data.pre_construction_schedule?.construction_meeting_scheduled || '');
      form.setValue('construction_meeting_held', data.pre_construction_schedule?.construction_meeting_held || '');
      form.setValue('redesign_start_date', data.pre_construction_schedule?.redesign_start_date || '');
      form.setValue('redesign_finish_date', data.pre_construction_schedule?.redesign_finish_date || '');
      form.setValue('projected_packet_prep_date', data.pre_construction_schedule?.projected_packet_prep_date || '');
      form.setValue('packet_prep_completed_date', data.pre_construction_schedule?.packet_prep_completed_date || '');                                   
      form.setValue('packet_prep_completed_date', data.pre_construction_schedule?.packet_prep_completed_date || '');
      form.setValue('lot_facing', data.lot_facing || '');
       form.setValue('is_qmi', data.is_qmi || '');

      form.setValue(
        'ct_st_city',
        [
          data.community?.city,
          data.community?.state,
          data.community?.zip_code
        ]
          .filter(Boolean) 
          .join(', ')    
      );
 
        } catch (error) {
          handleApiError(error, "Failed to fetch Lot Info");
        }
      };

        const fetchContacts = async () => {
        try {
        const data = await getContacts(searchBuyer);
            const formattedOptions = [
            { label: "Choose Buyer", value: null }, 
            ...data.map((item: any) => ({
              label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
              value: String(item.id),
            })),
          ];
         setBuyers(formattedOptions)
   
        } catch (error) {
          handleApiError(error, "Failed to fetch contacts");
        }
      };

        useEffect(() => {
         fetchContacts()
      },[searchBuyer])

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
          handleApiError(error, "Failed to fetch agent");
        }
      };
        useEffect(() => {
         fetchAgents()
      },[searchAgent])



       const fetchSupervisor = async () => {
        try {
        const data = await getSupervisor(searchSupervisor);
            const formattedOptions = [
            { label: "Choose Supervisor", value: null }, 
            ...data.map((item: any) => ({
              label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
              value: String(item.id),
            })),
          ];
         setSupervisor(formattedOptions)
   
        } catch (error) {
          handleApiError(error, "Failed to fetch agent");
        }
      };
        useEffect(() => {
         fetchSupervisor()
      },[searchSupervisor])



      useEffect(() => {
        setLotID(id)
        fetchHomeDesign()
        fetchHomeDesignStories()
         fetchLotStatus()
         fetchLotInfo()
      },[])





const homeDesignId = useWatch({ control: form.control, name: "home_design_id" });
const appliedForIdRef = useRef<string | null | undefined>(undefined);
useEffect(() => {
  if (!homeDesigns || homeDesigns.length === 0) return;
  const idStr = homeDesignId ? String(homeDesignId) : null;
  if (appliedForIdRef.current === idStr) return;
  appliedForIdRef.current = idStr;
  if (!idStr) {
    const currBed = form.getValues("bedrooms");
    const currBath = form.getValues("bathrooms");
    const currGarage = form.getValues("garage_capacity");
    if (!currBed && !currBath && !currGarage) {
      form.setValue("bedrooms", "");
      form.setValue("bathrooms", "");
      form.setValue("garage_capacity", "");
    }
    return;
  }
  const selectedId = Number(idStr);
  const selectedDesign = homeDesigns.find((d) => d.id === selectedId);
  if (!selectedDesign) return;
  const newBedrooms = formatFloatValue(selectedDesign.number_of_bedrooms);
  const newBathrooms = formatFloatValue(selectedDesign.number_of_bathrooms);
  const newGarage = formatFloatValue(selectedDesign.garage_capacity);
  if (form.getValues("bedrooms") !== newBedrooms) {
    form.setValue("bedrooms", newBedrooms);
  }
  if (form.getValues("bathrooms") !== newBathrooms) {
    form.setValue("bathrooms", newBathrooms);
  }
  if (form.getValues("garage_capacity") !== newGarage) {
    form.setValue("garage_capacity", newGarage);
  }
}, [homeDesignId, homeDesigns, form]);



  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-12 gap-4">
        <div className="col-span-12">
          <h2 className="m-2">Community Information</h2>
        </div>

    
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Lot No.</FormLabel>
            <FormControl>
              <Controller
                name="lot_number"
                control={form.control}
                //rules={{ required: 'Lot number is required' }}
                render={({ field }) => <Input {...field} placeholder="Enter Lot No." readOnly className="bg-gray-100 text-gray-700 cursor-not-allowed"   />}
              />
            </FormControl>
          </FormItem>
        </div>

 
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Community Name</FormLabel>
            <FormControl>
              <Controller
                name="community_name"
                control={form.control}
                render={({ field }) => <Input {...field} placeholder="Enter Community Name" className="bg-gray-100 text-gray-700 cursor-not-allowed" />}
              />
            </FormControl>
          </FormItem>
        </div>

        {/* Home Design */}
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Home Design Name</FormLabel>
            <FormControl>
              <Controller
                name="home_design_id"
                control={form.control}
              //  rules={{ required: 'Please choose a home design' }}
                render={({ field }) => (
                  <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="w-[100%]">
                      <SelectValue placeholder="Choose Home Design" />
                    </SelectTrigger>
                    <SelectContent>
                      {homeDesignOptions?.map(option => (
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

        {/* Phase */}
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Phase</FormLabel>
            <FormControl>
              <Controller
                name="phase"
                control={form.control}
                render={({ field }) => <Input {...field} className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500' placeholder="Enter Phase" />}
              />
            </FormControl>
          </FormItem>
        </div>


         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
         <FormItem>
  <FormLabel>Status</FormLabel>
  <FormControl>
    <Controller
      name="lot_status_id"
      control={form.control}
      rules={{ required: 'Please choose a lot status' }}
      render={({ field, fieldState }) => (
        <>
          <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choose Status" />
            </SelectTrigger>
            <SelectContent>
              {lotStatusOptions?.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {fieldState?.error && (
            <p className="text-red-500 text-sm">{fieldState.error.message}</p>
          )}
        </>
      )}
    />
  </FormControl>
  </FormItem>
        </div>


     



        <div className="col-span-12 mt-4 mb-4">
          <Separator />
        </div>

        {/* Sales & Tracking */}
        <div className="col-span-12">
          <h2>Sales & Tracking</h2>
        </div>

       
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Buyer Information</FormLabel>
            <FormControl>
           <Controller
      name="buyer_id"
      control={form.control}
      render={({ field }) => (
        <Select
          {...field}
          onValueChange={field.onChange}
          value={field.value || ''}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose Buyer" />
          </SelectTrigger>

          <SelectContent>
            {/* Search input inside dropdown */}
            <div className="p-2">
              <Input
                placeholder="Search Buyer..."
                value={searchBuyer}
                onChange={(e) => setBuyerSearch(e.target.value)}
                className="mb-2 w-full"
              />
            </div>

            {/* Filtered options */}
            {buyers.map((option) => (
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


              <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Sales Agent</FormLabel>
            <FormControl>
           <Controller
      name="sales_agent_id"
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

      

        
         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="contract_date"
            label="Contract Date"
            placeholder="Choose a Date"
            control={form.control}
            
          />
        </div>

          <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="closing_date"
            label="Closing Date"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>



        <div className="col-span-12 mt-4 mb-4">
          <Separator />
        </div>

        {/* Location Details */}
        <div className="col-span-12">
          <h2>Location Details</h2>
        </div>

        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Street Address</FormLabel>
            <FormControl>
              <Controller
                name="address"
                control={form.control}
                render={({ field }) => <Input className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500' 
                {...field} placeholder="Enter address" />}
              />
            </FormControl>
          </FormItem>
        </div>

        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>City/ State/ Zip</FormLabel>
            <FormControl>
              <Controller
                name="ct_st_city"
                control={form.control}
                render={({ field }) => <Input {...field} placeholder="Enter City/ State/ Zip"  className="bg-gray-100 text-gray-700 cursor-not-allowed" />}
              />
            </FormControl>
          </FormItem>
        </div>

        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Lot Size</FormLabel>
            <FormControl>
              <Controller
                name="lot_size"
                control={form.control}
                render={({ field }) => <Input {...field} className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500' type="number" placeholder="Enter Lot Size" />}
              />
            </FormControl>
          </FormItem>
        </div>

        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Lot Facing</FormLabel>
            <FormControl>
              <Controller
                name="lot_facing"
                control={form.control}
                render={({ field }) => (
                  <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="w-[100%]">
                      <SelectValue placeholder="Choose Lot Facing" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="null">Choose Lot Facing</SelectItem>
                      {lotFacingOptions.map(option => (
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


        <div className="col-span-12 mt-4 mb-4">
          <Separator />
        </div>

     
        <div className="col-span-12">
          <h2>Specifications</h2>
        </div>


              <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Bedrooms</FormLabel>
            <FormControl>
              <Controller
                name="bedrooms"
                control={form.control}
  
                render={({ field }) => <Input {...field} 
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500' type="number" placeholder="Enter Bedroom quantity" />}
              />
            </FormControl>
          </FormItem>
        </div>


            <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Bathrooms</FormLabel>
            <FormControl>
              <Controller
                name="bathrooms"
                control={form.control}

                render={({ field }) => <Input {...field} className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500' 
                type="number" placeholder="Enter Bathroom quantity" />}
              />
            </FormControl>
          </FormItem>
        </div>

            <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Garage Capacity</FormLabel>
            <FormControl>
              <Controller
                name="garage_capacity"
                control={form.control}
                render={({ field }) => <Input {...field}
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                type="number" placeholder="Enter Garage Capacity" />}
              />
            </FormControl>
          </FormItem>
        </div>

         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Stories</FormLabel>
            <FormControl>
              <Controller
                name="home_design_story_id"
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
        </div>


  <div className="col-span-12 mt-4 mb-4">
          <Separator />
        </div>

     
        <div className="col-span-12">
          <h2>Pricing & Financials</h2>
        </div>

      
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Base Price</FormLabel>
            <FormControl>
              <Controller
                name="base_price"
                control={form.control}
                render={({ field }) => <Input {...field} 
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                type="number" placeholder="Enter Base Price" />}
              />
            </FormControl>
          </FormItem>
        </div>


  <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Lot Premium Price</FormLabel>
            <FormControl>
              <Controller
                name="lot_premium_price"
                control={form.control}
                render={({ field }) => <Input {...field}
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                type="number" placeholder="Enter Lot Premium Price" />}
              />
            </FormControl>
          </FormItem>
        </div>

  <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Total Price(Home + Lot)</FormLabel>
            <FormControl>
              <Controller
                name="total_price"
                control={form.control}
                render={({ field }) => <Input 
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                {...field} type="number" placeholder="Enter Total Price" />}
              />
            </FormControl>
          </FormItem>
        </div>

  <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Reservation Fee</FormLabel>
            <FormControl>
              <Controller
                name="reservation_fee"
                control={form.control}
                render={({ field }) => <Input {...field}
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                placeholder="Enter Reservation Fee" />}
              />
            </FormControl>
          </FormItem>
        </div>


          <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>HOA / Community Fees</FormLabel>
            <FormControl>
              <Controller
                name="hoa_fees"
                control={form.control}
                render={({ field }) => <Input {...field} 
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                type="number" min={0} placeholder="Enter HOA / Community Fees" />}
              />
            </FormControl>
          </FormItem>
        </div>


         <div className="col-span-12 mt-4 mb-4">
          <Separator />
        </div>

     
        <div className="col-span-12">
          <h2>Pre Construction Schedule</h2>
        </div>



         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="construction_meeting_scheduled"
            label="Construction Metting Scheduled"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>




         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="construction_meeting_held"
            label="Construction Metting held"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>



         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="redesign_start_date"
            label="Redesign Start"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>

           
         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="redesign_finish_date"
            label="Redesign Finish"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>



       <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="projected_packet_prep_date"
            label="Projected Packet Prep"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>



    <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
                  <FormDatePicker
            name="packet_prep_completed_date"
            label="Projected Prep Completed Date"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


  <div className="col-span-12 mt-4 mb-4">
          <Separator />
        </div>

     
        <div className="col-span-12">
          <h2>Construction Tracking</h2>
        </div>





  <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Permit Number(s)</FormLabel>
            <FormControl>
              <Controller
                name="permit_number"
                control={form.control}
                render={({ field }) => <Input {...field}
                className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                placeholder="Enter Permit Number(s)" />}
              />
            </FormControl>
          </FormItem>
        </div>


<div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
                  <FormDatePicker
            name="permit_issued_date"
            label="Permit Issued"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
                  <FormDatePicker
            name="construction_start_date"
            label="Start Date"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Supervisor</FormLabel>
            <FormControl>
           <Controller
      name="supervisor_id"
      control={form.control}
      render={({ field }) => (
        <Select
          {...field}
          onValueChange={field.onChange}
          value={field.value || ''}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Choose Supervisor" />
          </SelectTrigger>

          <SelectContent>
            {/* Search input inside dropdown */}
            <div className="p-2">
              <Input
                placeholder="Search Supervisor..."
                value={searchSupervisor}
                onChange={(e) => setSupervisorSearch(e.target.value)}
                className="mb-2 w-full"
              />
            </div>

            {/* Filtered options */}
            {supervisor.map((option) => (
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


         {/*  <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Supervisor</FormLabel>
            <FormControl>
              <Controller
                name="supervisor_id"
                control={form.control}
                render={({ field }) => (
                  <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="w-[100%]">
                      <SelectValue placeholder="Choose Supervisor" />
                    </SelectTrigger>
                    <SelectContent>
                      {priorityOptions.map(option => (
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
        </div>*/}



         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
                  <FormDatePicker
            name="dig"
            label="Dig"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
        <FormDatePicker
            name="footing"
            label="Footing"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


            
         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
        <FormDatePicker
            name="foundation"
            label="Foundation"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
        <FormDatePicker
            name="roofing"
            label="Roofing"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


          <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
        <FormDatePicker
            name="four_way"
            label="4 way"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>


          <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
        <FormDatePicker
            name="city_final"
            label="City Final"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>



  <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
        <FormDatePicker
            name="finishing"
            label="Finishing"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>
<div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
  <FormItem>
    <FormLabel>Home Availability</FormLabel>
    <FormControl>
      <Controller
        name="is_qmi"
        control={form.control}
        render={({ field }) => (
          <Checkbox
            checked={field.value === 1} // true if value is 1
            onCheckedChange={(checked) =>
              field.onChange(checked ? 1 : 0) // store 1 or 0
            }
          />
        )}
      />
    </FormControl>
  </FormItem>
</div>







        <div className="col-span-12 mt-4 text-right">
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Form>
  );
};


export default EditForm;