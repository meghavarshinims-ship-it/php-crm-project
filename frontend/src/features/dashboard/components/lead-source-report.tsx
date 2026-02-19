import { CommonTable } from '@/components/common-table/CommonTable'
import { useForm, FormProvider } from 'react-hook-form';
import { useEffect, useState, useCallback } from 'react';

import { useTranslation } from "react-i18next";
import { SearchableSelect } from "@/components/ui/searchable-dropdown";
import {
  //Form,
  //FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { DataTableNewPagination } from '@/features/contacts/components/ContactTable/TableToolbar/DataTableNewPagination';
import { getCoreRowModel, useReactTable } from '@tanstack/react-table';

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
  loading?: boolean
  meta?: any
  offset?: number
  setOffset?: React.Dispatch<React.SetStateAction<number>>
  cursor?: string | null
  setCursor?: (v: string | null) => void
  limit?: number
  setLimit?: (limit: number) => void
}

type PipelineOption = {
  id: number;
  name: string;
};

export function LeadSourceReportView({ columns, data, onFilterChange, setLeadData, loading, meta, offset = 0, setOffset, cursor = null, setCursor, limit = 25, setLimit }: LeadSourceReportViewProps) {
  const { t, i18n } = useTranslation();
  const [leadsourceLoading, setLeadSourceLoading] = useState(false);
  const [pipelineData, setPipelineData] = useState<PipelineOption[]>([]);
  const [pipelineSearchResults, setPipelineSearchResults] = useState<{ label: string; value: string }[]>([]);
  const [isSearchingPipelines, setIsSearchingPipelines] = useState(false);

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
        setLeadSourceLoading(true);
        const pipes = await getPipelines({}, i18n.language);
        const mappedPipelines: PipelineOption[] = pipes.map((p: any) => ({
          id: p.id,
          name: p.name,
        }));
        setPipelineData(mappedPipelines);

      } catch (err) {
        console.error(err);
      } finally {
        setLeadSourceLoading(false);
      }
    }

    fetchPipelines()
  }, [i18n.language]);

  // Initialize search results
  useEffect(() => {
    if (pipelineData) {
       const options = pipelineData.map((p) => ({ label: truncate(p.name), value: p.id.toString() }));
       setPipelineSearchResults([
         { label: t('common.all'), value: "all" },
         ...options
       ]);
    }
  }, [pipelineData, t]);

  const handlePipelineSearch = useCallback(async (query: string) => {
    setIsSearchingPipelines(true);
    try {
      const res = await getPipelines({ name: query, limit: 10 }, i18n.language);
      const options = res.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() }));
      setPipelineSearchResults([
         { label: t('common.all'), value: "all" },
         ...options
      ]);
    } catch (error) {
      console.error("Failed to search pipelines", error);
    } finally {
      setIsSearchingPipelines(false);
    }
  }, [i18n.language, t]);
 const permission = usePermissionStore((state) => state.permissions);

 const truncate = (text: string, max = 50) =>
  text.length > max ? text.slice(0, max) + "…" : text;
  
  // Initialize table for pagination
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });
 
  return (
    <>
 <div className='mb-0 flex flex-col sm:flex-row sm:items-start lg:items-end sm:justify-between gap-4'>
  <div className='flex flex-col'>
    <div className='flex items-center gap-2 lg:gap-4 flex-wrap'>
      <p className='text-[#111322]'>{t("dashboard.leadSourceReport")}</p>
      {permission.includes('dashboard.add') && <AddSourceDialog setLeadData={setLeadData} />}
    </div>
    <h1 className='text-2xl font-bold tracking-tight'>{meta?.total ?? data.length}</h1>
  </div>

  <div className='flex items-center flex-wrap'>
          <FormProvider {...form}>
            <form >
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='hidden'>{t("dashboard.allPipelines")}</FormLabel>
                    
                    <SearchableSelect
                        value={field.value}
                        onValueChange={async (val) => {
                             const newValue = val === '' ? 'all' : val;
                             setLeadSourceLoading(true);
                             field.onChange(newValue);
                             await onFilterChange?.(newValue);
                             setLeadSourceLoading(false);
                        }}
                        onSearch={handlePipelineSearch}
                        searchResults={pipelineSearchResults}
                        isLoading={isSearchingPipelines}
                        options={[
                            { label: t('common.all'), value: "all" },
                            ...pipelineData.map((p) => ({
                                label: truncate(p.name),
                                value: p.id.toString(),
                            }))
                        ]}
                        placeholder={t("common.all")}
                        searchPlaceholder={t("common.search_pipeline")}
                        className="w-[260px] sm:w-[150px] lg:w-[200px] 2xl:w-[240px] bg-white"
                        showTooltip={true}
                    />

                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </FormProvider>
        </div>
      </div>

      {/* Table or No Data Message */}
      {leadsourceLoading || loading ? (
        <div className="flex justify-center items-center py-8">
          {/* 🌀 Spinner */}
          <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-4">
          {/* <p className="text-sm mt-2">No data found.</p> */}
          <EmptyCardState
              imageSrc={showEmptyIconLeadSource}
              title={t("dashboard.noDataFound")}
          />

        </div>
      ) : (
        <CommonTable columns={columns} data={data} disableRowClick={true}  />
      )}
      
      {!loading && !leadsourceLoading && data.length > 0 && setOffset && setCursor && setLimit && (
        <DataTableNewPagination
          table={table}
          cursor={cursor}
          setCursor={setCursor}
          offset={offset}
          setOffset={setOffset}
          meta={meta}
          isLoading={loading || leadsourceLoading}
          limit={limit}
          setLimit={setLimit}
        />
      )}
    </>
  );
}
