import { Button } from "@/components/ui/button"
import { CirclePlus, Search } from "lucide-react"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useRef, useState } from "react"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { useNavigate, useParams } from "@tanstack/react-router"
import { AddOpportunityDialog } from "./AddOpportunityDialog"
import { usePermissionStore } from "@/stores/permissionStore"
import SwitchView from "./SwitchView"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { Input } from "@/components/ui/input"
import { useTranslation } from "react-i18next"

type TableToolbarProps = {
    type: string
    opportunitiesData?: any[]
    pipelineData?: any[]
    hasData?: boolean
    setViewValue: (value: string) => void
}


const TableToolbar = ({ type, hasData = true, setViewValue }: TableToolbarProps) => {
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })

    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)

    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const setSearchedValue = useOpportunitiesStore((state) => state.setSearchedValue);
    const searchedValue = useOpportunitiesStore((state) => state.searchedValue);
    const [searchOpportunities, setSearchOpportunities] = useState(searchedValue.opportunity_name || '');
    const { t } = useTranslation();
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
    const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
    const permission = usePermissionStore((state) => state.permissions);
    const viewValue = useOpportunitiesStore((state) => state.viewValue);

    if (!hasData) {
        return (
            <div className='flex w-full justify-end p-3'>
                <div className='flex items-center gap-2'>
                    {/* Add the dialog component */}
                    <AddOpportunityDialog
                        open={isAddDialogOpen}
                        onOpenChange={setIsAddDialogOpen}
                        pipeline={pipelineData.find((pipeline: any) => pipeline.id == selectedPipeline)}
                    />
                </div>
            </div>
        )
    }

    const handlePipelineChange = (value: any, setSelectedPipeline: any) => {
        setSelectedPipeline(value)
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

    const truncate = (text: string, max = 50) =>
        text.length > max ? text.slice(0, max) + "…" : text;


    if (type === 'pipeline') {
        return (
            <div className="flex justify-between items-center w-full p-3 flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search
                            className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-all
                                ${searchPipelines ? "text-blue-500" : "text-gray-500"}`}
                            />
                            <Input
                            type="text"
                            placeholder={t('common.search_pipeline')}
                            value={searchPipelines}
                            onChange={handlePipeline}
                            className={`pl-10 pr-4 py-2 border rounded-md w-full sm:w-88 outline-none transition-all
                                ${searchPipelines
                                ? "border-blue-400 text-dark font-normal"
                                : "border-gray-300 text-gray-900 font-normal"}`}
                            />
                        </div>
                    </div>
                    <div className="flex gap-2 items-center">
                        {permission.includes('opportunities.add') &&
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button variant="default" size="icon" className='hover:bg-(--crm-btnHover-color) bg-(--crm-btn-color) hover:shadow'
                                        onClick={() => navigate({ to: `/${identifier}/opportunities/add/pipeline` })}
                                    >
                                        <CirclePlus className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t('common.add_pipeline')}</p>
                                </TooltipContent>
                            </Tooltip>
                        }
                    </div>
                </div>
            </div>
        )
    } else if (type === 'opportunity') {
        return (
            <div className="flex justify-between items-center w-full pb-3 flex-col lg:flex-row gap-3 lg:gap-0">
                <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                        <div className="relative">
                            <Search
                                className={`absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 transition-all
                                ${searchOpportunities ? "text-blue-500" : "text-gray-500"}`}
                            />
                            <Input
                                type="text"
                                placeholder={t('common.search_placeholder')}
                                value={searchOpportunities}
                                onChange={handleChange}
                                className={`pl-10 pr-4 py-2 border rounded-md w-full sm:w-[200px] lg:w-[280px] outline-none transition-all
                                    ${searchOpportunities
                                        ? "border-blue-400 text-dark font-normal"
                                        : "border-gray-300 text-gray-900 font-normal"}`}
                            />
                        </div>
                    </div>
                </div>
            </div>
        )
    } else {
        return (
            <div className="flex justify-between items-center w-full flex-col lg:flex-row lg:gap-0">
                <div className="flex items-center justify-between w-full gap-3">
                    {viewValue === "grid" && (<Select
                        value={selectedPipeline?.toString() || ""}
                        onValueChange={(value) => {
                            // setSelectedPipeline(value); // keep state in sync
                            handlePipelineChange(value, setSelectedPipeline);
                        }}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder={t("opportunity.switch_tab.select_a_pipeline")} />
                        </SelectTrigger>
                        <SelectContent className="w-full">
                            <SelectGroup>
                                {pipelineData && pipelineData.length > 0 ? (
                                    pipelineData.map((pipeline) => (
                                        <SelectItem title={pipeline.name} key={pipeline.id} value={pipeline.id.toString()} className="cursor-pointer data-[highlighted]:bg-[#F3F4F8] data-[highlighted]:text-black">
                                            {truncate(pipeline.name, 30)}
                                        </SelectItem>
                                    ))
                                ) : (
                                    <div className="text-muted-foreground text-sm px-4 py-2">
                                        {t("opportunity.switch_tab.no_pipelines_found")}
                                    </div>
                                )}
                            </SelectGroup>
                        </SelectContent>
                    </Select>)}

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
                        {/* <AddOpportunityDialog
                            type={type}
                            pipeline={pipelineData.find((pipeline) => pipeline.id === selectedPipeline)}
                            open={isAddDialogOpen}
                            onOpenChange={setIsAddDialogOpen}
                        />
                        <Button variant="outline" size="icon" className='hover:bg-gray-400 hover:shadow flex items-center w-auto px-4 border-gray-300 border'
                            onClick={handleDirectExport}
                        >
                            <Upload className="w-6 h-6 text-black" />
                            <span>Export</span>
                        </Button> */}
                        {/* <ManageFieldsPanel type={type} /> */}
                        {/* <FiltersPanel type={type} data={opportunitiesData} /> */}
                        <SwitchView setViewValue={setViewValue} />
                    </div>
                </div>
            </div>
        )
    }
}

export default TableToolbar