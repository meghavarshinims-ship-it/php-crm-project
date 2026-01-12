


import { useEffect, useState } from 'react'
import SwitchTabs from './OpportunitiesTable/SwitchTabs'
import KanbanBoard from './OpportunitiesTable/KanbanBoard'
import { ListView } from './OpportunitiesTable/ListView'
import { getOpportunity, getPipelines } from '@/api/Opportunity'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { Button } from '@/components/ui/button'
import { CirclePlus, Download, EllipsisVertical, Upload } from 'lucide-react'
import { FiltersPanel } from './OpportunitiesTable/FiltersPanel'
import { ManageFieldsPanel, useFieldsConfiguration } from './OpportunitiesTable/ManageFieldsPanel'
import { useNavigate, useParams } from '@tanstack/react-router'
import { toast } from 'sonner'
import { AddOpportunityDialog } from './OpportunitiesTable/AddOpportunityDialog'
import { Popover } from '@radix-ui/react-popover'
import { PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import ExportImportDialog from '../dialogs/ExportImportDialog'
import TableToolbar from './OpportunitiesTable/TableToolbar'
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

function OpportunitiesTableSkeleton({ viewValue }: { viewValue: string }) {
    if (viewValue === "list") {
        // List View Skeleton
        return (
            <div className="space-y-4">
                {/* Table Header */}
                <div className="flex justify-between items-center">
                    <div className="h-6 w-32 bg-gray-200 rounded animate-pulse" />
                    <div className="h-6 w-20 bg-gray-200 rounded animate-pulse" />
                </div>
                {/* Table Rows */}
                <div className="border rounded-lg divide-y">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div
                            key={i}
                            className="flex items-center justify-between px-4 py-3 animate-pulse"
                        >
                            <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-gray-200" />
                                <div className="h-4 w-40 bg-gray-200 rounded" />
                            </div>
                            <div className="h-4 w-20 bg-gray-200 rounded" />
                        </div>
                    ))}
                </div>
            </div>
        );
    }
    return (
        <div className="flex gap-4 overflow-x-auto p-6">
            {Array.from({ length: 5 }).map((_, colIdx) => (
                <div
                    key={colIdx}
                    className="min-w-[340px] p-2 shadow-sm min-h-[836px] h-fit overflow-y-auto max-h-[75vh] border-none pt-0 bg-gray-100 rounded-md gap-3"
                >
                    {/* Column Header */}
                    <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-gray-100" />

                    {/* Cards */}
                    <div className="flex flex-col gap-3 mt-3 justify-center items-center">
                        {Array.from({ length: 1 }).map((_, i) => (
                            <div
                                key={i}
                                className="shadow-none border-[1.5px] border-[#F4F3FF] w-[308px] bg-white py-3 rounded-md h-[191px]"
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function OpportunitiesTable() {
    const tabsValue = useOpportunitiesStore((state) => state.tabsValue)
    const setTabsValue = useOpportunitiesStore((state) => state.setTabsValue)
    const viewValue = useOpportunitiesStore((state) => state.viewValue)
    const setViewValue = useOpportunitiesStore((state) => state.setViewValue)
    const setOpportunitiesData = useOpportunitiesStore((state) => state.setOpportunities)
    const setPipelineData = useOpportunitiesStore((state) => state.setPipelineData)
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const { updateFieldsConfiguration } = useFieldsConfiguration()
    const reorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.reorderedOpportunitiesTableHeaders)
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const [openImportExport, setOpenImportExport] = useState(false)
    const [mode, setMode] = useState('add')
    const { i18n } = useTranslation();
      const { t } = useTranslation();

    // const queryClient = useQueryClient()
    // Fetch opportunities using TanStack Query
    const searchedValue = useOpportunitiesStore((state) => state.searchedValue);

    // Fetch opportunities using TanStack Query
    const { data: opportunitiesData = [], isLoading: isLoadingOpportunities } = useQuery({
        queryKey: ['opportunities',  i18n.language, searchedValue],
        queryFn: async () => {
            const opps = await getOpportunity(searchedValue, i18n.language);
            return opps;
        },
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
        placeholderData: keepPreviousData,
    })

    // Fetch pipelines using TanStack Query
    const { data: pipelineData = [], isLoading: isLoadingPipelines } = useQuery({
        queryKey: ['pipelines',  i18n.language],
        queryFn: async () => {
            const pipes = await getPipelines ({}, i18n.language);
            return pipes;
        },
        staleTime: 1000 * 60 * 5, // 5 minutes
        refetchOnWindowFocus: false,
    })

    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);

    // Update store when data changes
    useEffect(() => {
        if (opportunitiesData) {
            setOpportunitiesData(opportunitiesData);
        }
    }, [opportunitiesData, setOpportunitiesData]);

    useEffect(() => {
        if (pipelineData && pipelineData.length > 0) {
            setPipelineData(pipelineData);
            if (!selectedPipeline || pipelineData.find((ele: any) => ele.id === Number(selectedPipeline || 0)) === undefined) {
                setSelectedPipeline(pipelineData[0]?.id?.toString() || "");
            }
        }
    }, [pipelineData, setPipelineData, selectedPipeline, setSelectedPipeline]);

    const loading = isLoadingOpportunities || isLoadingPipelines;

    const handleDirectExport = async () => {
        try {
            const data = opportunitiesData

            if (!data || data.length === 0) {
                toast.error(t("opportunity.no_opportunities_to_export"), { duration: 3000 })
                return
            }

            // Define only the columns you want to export
            const columnsToExport = [
                'Opportunity Name',
                'Stage',
                'Status',
                'Opportunity Value',
                'Opportunity Owner',
                'Tags',
                'Contact'
            ]

            const csvRows = []

            // Add header row with only selected columns
            csvRows.push(columnsToExport.join(','))

            // Add data rows with only selected columns
            for (const row of data) {
                const values = columnsToExport.map((header) => {
                    const val = row[header]
                    // escape quotes and commas safely 
                    if (typeof val === 'string') {
                        return `"${val.replace(/"/g, '""')}"`
                    }
                    return val ?? '' // handle undefined/null values
                })
                csvRows.push(values.join(','))
            }

            const csvString = csvRows.join('\n')

            // Create blob and trigger download 
            const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' })
            const url = URL.createObjectURL(blob)
            const link = document.createElement('a')
            link.href = url
            link.setAttribute('download', 'opportunities.csv')
            document.body.appendChild(link)
            link.click()
            document.body.removeChild(link)
            URL.revokeObjectURL(url)

            toast.success(t("opportunity.add_opportunity.filter"), { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error(t("opportunity.export_filtered_opportunities_failed"), { duration: 3000 })
        }
    }

    const handleImportExport = (mode: string) => {
        if (mode === 'export') {
            // Handle export if needed
        } else {
            setOpenImportExport(true)
            setMode(mode)
        }
    }

    return (
        <>
            <div className='flex flex-col lg:flex-row justify-between items-end border-b border-gray-200 mb-4 pb-3 lg:pb-0 pl-3 pr-3 sticky top-[63px] z-30 bg-white gap-2 sm:gap-0'>
                <SwitchTabs setTabsValue={setTabsValue} setViewValue={setViewValue} />

                {
                    tabsValue === "opportunities" && (
                        viewValue === "grid" ? (
                            <>
                                <div className='sm:flex hidden items-center gap-3 h-[-webkit-fill-available]'>
                                    <TableToolbar selectedRowsData={{}} type={viewValue} setViewValue={setViewValue} />
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow flex items-center w-auto px-2 border-gray-300 border bg-white'
                                                onClick={handleDirectExport}
                                            >
                                                <Upload className="w-6 h-6 text-black" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.add_opportunity.export")}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="outline" size="icon" className="hover:bg-gray-400 hover:shadow flex items-center w-auto px-2 border-gray-300 border bg-white"
                                                onClick={() => handleImportExport("import")}
                                            >
                                                <Download className="w-6 h-6 text-black" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.add_opportunity.import")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <FiltersPanel type={viewValue} data={opportunitiesData} />
                                    <AddOpportunityDialog
                                        type={viewValue}
                                        pipeline={pipelineData.find((pipeline: any) => pipeline.id === selectedPipeline)}
                                        open={isAddDialogOpen}
                                        onOpenChange={setIsAddDialogOpen}
                                    />
                                </div>
                                <div className='sm:hidden flex items-center gap-3 h-[-webkit-fill-available]'>
                                    <Popover>
                                        <PopoverTrigger>
                                            <EllipsisVertical className="w-5 h-5 text-black" />
                                        </PopoverTrigger>
                                        <PopoverContent className="w-[150px] h-auto p-0 right-0 absolute">
                                            <div className="flex flex-col gap-2">
                                                <div
                                                    className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                                    onClick={() => { handleDirectExport() }}
                                                >
                                                    <Upload className="w-5 h-5 text-muted-foreground" />
                                                    <span className="text-sm text-muted-foreground font-medium text-start">{t("opportunity.add_opportunity.export")}</span>
                                                </div>
                                            </div>
                                            <div className="flex flex-col gap-2">
                                                <div
                                                    className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                                    onClick={() => { handleImportExport("import") }}
                                                >
                                                    <Download className="w-5 h-5 text-muted-foreground" />
                                                    <span className="text-sm text-muted-foreground font-medium text-start">{t("opportunity.add_opportunity.import")}</span>
                                                </div>
                                            </div>
                                            <div className='flex flex-col gap-2'>
                                                <div
                                                    className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                                    onClick={() => navigate({ to: `/${identifier}/opportunities/add/opportunity` })}
                                                >
                                                    <CirclePlus className="h-5 w-5 text-muted-foreground" />
                                                    <span className="text-sm text-muted-foreground font-medium text-start">Add New</span>
                                                </div>
                                            </div>
                                        </PopoverContent>
                                    </Popover>
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center gap-1.5 sm:gap-3 h-[-webkit-fill-available]">
                                <TableToolbar selectedRowsData={{}} type={viewValue} setViewValue={setViewValue} />
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow border-gray-300 border bg-white' onClick={() => { handleDirectExport() }}>
                                            <Upload className="w-6 h-6 text-black" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>{t("opportunity.add_opportunity.export")}</p>
                                    </TooltipContent>
                                </Tooltip>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button variant="outline" size="icon" className="hover:bg-gray-400 hover:shadow flex items-center w-auto px-2 border-gray-300 border bg-white"
                                            onClick={() => handleImportExport("import")}
                                        >
                                            <Download className="w-6 h-6 text-black" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        <p>{t("opportunity.add_opportunity.import")}</p>
                                    </TooltipContent>
                                </Tooltip>
                                <FiltersPanel type={viewValue} data={opportunitiesData} />
                                <ManageFieldsPanel
                                    currentFieldsConfig={reorderedOpportunitiesTableHeaders}
                                    onFieldsUpdate={updateFieldsConfiguration}
                                />
                                
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="default"
                                                size="icon"
                                                onClick={() => navigate({ to: `/${identifier}/opportunities/add/opportunity` })}
                                                className={`hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow px-4 rounded-md`}
                                            >
                                                <CirclePlus className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.header_add_opportunity")}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                            </div>
                        )
                    )
                }
            </div>

            {loading ? (
                <OpportunitiesTableSkeleton viewValue={viewValue} />
            ) : viewValue === "list" ? (
                <ListView
                    tabsValue={tabsValue}
                    opportunitiesData={opportunitiesData}
                    pipelineData={pipelineData}
                    setViewValue={setViewValue}
                />
            ) : (
                <KanbanBoard
                />
            )}

            <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={mode} />
        </>
    )
}