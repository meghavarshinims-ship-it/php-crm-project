import { CommonTable } from '@/components/common-table/CommonTable'
import { useForm, FormProvider } from 'react-hook-form';
import { useEffect } from 'react';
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

interface CalendarFormValues {
  type: 'All' | 'Event' | 'test' | ''; 
}

interface LeadSourceReportViewProps {
  columns: any
  data: any[]
  onFilterChange?: (value: string) => void; 
}

export function LeadSourceReportView({ columns, data, onFilterChange }: LeadSourceReportViewProps) {
  const form = useForm<CalendarFormValues>({
    defaultValues: {
      type: '', 
    },
  });

  // 🔥 Trigger when select value changes
  useEffect(() => {
    if (form.watch('type')) {
      onFilterChange?.(form.watch('type'));
    }
  }, [form.watch('type')]);

  return (
    <>
      <div className='mb-5 flex items-start justify-between'>
        <div className='flex flex-col'>
          <p className='text-[#111322]'>Lead Source Report</p>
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
                        <SelectItem value="All">All</SelectItem>
                        <SelectItem value="test">Test</SelectItem>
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
          <p className="text-sm mt-2">No data found.</p>
        </div>
      ) : (
        <CommonTable columns={columns} data={data} />
      )}
    </>
  );
}
