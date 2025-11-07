import { useEffect, useMemo, useState } from 'react'
// import { Pipeline } from '@/types/opportunities'
import SwitchTabs from './OpportunitiesTable/SwitchTabs'
// import SwitchView from './OpportunitiesTable/SwitchView'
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
    TooltipTrigger,
} from "@/components/ui/tooltip"
// import ShowAllTagsDialog from './ContactTable/dialogs/ShowAllTagsDialog'
// import DeleteConfirmDialog from './ContactTable/dialogs/DeleteConfirmDialog'
// import { getParams } from './ContactTable/TableToolbar/toolBar'
// import { transformContactData } from './ContactTable/table'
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
    // const [openShowAllTags, setOpenShowAllTags] = useState(false)
    // const [tagsData, setTagsData] = useState<{ id: number, name: string }[]>([])
    // const [openDelete, setOpenDelete] = useState(false)
    // const navigate = useNavigate()
    // const { identifier } = useParams({ strict: false })
    // const contactData = useContactStore((state) => state.contacts)
    // const setContactData = useContactStore((state) => state.setContacts)
    // const selectedFilters = useContactStore((state) => state.selectedFilters)
    // const selectedStatus = useContactStore((state) => state.selectedStatus)
    // const setSelectedRowsState = useContactStore((state) => state.setSelectedRows)
    const tabsValue = useOpportunitiesStore((state) => state.tabsValue)
    const setTabsValue = useOpportunitiesStore((state) => state.setTabsValue)
    // const [viewValue, setViewValue] = useState("grid")
    const viewValue = useOpportunitiesStore((state) => state.viewValue)
    const setViewValue = useOpportunitiesStore((state) => state.setViewValue)
    // const [opportunitiesData, setOpportunitiesData] = useState([]);
    const opportunitiesData = useOpportunitiesStore((state) => state.opportunities)
    const setOpportunitiesData = useOpportunitiesStore((state) => state.setOpportunities)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const setPipelineData = useOpportunitiesStore((state) => state.setPipelineData)
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const [loading, setLoading] = useState(true);
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline);
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const { updateFieldsConfiguration } = useFieldsConfiguration()
    const reorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.reorderedOpportunitiesTableHeaders)
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const [openImportExport, setOpenImportExport] = useState(false)
    const [mode, setMode] = useState('add')
    // const [isOpen, setIsOpen] = useState(false)

    const fetchData = async () => {
        try {
            setLoading(true);
            const opps = await getOpportunity({});
            setOpportunitiesData(opps);

        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    const getPipeline = async () => {
        const pipes = await getPipelines({});
        setPipelineData(pipes);
        setSelectedPipeline(pipes?.[0]?.id?.toString() || "");
    }
    useEffect(() => {
        fetchData();
        getPipeline();
    }, []);
    useMemo(() => {
        fetchData();
    }, [isAnyThingChangedInOpportunities]);

    const handleDirectExport = async () => {
        try {
            const data = opportunitiesData // this has your filtered results

            if (!data || data.length === 0) {
                toast.error('No opportunities to export', { duration: 3000 })
                return
            }

            // Convert JSON → CSV
            const headers = Object.keys(data[0])
            const csvRows = []

            // Add header row
            csvRows.push(headers.join(','))

            // Add data rows
            for (const row of data) {
                const values = headers.map((header) => {
                    const val = row[header]
                    // escape quotes and commas safely
                    if (typeof val === 'string') {
                        return `"${val.replace(/"/g, '""')}"`
                    }
                    return val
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

            toast.success('Filtered opportunities exported as CSV', { duration: 3000 })
        } catch (error) {
            console.error(error)
            toast.error('Failed to export filtered opportunities', { duration: 3000 })
        }
    }
    const handleImportExport = (mode: string) => {
        if (mode === 'export') {

        } else {
            setOpenImportExport(true)
            setMode(mode)
        }
    }
    return (
        <>
            <div className='flex justify-between items-end border-b border-gray-200 mb-4 pl-3 pr-3'>
                <SwitchTabs setTabsValue={setTabsValue} setViewValue={setViewValue} />
                {/* {tabsValue === "opportunities" && <SwitchView setViewValue={setViewValue} />} */}
                {viewValue === "grid" ? (
                    <>
                        <div className='sm:flex hidden items-center gap-3 h-[-webkit-fill-available]'>
                            <TableToolbar selectedRowsData={{}} type={viewValue} setViewValue={setViewValue} />
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow flex items-center w-auto px-2 border-gray-300 border bg-white'
                                        onClick={handleDirectExport}
                                    >
                                        <Upload className="w-6 h-6 text-black" />
                                        {/* <span>Export</span> */}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Export</p>
                                </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="outline" size="icon" className="hover:bg-gray-400 hover:shadow flex items-center w-auto px-2 border-gray-300 border bg-white"
                                        onClick={() => handleImportExport("import")}

                                    >
                                        <Download className="w-6 h-6 text-black" />
                                        {/* <span>Import</span> */}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>Import</p>
                                </TooltipContent>
                            </Tooltip>
                            
                            {/* <ManageFieldsPanel type={type} /> */}
                            <FiltersPanel type={viewValue} data={opportunitiesData} />
                            <AddOpportunityDialog
                                type={viewValue}
                                pipeline={pipelineData.find((pipeline) => pipeline.id === selectedPipeline)}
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
                                    {/* <div className="flex flex-col gap-2">
                                        <div className='flex items-center gap-4 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4'>
                                            <ListFilter className="w-5 h-5 text-black" />
                                            <PannelContent isOpen={isOpen} setIsOpen={setIsOpen} data={opportunitiesData} type={viewValue} />
                                            <span className="text-md font-bold text-muted-foreground text-start">Filters</span>
                                        </div>
                                    </div> */}
                                    <div className="flex flex-col gap-2">
                                        <div
                                            className="flex items-center gap-4 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                            onClick={() => { handleDirectExport() }}
                                        >
                                            <Upload className="w-5 h-5 text-black" />
                                            <span className="text-md font-bold text-muted-foreground text-start">Export</span>
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <div
                                            className="flex items-center gap-4 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                            onClick={() => { handleImportExport("import") }}
                                        >
                                            <Download className="w-5 h-5 text-black" />
                                            <span className="text-md font-bold text-muted-foreground text-start">Import</span>
                                        </div>
                                    </div>
                                    <div className='flex flex-col gap-2'>
                                        <div
                                            className="flex items-center gap-4 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                            onClick={() => navigate({ to: `/${identifier}/opportunities/add/opportunity` })}
                                        >
                                            <CirclePlus className="h-5 w-5" />
                                            <span className="text-md font-bold text-muted-foreground text-start">Add New</span>
                                        </div>
                                    </div>
                                </PopoverContent>
                            </Popover>
                        </div>
                    </>
                ) : (
                    <div className="flex items-center gap-3 h-[-webkit-fill-available]">
                        <TableToolbar selectedRowsData={{}} type={viewValue} setViewValue={setViewValue} />
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow border-gray-300 border bg-white' onClick={() => { handleDirectExport() }}>
                                    <Upload className="w-6 h-6 text-black" />
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent>
                                <p>Export</p>
                            </TooltipContent>
                        </Tooltip>
                        <FiltersPanel type={viewValue} data={opportunitiesData} />
                        <ManageFieldsPanel
                            currentFieldsConfig={reorderedOpportunitiesTableHeaders}
                            onFieldsUpdate={updateFieldsConfiguration}
                        />
                        <Button
                            variant="default"
                            size="icon"
                            onClick={() => navigate({ to: `/${identifier}/opportunities/add/opportunity` })}
                            className={`hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow px-4 rounded-md`}
                        >
                            <CirclePlus className="h-4 w-4" />
                        </Button>
                    </div>
                )}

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
                    type={viewValue}
                    data={tabsValue === "opportunities" ? opportunitiesData : pipelineData}
                    pipelineData={pipelineData}
                    opportunitiesData={opportunitiesData}
                    setViewValue={setViewValue}
                />
            )}
            <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={mode} />
        </>
    )
}
