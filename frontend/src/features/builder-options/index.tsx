import { PageHeader } from "@/components/ui/page-header";
import { Main } from "@/components/layout/main";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import List from "./components/List";
import { useTranslation } from 'react-i18next';

export default function HomeBuildersSettings() {
  const { t } = useTranslation()

  // Define all tabs in one place
  const tabItems = [

     { label: t('builderOptions.tabs.stories'), value: "home-design-stories"},
     /* { label: "Series", value: "home-design-series"},*/
    { label: t('builderOptions.tabs.lotStatus'), value: "lot-statuses"},
    { label: t('builderOptions.tabs.homeDesignStatus'), value: "home-designs-status"},
     { label: t('builderOptions.tabs.gallery'), value: "gallery-categories"},
    
    
  ];

  const [activeTab, setActiveTab] = useState(tabItems[0].value);

  return (
    <>
      <PageHeader className="border-b">{t('builderOptions.title')}</PageHeader>
      <Main className="py-6 pl-2 pr-1 lg:pl-0 lg:pr-2 h-screen bg-white">
         <div className='px-2 md:px-2 pr-4 lg:pr-0 lg:px-4 pb-0 block sm:hidden mb-4'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold ">{t('builderOptions.title')}</h1>
        </div>
        <div className="bg-white rounded-md pl-3 pr-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none py-0 rounded-bl-none rounded-br-none px-0">
              {tabItems.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 data-[state=active]:font-semibold focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            {tabItems.map((tab) => (
              <TabsContent key={tab.value} value={tab.value}>
                <List tab={tab.value} label={tab.label}/>
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </Main>
    </>
  );
}
