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
    onActivate?: (account: Account) => void;
    onDisconnect?: (account: Account) => void;
    onAddAccount?: () => void;
    onSignOutAll?: () => void;
    hideFooter?: boolean;
}

export default function AccountList({
    accounts,
    onActivate,
    onDisconnect,
    onAddAccount,
    onSignOutAll,
    hideFooter = false,
}: AccountListProps) {
    const { t } = useTranslation();
    if (!accounts || accounts.length === 0) {
        return (
            <div className="w-[340px] bg-white rounded-xl shadow-lg border overflow-hidden">
                <div className="px-6 py-8 text-center">
                    <div className="mx-auto mb-3 h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                        <span className="text-gray-400 text-xl">👤</span>
                    </div>

                    <p className="text-sm font-medium text-gray-900">
                        {t("software_integration.gmail_outlook.no_connected_accounts")}
                    </p>

                    <p className="text-xs text-gray-500 mt-1">
                        {t("software_integration.gmail_outlook.add_account_send_receive_mail")}
                    </p>
                </div>

                <div className="border-t">
                    <button
                        onClick={onAddAccount}
                        className="w-full text-left px-4 py-3 hover:bg-gray-100 text-blue-600 text-sm"
                    >
                        {t("software_integration.gmail_outlook.add_other_account")}
                    </button>
                </div>
            </div>
        );
    }

    const activeAccount = accounts.find(acc => acc.isActive === 1);
    const otherAccounts = accounts.filter(acc => acc.isActive !== 1);

    return (
        <div className="w-full bg-white rounded-xl overflow-hidden pt-1 w-full">

            {/* ACTIVE ACCOUNT */}
            {activeAccount && (
                <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3">
                    <Avatar className="h-8 sm:h-9 w-8 sm:w-9 shrink-0">
                        {activeAccount.image ? (
                            <AvatarImage src={activeAccount.image} />
                        ) : (
                            <AvatarFallback
                                className={`${generateColor(activeAccount.email)} text-white`}
                            >
                                {activeAccount.name.charAt(0).toUpperCase()}
                            </AvatarFallback>
                        )}
                    </Avatar>

                    <div className="flex-1 overflow-hidden max-w-[200px] sm:max-w-[320px]">
                        <div className="flex items-center gap-2">
                            <p className="font-medium text-sm truncate">
                                {activeAccount.name}
                            </p>
                            <span className="text-[11px] bg-gray-200 text-gray-700 px-2 py-[4px] rounded-full leading-none">
                                {t("software_integration.gmail_outlook.default")}
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 truncate">
                            {activeAccount.email}
                        </p>
                    </div>

                    <button
                        onClick={() => onDisconnect?.(activeAccount)}
                        className="text-xs text-red-600 hover:underline"
                    >
                        {t("software_integration.gmail_outlook.signout")}
                    </button>
                </div>
            )}

            {/* OTHER ACCOUNTS */}
            {otherAccounts.map((acc) => (
                <div
                    key={acc.id}
                    onClick={() => onActivate?.(acc)}
                    className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-3 cursor-pointer hover:bg-gray-100"
                >
                    <Avatar className="h-8 sm:h-9 w-8 sm:w-9 shrink-0">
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

                    <div className="flex-1 overflow-hidden max-w-[200px] sm:max-w-[320px]">
                        <p className="font-medium text-sm truncate">{acc.name}</p>
                        <p className="text-xs text-gray-500 truncate">{acc.email}</p>
                    </div>

                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onDisconnect?.(acc);
                        }}
                        className="text-xs text-red-600 hover:underline"
                    >
                        {t("software_integration.gmail_outlook.signout")}
                    </button>
                </div>
            ))}

            {/* FOOTER */}
            {!hideFooter && (
                <div className="border-t text-xs sm:text-sm flex justify-between">
                    <button
                        onClick={onAddAccount}
                        className="w-full text-left px-3 sm:px-4 py-3 hover:bg-gray-100 text-[#64748B]"
                    >
                        {t("software_integration.gmail_outlook.add_other_account")}
                    </button>

                    <button
                        onClick={onSignOutAll}
                        className="w-full text-right px-3 sm:px-4 py-3 hover:bg-gray-100 text-red-600"
                    >
                        {t("software_integration.gmail_outlook.signout_all_account")}
                    </button>
                </div>
            )}
        </div>
    );
}
