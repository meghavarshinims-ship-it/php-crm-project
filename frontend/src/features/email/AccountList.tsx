import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useTranslation } from "react-i18next"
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

export interface Account {
    id: number;
    name: string;
    email: string;
    image?: string | null;
    isActive?: number;
}

interface AccountListProps {
    accounts: Account[];
    title?: string;
    onActivate?: (account: Account) => void;
    onDisconnect?: (account: Account) => void;
}

export default function AccountList({
    accounts,
    title = "Accounts",
    onActivate,
    onDisconnect,
}: AccountListProps) {
    const { t } = useTranslation();
    if (!accounts || accounts.length === 0) {
        return (
            <p className="px-4 py-4 text-sm text-gray-500 text-center">
                {t("software_integration.gmail_outlook.no_connected_accounts")}
            </p>
        );
    }

    const mainAccount =
        accounts.find(acc => acc.isActive === 1) ?? accounts[0];

    const otherAccounts = accounts.filter(acc => acc !== mainAccount);
    return (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            {/* MAIN ACCOUNT */}
            <div className="p-4 border-b border-gray-200 text-center">
                <Avatar className="h-16 w-16 mx-auto mb-2">
                    {mainAccount.image ? (
                        <AvatarImage src={mainAccount.image} />
                    ) : (
                        <AvatarFallback
                            className={`${generateColor(mainAccount.email)} text-white text-xl`}
                        >
                            {mainAccount.name.charAt(0).toUpperCase()}
                        </AvatarFallback>
                    )}
                </Avatar>

                <h2 className="text-lg font-semibold text-gray-900 flex items-center justify-center gap-2">
                    {mainAccount.name}
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-[2px] rounded-full">
                        {t("software_integration.gmail_outlook.active")}
                    </span>
                </h2>

                <p className="text-sm text-gray-500">{mainAccount.email}</p>
            </div>

            {/* OTHER ACCOUNTS */}

            {otherAccounts.length > 0 && (
                <div className="overflow-hidden pb-1">
                    <p className="px-4 pt-3 pb-1 text-sm text-gray-500">
                        {t("software_integration.gmail_outlook.other_accounts")}
                    </p>

                    {otherAccounts.map(acc => (
                        <div
                            key={acc.id}
                            onClick={() => onActivate?.(acc)}
                            className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-gray-100"
                        >
                            <div className="flex items-center gap-3 overflow-hidden">
                                <Avatar className="h-8 w-8">
                                    {acc.image ? (
                                        <AvatarImage src={acc.image} />
                                    ) : (
                                        <AvatarFallback
                                            className={`${generateColor(acc.email)} text-white`}
                                        >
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
                                        e.stopPropagation();
                                        onDisconnect?.(acc);
                                    }}
                                    className="text-xs text-red-600 hover:underline"
                                >
                                    {t("software_integration.gmail_outlook.disconnect")}
                                </button>
                            </div>

                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

