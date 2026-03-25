import {
    Popover,
    PopoverTrigger,
    PopoverContent,
} from "@/components/ui/popover";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ChevronDown } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { getConnectedAccounts, activateEmail, signOutAllAccount } from "@/api/emailApi";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/lib/toast-utils";
import { disconnectSelectedAccount } from "@/api/emailApi";
import DisconnectConfirmDialog from "./DisconnectConfirmDialog";
import SignOutAllConfirmDialog from "./SignOutAllConfirmDialog";

// Generate consistent random background color
function generateColor(str: string) {
    const colors = [
        "bg-red-500", "bg-blue-500", "bg-green-500",
        "bg-purple-500", "bg-orange-500", "bg-teal-500",
        "bg-pink-500", "bg-indigo-500", "bg-yellow-500",
    ];

    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

interface ApiAccount {
    id: number;
    name: string;
    image: string | null;
    provider: string;
    connection_order: number;
    connected_account: string;
    isActive: number;
}

export interface Account {
    id: number;
    name: string;
    email: string;
    image?: string | null;
    provider: "gmail" | "outlook" | "imap_smtp";
    isActive?: number;
}

interface Props {
    onAccountChange?: (acc: Account) => void;
    onAddAccount?: (provider: "gmail" | "outlook") => void;
    onSignOutAll?: () => void;
}

export default function AccountSwitcherEnhanced({
    onAccountChange,
    onAddAccount,
    onSignOutAll,
}: Props) {
    const [accounts, setAccounts] = useState<Account[]>([]);
    const [mainAccount, setMainAccount] = useState<Account | null>(null);
    const [loading, setLoading] = useState(true);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [open, setOpen] = useState(false);
    const addMenuRef = useRef<HTMLDivElement | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);
    const [disconnectLoading, setDisconnectLoading] = useState(false);
    const [signOutAllOpen, setSignOutAllOpen] = useState(false);
    const [signOutAllLoading, setSignOutAllLoading] = useState(false);

    // ----------------------------
    // FETCH ACCOUNTS FROM ACTUAL API
    // ----------------------------
    useEffect(() => {
        async function loadAccounts() {
            try {
                const list: ApiAccount[] = await getConnectedAccounts();

                if (!list || list.length === 0) {
                    setLoading(false);
                    return;
                }

                // Sort by connection_order
                const sorted = [...list].sort(
                    (a, b) => a.connection_order - b.connection_order
                );

                // Map data → Account format
                const formattedAccounts: Account[] = sorted.map((acc) => ({
                    id: acc.id,
                    name: acc.name,
                    email: acc.connected_account,
                    image: acc.image,
                    provider: acc.provider.includes("gmail")
                        ? "gmail"
                        : acc.provider.includes("outlook")
                            ? "outlook"
                            : "imap_smtp",
                    isActive: acc.isActive
                }));

                setAccounts(formattedAccounts);
                const activeAcc = formattedAccounts.find(acc => acc.isActive === 1) ?? formattedAccounts[0];

                setMainAccount(activeAcc);
            } catch (err) {
                console.error("Error loading accounts:", err);
            } finally {
                setLoading(false);
            }
        }

        loadAccounts();
    }, []);

    // ----------------------------
    // ACCOUNT SWITCH
    // ----------------------------
    const handleSwitch = async (acc: Account) => {
        setOpen(false); // close instantly

        setMainAccount(acc);

        setAccounts(prev =>
            prev.map(a => ({
                ...a,
                isActive: a.email === acc.email ? 1 : 0,
            }))
        );

        onAccountChange?.(acc);

        try {
            // run API in background
            await activateEmail(acc.email);
        } catch (err) {
            console.error("Failed to activate email:", err);
            toast.error("Failed to activate email", { duration: 3000 });
        }
    };

    const confirmDisconnect = async () => {
        if (!selectedAccount) return;

        try {
            setDisconnectLoading(true);

            await disconnectSelectedAccount(selectedAccount.email);

            toast.success("Account disconnected", { duration: 3000 });

            // Update UI
            setAccounts(prev =>
                prev.filter(acc => acc.email !== selectedAccount.email)
            );

            // If active account removed → pick another
            if (mainAccount?.email === selectedAccount.email) {
                const remaining = accounts.filter(
                    acc => acc.email !== selectedAccount.email
                );
                setMainAccount(remaining[0] ?? null);
            }

            setConfirmOpen(false);
            setSelectedAccount(null);
        } catch (err) {
            console.error("Disconnect failed", err);
            toast.error("Failed to disconnect account", { duration: 3000 });
        } finally {
            setDisconnectLoading(false);
        }
    };

    const handleSignOutAll = async () => {
        try {
            setSignOutAllLoading(true);

            await signOutAllAccount();

            toast.success("Signed out from all accounts", {
                duration: 3000,
            });

            setAccounts([]);
            setMainAccount(null);
            setSignOutAllOpen(false);

            onSignOutAll?.();
        } catch (err) {
            console.error("Failed to sign out:", err);
            toast.error("Sign out failed", { duration: 3000 });
        } finally {
            setSignOutAllLoading(false);
        }
    };


    // ----------------------------
    // CLOSE ADD MENU ON OUTSIDE CLICK
    // ----------------------------
    useEffect(() => {
        function onDocClick(e: MouseEvent) {
            if (!addMenuRef.current) return;
            if (!addMenuRef.current.contains(e.target as Node)) {
                setAddMenuOpen(false);
            }
        }
        if (addMenuOpen) document.addEventListener("mousedown", onDocClick);
        return () => document.removeEventListener("mousedown", onDocClick);
    }, [addMenuOpen]);

    const chooseProvider = (provider: "gmail" | "outlook") => {
        setAddMenuOpen(false);
        onAddAccount?.(provider);
    };

    if (loading) {
        return (
            <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 bg-[#e1e1e1] rounded-full" />
            </div>
        );
    }

    if (!mainAccount) {
        return (
            <div className="p-2 text-sm text-gray-500">
                No connected accounts
            </div>
        );
    }

    const otherAccounts = accounts.filter(acc => acc.isActive !== 1);

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <button className="flex items-center gap-2 p-1 rounded-full hover:bg-gray-200 transition">
                    <Avatar className="h-7 w-7">
                        {mainAccount.image ? (
                            <AvatarImage src={mainAccount.image} />
                        ) : (
                            <AvatarFallback
                                className={`${generateColor(mainAccount.email)} text-white text-sm font-normal`}
                            >
                                {mainAccount.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        )}
                    </Avatar>
                    <ChevronDown size={18} />
                </button>
            </PopoverTrigger>

            <PopoverContent
                align="end"
                className="w-[320px] rounded-xl shadow-xl p-0 bg-white border border-gray-200"
            >
                {/* MAIN ACCOUNT */}
                <div className="p-4 border-b border-gray-200 text-center">
                    <Avatar className="h-16 w-16 mx-auto mb-2">
                        {mainAccount.image ? (
                            <AvatarImage src={mainAccount.image} />
                        ) : (
                            <AvatarFallback className={`${generateColor(mainAccount.email)} text-white text-xl`}>
                                {mainAccount.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        )}
                    </Avatar>

                    <h2 className="text-xl font-semibold text-gray-900">Hi, {mainAccount.name}!</h2>
                    <p className="text-sm text-gray-500">{mainAccount.email}</p>
                </div>

                {/* OTHER ACCOUNTS */}
                <div>
                    <p className="px-4 pt-3 pb-2 text-sm text-gray-500">Other Accounts</p>

                    {otherAccounts.length === 0 && (
                        <p className="px-4 py-2 text-xs text-gray-400">No other accounts</p>
                    )}

                    {otherAccounts.map((acc) => (
                        <>
                            <div
                                onClick={() => handleSwitch(acc)}
                                className="flex items-center gap-3 cursor-pointer px-4 mb-3"
                            >
                                <Avatar className="h-8 w-8">
                                    {acc.image ? (
                                        <AvatarImage src={acc.image} />
                                    ) : (
                                        <AvatarFallback className={`${generateColor(acc.email)} text-white`}>
                                            {acc.name.charAt(0).toUpperCase()}
                                        </AvatarFallback>
                                    )}
                                </Avatar>

                                <div className="overflow-hidden">
                                    <p className="font-medium text-gray-900 truncate">{acc.name}</p>
                                    <p className="text-xs text-gray-500 truncate">{acc.email}</p>
                                </div>
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation(); // IMPORTANT
                                        setSelectedAccount(acc);
                                        setConfirmOpen(true);
                                    }}
                                    className="text-xs text-red-600 hover:underline ml-auto"
                                >
                                    Disconnect
                                </button>
                            </div>


                            <DisconnectConfirmDialog
                                open={confirmOpen}
                                email={selectedAccount?.email ?? null}
                                loading={disconnectLoading}
                                onCancel={() => {
                                    setConfirmOpen(false);
                                    setSelectedAccount(null);
                                }}
                                onConfirm={confirmDisconnect}
                            />
                        </>
                    ))}

                    {/* FOOTER */}
                    <div className="px-4 py-3 border-t border-gray-200 relative">
                        <div
                            onClick={() => setAddMenuOpen(!addMenuOpen)}
                            className="inline-flex items-center justify-between w-full cursor-pointer hover:bg-gray-100 p-2 rounded text-gray-800"
                        >
                            <span>Add another account</span>
                            <ChevronDown size={14} className={`${addMenuOpen ? "rotate-180" : ""}`} />
                        </div>

                        {addMenuOpen && (
                            <div
                                ref={addMenuRef}
                                className="mt-1 bg-white border rounded shadow-sm py-1"
                            >
                                <button
                                    onClick={() => chooseProvider("gmail")}
                                    className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm"
                                >
                                    Sign in with Gmail
                                </button>

                                <button
                                    onClick={() => chooseProvider("outlook")}
                                    className="w-full text-left px-3 py-2 hover:bg-gray-50 text-sm"
                                >
                                    Sign in with Outlook
                                </button>
                            </div>
                        )}

                        {/* Sign out option */}
                        <div
                            onClick={() => setSignOutAllOpen(true)}
                            className="cursor-pointer hover:bg-gray-100 p-2 rounded text-gray-800"
                        >
                            Sign out of all accounts
                        </div>
                    </div>
                </div>

                <SignOutAllConfirmDialog
                    open={signOutAllOpen}
                    loading={signOutAllLoading}
                    onCancel={() => setSignOutAllOpen(false)}
                    onConfirm={handleSignOutAll}
                />
            </PopoverContent>
        </Popover>
    );
}
