import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNavigate, useParams } from '@tanstack/react-router';
import { PlusCircle, Search } from 'lucide-react';
import { useTranslation } from "react-i18next";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";

interface ToolbarProps {
    search: string;
    setSearch: (val: string) => void;
}

const NotificationTriggersTableToolbar = ({ search, setSearch }: ToolbarProps) => {
    const { identifier } = useParams({ strict: false });
    const navigate = useNavigate();
    const { t } = useTranslation();

    return (
        <div className="flex flex-col md:flex-row justify-between items-center border-b border-[#E2E8F0] py-2 px-0">
            <div className="flex flex-col md:flex-row space-y-2 md:space-y-0 md:space-x-4 w-full items-center justify-between">
                <div className="relative w-full md:w-64 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={t('common.search_placeholder')}
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="h-[36px] pl-10 pr-4 border border-gray-300 rounded-md w-full text-sm"
                    />
                </div>
                <TooltipProvider delayDuration={150}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button
                                className="w-full md:w-auto shadow-none"
                                onClick={() => navigate({ to: `/${identifier}/notification-triggers/add/add` })}
                            >
                                <PlusCircle className="mr-2 h-4 w-4" />
                                {t('common.add')}
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="end" sideOffset={4}>
                            <p>{t("common.add")} {t("notification_trigger.title")}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            </div>
        </div>
    );
};

export default NotificationTriggersTableToolbar;
