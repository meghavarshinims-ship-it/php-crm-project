import { PageHeader } from "@/components/ui/page-header";
import { Main } from "@/components/layout/main";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState } from "react";
import List from "./components/List";

export default function HomeBuildersSettings() {
  // Define all tabs in one place
  const tabItems = [
     { label: "Propery Type", value: "product-type-categories" },
     { label: "Regions", value: "regions"},
     { label: "Stories", value: "home-design-stories"},
    { label: "Lot Status", value: "lot-statuses"},
    { label: "Community Status", value: "statuses" },
    { label: "Home Design Status", value: "home-designs-status"},
    
    
  ];

  const [activeTab, setActiveTab] = useState(tabItems[0].value);

  return (
    <>
      <PageHeader>Home Builders Settings</PageHeader>
      <Main className="pt-3 pl-3 h-screen bg-white">
        <div className="bg-white rounded-md">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-6 shadow-none py-0 rounded-bl-none rounded-br-none px-0">
              {tabItems.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-none border-0 px-0 py-4 text-[14px] font-normal text-gray-700 focus-visible:ring-0 data-[state=active]:border-b-2 data-[state=active]:border-blue-600 data-[state=active]:bg-[var(--Surfaces---surface-subtle,#F9F9FF)] data-[state=active]:text-blue-600"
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
