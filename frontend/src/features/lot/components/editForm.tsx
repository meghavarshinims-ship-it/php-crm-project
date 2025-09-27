import React from 'react';
import { useForm, Controller, SubmitHandler } from 'react-hook-form';
import { Form, FormItem, FormLabel, FormControl } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { FormDatePicker } from './FormDatePicker';

interface IFormInput {
  lot_number: string;
  community_id: string;
  home_design_id: string;
  phase: string;
  buyer_id: string;
  sales_agent_id: string;
  contract_date: Date | null;
  closing_date: Date | null;
  address: string;
  lot_size: string;
  ct_st_city: string;
  lot_facing: string;

  bedrooms:string;
  bathrooms:string,
  garage_capacity:string;
  stories:string;

  base_price: string;
  lot_premium_price: string;
  total_price: string;
  reservation_fee: string;
  hoa_fees: string;

  construction_meeting_scheduled:Date | null;
  construction_meeting_held:Date | null;
  redesign_start:Date | null;
  redesign_finish:Date | null;
  project_packed_prep:Date | null;
  project_prep:Date | null;

  construction_status:string;
  premit_numbers:string;
  premit_issued: Date | null;
  construction_start_date: Date | null;

  supervisor_id: string,

}

const priorityOptions = [
  { label: 'Hello', value: '1' },
  { label: 'World', value: '2' },
];

 const EditForm: React.FC = () => {
  const form = useForm<IFormInput>({
    defaultValues: {
      lot_number: '',
      community_id: '',
      home_design_id: '',
      buyer_id: '',
      sales_agent_id: '',
      phase: '',
      contract_date: null,
      closing_date: null,
      address: '',
      lot_size: '',
      lot_facing: '',
      ct_st_city: '',
      bedrooms:'',
      bathrooms:'',
      garage_capacity:'',
      stories:'',
      base_price: '',
      lot_premium_price: '',
      total_price: '',
      reservation_fee: '',
      hoa_fees: '',

      construction_meeting_scheduled:null,
      construction_meeting_held:null,
      redesign_start:null,
      redesign_finish:null,
      project_packed_prep:null,
      project_prep:null,


      construction_status:'',
      premit_numbers:'',
      premit_issued:null,
      construction_start_date:null,
      supervisor_id:'',

      


    },
  });

  const onSubmit: SubmitHandler<IFormInput> = data => {
    console.log('Form submitted:', data);
  };


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-12 gap-4">
        <div className="col-span-12">
          <h2 className="m-2">Community Information</h2>
        </div>

        {/* Lot Number */}
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Lot No.</FormLabel>
            <FormControl>
              <Controller
                name="lot_number"
                control={form.control}
                rules={{ required: 'Lot number is required' }}
                render={({ field }) => <Input {...field} placeholder="Enter Lot No." />}
              />
            </FormControl>
          </FormItem>
        </div>

        {/* Community Name */}
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Community Name</FormLabel>
            <FormControl>
              <Controller
                name="community_id"
                control={form.control}
                render={({ field }) => <Input {...field} placeholder="Enter Community Name" />}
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
                rules={{ required: 'Please choose a home design' }}
                render={({ field }) => (
                  <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="w-[100%]">
                      <SelectValue placeholder="Choose Home Design" />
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
        </div>

        {/* Phase */}
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Phase</FormLabel>
            <FormControl>
              <Controller
                name="phase"
                control={form.control}
                render={({ field }) => <Input {...field} placeholder="Enter Phase" />}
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

        {/* Buyer */}
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Buyer Information</FormLabel>
            <FormControl>
              <Controller
                name="buyer_id"
                control={form.control}
                render={({ field }) => (
                  <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="w-[100%]">
                      <SelectValue placeholder="Choose Buyer" />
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
        </div>

        {/* Sales Agent */}
        <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Sales Agent</FormLabel>
            <FormControl>
              <Controller
                name="sales_agent_id"
                control={form.control}
                render={({ field }) => (
                  <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="w-[100%]">
                      <SelectValue placeholder="Choose Sales Agent" />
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
                render={({ field }) => <Input {...field} placeholder="Enter address" />}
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
                render={({ field }) => <Input {...field} placeholder="Enter City/ State/ Zip" />}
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
                render={({ field }) => <Input {...field} placeholder="Enter Lot Size" />}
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
  
                render={({ field }) => <Input {...field} placeholder="Enter Bedroom quantity" />}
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

                render={({ field }) => <Input {...field} placeholder="Enter Bathroom quantity" />}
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
                render={({ field }) => <Input {...field} placeholder="Enter Garage Capacity" />}
              />
            </FormControl>
          </FormItem>
        </div>

         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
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
                render={({ field }) => <Input {...field} placeholder="Enter Base Price" />}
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
                render={({ field }) => <Input {...field} placeholder="Enter Lot Premium Price" />}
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
                render={({ field }) => <Input {...field} placeholder="Enter Total Price" />}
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
                render={({ field }) => <Input {...field} placeholder="Enter Reservation Fee" />}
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
                render={({ field }) => <Input {...field} placeholder="Enter HOA / Community Fees" />}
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
            name="redesign_start"
            label="Redesign Start"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>

           
         <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="redesign_finish"
            label="Redesign Finish"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>



       <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
           <FormDatePicker
            name="project_packed_prep"
            label="Projected Packet Prep"
            placeholder="Choose a Date"
            control={form.control}
          />
        </div>



    <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
                  <FormDatePicker
            name="project_prep"
            label="Projected Prep"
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
            <FormLabel>Construction Status</FormLabel>
            <FormControl>
              <Controller
                name="construction_status"
                control={form.control}
                render={({ field }) => (
                  <Select {...field} onValueChange={field.onChange} value={field.value || ''}>
                    <SelectTrigger className="w-[100%]">
                      <SelectValue placeholder="Choose Construction Status" />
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
        </div>


  <div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
          <FormItem>
            <FormLabel>Permit Number(s)</FormLabel>
            <FormControl>
              <Controller
                name="premit_numbers"
                control={form.control}
                render={({ field }) => <Input {...field} placeholder="Enter Permit Number(s)" />}
              />
            </FormControl>
          </FormItem>
        </div>


<div className="col-span-12 sm:col-span-6 md:col-span-4 lg:col-span-4">
                  <FormDatePicker
            name="premit_issued"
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
        </div>


        <div className="col-span-12 mt-4 text-right">
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Form>
  );
};


export default EditForm;