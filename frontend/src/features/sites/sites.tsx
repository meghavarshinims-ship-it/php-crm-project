import { useEffect, useState } from "react";
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import edificeCover from "@/assets/sites/edificecover.svg";
import LinqhiveCover from "@/assets/sites/linqhivecover.svg";
import edifice from "@/assets/sites/edifice.svg";
import Linqhive from "@/assets/sites/linqhive.svg";
import { createEdificeAccount, createLinqhiveAccount, disconnectEdificeAccount, disconnectLinqhiveAccount, getEdificeStatus, getLinqhiveStatus } from "@/api/sites";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { AxiosError } from "axios";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
    DialogClose,
} from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

function SitesSkeleton() {
    return (
        <div className="flex flex-col md:flex-row gap-8 justify-center items-stretch">
            {[...Array(2)].map((_, idx) => (
                <Card
                    key={idx}
                    className="flex-1 flex flex-col md:flex-row bg-white rounded-lg px-4"
                >
                    <div className="flex-shrink-0 flex items-center justify-center md:w-48">
                        <Skeleton className="h-32 w-full md:h-40 md:w-48 rounded-md" />
                    </div>
                    <div className="flex flex-col justify-between flex-1 ml-0 md:ml-6 py-4 w-full">
                        <CardContent className="p-0">
                            <Skeleton className="h-6 w-32 mb-3 rounded-md" />
                            <Skeleton className="h-4 w-full max-w-xs mb-2 rounded-md" />
                            <Skeleton className="h-4 w-full max-w-sm rounded-md" />
                            <div className="flex gap-4 mt-6">
                                <Skeleton className="h-10 w-32 rounded-md" />
                                <Skeleton className="h-6 w-20 rounded-md mt-3" />
                            </div>
                        </CardContent>
                    </div>
                </Card>
            ))}
        </div>
    );
}

const cardsData = [
    {
        CoverPh: edificeCover,
        logo: edifice,
        title: "edifice CMS",
        heading: "Create your Own Website",
        desc: "Build stunning, responsive websites in minutes no coding required. Customise layouts, choose from modern templates, and showcase your brand effortlessly.",
        linkLabel: "Connect Your Existing Domain",
    },
    {
        CoverPh: LinqhiveCover,
        logo: Linqhive,
        title: "LinqHive",
        heading: "Create your Own Website",
        desc: "Build stunning, responsive websites in minutes no coding required. Customise layouts, choose from modern templates, and showcase your brand effortlessly.",
        buttonLabel: "Create Your VCard",
        linkLabel: "Link Your Existing Profile",
    },
];

