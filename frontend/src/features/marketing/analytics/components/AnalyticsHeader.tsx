import { TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AnalyticsHeader() {
    return (
        <TabsList className="flex gap-3 border-b mb-5 bg-transparent justify-start p-0 pb-5 rounded-none">
            <TabsTrigger
                value="analytics"
                className="!rounded-full !shadow-none px-4 py-2 text-sm
                   data-[state=active]:bg-[#444CE7]
                   data-[state=active]:text-white
                   data-[state=active]:border-[#444CE7]
                   border border-[#E9EAEB] text-gray-600 flex-0"
            >
                Analytics
            </TabsTrigger>

            <TabsTrigger
                value="steps"
                className="!rounded-full !shadow-none px-4 py-2 text-sm
                   data-[state=active]:bg-[#444CE7]
                   data-[state=active]:text-white
                   data-[state=active]:border-[#444CE7]
                   border border-[#E9EAEB] text-gray-600 flex-0"
            >
                Steps & Variations
            </TabsTrigger>
        </TabsList>
    );
}
