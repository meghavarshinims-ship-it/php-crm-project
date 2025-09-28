import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";

export default function SwitchTabs({ setTabsValue, setViewValue }: { setTabsValue: (value: string) => void, setViewValue: (value: string) => void }) {
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
 

    return (
        <Tabs defaultValue="opportunities" className="w-full">
            <TabsList className="flex gap-6 bg-transparent p-0 rounded-r-none rounded-l-none">
                <TabsTrigger
                    value="opportunities"
                    className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
                    onClick={() => { setTabsValue("opportunities"); setViewValue("grid"); setSelectedPipeline(pipelineData?.[0]?.id?.toString() || "") }}
                >
                    Opportunities
                </TabsTrigger>
                <TabsTrigger
                    value="pipeline"
                    className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
                    onClick={() => { setTabsValue("pipeline"); setViewValue("list"); setSelectedPipeline(pipelineData?.[0]?.id?.toString() || "") }}
                >
                    Pipeline
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
}
