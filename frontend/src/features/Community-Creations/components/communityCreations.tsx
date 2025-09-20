import { Button } from "@/components/ui/button";
import { ChevronLeft } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";

// import FileManagement from "./fileManagement";
import SubDivision from "./subDivision";


type FormValues = {
    subdivision: string;
    file: string;
};

export const CommunityCreations = () => {
    const {
        handleSubmit,
        formState: { },
    } = useForm<FormValues>();

    const onSubmit = (data: FormValues) => {
        console.log("Form submitted", data);
    };
    const handleBack = () => {
        return window.history.back()
    }

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col p-4 gap-4"
        >
            <div className="-translate-y-4">
                {/* Back Button */}
                <div className="mb-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="mr-2 bg-[#F9F9FF] hover:bg-[#E4E4FF] text-[#111322]"
                        type="button"
                        onClick={handleBack}
                    >
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Back
                    </Button>
                </div>

                {/* Title */}
                <h1 className="text-lg font-semibold">Community Creations</h1>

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
                            Edit Subdivision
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
                        <SubDivision />
                    </TabsContent>

                    {/* File Management Tab */}
                    <TabsContent value="templates" className="pt-4">
                        {/* <FileManagement /> */}
                    </TabsContent>
                </Tabs>
            </div>
        </form>
    );
};