function SitesView() {
    const [loading, setLoading] = useState(false);
    const [edificeStatus, setEdificeStatus] = useState<any | null>(null);
    const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);
    const [disconnectLoading, setDisconnectLoading] = useState(false);
    const [linqhiveStatus, setLinqhiveStatus] = useState<any | null>(null);
    const [linqhiveLoading, setLinqhiveLoading] = useState(false);
    const [disconnectLinqhiveModalOpen, setDisconnectLinqhiveModalOpen] = useState(false);
    const [disconnectLinqhiveLoading, setDisconnectLinqhiveLoading] = useState(false);


    useEffect(() => {
        const checkStatus = async () => {
            try {
                const statusRes = await getEdificeStatus();
                setEdificeStatus(statusRes);
                console.log("Edifice Status:", statusRes);
            } catch (error) {
                console.error("Error checking status:", error);
            }
        };

        checkStatus();
    }, []);

    useEffect(() => {
        const checkLinqhiveStatus = async () => {
            try {
                const statusRes = await getLinqhiveStatus();
                setLinqhiveStatus(statusRes);
                console.log("Linqhive Status:", statusRes);
            } catch (error) {
                console.error("Error checking Linqhive status:", error);
            }
        };
        checkLinqhiveStatus();
    }, []);
    const handleCreateWebsiteClick = async () => {
        if (loading) return;
        setLoading(true);
        try {
            if (edificeStatus?.exists === false || edificeStatus?.status === "disconnected") {
                const createRes = await createEdificeAccount();
                toast.success("Edifice account created successfully!");
                console.log(createRes, "createRes");

                const newStatus = await getEdificeStatus();
                setEdificeStatus(newStatus);
            } else if (edificeStatus?.exists === true && edificeStatus?.status !== "disconnected") {
                const refreshedStatus = await getEdificeStatus();
                if (refreshedStatus?.sso_url) {
                    window.open(refreshedStatus.sso_url, "_blank", "noopener,noreferrer");
                    return;
                } else {
                    toast.error("SSO URL not available.");
                }
            } else {
                toast.error("Unexpected response from status API");
            }
        } catch (err: any) {
            const error = err as AxiosError<any>;
            const message = error.response?.data?.message || "Failed to process request.";
            const fieldErrors = error.response?.data?.errors;
            if (fieldErrors && typeof fieldErrors === "object") {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === "string");
                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg, { duration: 4000 }));
                } else {
                    toast.error(message, { duration: 4000 });
                }
            } else {
                toast.error(message, { duration: 4000 });
            }
            console.error("Error calling Edifice APIs:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleConfirmDisconnect = async () => {
        setDisconnectLoading(true);
        try {
            await disconnectEdificeAccount();
            toast.success("Disconnected successfully.");
            setEdificeStatus({ exists: false });
            setDisconnectModalOpen(false);
        } catch (error) {
            toast.error("Failed to disconnect.");
            console.error("Disconnect error:", error);
        } finally {
            setDisconnectLoading(false);
        }
    };

    const handleCreateLinqhiveClick = async () => {
        if (linqhiveLoading) return;
        setLinqhiveLoading(true);
        try {
            if (linqhiveStatus?.exists === false || linqhiveStatus?.status === "disconnected") {
                await createLinqhiveAccount();
                toast.success("Linqhive account created successfully!");
                const newStatus = await getLinqhiveStatus();
                setLinqhiveStatus(newStatus);
            } else if (linqhiveStatus?.exists === true && linqhiveStatus?.status !== "disconnected") {
                if (linqhiveStatus?.sso_url) {
                    window.open(linqhiveStatus.sso_url, "_blank", "noopener,noreferrer");
                    return;
                } else {
                    toast.error("SSO URL not available.");
                }
            } else {
                toast.error("Unexpected response from Linqhive status API");
            }
        } catch (err: any) {
            const error = err as AxiosError<any>;
            const message = error.response?.data?.message || "Failed to process request.";
            const fieldErrors = error.response?.data?.errors;
            if (fieldErrors && typeof fieldErrors === "object") {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === "string");
                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg, { duration: 4000 }));
                } else {
                    toast.error(message, { duration: 4000 });
                }
            } else {
                toast.error(message, { duration: 4000 });
            }
            console.error("Error calling Linqhive APIs:", error);
        } finally {
            setLinqhiveLoading(false);
        }
    };

    const handleConfirmDisconnectLinqhive = async () => {
        setDisconnectLinqhiveLoading(true);
        try {
            await disconnectLinqhiveAccount();
            toast.success("Disconnected from Linqhive successfully.");
            setLinqhiveStatus({ exists: false });
            setDisconnectLinqhiveModalOpen(false);
        } catch (error) {
            toast.error("Failed to disconnect Linqhive.");
            console.error("Linqhive Disconnect error:", error);
        } finally {
            setDisconnectLinqhiveLoading(false);
        }
    };

    return (
        <>
            {loading ? (
                <SitesSkeleton />
            ) : (
                <div className="flex flex-col md:flex-row gap-8 justify-center items-stretch">
                    {cardsData.map((card, idx) => (
                        <Card
                            key={idx}
                            className="flex-1 flex flex-col md:flex-row bg-white rounded-lg px-4"
                        >
                            <div className="flex-shrink-0 flex items-center justify-center md:w-48">
                                <img src={card.CoverPh} alt={card.title} className="mb-4 md:mb-0" />
                            </div>
                            <div className="flex flex-col justify-between flex-1 ml-0 md:ml-6">
                                <CardHeader>
                                    <img src={card.logo} alt={card.title} className="mb-4 md:mb-0" />
                                    <CardTitle className="text-md font-bold">{card.heading}</CardTitle>
                                    <CardDescription className="text-sm">{card.desc}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex flex-row gap-3 mt-4">
                                        {card.title === "edifice CMS" && (
                                            <>
                                                <Button
                                                    className="w-fit bg-white hover:bg-black text-black hover:text-white border-1 shadow-sm"
                                                    onClick={handleCreateWebsiteClick}
                                                    disabled={loading}
                                                >
                                                    {edificeStatus === null
                                                        ? "Loading..."
                                                        : edificeStatus?.exists === false || edificeStatus?.status === "disconnected"
                                                            ? "Create Your VCard"
                                                            : "Login with edifice"
                                                    }
                                                </Button>
                                                {edificeStatus?.exists === true && edificeStatus?.status === "created" && (
                                                    <Button
                                                        className="w-fit bg-white hover:bg-black text-black hover:text-white border-1 shadow-sm"
                                                        onClick={() => setDisconnectModalOpen(true)}
                                                    >
                                                        Disconnect
                                                    </Button>
                                                )}
                                            </>
                                        )}
                                        {card.title === "LinqHive" && (
                                            <>
                                                <Button
                                                    className="w-fit bg-white hover:bg-black text-black hover:text-white border-1 shadow-sm"
                                                    onClick={handleCreateLinqhiveClick}
                                                    disabled={linqhiveLoading}
                                                >
                                                    {linqhiveStatus === null
                                                        ? "Loading..."
                                                        : linqhiveStatus?.exists === false || linqhiveStatus?.status === "disconnected"
                                                            ? "Create Your VCard"
                                                            : "Login with Linqhive"
                                                    }
                                                </Button>
                                                {linqhiveStatus?.exists === true && linqhiveStatus?.status === "created" && (
                                                    <Button
                                                        className="w-fit bg-white hover:bg-black text-black hover:text-white border-1 shadow-sm"
                                                        onClick={() => setDisconnectLinqhiveModalOpen(true)}
                                                    >
                                                        Disconnect
                                                    </Button>
                                                )}
                                            </>
                                        )}
                                        {/* Uncomment if you need the link label anchor */}
                                        {/* <a
                      href="#"
                      className="text-xs text-blue-600 underline mt-2 w-fit"
                    >
                      {card.linkLabel}
                    </a> */}
                                    </div>
                                </CardContent>
                            </div>
                        </Card>
                    ))}
                </div>
            )}

            {/* Disconnect Confirmation Dialog */}
            <Dialog open={disconnectModalOpen} onOpenChange={setDisconnectModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Confirm Disconnect</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to disconnect your Edifice account?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" disabled={disconnectLoading}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmDisconnect}
                            disabled={disconnectLoading}
                        >
                            {disconnectLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Disconnecting...
                                </>
                            ) : (
                                "Disconnect"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={disconnectLinqhiveModalOpen} onOpenChange={setDisconnectLinqhiveModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Confirm Disconnect</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to disconnect your Linqhive account?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <DialogClose asChild>
                            <Button variant="outline" disabled={disconnectLinqhiveLoading}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button
                            variant="destructive"
                            onClick={handleConfirmDisconnectLinqhive}
                            disabled={disconnectLinqhiveLoading}
                        >
                            {disconnectLinqhiveLoading ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Disconnecting...
                                </>
                            ) : (
                                "Disconnect"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}

export default SitesView;
