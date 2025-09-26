'use client';

import * as z from 'zod';
import { useForm } from 'react-hook-form';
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

import { createModelHome } from "@/api/modelHomes";
import {
  getCommunities,
  getHomeDesigns,
  getModelStatus,
  getSalesRep,
  getStories,
} from "@/api/Dropdown";
import { useEffect, useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';

// Validation schema
const formSchema = z.object({
  name: z.string().min(1, "Model Home Name is required"),
  model_home_id: z.string().regex(/^[a-zA-Z0-9]*$/, "Only alphanumeric allowed").optional(),
  floor_plan: z.string().optional(),
  design_id: z.string().min(1, "Design is required"),
  community_id: z.string().min(1, "Community is required"),
  model_status: z.enum(["open", "under_construction", "closed", "coming_soon"], {
    required_error: "Model status is required",
  }),
  status: z.enum(["active", "inactive"], {
    required_error: "Status is required",
  }),
  home_address: z.string().optional(),
  region: z.string().optional(),
  city_id: z.string().optional(),
  state_id: z.string().optional(),
  country_id: z.string().optional(),
  zip_code: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  area_sqft: z.string().optional(),
  bedrooms: z.string().optional(),
  bathrooms: z.string().optional(),
  garage_capacity: z.string().optional(),
  stories: z.enum(["one_story", "two_story", "multi_level"], {
    required_error: "Stories is required",
  }),
  lot_size: z.string().optional(),
  visiting_hours: z.string().optional(),
  sales_rep_id: z.string().optional(),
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

export default function ModelHomesForm({ type = "add" }: { type: string }) {
  const router = useRouter();

  // State for loading, errors, dropdown data
  const [loading, setLoading] = useState(false);
  const [dropdownLoading, setDropdownLoading] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);

  const [communities, setCommunities] = useState<{ id: string, name: string }[]>([]);
  const [designs, setDesigns] = useState<{ id: string, name: string }[]>([]);
  const [modelStatuses, setModelStatuses] = useState<{ id: string, name: string }[]>([]);
  const [salesRep, setSalesRep] = useState<{ id: string, name: string }[]>([]);
  const [stories, setStories] = useState<{ id: string, name: string }[]>([]);

  // Fetch dropdown data with error handling
  useEffect(() => {
    const fetchOptions = async () => {
      setDropdownLoading(true);
      setFormError(null);
      try {
        const [c, d, e, f, g] = await Promise.all([
          getCommunities(),
          getHomeDesigns(),
          getModelStatus(),
          getSalesRep(),
          getStories(),
        ]);
        setCommunities(c);
        setDesigns(d);
        setModelStatuses(e);
        setSalesRep(f);
        setStories(g);
      } catch (err: any) {
        setFormError("Failed to load dropdown options. Please refresh.");
      } finally {
        setDropdownLoading(false);
      }
    };
    fetchOptions();
  }, []);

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
      status: "active",
      visiting_hours: "",
      sales_rep_id: "",
      marketing_description: "",
      virtual_tour_url: "",
      video_url: "",
      home_address: "",
      region: "",
      latitude: "",
      longitude: "",
      area_sqft: "",
      bedrooms: "",
      bathrooms: "",
      garage_capacity: "",
      stories: "one_story",
      lot_size: "",
      city_id: "",
      state_id: "",
      country_id: "",
      zip_code: "",
    },
  });

  // Form submission handler
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    setLoading(true);
    setFormError(null);
    // try {
      const payload = {
        ...values,
        community_id: values.community_id || null,
        design_id: values.design_id || null,
        sales_rep_id: values.sales_rep_id || null,
        stories: values.stories || null,
        model_status: values.model_status || null,
        latitude: values.latitude || null,
        longitude: values.longitude || null,
        area_sqft: values.area_sqft || null,
        bedrooms: values.bedrooms || null,
        bathrooms: values.bathrooms || null,
        garage_capacity: values.garage_capacity || null,
        lot_size: values.lot_size || null,
        city_id: values.city_id || null,
        state_id: values.state_id || null,
        country_id: values.country_id || null,
        zip_code: values.zip_code || null,
        visiting_hours: values.visiting_hours || null,
      };

    try {
      const res = await createModelHome(values);
        router.push("/model-homes");
    } catch (error: any) {
      if (error.response && error.response.status === 422 && error.response.data) {
        const { message, errors } = error.response.data;
        // Set field errors for each invalid field
        if (errors) {
          Object.entries(errors).forEach(([key, messages]) => {
            form.setError(key as keyof typeof payload, {
              type: "server",
              message: Array.isArray(messages) ? messages[0] : messages
            });
          });
        }
        setFormError(message || "Validation error. Please check your input.");
      } else {
        // Fallback for other errors
        setFormError(error.message || "Submission error.");
      }
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };
if (dropdownLoading) return <AddHomeDesignSkeleton />;
  // Main render logic
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
          <>
          <section className="space-y-6">
                    <h2 className="text-lg font-semibold">Basic Information</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                      
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Model Home Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter Model Home Name" {...field} />
                            </FormControl>
                            <FormMessage />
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
          
                      <FormField
                        control={form.control}
                        name="design_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Associated Design</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value || ''}>
                              <FormControl>
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select Design" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {designs.map(d => (
                                  <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
          
                      <FormField
                        control={form.control}
                        name="community_id"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Community</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value||''}>
                              <FormControl>
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select Community" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {communities.map(c => (
                                  <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
          
                      <FormField
                        control={form.control}
                        name="model_status"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Model Status</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Select Status" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {modelStatuses.map(ms => (
                                  <SelectItem key={ms.id} value={ms.id}>{ms.name}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
          
                      <FormField
                        control={form.control}
                        name="status"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Status</FormLabel>
                            <FormControl>
                              <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex gap-6">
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
                    <h2 className="text-lg font-semibold">Location Details</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField control={form.control} name="home_address" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address</FormLabel>
                          <FormControl><Textarea placeholder="Enter address" {...field} /></FormControl>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="city_id" render={({ field }) => (
                        <FormItem><FormLabel>City</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="state_id" render={({ field }) => (
                        <FormItem><FormLabel>State</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="country_id" render={({ field }) => (
                        <FormItem><FormLabel>Country</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="zip_code" render={({ field }) => (
                        <FormItem><FormLabel>Zipcode</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="latitude" render={({ field }) => (
                        <FormItem><FormLabel>Latitude</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="longitude" render={({ field }) => (
                        <FormItem><FormLabel>Longitude</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="region" render={({ field }) => (
                        <FormItem><FormLabel>Region</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                    </div>
                  </section>
          
                  <section className="space-y-6">
                    <h2 className="text-lg font-semibold">Specifications</h2>
                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField control={form.control} name="area_sqft" render={({ field }) => (
                        <FormItem><FormLabel>Square Footage</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="bedrooms" render={({ field }) => (
                        <FormItem><FormLabel>Bedrooms</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="bathrooms" render={({ field }) => (
                        <FormItem><FormLabel>Bathrooms</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="garage_capacity" render={({ field }) => (
                        <FormItem><FormLabel>Garage Capacity</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="stories" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Stories</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value||''}>
                            <FormControl>
                              <SelectTrigger className="w-full"><SelectValue placeholder="Select Story" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {stories.map(s => (
                                <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="lot_size" render={({ field }) => (
                        <FormItem><FormLabel>Lot Size</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
                      )} />
                    </div>
                  </section>
          
                  <section className="space-y-6">
                    <h2 className="text-lg font-semibold">Sales & Marketing</h2>
                    <div className="grid md:grid-cols-2 gap-6">
          
                      <FormField control={form.control} name="visiting_hours" render={({ field }) => (
                        <FormItem><FormLabel>Visiting Hours</FormLabel><FormControl><Input placeholder="Mon - 10 AM to 4 PM" {...field} /></FormControl></FormItem>
                      )} />
          
                      <FormField control={form.control} name="sales_rep_id" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sales Representative</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value||''}>
                            <FormControl>
                              <SelectTrigger className="w-full"><SelectValue placeholder="Select Sales Rep" /></SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {salesRep.map(d => (
                              <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )} />
                    </div>
          
                    <FormField control={form.control} name="marketing_description" render={({ field }) => (
                      <FormItem><FormLabel>Marketing Description</FormLabel><FormControl><Textarea placeholder="Enter Description" {...field} /></FormControl></FormItem>
                    )} />
          
                    <div className="grid md:grid-cols-2 gap-6">
                      <FormField control={form.control} name="virtual_tour_url" render={({ field }) => (
                        <FormItem><FormLabel>Virtual Tour URL</FormLabel><FormControl><Input type="url" {...field} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="video_url" render={({ field }) => (
                        <FormItem><FormLabel>Video URL</FormLabel><FormControl><Input type="url" {...field} /></FormControl></FormItem>
                      )} />
                    </div>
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
