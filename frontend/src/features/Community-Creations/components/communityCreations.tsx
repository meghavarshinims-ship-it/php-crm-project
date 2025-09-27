
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import FileManagement from "./FileManagement";
import CommunityPage from "./communityPage";
// import FileManagement from "./fileManagement";

export const CommunityCreations = (type:any) => {
    console.log("type-create-->",type)

    return (
        // <form
        //     onSubmit={handleSubmit(onSubmit)}
        //     className="flex flex-col p-4 gap-4"
        // >
            <div className="-translate-y-4">
                {/* Back Button */}
                
                {/* Tabs */}
                <Tabs defaultValue="numbers" className="w-full">
                    <TabsList className="w-full bg-white grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 border-b">
                        <TabsTrigger
                            value="numbers"
                            className="flex items-center p-2 relative px-4 py-3 text-gray-600
                                    data-[state=active]:text-blue-600
                                    data-[state=active]:after:content-['']
                                    data-[state=active]:after:absolute
                                    data-[state=active]:after:bottom-0
                                    data-[state=active]:after:left-0
                                    data-[state=active]:after:h-[2px]
                                    data-[state=active]:after:w-full
                                    data-[state=active]:after:bg-blue-600 font-funnel"
                        >
                          {  type.type.type == "add" ?"Add Subdivision" :"Edit Subdivision"}
                        </TabsTrigger>
                        <TabsTrigger
                            value="templates"
                            className="flex items-center p-2 relative px-4 py-3 text-gray-600
                                    data-[state=active]:text-blue-600
                                    data-[state=active]:after:content-['']
                                    data-[state=active]:after:absolute
                                    data-[state=active]:after:bottom-0
                                    data-[state=active]:after:left-0
                                    data-[state=active]:after:h-[2px]
                                    data-[state=active]:after:w-full
                                    data-[state=active]:after:bg-blue-600 font-funnel"
                        >
                            File Management
                        </TabsTrigger>
                    </TabsList>
                    {/* Subdivision Tab */}
                    <TabsContent value="numbers" className="pt-4">
                        <CommunityPage type={type}/>
                    </TabsContent>
                    {/* File Management Tab */}
                    <TabsContent value="templates" className="pt-4">
                        {/* <FileManagement /> */}
                    </TabsContent>
                </Tabs>
            </div>
        // </form>
    );
};