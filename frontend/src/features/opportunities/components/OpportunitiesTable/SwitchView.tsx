import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { Columns3, List } from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "react-i18next";

export default function SwitchView({ setViewValue }: { setViewValue: (value: string) => void }) {
    const viewValue = useOpportunitiesStore((state) => state.viewValue)
    const { t } = useTranslation()

    return (
       <TooltipProvider>
            <Tabs defaultValue={viewValue} className="w-fit">
              <TabsList className="bg-white rounded-md flex items-center border p-0">
                <Tooltip>
                    <TooltipTrigger asChild>
                    <span className="inline-flex">
                        <TabsTrigger
                    value="list"
                    className="flex items-center justify-center w-10 h-9 rounded-md 
                    data-[state=active]:bg-(--crm-btn-color) data-[state=active]:text-white 
                    text-(--crm-btn-hover) transition-colors rounded-r-none"
                    onClick={() => { setViewValue("list") }}
                >
                    <List className="w-8 h-8" />
                </TabsTrigger>
                    </span>
                    </TooltipTrigger>
                    <TooltipContent>
                    {t("common.list_view")}
                    </TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                    <span className="inline-flex">
                        <TabsTrigger
                            value="grid"
                            className="flex items-center justify-center w-10 h-9 rounded-md 
                    data-[state=active]:bg-(--crm-btn-color) data-[state=active]:text-white 
                    text-(--crm-btn-hover) transition-colors rounded-l-none"
                            onClick={() => { setViewValue("grid") }}
                >
                    <Columns3 className="w-8 h-8" />
                </TabsTrigger>
                    </span>
                    </TooltipTrigger>

                    <TooltipContent>
                    {t("common.grid_view")}
                    </TooltipContent>
                </Tooltip>
              </TabsList>
            </Tabs>
       </TooltipProvider>

    )
}
