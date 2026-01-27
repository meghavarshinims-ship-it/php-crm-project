import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import AnalyticsContent from "../AnalyticsContent";
import { PageHeader } from "@/components/ui/page-header";
import { Main } from "@/components/layout/main";
import { useTranslation } from "react-i18next";
import Schedule from "./schedule";
import Settings from "./settings";
import Contacts from "./contacts";
import CampaignList from "./campaignList";

export default function MarketingTopTabs() {
    const { t } = useTranslation();
    return (
        <>
            <PageHeader className="border-b">{t("marketing.header_marketing")} </PageHeader>
            <Main className='pt-0 bg-white'>
                <Tabs defaultValue="analytics" className="w-full gap-0">
                    <TabsList className="border-b rounded-none bg-transparent p-0 w-full justify-start gap-3 mb-4 topTapsMain">
                        <TabsTrigger value="contacts" className="tab-trigger !shadow-none flex-0 px-5 py-3 text-[#64748B]">
                            Contacts
                        </TabsTrigger>
                        <TabsTrigger value="sequence" className="tab-trigger !shadow-none flex-0 px-5 py-3 text-[#64748B]">
                            Sequence
                        </TabsTrigger>
                        <TabsTrigger value="schedule" className="tab-trigger !shadow-none flex-0 px-5 py-3 text-[#64748B]">
                            Schedule
                        </TabsTrigger>
                        <TabsTrigger value="settings" className="tab-trigger !shadow-none flex-0 px-5 py-3 text-[#64748B]">
                            Settings
                        </TabsTrigger>
                        <TabsTrigger value="analytics" className="tab-trigger !shadow-none flex-0 px-5 py-3 text-[#64748B]">
                            Analytics
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="contacts">
                        <div className="p-3"> <Contacts /></div>
                    </TabsContent>

                    <TabsContent value="sequence">
                        <div className="p-3"><CampaignList /></div>
                    </TabsContent>

                    <TabsContent value="schedule">
                        <div className="p-3"><Schedule/></div>
                    </TabsContent>

                    <TabsContent value="settings">
                        <div className="p-3"><Settings/></div>
                    </TabsContent>

                    <TabsContent value="analytics">
                        <AnalyticsContent />
                    </TabsContent>
                </Tabs>
            </Main>
        </>
    );
}
