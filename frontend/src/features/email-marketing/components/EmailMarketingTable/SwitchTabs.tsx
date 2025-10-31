import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import TableTemplates from './TableTemplates';
// import TableFolderTemplates from './TableFoldersTemplates';
// import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbSeparator, } from "@/components/ui/breadcrumb"
// import { Folder, List } from "lucide-react"

export default function SwitchTabsUI() {
    const [activeTab, setActiveTab] = useState("subdivision");

    return (
        <>
            <div className="space-y-6 rounded-md bg-white">
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-9 shadow-none py-0 rounded-none px-0">
                        <TabsTrigger value="subdivision" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                            Statistics
                        </TabsTrigger>

                        <TabsTrigger value="file-management" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                            Templates
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="subdivision">
                        <h3 className="p-4 text-gray-700">
                            Statistics
                        </h3>
                    </TabsContent>

                    <TabsContent value="file-management">
                        {/* <Breadcrumb className="bg-[#F0F1FE] px-3 lg:px-5 py-3 rounded-[5px] ml-0 lg:ml-3 mr-0 md:mr-4">
                            <BreadcrumbList className="flex-wrap">
                                <BreadcrumbItem>
                                    <BreadcrumbLink href="/">
                                        <div className="flex gap-2 items-center flex-shrink-0">
                                            <Folder className="h-4 w-4" />
                                            Email Template Edit
                                        </div>
                                    </BreadcrumbLink>
                                </BreadcrumbItem>
                                <BreadcrumbSeparator />
                                <BreadcrumbItem>
                                    <BreadcrumbLink href="/">
                                        <div className="flex gap-2 items-center text-[var(--crm-btn-color)]">
                                            <List className="h-4 w-4" />
                                            Template Lists
                                        </div>
                                    </BreadcrumbLink>
                                </BreadcrumbItem>
                            </BreadcrumbList>
                        </Breadcrumb> */}

                        <TableTemplates />


                        {/* <TableFolderTemplates /> */}

                    </TabsContent>
                </Tabs>
            </div>
        </>
    );
}