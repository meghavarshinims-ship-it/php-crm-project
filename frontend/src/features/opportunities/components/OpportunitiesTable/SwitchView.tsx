import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { List, Diamond } from "lucide-react"

export default function SwitchView({ setViewValue }: { setViewValue: (value: string) => void }) {
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
        const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    return (
        <Tabs defaultValue="grid" className="w-fit mb-2">
            <TabsList className="bg-white rounded-2xl p-1 flex items-center">
                <TabsTrigger
                    value="list"
                    className="flex items-center justify-center w-10 h-10 rounded-md 
            data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white 
            text-[var(--crm-btn-hover)] transition-colors rounded-r-none"
                    onClick={() => { setViewValue("list"); setSelectedPipeline(pipelineData?.[0]?.id?.toString() || "") }}
                >
                    <List className="w-8 h-8" />
                </TabsTrigger>
                <TabsTrigger
                    value="grid"
                    className="flex items-center justify-center w-10 h-10 rounded-md 
            data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white 
            text-[var(--crm-btn-hover)] transition-colors rounded-l-none"
                    onClick={() => { setViewValue("grid"); setSelectedPipeline(pipelineData?.[0]?.id?.toString() || "") }}
                >
                    <Diamond className="w-8 h-8" />
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
}
