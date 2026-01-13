import { deleteWhatsppTemplate, getAllWhatsappTemplates, getMetaBusinessStatus, getSearchTemplateValues, getWhatsappOpen } from "@/api/whatsAppBusiness";
import { deleteWhatsappPhoneNumber, getWhatsappPhoneNumbers, searchWhatsappPhoneNumbers, updatePhoneNumberStatus, syncTemplateFromFacebook, getWhatsappPhoneNumbersByPage, getWhatsappPhoneNumbersMetaData } from "@/api/whatsappphone";
import { getNumberColumns, PhoneRow } from "@/components/common-table/columns/getNumberColumns";
import { CommonTable } from "@/components/common-table/CommonTable";
import { DataTableNewPagination, MetaShape } from "@/components/common-table/pagination/DataTableNewPagination";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate, useParams, } from '@tanstack/react-router';
import { getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { Check, MoreVertical, PencilLine, Search, Trash2, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import AddPhoneNumberDialog from "./Addphonenumber";
import PhoneNumberTableToolbar from "./PhoneNumberTableToolbar";
import { Skeleton } from "@/components/ui/skeleton";
import { RefreshCw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import plusIcon from "@/assets/whatsappNumber/PlusIcon.svg";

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

function TemplateListSkeleton() {
    return (
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-1 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {[...Array(6)].map((_, i) => (
                <Card key={i} className="flex flex-col  justify-between border rounded-xl shadow-sm">
                    <CardHeader>
                        <Skeleton className="h-6 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-6 w-20 mb-2" />
                        <Skeleton className="h-4 w-full mb-1" />
                        <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                    <CardFooter>
                        <Skeleton className="h-8 w-24 ml-auto" />
                    </CardFooter>
                </Card>
            ))}
        </div>
    );
}

export const PhoneNumberListView = () => {
    const { t, i18n } = useTranslation();
    const [data, setData] = useState<PhoneRow[]>([]);
    const [searchedValue, setSearchedValue] = useState("");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [metaData, setMetaData] = useState<{
        meta: any;
        links: any;
    } | null>(null);
    const queryClient = useQueryClient();

    const handleDeletePhone = async (id: number) => {
        setLoading(true);
        try {
            await deleteWhatsappPhoneNumber(id);
            setData((prev) => prev.filter((row) => row.id !== id));
            toast.success(t('whatsapp.phone_deleted_successfully'), { duration: 3000 });
        } catch (err) {
            toast.error(t('whatsapp.failed_to_delete_phone'), { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    // Add activate phone number handler
    const handleActivatePhone = async (id: number, currentStatus: string) => {
        try {
            const newStatus = currentStatus === 'Active' ? 0 : 1;
            await updatePhoneNumberStatus(id, newStatus);

            // If activating, set only this row as Active, others as Inactive
            if (newStatus === 1) {
                setData((prev) =>
                    prev.map((row) =>
                        row.id === id
                            ? { ...row, status: 'Active' }
                            : { ...row, status: 'Inactive' }
                    )
                );
            } else {
                // If deactivating, just set this row as Inactive
                setData((prev) =>
                    prev.map((row) =>
                        row.id === id
                            ? { ...row, status: 'Inactive' }
                            : row
                    )
                );
            }

            toast.success(t(`whatsapp.phone_${newStatus === 1 ? 'activated' : 'deactivated'}_successfully`), { duration: 3000 });
        } catch (err) {
            toast.error(t('whatsapp.failed_to_update_phone_status'), { duration: 3000 });
        }
    };

    const phoneColumns = getNumberColumns({
        onDelete: handleDeletePhone,
        onActivate: handleActivatePhone
    });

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
        const apiData = await getWhatsappPhoneNumbers(i18n.language);
        setData(mapApiToRows(apiData));
    } catch (error: any) {
        console.error('API Error details:', {
            message: error?.message || 'Unknown error',
            response: error?.response?.data,
            status: error?.response?.status,
        });
        
        // toast.error(t('whatsapp.failed_to_load_phone_numbers'), {
        //     duration: 3000,
        // });
    } finally {
        setLoading(false);
    }
};

    useEffect(() => {
        fetchData();
    }, [i18n.language]);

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
                toast.error(t('whatsapp.failed_to_search_phone_numbers'), { duration: 3000 });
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
    const filters = {
        search: searchedValue,
        lang: i18n.language
    };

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
                            {searchedValue ? `${t('whatsapp.no_results_found')} "${searchedValue}"` : t('whatsapp.no_data_found')}
                        </p>
                    </Card>
                ) : (
                    <>
                        <CommonTable columns={phoneColumns} data={data} disableRowClick/>
                        {data.length > 0 && (
                            <DataTableNewPagination
                                table={table}
                                page={page}
                                setPage={(p) => {
                                    setPage(p);
                                    const lastPage = metaData?.meta?.last_page ?? 1;
                                    if (p < lastPage) {
                                        queryClient.prefetchQuery({
                                            queryKey: ["phone", "page", p + 1, filters, i18n.language], // ✅ Add filters
                                            queryFn: () => getWhatsappPhoneNumbersByPage(p + 1, filters as any), // ✅ Pass filters
                                        });
                                    }
                                }}
                                fetchMeta={async (currentFilters) => {
                                    // ✅ Build params from currentFilters
                                    const params = currentFilters?.search ? { q: currentFilters.search, lang: i18n.language } : undefined;
                                    const res = await getWhatsappPhoneNumbersMetaData(params);
                                    if (res?.meta) {
                                        setMetaData({ meta: res.meta, links: res.links });
                                    }
                                    return res as MetaShape;
                                }}
                                fetchPage={async (p: number, currentFilters) => {
                                    // ✅ Build params from currentFilters
                                    const params = currentFilters?.search ? { q: currentFilters.search } : undefined;
                                    const res = await getWhatsappPhoneNumbersByPage(p, params);
                                    setData(mapApiToRows(res));
                                    return res;
                                }}
                                moduleKey="phone"
                                filters={filters} // ✅ Pass filters prop
                            />
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
};

export const WhatsAppBusiness = () => {
    const { t, i18n } = useTranslation();
    const [templates, setTemplates] = useState<any[]>([]);
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const [tokenDialogOpen, setTokenDialogOpen] = useState(false)
    const [tokenMessage, setTokenMessage] = useState("")
    const [metaStatus, setMetaStatus] = useState('loading')
    const [verificationStatus, setVerificationStatus] = useState('loading')
    const [accountName, setAccountName] = useState(t('whatsapp_business.loading'))
    const [templatesLoading, setTemplatesLoading] = useState(true)
    const [searchValue, setSearchValue] = useState("")
    // Add state for message analytics
    const [messagesSent, setMessagesSent] = useState<number>(0)
    const [messagesDelivered, setMessagesDelivered] = useState<number>(0)
    const [analyticsLoading, setAnalyticsLoading] = useState(true)

    useEffect(() => {
        const checkWhatsAppStatus = async () => {
            try {
                const data = await getWhatsappOpen();
                if (data?.credentials?.status === "active") {
                    setTokenDialogOpen(false);
                    setTokenMessage("");
                } else {
                    setTokenDialogOpen(true);
                    setTokenMessage(t('whatsapp.token_expired'));
                }
            } catch (error: any) {
                console.error('Error checking WhatsApp status:', error);
                if (error.response?.status === 500 || error.response?.status === 404) {
                    setTokenDialogOpen(true);
                    setTokenMessage(t('whatsapp.not_connected'));
                } else {
                    setTokenDialogOpen(true);
                    setTokenMessage(t('whatsapp.failed_to_check_status'));
                }
            }
        };

        checkWhatsAppStatus();
    }, [])

    // Fix Meta Business Status check with message analytics
    useEffect(() => {
        const checkMetaStatus = async () => {
            try {
                setAnalyticsLoading(true);
                const data = await getMetaBusinessStatus(i18n.language);

                if (data?.account_status) {
                    setMetaStatus(data.account_status);
                }
                if (data?.business_verification_status) {
                    setVerificationStatus(data.business_verification_status);
                }
                if (data?.selected_waba) {
                    setAccountName(data.selected_waba.business_name || "N/A");
                }

                // Set message analytics data
                if (data?.messages_sent_last_7_days !== undefined) {
                    setMessagesSent(data.messages_sent_last_7_days);
                }

                if (data?.messages_delivered_last_7_days !== undefined) {
                    setMessagesDelivered(data.messages_delivered_last_7_days);
                }

                // Handle different status scenarios
                if (data?.account_status === 'NOT_CONNECTED') {
                    setTokenDialogOpen(true);
                    setTokenMessage(t('whatsapp.not_connected'));
                } else if (data?.account_status === 'NO_WABA_SELECTED') {
                    setTokenDialogOpen(true);
                    setTokenMessage(t('whatsapp.no_waba_selected'));
                } else if (data?.account_status === 'TOKEN_EXPIRED') {
                    setTokenDialogOpen(true);
                    setTokenMessage(t('whatsapp.token_expired'));
                } else if (data?.account_status === 'RESTRICTED') {
                    setTokenDialogOpen(true);
                    setTokenMessage(t('whatsapp.restricted'));
                }

            } catch (error: any) {
                console.error('Error checking Meta Business status:', error);
                setMetaStatus("Error");
                setVerificationStatus("Error");
                setMessagesSent(0);
                setMessagesDelivered(0);
            } finally {
                setAnalyticsLoading(false);
            }
        };

        checkMetaStatus();
    }, [i18n.language])

    useEffect(() => {
        const loadTemplates = async () => {
            try {
                setTemplatesLoading(true);
                const data = await getAllWhatsappTemplates(i18n.language);
                setTemplates(Array.isArray(data) ? data : []);
            } catch (error: any) {
                console.error('Error loading templates:', error);
                // toast.error(t('whatsapp.failed_to_load_templates'), {
                //     duration: 3000, // duration in ms (4 seconds)
                // });
                setTemplates([]);
            } finally {
                setTemplatesLoading(false);
            }
        };

        loadTemplates();
    }, [i18n.language]);
    


    const handleCreateTemplate = async () => {
        try {
            navigate({ to: `/${identifier}/create-template` })
        } catch (error) {
            console.error('Navigation error:', error);
        }
    };

    const handleDelete = async (id: number, e: any) => {
        e.stopPropagation();
        try {
            await deleteWhatsppTemplate(id);
            setTemplates(templates.filter((tpl) => tpl.id !== id));
            toast.success(t('whatsapp.template_deleted_successfully'), { duration: 3000 });
        } catch (error: any) {
            console.error('Error deleting template:', error);
            toast.error(t('whatsapp.failed_to_delete_template'), { duration: 3000 });
        }
    }

    const handleEdit = async (id: number) => {
        try {
            navigate({ to: `/${identifier}/create-template/edit/${id}` })
        } catch (error) {
            console.error(`Error navigating to edit page for ID ${id}:`, error);
        }
    }

    const handleView = async (id: number) => {
        try {
            navigate({ to: `/${identifier}/view-template/view/${id}` })
        } catch (error) {
            console.error(`Error navigating to view page for ID ${id}:`, error);
        }
    }

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchValue(e.target.value);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
            searchTemplates(searchValue);
        }
    };

    const searchTemplates = async (query: string) => {
        try {
            setTemplatesLoading(true);
            const data = await getSearchTemplateValues(query);
            setTemplates(Array.isArray(data) ? data : []);
        } catch (error: any) {
            console.error('Error searching templates:', error);
            toast.error(t('whatsapp.failed_to_search_templates'), { duration: 3000 });
            setTemplates([]);
        } finally {
            setTemplatesLoading(false);
        }
    };
    const handleSyncTemplates = async () => {
        try {
            setTemplatesLoading(true);

            // Call the sync API
            const response = await syncTemplateFromFacebook([]);

            if (response?.code !== 200) {
                throw new Error(response?.message || 'Failed to sync templates');
            }

            // Reload templates after sync
            const data = await getAllWhatsappTemplates(i18n.language);
            setTemplates(Array.isArray(data) ? data : []);

            toast.success(t('whatsapp.templates_synced_successfully'), { duration: 3000 });
        } catch (error: any) {
            console.error('Error syncing templates:', error);
            toast.error(t('whatsapp.failed_to_sync_templates'), { duration: 3000 });
        } finally {
            setTemplatesLoading(false);
        }
    };

    return (
        <main className="-translate-y-3 sm:-translate-y-5 px-2">
            <Dialog
                open={tokenDialogOpen}
                onOpenChange={(isOpen) => {
                    setTokenDialogOpen(isOpen);
                    if (!isOpen) {
                        navigate({ to: `/${identifier}/integrations` });
                    }
                }}
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{t('whatsapp.connection_required')}</DialogTitle>
                        <DialogDescription>{tokenMessage}</DialogDescription>
                    </DialogHeader>
                    <Button
                        className="mt-4"
                        onClick={() => {
                            setTokenDialogOpen(false);
                            navigate({ to: `/${identifier}/integrations` });
                        }}
                    >
                        {t('whatsapp.go_to_integrations')}
                    </Button>
                </DialogContent>
            </Dialog>

            {/* Header with Updated Message Analytics */}
            <div className="border-b bg-white p-2 sm:p-4">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                    <div className="">
                        <h1 className="text-md  font-semibold">{accountName}</h1>
                        <div className="flex flex-wrap items-center gap-2 mt-3 text-sm">
                            <span className="font-medium text-sm ">{t('whatsapp.account_status')}</span>
                            <Badge
                                variant="secondary"
                                className={`${metaStatus === 'ACTIVE' ? 'text-green-700 bg-green-100' :
                                    metaStatus === 'WARNING' || metaStatus === 'UNDER_REVIEW' ? 'text-yellow-700 bg-yellow-100' :
                                        metaStatus === 'CRITICAL' || metaStatus === 'ERROR' ? 'text-red-700 bg-red-100' :
                                            'text-blue-700 bg-blue-100'
                                    }`}
                            >
                                ✓ {t(`whatsapp_business.meta_status_${metaStatus.toLowerCase()}`)} 
                            </Badge>
                            <span className="font-medium text-sm ">{t('whatsapp.meta_business_verification')}</span>
                            <Badge
                                variant="secondary"
                                className={`${verificationStatus === "verified" || verificationStatus === "approved"
                                    ? "bg-green-100 text-green-700 border border-green-300"
                                    : verificationStatus === "pending"
                                        ? "bg-yellow-100 text-yellow-700 border border-yellow-300"
                                        : "bg-red-100 text-red-700 border border-red-300"
                                    }`}
                            >
                                {t(`whatsapp_business.${verificationStatus.toLowerCase()}`)}
                            </Badge>
                        </div>
                    </div>
                    {/* Updated message analytics display */}
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 w-full md:w-auto">
                        <div className="flex-1 rounded-lg bg-purple-50 px-4 py-2 flex items-center justify-between">
                            <p className="text-xs text-muted-foreground ">
                                {t('whatsapp.total_messages_sent')}
                            </p>
                            {analyticsLoading ? (
                                <Skeleton className="h-6 w-8" />
                            ) : (
                                <p className="text-md ms-2 font-bold text-indigo-600">
                                    {messagesSent.toLocaleString()}
                                </p>
                            )}
                        </div>
                        <div className="flex-1 rounded-lg bg-purple-50 px-4 py-2 flex items-center justify-between">
                            <p className="text-xs text-muted-foreground ">
                                {t('whatsapp.total_messages_delivered')}
                            </p>
                            {analyticsLoading ? (
                                <Skeleton className="h-6 w-8" />
                            ) : (
                                <p className="text-md ms-2 font-bold text-indigo-600">
                                    {messagesDelivered.toLocaleString()}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-col gap-4 mb-6">
                <Tabs defaultValue="numbers" className="w-full">
                    <TabsList className="w-full bg-white grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 border-b">
                        <TabsTrigger
                            value="numbers"
                            className="flex items-center p-2 relative px-4 py-3 text-gray-600 text-xs
                                data-[state=active]:text-blue-600
                                data-[state=active]:after:content-['']
                                data-[state=active]:after:absolute
                                data-[state=active]:after:bottom-0
                                data-[state=active]:after:left-0
                                data-[state=active]:after:h-[2px]
                                data-[state=active]:after:w-full
                                data-[state=active]:after:bg-blue-600 "
                        >
                            {t('whatsapp.numbers')}
                        </TabsTrigger>
                        <TabsTrigger
                            value="templates"
                            className="flex items-center p-2 relative px-4 py-3 text-xs text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:content-[''] data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 "
                        >
                            {t('whatsapp.templates')}
                            <span className="ml-1 rounded bg-blue-50  px-2 py-0.5 text-xs text-blue-600 flex gap-2">
                                {templates.length} <span className="hidden sm:block">{t('whatsapp.templates')}</span>
                            </span>
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="numbers" className="pt-0">
                        <PhoneNumberListView />
                    </TabsContent>

                    <TabsContent value="templates" className="p-4">
                        <div className="flex flex-col lg:flex-row items-start lg:items-center md:justify-between gap-3 lg:gap-4 w-full mb-4 lg:mb-6">
                            <div className="relative w-full max-w-xs">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <Input
                                    type="text"
                                    placeholder={t('whatsapp.search_templates')}
                                    className="pl-9 w-full sm:sm:w-[300px]"
                                    value={searchValue}
                                    onChange={handleSearchChange}
                                    onKeyDown={handleKeyDown}
                                />
                            </div>
                            <div className="flex flex-col sm:flex-row gap-3 sm:gap-3 w-full justify-end">
                                <Button
                                    className="bg-gray-600 hover:bg-gray-700 text-white text-xs xl:text-sm"
                                    onClick={handleSyncTemplates}
                                    disabled={templatesLoading}
                                >
                                    <RefreshCw className="mr-1 h-4 w-4" />
                                    {templatesLoading ? t('whatsapp.syncing') : t('whatsapp.sync_templates_from_facebook')}
                                </Button>
                                <Button
                                    className=" text-white text-xs xl:text-sm"
                                    onClick={handleCreateTemplate}
                                >
                                    <img src={plusIcon} alt="plusIcon" /> {t('whatsapp.create_template')}
                                </Button>
                            </div>
                        </div>

                        {templatesLoading ? (
                            <TemplateListSkeleton />
                        ) : templates.length === 0 ? (
                            <Card className="p-8 text-center">
                                <p className="text-gray-500">
                                    {searchValue ? `${t('whatsapp.no_results_found')} "${searchValue}"` : t('whatsapp.no_templates_found')}
                                </p>
                            </Card>
                        ) : (
                            <div className="grid gap-6 grid-cols-1 sm:grid-cols-1 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                                {templates.map((tpl, idx) => (
                                    <Card
                                        key={idx}
                                        className="flex flex-col  justify-between border rounded-xl shadow-sm hover:shadow-md transition-colors duration-200 hover:border-[#444CE7]"
                                    >
                                        <CardHeader className="relative px-4 sm:px-5">
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1 min-w-0">
                                                    {tpl.components?.map(
                                                        (comp: any, i: any) => {
                                                            if (comp.format === "TEXT") {
                                                                return (
                                                                    <CardTitle className="text-base font-semibold" key={i}>
                                                                        {tpl.name} <span className="text-xs text-gray-500 ms-2">{tpl.language}</span>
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
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <button className="p-1 rounded-md hover:bg-gray-100">
                                                            <MoreVertical className="h-5 w-5 text-dark-500" />
                                                        </button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end">
                                                        <DropdownMenuItem onClick={() => handleEdit(tpl.id)}>
                                                            <PencilLine className="w-5 h-5 text-muted-foreground" />
                                                            <span className="text-sm text-muted-foreground font-medium text-start">{t('whatsapp.edit')}</span>
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem className="" onClick={(e) => handleDelete(tpl.id, e)}>
                                                            <Trash2 className="w-5 h-5 text-muted-foreground" />
                                                            <span className="text-sm text-muted-foreground font-medium text-start">{t('whatsapp.delete')}</span>
                                                        </DropdownMenuItem>
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="-translate-y-5 flex-1 px-4 sm:px-5">
                                            <span
                                                className={`inline-flex items-center rounded-md text-xs font-medium  p-2 mb-2 
                                                           ${tpl.status === "APPROVED"
                                                        ? "bg-green-100 text-green-900"
                                                        : "bg-red-100 text-red-600"}`}
                                            >
                                                {tpl.status === "APPROVED" && <Check className="mr-1 h-4 w-4" />}{t(`whatsapp_business.temp_status_${tpl.status.toLowerCase()}`)}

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
                                        <CardFooter className="px-4 sm:px-5">
                                            <Button
                                                variant="secondary"
                                                className="ml-auto bg-white text-[#444CE7] hover:bg-[#373DC0] hover:text-white rounded-md px-4"
                                                onClick={() => handleView(tpl.id)}
                                            >
                                                {t('whatsapp.view_report')} <TrendingUp className="ml-1 h-4 w-4" />
                                            </Button>
                                        </CardFooter>
                                    </Card>
                                ))}
                            </div>
                        )}
                    </TabsContent>
                </Tabs>
            </div>
        </main>
    );
};