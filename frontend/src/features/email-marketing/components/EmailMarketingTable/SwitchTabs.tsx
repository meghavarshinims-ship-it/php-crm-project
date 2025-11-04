import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TableFolderTemplates from './TableFoldersTemplates';

export default function SwitchTabsUI() {
    const [activeTab, setActiveTab] = useState("Templates");

    return (
        <>
            <div className="space-y-6 rounded-md bg-white">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-9 shadow-none py-0 rounded-none px-0">
                        <TabsTrigger value="Templates" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                            Templates
                        </TabsTrigger>

                        {/* <TabsTrigger value="Statistics" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                            Statistics
                        </TabsTrigger> */}
                    </TabsList>

                    <TabsContent value="Templates">
                        <TableFolderTemplates />
                    </TabsContent>

                    {/* <TabsContent value="Statistics">
                        <h3 className="p-4 text-gray-700">
                            Statistics
                        </h3>
                    </TabsContent> */}
                </Tabs>
            </div>
        </>
    );
}