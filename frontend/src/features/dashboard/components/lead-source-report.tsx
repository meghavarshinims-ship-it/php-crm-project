import { CommonTable } from '@/components/common-table/CommonTable'
import { useForm, FormProvider } from 'react-hook-form';
import { useEffect, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  //Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'

import { getPipelines } from "@/api/Opportunity";
import { AddSourceDialog } from '@/components/common-addSourceDialog/AddSourceDialog';
import { usePermissionStore } from '@/stores/permissionStore';
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState';
import showEmptyIconLeadSource from "@/assets/dashboard_emptyleadsourcereport.svg"


interface CalendarFormValues {
  type: 'All' | 'Event' | 'test' | '';
}

interface LeadSourceReportViewProps {
  columns: any
  data: any[]
  onFilterChange?: (value: string) => void;
  setLeadData?: any
}

type PipelineOption = {
  id: number;
  name: string;
};

export function LeadSourceReportView({ columns, data, onFilterChange, setLeadData }: LeadSourceReportViewProps) {


  const [pipelineData, setPipelineData] = useState<PipelineOption[]>([]);

  const form = useForm<CalendarFormValues>({
    defaultValues: {
      type: '',
    },
  });


  useEffect(() => {
    if (form.watch('type')) {
      onFilterChange?.(form.watch('type'));
    }
  }, [form.watch('type')]);


  useEffect(() => {


    async function fetchPipelines() {
      try {

        const pipes = await getPipelines({});
        const mappedPipelines: PipelineOption[] = pipes.map((p: any) => ({
          id: p.id,
          name: p.name,
        }));
        setPipelineData(mappedPipelines);

      } catch (err) {
        console.error(err);
      }
    }

    fetchPipelines()


  }, [])
 const permission = usePermissionStore((state) => state.permissions);
  return (
    <>
      <div className='mb-5 flex items-start justify-between'>
        <div className='flex flex-col'>
          <div className='flex items-center gap-4'>
            <p className='text-[#111322]'>Lead Source Report</p>
            {permission.includes('dashboard.add') && 
            <AddSourceDialog setLeadData={setLeadData} />
            }     
          </div>
          <h1 className='text-2xl font-bold tracking-tight'>{data.length}</h1>
        </div>

        {/* Right side: Filter */}
        <div className='flex items-center'>
          <FormProvider {...form}>
            <form >
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>All Pipelines</FormLabel>
                    <Select
                      onValueChange={(val) => {
                        field.onChange(val);   // update form state
                        onFilterChange?.(val); // trigger parent callback immediately
                      }}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger style={{ width: '200px' }}>
                          <SelectValue placeholder="All" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>

                        {pipelineData.length > 0 && pipelineData.map((pipeline) => (
                          <SelectItem key={pipeline.id} value={String(pipeline.id)}>
                            {pipeline.name}
                          </SelectItem>
                        ))}

                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </FormProvider>
        </div>
      </div>

      {/* Table or No Data Message */}
      {data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-4">
          {/* <p className="text-sm mt-2">No data found.</p> */}
          <EmptyCardState
              imageSrc={showEmptyIconLeadSource}
              title="No data found"
          />

        </div>
      ) : (
        <CommonTable columns={columns} data={data} />
      )}
    </>
  );
}
