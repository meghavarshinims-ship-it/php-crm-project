import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate, useParams } from "@tanstack/react-router";

interface ToolbarProps {
    search?: string;
    setSearch?: (val: string) => void;
}

export default function ReportSchedulesTableToolbar({ search, setSearch }: ToolbarProps) {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false }) as any;

    return (
        <div className="flex flex-col md:flex-row justify-between items-center border-b border-[#E2E8F0] py-2 px-0">
            <div className="flex w-full items-center">
                <div className="relative w-full md:w-64 max-w-sm mr-auto">
                    {setSearch && (
                        <>
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={t('common.search_placeholder', 'Search...')}
                                value={search || ''}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-9 bg-white border-0 shadow-sm w-full md:w-[250px]"
                            />
                        </>
                    )}
                </div>
                <Button 
                    className="w-full md:w-auto shadow-none" 
                    onClick={() => navigate({ to: `/${identifier}/report-schedules/add` })}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    {t("report_schedule.add_new")}
                </Button>
            </div>
        </div>
    );
}
