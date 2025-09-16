import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { getNumberColumns, PhoneRow } from "@/components/common-table/columns/getNumberColumns";
import { CommonTable, CustomFooter } from "@/components/common-table/CommonTable";
import PhoneNumberTableToolbar from "./PhoneNumberTableToolbar";
import AddPhoneNumberDialog from "./Addphonenumber";
import { deleteWhatsappPhoneNumber, getWhatsappPhoneNumbers, searchWhatsappPhoneNumbers } from "@/api/whatsappphone";
import CommonLoader from "@/components/common-table/commonLoader/CommonLoader";
import { toast } from "sonner";
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { DataTableNewPagination } from "@/components/common-table/pagination/DataTableNewPagination";
// import EmployeeTableToolbar from "@/features/employees/EmployeeTableToolbar";


export const PhoneNumberListView = () => {
    const [data, setData] = useState<PhoneRow[]>([]);
    const [searchedValue, setSearchedValue] = useState("");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    const handleDeletePhone = async (id: number) => {
        setLoading(true);
        try {
            await deleteWhatsappPhoneNumber(id);
            setData((prev) => prev.filter((row) => row.id !== id));
            toast.success("Phone number deleted successfully");
        } catch (err) {
            toast.error("Failed to delete phone number");
        } finally {
            setLoading(false);
        }
    };

    const phoneColumns = getNumberColumns({ onDelete: handleDeletePhone });

    const mapApiToRows = (apiData: any[]): PhoneRow[] =>
        apiData.map((item) => ({
            id: item.id,
            number: `+${item.display_phone_number}`,
            countryName: item.country_name || "Unknown",
            countryCode: item.country_code || "",
            company: item.verified_name || "N/A",
            companyStatus: item.is_business_verified ? "Approved" : "Unapproved",
            messagingLimit: item.messaging_limit_per_24h
                ? `${item.messaging_limit_per_24h}/24h`
                : "N/A",
            qualityRating: item.quality_rating || "UNKNOWN",
            status: item.is_active ? "Active" : "Inactive",
        }));

    const fetchData = async () => {
        setLoading(true);
        try {
            const apiData = await getWhatsappPhoneNumbers();
            setData(mapApiToRows(apiData));
        } catch (error) {
            toast.error("Failed to load phone numbers");
        } finally {
            setLoading(false);
        }
    };

    const fetchSearchResults = async (query: string) => {
        if (!query.trim()) {
            fetchData();
            return;
        }

        setLoading(true);
        try {
            const results = await searchWhatsappPhoneNumbers(query);
            const mapped = mapApiToRows(results);

            setData(mapped);

            if (mapped.length === 0) {
                toast.error(`No results found for "${query}"`, { duration: 3000 });
            }
        } catch (error) {
            console.error("Search error", error);
            toast.error("Failed to search phone numbers");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        fetchSearchResults(searchedValue);
    }, [searchedValue]);
    const table = useReactTable({
        data,
        columns: phoneColumns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
    });

    return (
        <Card className="border-none shadow-none p-3">
            <CardContent className="p-0 rounded-md">
                <PhoneNumberTableToolbar
                    searchedValue={searchedValue}
                    setSearchedValue={setSearchedValue}
                    onAddClick={() => setDialogOpen(true)}
                    loading={loading}
                />

                <AddPhoneNumberDialog
                    open={dialogOpen}
                    setOpen={setDialogOpen}
                    onSuccess={fetchData}
                />

                {loading ? (
                    <CommonLoader />
                ) : data.length === 0 ? (
                    <Card>
                        <p className="text-center text-gray-500 py-6">
                            {searchedValue ? `No results found for "${searchedValue}"` : "No data found"}
                        </p>
                    </Card>
                ) : (
                    <>
                        <CommonTable columns={phoneColumns} data={data} />
                        {data.length > 0 && (
                            <DataTableNewPagination table={table} children={<CustomFooter />} />
                        )}
                    </>

                )}
            </CardContent>
        </Card>
    );
};

