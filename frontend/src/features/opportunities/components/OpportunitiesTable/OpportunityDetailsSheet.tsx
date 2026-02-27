
import React from 'react';
import axios from 'axios';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useState, useEffect } from 'react';
import { getOpportunityStages } from '@/api/Opportunity';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useOpportunitiesStore } from '@/stores/opportunitiesStore';
import { Loader2 } from 'lucide-react';

interface OpportunityDetailsSheetProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    opportunity: any;
}

const OpportunityDetailsSheet: React.FC<OpportunityDetailsSheetProps> = ({
    open,
    onOpenChange,
    opportunity,
}) => {
    const { t, i18n } = useTranslation();
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });
    const setEditOpportunityActiveTab = useOpportunitiesStore((state) => state.setEditOpportunityActiveTab);

    const [stages, setStages] = useState<any[]>([]);
    const [loadingStages, setLoadingStages] = useState(false);
    const [pipelineName, setPipelineName] = useState<string>("");

    const handleViewActivityLog = () => {
        setEditOpportunityActiveTab('notes');
        const contactId = opportunity.contact_id || opportunity.contact?.id;
        navigate({
            to: `/${identifier}/opportunities/edit/opportunity?id=${opportunity.id}&contact_id=${contactId}&tab=opportunity details`
        });
    };

    useEffect(() => {
        const fetchStagesAndPipeline = async () => {
            if (opportunity?.pipline_id) {
                setLoadingStages(true);
                try {
                    const [stagesData, pipelineData] = await Promise.all([
                        getOpportunityStages(opportunity.pipline_id, 'all', i18n.language),
                        axios.get(`/piplines/${opportunity.pipline_id}`).then(res => res.data.data)
                    ]);
                    setStages(stagesData);
                    setPipelineName(pipelineData?.name || "");
                } catch (error) {
                    console.error("Failed to fetch stages or pipeline", error);
                } finally {
                    setLoadingStages(false);
                }
            } else if (opportunity?.opportunityStage) {
                // Fallback to just the current stage if pipeline ID is missing
                setStages([{ name: opportunity.opportunityStage.name, id: opportunity.opportunityStage.id }]);
            }
        };

        if (open && opportunity) {
            fetchStagesAndPipeline();
        }
    }, [open, opportunity, i18n.language]);

    if (!opportunity) return null;

    // Logic to determine active stage index
    const currentStageId = opportunity.opportunityStage?.id;
    const activeIndex = stages.findIndex(s => s.id === currentStageId);

    const ownerName = opportunity.owner ? `${opportunity.owner.first_name} ${opportunity.owner.last_name || ''}`.trim() : "Rafix";

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                className="sm:max-w-[450px] overflow-y-auto p-0 bg-white"
                onOpenAutoFocus={(e) => e.preventDefault()}
            >
                <div className="p-6">
                    <SheetHeader className="flex flex-row items-center justify-between space-y-0 p-0 pb-6">
                        <SheetTitle className="text-2xl font-semibold">{pipelineName || t("opportunity.add_opportunity.label_pipeline", "Pipeline")}</SheetTitle>
                    </SheetHeader>

                    <div className="space-y-8">
                        {/* Pipeline Stage */}
                        <div className="space-y-4 hidden">
                            <div className="flex justify-between items-center">
                                <h3 className="text-sm font-medium text-gray-500">{t("opportunity.pipeline_stage", "Pipeline Stage")}</h3>
                                {/* <span className="text-sm font-bold text-[#5D5BD4]">{opportunity.opportunity_name}</span> */}
                            </div>
                            <div className="relative flex items-center justify-between px-2">
                                {/* Dotted lines */}
                                <div className="absolute top-[11px] left-0 right-0 h-[2px] w-full -z-10">
                                    <div className="w-full h-full border-t-2 border-dotted border-gray-300"></div>
                                </div>

                                {loadingStages ? (
                                    <div className="flex justify-center w-full py-4">
                                        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                                    </div>
                                ) : (
                                    stages.map((stage, index) => (
                                        <div key={stage.id || index} className="flex flex-col items-center gap-2 flex-1">
                                            <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center bg-white ${index <= activeIndex ? 'border-[#5D5BD4]' : 'border-gray-300'
                                                }`}>
                                                {index <= activeIndex && <div className="w-2.5 h-2.5 rounded-full bg-[#5D5BD4]" />}
                                            </div>
                                            <span className={`text-[10px] whitespace-nowrap ${index <= activeIndex ? 'text-[#5D5BD4] font-medium' : 'text-gray-400'
                                                }`}>
                                                {stage.name || stage.label}
                                            </span>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Contact Details */}
                        <div className="space-y-4">
                            <h3 className="text-sm sm:text-[16px] font-semibold border-b pb-2">{t("opportunity.add_opportunity.header_contact_details", "Contact Details")}</h3>
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_name", "Contact Name")}</Label>
                                    <Input
                                        value={opportunity.contact_name || (opportunity.contact ? `${opportunity.contact.first_name} ${opportunity.contact.last_name || ''}`.trim() : t("common.na", "N/A"))}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_primary_phone_no", "Contact Number")}</Label>
                                    <Input
                                        value={opportunity.phone_no || opportunity.contact?.phone_no || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("common.email", "Email")}</Label>
                                    <Input
                                        value={opportunity.email || opportunity.contact?.email || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Opportunity Details */}
                        <div className="space-y-4">
                            <h3 className="text-sm sm:text-[16px] font-semibold border-b pb-2">{t("opportunity.add_opportunity.header_opportunity_details", "Opportunity Details")}</h3>
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.opportunity_name", "Opportunity Name")}</Label>
                                    <Input
                                        value={opportunity.opportunity_name || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_stage", "Stage")}</Label>
                                    <Input
                                        value={opportunity.opportunityStage?.name || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_status", "Status")}</Label>
                                    <Input
                                        value={opportunity.opportunityStatus?.status || t("dashboard.table.open", "Open")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_opportunity_amount", "Opportunity Value")}</Label>
                                    <Input
                                        value={`$${Number(opportunity.opportunity_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_owner", "Opportunity Owner")}</Label>
                                    <Input
                                        value={ownerName}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_followers", "Followers")}</Label>
                                    <Input
                                        value={opportunity.followers?.map((f: any) => f.name).join(', ') || "Wilson Press"}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("contact.details.business_name", "Business Name")}</Label>
                                    <Input
                                        value={opportunity.business_name || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="sticky bottom-0 bg-white p-4 border-t flex justify-end">
                    <Button
                        variant="outline"
                        className="font-medium bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white focus:outline-none"
                        onClick={handleViewActivityLog}
                    >
                        {t("opportunity.view_activity_log", "View Activity Log")}
                    </Button>
                </div>
            </SheetContent>
        </Sheet>
    );
};

export default OpportunityDetailsSheet;
