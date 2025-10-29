import { Button } from "@/components/ui/button"
import { CirclePlus, Search, Upload } from "lucide-react"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
// import { AddPipelineDialog } from "./AddPipelineDialog"
import { ManageFieldsPanel, useFieldsConfiguration } from "./ManageFieldsPanel"
import { FiltersPanel } from "./FiltersPanel"
import ExportImportDialog from "../../dialogs/ExportImportDialog"
import { useEffect, useRef, useState } from "react"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import CommonLoader from "@/components/common-table/commonLoader/CommonLoader"
// import { toast } from "sonner"
import { useNavigate, useParams } from "@tanstack/react-router"
import { getOpportunity } from "@/api/Opportunity"
import { toast } from "sonner"
import { AddOpportunityDialog } from "./AddOpportunityDialog"
import { usePermissionStore } from "@/stores/permissionStore"
// import { FilterBlock } from "@/features/contacts/components/ContactTable/TableToolbar/ContactFilter"

type TableToolbarProps = {
    selectedRowsData: Record<number, boolean>
    type: string
    opportunitiesData?: any[]
    pipelineData?: any[]
    hasData?: boolean
}


const TableToolbar = ({ selectedRowsData, type, hasData = true, }: TableToolbarProps) => {
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const [openImportExport, setOpenImportExport] = useState(false)
    const [mode, setMode] = useState('add')
    // const [searchOpportunities, setSearchOpportunities] = useState('')
    const [opportunities, setOpportunities] = useState<{ opportunity_name: string }[]>([]);
    const [filteredOpportunities, setFilteredOpportunities] = useState<{ opportunity_name: string }[]>([]);
    console.log("filteredOpportunities==========>", filteredOpportunities);
    // const [searchPipelines, setSearchPipelines] = useState('')
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    const opportunitiesData = useOpportunitiesStore((state) => state.opportunities)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const reorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.reorderedOpportunitiesTableHeaders)
    // const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    // const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    // const setSearchedValue = useOpportunitiesStore((state) => state.setSearchedValue)
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const setSearchedValue = useOpportunitiesStore((state) => state.setSearchedValue);
    const searchedValue = useOpportunitiesStore((state) => state.searchedValue);
    const [searchOpportunities, setSearchOpportunities] = useState(searchedValue.opportunity_name || '');

    const { updateFieldsConfiguration, isLoading } = useFieldsConfiguration()
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const permission = usePermissionStore((state) => state.permissions);

    if (isLoading) {
        return (
            <CommonLoader message="Loading.." />
        )
    }

    if (!hasData) {
        return (
            <div className='flex w-full justify-end p-[12px]'>
                <div className='flex items-center gap-2'>
                    {/* Add the dialog component */}
                    <AddOpportunityDialog
                        type={type}
                        open={isAddDialogOpen}
                        onOpenChange={setIsAddDialogOpen}
                        pipeline={pipelineData.find((pipeline: any) => pipeline.id == selectedPipeline)}
                    />
                </div>
            </div>
        )
    }

    useEffect(() => {
        const fetchAllOpportunities = async () => {
            const res = await getOpportunity({});
            setOpportunities(res);
            setFilteredOpportunities(res);
        };
        fetchAllOpportunities();
    }, []);

    useEffect(() => {
        if (searchOpportunities.trim() === '') {
            setFilteredOpportunities(opportunities);
        } else {
            const filtered = opportunities.filter(opportunity =>
                opportunity.opportunity_name.toLowerCase().includes(searchOpportunities.toLowerCase())
            );
            setFilteredOpportunities(filtered);
        }
    }, [searchOpportunities, opportunities]);

    const handlePipelineChange = (value: any, setSelectedPipeline: any) => {
        setSelectedPipeline(value)
    }

    console.log(selectedRowsData)
    const handleImportExport = (mode: string) => {
            if (mode === 'export') {
               
            } else {
                setOpenImportExport(true)
                setMode(mode)
            }
        }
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
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchOpportunities(value);

    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    timeoutRef.current = setTimeout(() => {
      setSearchedValue({ opportunity_name: value });
    }, 1000); // only call store after user stops typing
  };

    const [searchPipelines, setSearchPipelines] = useState(searchedValue.name || '');
    const timeoutRefPipeline = useRef<NodeJS.Timeout | null>(null);


    const handlePipeline = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchPipelines(value);

    if (timeoutRefPipeline.current) clearTimeout(timeoutRefPipeline.current);

    timeoutRefPipeline.current = setTimeout(() => {
        setSearchedValue({ name: value });
    }, 1000); // 1 second debounce
    };


    if (type === 'pipeline') {
        return (
            <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    {/* <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                            <input
                                type="text"
                                placeholder="Searchsss"
                                value={searchPipelines}
                                onChange={(e) => {
                                    e.stopPropagation();
                                    setSearchPipelines(e.target.value)
                                }}
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        // if (searchPipelines.length === 0) return toast.warning("Please enter something to search", { duration: 2000 });
                                        setSearchedValue({ name: searchPipelines });
                                    }
                                }}
                                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-[31rem]"
                            />
                        </div>
                    </div> */}
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search
                            className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-all
                                ${searchPipelines ? "text-blue-500" : "text-gray-500"}`}
                            />
                            <input
                            type="text"
                            placeholder="Search pipelines"
                            value={searchPipelines}
                            onChange={handlePipeline}
                            className={`pl-10 pr-4 py-2 border rounded-md w-[22rem] outline-none transition-all
                                ${searchPipelines
                                ? "border-blue-400 text-dark font-normal"
                                : "border-gray-300 text-gray-900 font-normal"}`}
                            />
                        </div>
                    </div>
                    <div className="flex gap-2 items-center">
                        {/* <AddPipelineDialog /> */}
                        {permission.includes('opportunities.add') &&
                            <Button variant="default" size="icon" className='hover:bg-[var(--crm-btnHover-color)] bg-[var(--crm-btn-color)] hover:shadow'
                                onClick={() => navigate({ to: `/${identifier}/opportunities/add/pipeline` })}
                            >
                                <CirclePlus className="h-4 w-4" />
                            </Button>
                        }
                    </div>
                </div>
            </div>
        )
    } else if (type === 'opportunity') {
        return (
            <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                        {/* <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                            <input
                                type="text"
                                placeholder="Search"
                                value={searchOpportunities}
                                onChange={(e) => setSearchOpportunities(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        // if (searchOpportunities.length === 0) return toast.warning("Please enter something to search", { duration: 2000 });
                                        setSearchedValue({ "opportunity_name": searchOpportunities });
                                    }
                                }}
                                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-[31rem]"
                            />
                        </div> */}

                        {/* <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4" />
                            <input
                                type="text"
                                placeholder="Search"
                                value={searchOpportunities}
                                onChange={(e) => setSearchOpportunities(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        setSearchedValue({ "opportunity_name": searchOpportunities });
                                    }
                                }}
                                className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-[31rem]"
                            />
                        </div> */}

                        <div className="relative">
                            <Search
                                className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-all
                                ${searchOpportunities ? "text-blue-500" : "text-gray-500"}`}
                            />
                            {/* <input
                                type="text"
                                placeholder="Search"
                                value={searchOpportunities}
                                onChange={(e) => {
                                e.stopPropagation();
                                const value = e.target.value;
                                setSearchOpportunities(value);
                                setSearchedValue({ opportunity_name: value });
                                }}
                                className={`pl-10 pr-4 py-2 border rounded-md w-[31rem] outline-none transition-all
                                ${searchOpportunities
                                    ? "border-blue-400 text-blue-700 font-semibold"
                                    : "border-gray-300 text-gray-900 font-normal"}`}
                            /> */}
                            <input
                                type="text"
                                placeholder="Search"
                                value={searchOpportunities}
                                onChange={handleChange}
                                className={`pl-10 pr-4 py-2 border rounded-md w-[22rem] outline-none transition-all
                                    ${searchOpportunities
                                    ? "border-blue-400 text-dark font-normal"
                                    : "border-gray-300 text-gray-900 font-normal"}`}
                                />
                        </div>
                    </div>
                    <div className="flex gap-2 items-center">
                        {/* <Select onValueChange={(value) => {
                            handlePipelineChange(value, setSelectedPipeline);
                            // setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities)
                        }}>
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Select a pipeline" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    {pipelineData && pipelineData.length > 0 ? (
                                        pipelineData.map((pipeline) => (
                                            <SelectItem key={pipeline.id} value={pipeline.id.toString()}>
                                                {pipeline.name}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <div className="text-muted-foreground text-sm px-4 py-2">
                                            No pipelines found
                                        </div>
                                    )}
                                </SelectGroup>
                            </SelectContent>
                        </Select> */}
                        {/* <AddOpportunityDialog /> */}
                        <Select
                            value={selectedPipeline?.toString() || ""}
                            onValueChange={(value) => {
                                // setSelectedPipeline(value); // keep state in sync
                                handlePipelineChange(value, setSelectedPipeline);
                            }}
                        >
                            <SelectTrigger className="w-[180px]">
                                <SelectValue placeholder="Select a pipeline" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    {pipelineData && pipelineData.length > 0 ? (
                                        pipelineData.map((pipeline) => (
                                            <SelectItem key={pipeline.id} value={pipeline.id.toString()}>
                                                {pipeline.name}
                                            </SelectItem>
                                        ))
                                    ) : (
                                        <div className="text-muted-foreground text-sm px-4 py-2">
                                            No pipelines found
                                        </div>
                                    )}
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                        <Button
                            variant="default"
                            size="icon"
                            onClick={() => navigate({ to: `/${identifier}/opportunities/add/opportunity` })}
                            className={`hover:bg-[var(--crm-btnHover-color)] bg-[var(--crm-btn-color)] hover:shadow px-4 rounded-md`}
                        >
                            <CirclePlus className="h-4 w-4" />
                        </Button>
                        <Button  variant="outline" size="icon" className="hover:bg-gray-400 hover:shadow flex items-center w-auto px-2 border-gray-300 border-1 bg-white"
                           onClick={() => handleImportExport("import")}

                            >
                            <svg width="10" height="18" viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg"
                            className=""
                            >
                                <path
                                    d="M1 9.81428L1 12.4779C1 12.8816 1.15804 13.2687 1.43934 13.5542C1.72064 13.8396 2.10218 14 2.5 14H11.5C11.8978 14 12.2794 13.8396 12.5607 13.5542C12.842 13.2687 13 12.8816 13 12.4779V9.81428M7.00084 1V9.62511M7.00084 9.62511L10.4294 6.32949M7.00084 9.62511L3.57227 6.32949"
                                    stroke="#111322"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                        </Button>
                        <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow border-gray-300 border-1' onClick={() => { handleDirectExport() }}>
                            <Upload className="w-[24px] h-[24px] text-black" />
                        </Button>
                        <FiltersPanel type={type} data={opportunitiesData} />
                        <ManageFieldsPanel
                            currentFieldsConfig={reorderedOpportunitiesTableHeaders}
                            onFieldsUpdate={updateFieldsConfiguration}
                        />
                    </div>
                </div>
                <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={mode} />

            </div>
        )
    } else {
        return (
            <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    {/* <Select>
                        <SelectTrigger className="w-[220px] border-gray-300 border-1">
                            <SelectValue placeholder="Select Pipeline" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                <SelectLabel>Fruits</SelectLabel>
                                <SelectItem value="apple">Apple</SelectItem>
                                <SelectItem value="banana">Banana</SelectItem>
                                <SelectItem value="blueberry">Blueberry</SelectItem>
                                <SelectItem value="grapes">Grapes</SelectItem>
                                <SelectItem value="pineapple">Pineapple</SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select> */}
                    <Select
                        value={selectedPipeline?.toString() || ""}
                        onValueChange={(value) => {
                            // setSelectedPipeline(value); // keep state in sync
                            handlePipelineChange(value, setSelectedPipeline);
                        }}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Select a pipeline" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                {pipelineData && pipelineData.length > 0 ? (
                                    pipelineData.map((pipeline) => (
                                        <SelectItem key={pipeline.id} value={pipeline.id.toString()}>
                                            {pipeline.name}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="text-muted-foreground text-sm px-4 py-2">
                                        No pipelines found
                                    </div>
                                )}
                            </SelectGroup>
                        </SelectContent>
                    </Select>

                    <div className="flex gap-2 items-center">
                        {/* <AddOpportunityDialog type={type} /> */}
                        {/* <Button
                            variant="default"
                            size="icon"
                            onClick={() => { navigate({ to: `/${identifier}/opportunities/add/opportunity` }) }}
                            className={`hover:bg-[var(--crm-btnHover-color)] bg-[var(--crm-btn-color)] hover:shadow px-8 w-auto rounded-md`}
                        >
                            <CirclePlus className="h-4 w-4" />
                            Add
                        </Button> */}
                        <AddOpportunityDialog
                            type={type}
                            pipeline={pipelineData.find((pipeline) => pipeline.id === selectedPipeline)}
                            open={isAddDialogOpen}
                            onOpenChange={setIsAddDialogOpen}
                        />
                        <Button  variant="outline" size="icon" className="hover:bg-gray-400 hover:shadow flex items-center w-auto px-4 border-gray-300 border-1 bg-white"
                           onClick={() => handleImportExport("import")}

                            >
                            <svg width="18" height="18" viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg"
                            className="mr-2"
                            >
                                <path
                                    d="M1 9.81428L1 12.4779C1 12.8816 1.15804 13.2687 1.43934 13.5542C1.72064 13.8396 2.10218 14 2.5 14H11.5C11.8978 14 12.2794 13.8396 12.5607 13.5542C12.842 13.2687 13 12.8816 13 12.4779V9.81428M7.00084 1V9.62511M7.00084 9.62511L10.4294 6.32949M7.00084 9.62511L3.57227 6.32949"
                                    stroke="#111322"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                            <span>Import</span>
                        </Button>
                        <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow flex items-center w-auto px-4 border-gray-300 border-1'
                            onClick={handleDirectExport}
                        >
                            <Upload className="w-[24px] h-[24px] text-black" />
                            <span>Export</span>
                        </Button>
                        {/* <ManageFieldsPanel type={type} /> */}
                        <FiltersPanel type={type} data={opportunitiesData} />
                    </div>
                </div>
                <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={mode} />
            </div>
        )
    }
}

export default TableToolbar