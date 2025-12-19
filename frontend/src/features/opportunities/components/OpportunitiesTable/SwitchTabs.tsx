import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { useTranslation } from "react-i18next"


export default function SwitchTabs({ setTabsValue, setViewValue }: { setTabsValue: (value: string) => void, setViewValue: (value: string) => void }) {
    // const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline)
    // const pipelineData = useOpportunitiesStore((state) => state.pipelineData)
    const tabsValue = useOpportunitiesStore((state) => state.tabsValue)

    const { t } = useTranslation();

    return (
        <Tabs defaultValue={tabsValue} className="w-full">
            <TabsList className="flex gap-6 bg-transparent p-0 rounded-r-none rounded-l-none">
                <TabsTrigger
                    value="opportunities"
                    className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-4 text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                    onClick={() => { setTabsValue("opportunities"); setViewValue("grid"); }}
                >
                    {t("opportunity.switch_tab.tab_opportunity")}
                </TabsTrigger>
                <TabsTrigger
                    value="pipeline"
                    className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-4 text-gray-600 
            after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
            data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
                    onClick={() => { setTabsValue("pipeline"); setViewValue("list"); }}
                >
                {t("opportunity.switch_tab.tab_pipeline")}
                </TabsTrigger>
            </TabsList>
        </Tabs>
    )
}
