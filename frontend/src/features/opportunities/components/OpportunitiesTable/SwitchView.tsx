import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { List, LayoutGrid } from "lucide-react"

export default function SwitchView({ setViewValue }: { setViewValue: (value: string) => void }) {
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    return (
        <Tabs defaultValue="grid" className="w-fit mb-4">
            <TabsList className="bg-white rounded-2xl p-1 flex items-center">
                <TabsTrigger
                    value="list"
                    className="flex items-center justify-center w-10 h-10 rounded-md 
            data-[state=active]:bg-[#5D5BD4] data-[state=active]:text-white 
            text-indigo-600 transition-colors rounded-r-none"
                    onClick={() => { setViewValue("list"); setSelectedPipeline(0) }}
                >
                    <List className="w-8 h-8" />
                </TabsTrigger>
                <TabsTrigger
                    value="grid"
                    className="flex items-center justify-center w-10 h-10 rounded-md 
            data-[state=active]:bg-[#5D5BD4] data-[state=active]:text-white 
            text-indigo-600 transition-colors rounded-l-none"
                    onClick={() => { setViewValue("grid"); setSelectedPipeline(0) }}
                >
                    <LayoutGrid className="w-8 h-8" />
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
}
