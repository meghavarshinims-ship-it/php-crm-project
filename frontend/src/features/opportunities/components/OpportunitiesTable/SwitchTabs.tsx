import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";

export default function SwitchTabs({ setTabsValue, setViewValue }: { setTabsValue: (value: string) => void, setViewValue: (value: string) => void }) {
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)

    return (
        <Tabs defaultValue="opportunities" className="w-full mb-4">
            <TabsList className="flex gap-6 border-b border-gray-200 bg-transparent p-0 rounded-r-none rounded-l-none">
                <TabsTrigger
                    value="opportunities"
                    className="relative pb-2 text-base font-medium data-[state=active]:text-black text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F6F8FA]"
                    onClick={() => { setTabsValue("opportunities"); setViewValue("grid"); setSelectedPipeline(0) }}
                >
                    Opportunities
                </TabsTrigger>
                <TabsTrigger
                    value="pipeline"
                    className="relative pb-2 text-base font-medium data-[state=active]:text-black text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F6F8FA]"
                    onClick={() => { setTabsValue("pipeline"); setViewValue("list"); setSelectedPipeline(0) }}
                >
                    Pipeline
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
}
