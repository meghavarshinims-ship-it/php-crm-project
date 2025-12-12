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
    provider: "gmail" | "outlook";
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

    const addMenuRef = useRef<HTMLDivElement | null>(null);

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
                        : "outlook", // normalize "outlook-1", "outlook-2"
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
        try {
            await activateEmail(acc.email);

            // Update active state locally
            setAccounts(prev =>
                prev.map(a => ({
                    ...a,
                    isActive: a.email === acc.email ? 1 : 0,
                }))
            );

            setMainAccount(acc);

            onAccountChange?.(acc);
        } catch (err) {
            console.error("Failed to activate email:", err);
        }
    };

    const handleSignOutAll = async () => {
        try {
            toast.loading("Signing out...", { id: "signout", duration: 2000 });

            await signOutAllAccount();

            toast.success("Signed out from all accounts", { id: "signout", duration: 2000 });

            // Clear UI
            setAccounts([]);
            setMainAccount(null);

            onSignOutAll?.();
        } catch (err) {
            console.error("Failed to sign out:", err);
            toast.error("Sign out failed", { id: "signout", duration: 2000 });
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

    const OUTLOOK_OAUTH_URL =
        "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=771eedb1-ea75-41cd-a7a5-62e0b0c26c2d&response_type=code&redirect_uri=http%3A%2F%2Flocalhost%2Fcrm%2Fbackend%2Fpublic%2Fapi%2Foutlook%2Fcallback&response_mode=query&scope=offline_access+Mail.Read+Mail.Send+User.Read+Mail.ReadWrite+Mail.ReadWrite.Shared&state=eyJ0ZW5hbnRfaWQiOiJhcmNoZXNjcm0iLCJlbXBsb3llZV9pZCI6MX0%3D&prompt=select_account";

    const chooseProvider = (provider: "gmail" | "outlook") => {
        setAddMenuOpen(false);

        if (provider === "outlook") {
            // Open OAuth page
            window.open(OUTLOOK_OAUTH_URL, "_blank");
            return;
        }

        // Gmail logic remains same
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
        <Popover>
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
                    <p className="px-4 pt-3 pb-1 text-sm text-gray-500">Other Accounts</p>

                    {otherAccounts.length === 0 && (
                        <p className="px-4 py-2 text-xs text-gray-400">No other accounts</p>
                    )}

                    {otherAccounts.map((acc) => (
                        <div
                            key={acc.id}
                            onClick={() => handleSwitch(acc)}
                            className={`flex items-center gap-3 px-4 py-2 cursor-pointer rounded
                                ${acc.isActive === 1 ? "bg-blue-50 border-l-4 border-blue-500" : "hover:bg-gray-100"}
                            `}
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

                            <div>
                                <p className="font-medium text-gray-900">{acc.name}</p>
                                <p className="text-xs text-gray-500">{acc.email}</p>
                            </div>
                        </div>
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
                            onClick={handleSignOutAll}
                            className="cursor-pointer hover:bg-gray-100 p-2 rounded text-gray-800"
                        >
                            Sign out of all accounts
                        </div>
                    </div>
                </div>
            </PopoverContent>
        </Popover>
    );
}
