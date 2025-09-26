import { useEffect, useMemo, useState } from 'react'
// import { Pipeline } from '@/types/opportunities'
import SwitchTabs from './OpportunitiesTable/SwitchTabs'
import SwitchView from './OpportunitiesTable/SwitchView'
import KanbanBoard from './OpportunitiesTable/KanbanBoard'
import { ListView } from './OpportunitiesTable/ListView'
import { getOpportunity, getPipelines } from '@/api/Opportunity'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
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
            {Array.from({ length: 3 }).map((_, colIdx) => (
                <div
                    key={colIdx}
                    className="w-72 flex-shrink-0 border rounded-xl bg-white shadow-sm p-4 animate-pulse"
                >
                    {/* Column Header */}
                    <div className="h-5 w-32 bg-gray-200 rounded mb-4" />
                    {/* Deals */}
                    <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div
                                key={i}
                                className="h-16 w-full bg-gray-200 rounded-md"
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
    const [tabsValue, setTabsValue] = useState("opportunities")
    const [viewValue, setViewValue] = useState("grid")
    // const [opportunitiesData, setOpportunitiesData] = useState([]);
    const opportunitiesData = useOpportunitiesStore((state) => state.opportunities)
    const setOpportunitiesData = useOpportunitiesStore((state) => state.setOpportunities)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const setPipelineData = useOpportunitiesStore((state) => state.setPipelineData)
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const [loading, setLoading] = useState(true);
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline);
    const fetchData = async () => {
        try {
            setLoading(true);
            const opps = await getOpportunity({});
            const pipes = await getPipelines({});
            console.log("Fetched Opportunities:", opps);
            console.log("Fetched Pipelines:", pipes);
            
            setOpportunitiesData(opps);
            setPipelineData(pipes);
            setSelectedPipeline(pipes?.[0]?.id?.toString() || "");
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        fetchData();
    }, []);
    useMemo(() => {
        fetchData();
    }, [isAnyThingChangedInOpportunities]);
    return (
        <>
            <div className='flex justify-between items-end border-b border-gray-200 mb-4'>
                <SwitchTabs setTabsValue={setTabsValue} setViewValue={setViewValue} />
                {tabsValue === "opportunities" && <SwitchView setViewValue={setViewValue} />}
            </div>
            {loading ? (
                <OpportunitiesTableSkeleton viewValue={viewValue} />
            ) : viewValue === "list" ? (
                <ListView
                    tabsValue={tabsValue}
                    opportunitiesData={opportunitiesData}
                    pipelineData={pipelineData}
                />
            ) : (
                <KanbanBoard
                    type={viewValue}
                    data={tabsValue === "opportunities" ? opportunitiesData : pipelineData}
                    pipelineData={pipelineData}
                    opportunitiesData={opportunitiesData}
                />
            )}
        </>
    )
}
