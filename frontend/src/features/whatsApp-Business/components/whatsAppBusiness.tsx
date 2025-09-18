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
import { MoreVertical, Search, TrendingUp, Check } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import { deleteWhatsppTemplate, getAllWhatsappTemplates, getWhatsappOpen } from "@/api/whatsAppBusiness";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useNavigate } from '@tanstack/react-router'
import { useParams } from '@tanstack/react-router'
import PhoneNumberTableToolbar from "./PhoneNumberTableToolbar";
import AddPhoneNumberDialog from "./Addphonenumber";
import { deleteWhatsappPhoneNumber, getWhatsappPhoneNumbers, searchWhatsappPhoneNumbers } from "@/api/whatsappphone";
import { getNumberColumns, PhoneRow } from "@/components/common-table/columns/getNumberColumns";
import { CommonTable, CustomFooter } from "@/components/common-table/CommonTable";
import { toast } from "sonner";
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { DataTableNewPagination } from "@/components/common-table/pagination/DataTableNewPagination";
// import EmployeeTableToolbar from "@/features/employees/EmployeeTableToolbar";
import { Skeleton } from "@/components/ui/skeleton";

function PhoneNumberListSkeleton() {
    return (
        <Card className="border-none shadow-none p-3">
            <CardContent className="p-0 rounded-md">
                <div className="flex justify-between items-center px-4 py-3">
                    <Skeleton className="h-10 w-1/3 rounded-md" />
                    <Skeleton className="h-10 w-24 rounded-md" />
                </div>

                <div className="grid grid-cols-7 gap-4 px-6 py-3 border-b">
                    {[...Array(7)].map((_, i) => (
                        <Skeleton key={i} className="h-5 w-full rounded-md" />
                    ))}
                </div>

                <div className="divide-y">
                    {[...Array(8)].map((_, row) => (
                        <div key={row} className="grid grid-cols-7 gap-4 px-6 py-4">
                            {[...Array(7)].map((_, col) => (
                                <Skeleton key={col} className="h-4 w-full rounded-md" />
                            ))}
                        </div>
                    ))}
                </div>

                <div className="flex justify-end px-6 py-4">
                    <Skeleton className="h-10 w-48 rounded-md" />
                </div>
            </CardContent>
        </Card>
    );
}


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
                    <PhoneNumberListSkeleton />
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
    const [templates, setTemplates] = useState<any[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const [tokenDialogOpen, setTokenDialogOpen] = useState(false)
    const [tokenMessage, setTokenMessage] = useState("")
    const [credentials, setCredentials] = useState<any>(null)
    useEffect(() => {
        getWhatsappOpen().then((data) => {
            setCredentials(data)
            if (credentials?.status !== "active") {
                setTokenDialogOpen(false);
                setTokenMessage("");
            } else {
                setTokenDialogOpen(true);
                setTokenMessage("Your WhatsApp token is inactive or expired.");
            }
        })
    }, [])

    useEffect(() => {
        getAllWhatsappTemplates().then((data) => {

            setTemplates(data);
        });
    }, []);
    const handleOpenDialog = (e: React.MouseEvent<HTMLAnchorElement>) => {
        e.preventDefault();
        setIsDialogOpen(true);
    };
    const handleCreateTemplate = async () => {
        try {
            navigate({ to: `/${identifier}/create-template` })
        } catch (error) {
        }
    };
    const handleDelete = async (id: number, e: any) => {
        e.stopPropagation();
        deleteWhatsppTemplate(id).then(() => {
        });
        setTemplates(templates.filter((tpl) => tpl.id !== id));
        toast.success("Template deleted successfully", { duration: 3000 });
    }
    const handleUpdate = async (id: number) => {
        try {
            navigate({ to: `/${identifier}/create-template/edit/${id}` })
        } catch (error) {
        }
    }
    return (
        <main className=" -translate-y-5">
            {/* ✅ Token Expiry Popup */}
            <Dialog
                open={tokenDialogOpen}
                onOpenChange={(isOpen) => {
                    setTokenDialogOpen(isOpen);

                    if (!isOpen) {
                        navigate({ to: `/${identifier}/software-integration` });
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>WhatsApp Token Status</DialogTitle>
                        <DialogDescription>{tokenMessage}</DialogDescription>
                    </DialogHeader>
                    <Button
                        className="mt-4"
                        onClick={() => {
                            setTokenDialogOpen(false);
                            navigate({ to: `/${identifier}/software-integration` });
                        }}
                    >
                        OK
                    </Button>
                </DialogContent>
            </Dialog>
            {/* Header */}
            <div className="border-b bg-white p-4 sm:p-6">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="">
                        <h1 className="text-md font-funnel font-semibold">SKAD IT SOLUTIONS LLC</h1>
                        <div className="flex flex-wrap items-center gap-2 mt-3 text-sm">
                            <span className="font-medium text-sm font-funnel">Account Status</span>
                            <Badge variant="secondary" className="text-blue-700">
                                ✓ Approved
                            </Badge>
                            <span className="font-medium text-sm font-funnel">Meta Business Verification</span>
                            <Badge variant="secondary" className="text-green-700">
                                ✓ Verified
                            </Badge>
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full md:w-auto">
                        <div className="flex-1 rounded-lg bg-purple-50 px-4 py-2 flex items-center justify-between">
                            <p className="text-xs text-muted-foreground font-funnel">
                                Total Messages sent (in last 7 days)
                            </p>
                            <p className="text-md ms-2 font-bold text-indigo-600">1</p>
                        </div>
                        <div className="flex-1 rounded-lg bg-purple-50 px-4 py-2 flex items-center justify-between">
                            <p className="text-xs text-muted-foreground font-funnel">
                                Total Messages sent (in last 7 days)
                            </p>
                            <p className="text-md ms-2 font-bold text-indigo-600">1</p>
                        </div>
                    </div>
                </div>
            </div>
            {/* Tabs */}
            <div className="flex flex-col gap-4 mb-6">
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
                            Numbers
                        </TabsTrigger>
                        <TabsTrigger value="templates" className="flex items-center p-2 relative px-4 py-3 text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:content-[''] data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 font-funnel" > Templates <span className="ml-1 rounded bg-blue-50 font-funnel px-2 py-0.5 text-xs text-blue-600"> {templates.length} Templates </span> </TabsTrigger>
                    </TabsList>
                    <TabsContent value="numbers" className="pt-4">
                        <PhoneNumberListView />
                    </TabsContent>
                    {/* Templates Tab */}
                    <TabsContent value="templates" className="p-4">
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 w-full mb-6">
                            <div className="relative w-full max-w-xs sm:max-w-sm md:max-w-md lg:max-w-sm">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <Input type="text" placeholder="Search" className="pl-9 w-full" />
                            </div>
                            <div className="flex flex-col sm:flex-row gap-4 sm:gap-4 w-full md:w-auto">
                                <a
                                    href="#"
                                    onClick={handleOpenDialog}
                                    className="text-blue-600 font-funnel text-sm me-4 mt-2 font-medium hover:underline"
                                >
                                    WhatsApp Template Rewriter
                                </a>

                                <Button className="bg-[#373DC0] hover:bg-blue-600 text-white font-funnel"
                                    onClick={handleCreateTemplate}>
                                    <span className="mr-1">＋</span> Create Template
                                </Button>
                            </div>
                        </div>
                        {/* Cards Grid */}
                        <div className="grid gap-6 grid-cols-1 sm:grid-cols-1 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                            {templates.map((tpl, idx) => (
                                <Card
                                    key={idx}
                                    className="flex flex-col font-funnel justify-between border rounded-xl shadow-sm hover:shadow-md transition-colors duration-200 hover:border-[#444CE7]"
                                >
                                    {/* Header */}
                                    <CardHeader className=" relative">
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1 min-w-0">
                                                {tpl.components?.map(
                                                    (comp: any, i: any) => {
                                                        if (comp.format === "TEXT") {
                                                            return (
                                                                <CardTitle className="text-base font-semibold" key={i}>
                                                                    {comp.text} <span className="text-xs text-gray-500 ms-2">{tpl.language}</span>
                                                                </CardTitle>
                                                            );
                                                        } else if (comp.format === "DOCUMENT" || comp.format === "IMAGE" || comp.format === "VIDEO" || comp.format === "LOCATION") {
                                                            return (
                                                                <CardTitle
                                                                    key={i}
                                                                    className="text-base font-semibold"
                                                                >
                                                                    <span className="whitespace-normal">{tpl.name}{" "}</span>
                                                                    <span className="text-xs text-gray-500 ms-2">{tpl.language}</span>
                                                                </CardTitle>
                                                            );
                                                        }
                                                    }
                                                )}
                                                <div className="text-xs mt-2 text-muted-foreground">
                                                    {tpl.category}
                                                </div>
                                            </div>
                                            {/* Three dot menu */}
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <button className="p-1 rounded-full hover:bg-gray-100">
                                                        <MoreVertical className="h-5 w-5 text-dark-500" />
                                                    </button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">

                                                    <DropdownMenuItem onClick={() => handleUpdate(tpl.id)}>Edit</DropdownMenuItem>
                                                    <DropdownMenuItem className="text-red-600" onClick={(e) => handleDelete(tpl.id, e)}>
                                                        Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </CardHeader>
                                    {/* Content */}
                                    < CardContent className=" -translate-y-5 flex-1" >
                                        <span
                                            className={`inline-flex items-center rounded-md text-xs font-medium font-funnel p-2 mb-2 
                                                       ${tpl.status === "APPROVED"
                                                    ? "bg-green-100 text-green-900"
                                                    : "bg-red-100 text-red-600"}`}
                                        >
                                            {tpl.status === "APPROVED" && <Check className="mr-1 h-4 w-4" />}{tpl.status}
                                        </span>
                                        {
                                            tpl.components?.map(
                                                (comp: any, i: any) =>
                                                    comp.type === "BODY" && (
                                                        <p
                                                            key={i}
                                                            className="text-sm text-gray-700 leading-snug line-clamp-3"
                                                        >
                                                            {comp.text}
                                                        </p>
                                                    )
                                            )
                                        }
                                    </CardContent>
                                    {/* Footer */}
                                    <CardFooter className="">
                                        <Button
                                            variant="secondary"
                                            className="ml-auto bg-white text-[#444CE7] hover:bg-[#373DC0] hover:text-white rounded-lg px-4"
                                        >
                                            View Report <TrendingUp className="ml-1 h-4 w-4" />
                                        </Button>
                                    </CardFooter>
                                </Card>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs >
            </div >
            {/* Template Rewriter Dialog */}
            < Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen} >
                <DialogContent className="max-w-lg w-full p-4 font-funnel sm:p-6 rounded-2xl">
                    <div className="flex justify-left py-4">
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
                            Seamlessly convert your existing marketing templates into utility
                            templates while keeping your original marketing templates intact.
                            ...
                        </DialogDescription>
                    </DialogHeader>
                    <div className="border rounded-lg p-4 text-sm text-gray-700 space-y-2">
                        <p className="font-semibold text-blue-600">
                            Why Convert to Utility Templates?
                        </p>
                        <ul className="list-disc list-inside space-y-1">
                            <li>
                                Upcoming Meta Policy Changes – Starting April 1, 2025, Meta will
                                pause all marketing template messages to US phone numbers.
                            </li>
                            <li>Lower Costs – Utility templates are cheaper.</li>
                            <li>Guaranteed Delivery – 100% delivery.</li>
                            <li>No Impact on Existing Templates – AI generates new ones.</li>
                        </ul>
                        <a href="#" className="text-blue-600 text-sm underline">
                            Learn more about Meta's policy changes
                        </a>
                    </div>
                    <div className="flex justify-end mt-6">
                        <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                            Create Utility Templates
                        </Button>
                    </div>
                </DialogContent>
            </Dialog >
        </main >
    );
};