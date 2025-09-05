import { Button } from "@/components/ui/button"
import { Download, Search } from "lucide-react"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { AddOpportunityDialog } from "./AddOpportunityDialog"
import { AddPipelineDialog } from "./AddPipelineDialog"
import { ManageFieldsPanel, useFieldsConfiguration } from "./ManageFieldsPanel"
import { FiltersPanel } from "./FiltersPanel"
import ExportImportDialog from "../../dialogs/ExportImportDialog"
import React, { useState } from "react"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { Input } from "@/components/ui/input"
import CommonLoader from "@/components/common-table/commonLoader/CommonLoader"
import { toast } from "sonner"
// import { FilterBlock } from "@/features/contacts/components/ContactTable/TableToolbar/ContactFilter"

type TableToolbarProps = {
    selectedRowsData: Record<number, boolean>
    type: string
}

const handlePipelineChange = (value: any, setSelectedPipeline: any) => {
    setSelectedPipeline(value)
}
const TableToolbar = React.memo(({ selectedRowsData, type }: TableToolbarProps) => {
    const [openImportExport, setOpenImportExport] = useState(false)
    const [searchOpportunities, setSearchOpportunities] = useState('')
    const [searchPipelines, setSearchPipelines] = useState('')
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    const opportunitiesData = useOpportunitiesStore((state) => state.opportunities)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const reorderedOpportunitiesTableHeaders = useOpportunitiesStore((state) => state.reorderedOpportunitiesTableHeaders)
    // const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    // const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const setSearchedValue = useOpportunitiesStore((state) => state.setSearchedValue)
    const { updateFieldsConfiguration, isLoading } = useFieldsConfiguration()

    if (isLoading) {
        return (
            <CommonLoader message="Loading.." />
        )
    }


    console.log("selectedRowsData", selectedRowsData)
    const handleImportExport = () => {
        setOpenImportExport(!openImportExport)
    }

    if (type === 'pipeline') {
        return (
            <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                        <Input placeholder="Search" className="text-muted-foreground w-[200px]" value={searchPipelines} onChange={(e) => setSearchPipelines(e.target.value)} />
                        <Button variant="outline" onClick={() => {
                            if (searchPipelines.length === 0) return toast.warning('Please enter search value', { duration: 2000 })
                            setSearchedValue({ name: searchPipelines });
                        }}>
                            <Search className="w-[24px] h-[24px] text-muted-foreground" />
                        </Button>
                    </div>
                    <div className="flex gap-2 items-center">
                        {/* <Button variant="default" size="icon" className='hover:bg-gray-400 hover:shadow' onClick={() => { }}>
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 14 14"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    fillRule="evenodd"
                                    clipRule="evenodd"
                                    d="M7.00008 12.8333C10.2217 12.8333 12.8334 10.2216 12.8334 6.99996C12.8334 3.7783 10.2217 1.16663 7.00008 1.16663C3.77842 1.16663 1.16675 3.7783 1.16675 6.99996C1.16675 10.2216 3.77842 12.8333 7.00008 12.8333ZM7.43758 5.24996C7.43758 5.00833 7.24171 4.81246 7.00008 4.81246C6.75846 4.81246 6.56258 5.00833 6.56258 5.24996L6.56258 6.56247H5.25008C5.00846 6.56247 4.81258 6.75835 4.81258 6.99997C4.81258 7.2416 5.00846 7.43747 5.25008 7.43747H6.56258V8.74996C6.56258 8.99158 6.75846 9.18746 7.00008 9.18746C7.24171 9.18746 7.43758 8.99158 7.43758 8.74996L7.43758 7.43747H8.75008C8.99171 7.43747 9.18758 7.2416 9.18758 6.99997C9.18758 6.75835 8.99171 6.56247 8.75008 6.56247H7.43758V5.24996Z"
                                    fill="white"
                                />
                            </svg>
                        </Button> */}
                        <AddPipelineDialog />
                    </div>
                </div>
            </div>
        )
    } else if (type === 'opportunity') {
        return (
            <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                        <Input placeholder="Search" className="text-muted-foreground w-[200px]" value={searchOpportunities} onChange={(e) => setSearchOpportunities(e.target.value)} />
                        <Button variant="outline" onClick={() => {
                            if (searchOpportunities.length === 0) return toast.warning("Please enter something to search", { duration: 2000 });
                            setSearchedValue({ "opportunity_name": searchOpportunities });
                        }}>
                            <Search className="w-[24px] h-[24px] text-muted-foreground" />
                        </Button>
                    </div>
                    <div className="flex gap-2 items-center">
                        <Select onValueChange={(value) => {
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
                        </Select>
                        <AddOpportunityDialog />
                        {/* <Button variant="default" size="icon" className='hover:bg-gray-400 hover:shadow' onClick={() => { }}>
                            <svg
                                width="14"
                                height="14"
                                viewBox="0 0 14 14"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    fillRule="evenodd"
                                    clipRule="evenodd"
                                    d="M7.00008 12.8333C10.2217 12.8333 12.8334 10.2216 12.8334 6.99996C12.8334 3.7783 10.2217 1.16663 7.00008 1.16663C3.77842 1.16663 1.16675 3.7783 1.16675 6.99996C1.16675 10.2216 3.77842 12.8333 7.00008 12.8333ZM7.43758 5.24996C7.43758 5.00833 7.24171 4.81246 7.00008 4.81246C6.75846 4.81246 6.56258 5.00833 6.56258 5.24996L6.56258 6.56247H5.25008C5.00846 6.56247 4.81258 6.75835 4.81258 6.99997C4.81258 7.2416 5.00846 7.43747 5.25008 7.43747H6.56258V8.74996C6.56258 8.99158 6.75846 9.18746 7.00008 9.18746C7.24171 9.18746 7.43758 8.99158 7.43758 8.74996L7.43758 7.43747H8.75008C8.99171 7.43747 9.18758 7.2416 9.18758 6.99997C9.18758 6.75835 8.99171 6.56247 8.75008 6.56247H7.43758V5.24996Z"
                                    fill="white"
                                />
                            </svg>
                        </Button> */}
                        <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow border-black border-1' onClick={() => { handleImportExport() }}>
                            <Download className="w-[24px] h-[24px] text-muted-foreground" />
                        </Button>
                        <FiltersPanel type={type} data={opportunitiesData} />
                        {/* <ManageFieldsPanel /> */}
                        <ManageFieldsPanel
                            currentFieldsConfig={reorderedOpportunitiesTableHeaders}
                            onFieldsUpdate={updateFieldsConfiguration}
                        />
                    </div>
                </div>
                <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={"export"} />

            </div>
        )
    } else {
        return (
            <div className="flex justify-between items-center w-full p-[12px] flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    {/* <Select>
                        <SelectTrigger className="w-[220px] border-black border-1">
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
                    <Select onValueChange={(value) => {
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
                    </Select>
                    <div className="flex gap-2 items-center">
                        <AddOpportunityDialog type={type} />
                        <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow flex items-center w-auto px-4 border-black border-1' onClick={() => handleImportExport()}>
                            <Download className="w-[24px] h-[24px] text-muted-foreground" />
                            <span>Export</span>
                        </Button>
                        {/* <ManageFieldsPanel type={type} /> */}
                        <FiltersPanel type={type} data={opportunitiesData} />
                    </div>
                </div>
                <ExportImportDialog open={openImportExport} setOpen={setOpenImportExport} mode={"export"} />
            </div>
        )
    }
})

export default TableToolbar