export const WhatsAppBusiness = () => {
    const templates = [
        {
            name: "welcome_message_ten",
            language: "en_US",
            category: "MARKETING",
            components: [
                {
                    type: "HEADER",
                    format: "TEXT",
                    text: "Thanks for Joining Us!"
                },
                {
                    type: "BODY",
                    text: "Hi {{1}}, thank you for signing up! Explore our services and enjoy exclusive benefits."
                },
                {
                    type: "FOOTER",
                    text: "Your Success Team"
                },
                {
                    type: "BUTTONS",
                    buttons: [
                        {
                            type: "URL",
                            text: "Get Started",
                            url: "https://yourwebsite.com/get-started"
                        }
                    ]
                }
            ]
        },
        {
            name: "welcome_message_eleven",
            language: "en_US",
            category: "MARKETING",
            components: [
                {
                    type: "HEADER",
                    format: "TEXT",
                    text: "We’re Glad You’re Here!"
                },
                {
                    type: "BODY",
                    text: "Hello {{1}}, welcome aboard! Check out our latest features and make the most of your membership."
                },
                {
                    type: "FOOTER",
                    text: "Cheers, The Team"
                },
                {
                    type: "BUTTONS",
                    buttons: [
                        {
                            type: "URL",
                            text: "Explore Features",
                            url: "https://yourwebsite.com/features"
                        }
                    ]
                }
            ]
        },
        {
            name: "welcome_message_twelve",
            language: "en_US",
            category: "MARKETING",
            components: [
                {
                    type: "HEADER",
                    format: "TEXT",
                    text: "Your Journey Begins!"
                },
                {
                    type: "BODY",
                    text: "Hi {{1}}, welcome to our community! Start exploring and discover all the benefits waiting for you."
                },
                {
                    type: "FOOTER",
                    text: "We’re Here to Help"
                },
                {
                    type: "BUTTONS",
                    buttons: [
                        {
                            type: "URL",
                            text: "Discover Now",
                            url: "https://yourwebsite.com/discover"
                        }
                    ]
                }
            ]
        }
    ];

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [open, setOpen] = useState(false);
    const [folderName, setFolderName] = useState("");

    const handleOpenDialog = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        setIsDialogOpen(true);
    };

    const handleCreate = () => {
        console.log("New folder:", folderName);
        setOpen(false);
    };

    return (
        <main className="">
            {/* Header */}
            <div className="border-b bg-white p-4 md:p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-bold">SKAD IT SOLUTIONS LLC</h1>
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-sm">
                            <span className="font-medium">Account Status</span>
                            <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                                ✓ Approved
                            </Badge>
                            <span className="font-medium">Meta Business Verification</span>
                            <Badge variant="secondary" className="bg-green-100 text-green-700">
                                ✓ Verified
                            </Badge>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                        <div className="rounded-lg bg-purple-50 px-4 py-2 text-center">
                            <p className="text-xs text-muted-foreground">
                                Total Messages sent (in last 7 days)
                            </p>
                            <p className="text-lg font-bold text-indigo-600">1</p>
                        </div>
                        <div className="rounded-lg bg-purple-50 px-4 py-2 text-center">
                            <p className="text-xs text-muted-foreground">
                                Total Messages sent (in last 7 days)
                            </p>
                            <p className="text-lg font-bold text-indigo-600">1</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <Tabs defaultValue="numbers" className="w-full">
                    <TabsList className="w-full bg-white grid grid-cols-1 lg:grid-cols-6">
                        <TabsTrigger value="numbers" className="flex items-center p-2 relative px-4 py-3 text-gray-600
                                        data-[state=active]:text-blue-600 
                                        data-[state=active]:after:content-[''] 
                                        data-[state=active]:after:absolute 
                                        data-[state=active]:after:bottom-0 
                                        data-[state=active]:after:left-0 
                                        data-[state=active]:after:h-[2px] 
                                        data-[state=active]:after:w-full 
                                        data-[state=active]:after:bg-blue-600">
                            Numbers
                        </TabsTrigger>

                        <TabsTrigger value="templates" className="flex items-center p-2 relative px-4 py-3 text-gray-600
                                        data-[state=active]:text-blue-600 
                                        data-[state=active]:after:content-[''] 
                                        data-[state=active]:after:absolute 
                                        data-[state=active]:after:bottom-0  
                                        data-[state=active]:after:left-0 
                                        data-[state=active]:after:h-[2px] 
                                        data-[state=active]:after:w-full 
                                        data-[state=active]:after:bg-blue-600">
                            Templates
                            <span className="ml-1 rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-600">
                                {templates.length} Templates
                            </span>
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="numbers" className="pt-4">
                        {/* <h2 className="text-lg font-semibold">Numbers Content</h2> */}
                        <PhoneNumberListView />
                    </TabsContent>

                    <TabsContent value="templates" className="p-4">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 w-full mb-6">
                            <div className="relative w-full md:max-w-md">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <Input type="text" placeholder="Search" className="pl-9 w-full" />
                            </div>

                            <div className="flex items-center gap-4">
                                <a href="#" onClick={handleOpenDialog} className="text-blue-600 text-sm font-medium hover:underline">
                                    WhatsApp Template Rewriter
                                </a>
                                <Button variant="outline" onClick={() => setOpen(true)}>Create Folder</Button>
                                <Button><span className="mr-1">＋</span> Create Template</Button>
                            </div>
                        </div>

                        {/* Cards grid */}
                        {/* Cards grid */}
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
                            {templates.map((tpl, idx) => (
                                <Card key={idx}>
                                    <CardHeader>
                                        {/* Template name */}
                                        <CardTitle className="text-base font-semibold">
                                            {tpl.name}
                                        </CardTitle>

                                        {/* Language + Category */}
                                        <div className="text-xs text-muted-foreground">
                                            Language: {tpl.language} – Category: {tpl.category}
                                        </div>

                                        {/* Header text of template */}
                                        <div className="mt-1 text-xs font-medium text-blue-600">
                                            {tpl.components[0]?.text}
                                        </div>
                                    </CardHeader>

                                    <CardContent className="space-y-1">
                                        {/* Status */}
                                        <div className="text-xs font-medium text-green-600">
                                            ✅ Active
                                        </div>

                                        {/* Body text */}
                                        <p className="text-sm leading-snug line-clamp-4">
                                            {tpl.components[1]?.text}
                                        </p>
                                    </CardContent>

                                    <CardFooter>
                                        <Button variant="link" className="px-0 text-blue-600">
                                            View Report →
                                        </Button>
                                    </CardFooter>
                                </Card>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs>
            </div>
            {/* Templet Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>

                <DialogContent className="max-w-lg p-6 rounded-2xl">
                    {/* Illustration */}
                    <div className="flex justify-center py-4">
                        <img
                            src="/placeholder-illustration.png"
                            alt="Templates Illustration"
                            className="w-32 h-32"
                        />
                    </div>
                    <DialogHeader>
                        <DialogTitle className="text-xl font-bold leading-tight">
                            Convert Your Marketing Templates to Utility Templates with AI
                        </DialogTitle>
                        <DialogDescription className="text-gray-600 mt-2">
                            Seamlessly convert your existing marketing templates into utility templates
                            while keeping your original marketing templates intact. The new utility
                            templates will leverage AI to ensure compliance with Meta's guidelines,
                            while preserving variables and media. These templates will have
                            <span className="font-medium"> "_utility"</span> appended to their names
                            and will be automatically submitted to Meta for approval.
                        </DialogDescription>
                    </DialogHeader>



                    {/* Info Card */}
                    <div className=" border rounded-lg p-4 text-sm text-gray-700 space-y-2">
                        <p className="font-semibold text-blue-600">
                            Why Convert to Utility Templates?
                        </p>
                        <ul className="list-disc list-inside space-y-1">
                            <li>
                                Upcoming Meta Policy Changes – Starting April 1, 2025, Meta will
                                pause all marketing template messages to US phone numbers (+1 dialing code).
                            </li>
                            <li>
                                Lower Costs – Utility templates are significantly cheaper than
                                marketing templates.
                            </li>
                            <li>
                                Guaranteed Delivery – Not subject to per-user marketing limits,
                                ensuring 100% delivery.
                            </li>
                            <li>
                                No Impact on Existing Templates – Your originals remain unchanged.
                                AI will generate new ones based on them.
                            </li>
                        </ul>
                        <a
                            href="#"
                            className="text-blue-600 text-sm underline"
                        >
                            Learn more about Meta's policy changes
                        </a>
                    </div>

                    {/* CTA */}
                    <div className="flex justify-end mt-6">
                        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                            Create Utility Templates
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            {/* create folder Dialog */}

            <Dialog open={open} onOpenChange={setOpen}>
                {/* Dialog content */}
                <DialogContent className="sm:max-w-md rounded-2xl">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-semibold">
                            Create Folder
                        </DialogTitle>
                        <DialogDescription />
                    </DialogHeader>

                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2">
                            <Label htmlFor="folderName">
                                Folder Name <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="folderName"
                                placeholder="e.g. folder name"
                                value={folderName}
                                onChange={(e) => setFolderName(e.target.value)}
                            />
                        </div>

                        <div className="flex justify-end gap-3 mt-2">
                            <Button variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleCreate}
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                                Create
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </main>
    );
};
