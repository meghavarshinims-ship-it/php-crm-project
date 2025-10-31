import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { Columns3, List } from "lucide-react"

export default function SwitchView({ setViewValue }: { setViewValue: (value: string) => void }) {
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const viewValue = useOpportunitiesStore((state) => state.viewValue)
    return (
        <Tabs defaultValue={viewValue} className="w-fit">
            <TabsList className="bg-white rounded-lg flex items-center border p-0">
                <TabsTrigger
                    value="list"
                    className="flex items-center justify-center w-10 h-10 rounded-md 
            data-[state=active]:bg-(--crm-btn-color) data-[state=active]:text-white 
            text-(--crm-btn-hover) transition-colors rounded-r-none"
                    onClick={() => { setViewValue("list"); setSelectedPipeline(pipelineData?.[0]?.id?.toString() || "") }}
                >
                    <List className="w-8 h-8" />
                </TabsTrigger>
                <TabsTrigger
                    value="grid"
                    className="flex items-center justify-center w-10 h-10 rounded-md 
            data-[state=active]:bg-(--crm-btn-color) data-[state=active]:text-white 
            text-(--crm-btn-hover) transition-colors rounded-l-none"
                    onClick={() => { setViewValue("grid"); setSelectedPipeline(pipelineData?.[0]?.id?.toString() || "") }}
                >
                    <Columns3 className="w-8 h-8" />
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
}
