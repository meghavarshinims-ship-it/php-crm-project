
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
import { getOpportunityStages, getOpportunityById } from '@/api/Opportunity';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useOpportunitiesStore } from '@/stores/opportunitiesStore';
import { formatPhoneNumber } from '@/utils/numberFormat';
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
    const [detailedOpportunity, setDetailedOpportunity] = useState<any>(null);

    const displayOpp = detailedOpportunity || opportunity;

    const handleViewActivityLog = () => {
        setEditOpportunityActiveTab('notes');
        const contactId = displayOpp.contact_id || displayOpp.contact?.id;
        navigate({
            to: `/${identifier}/opportunities/edit/opportunity?id=${displayOpp.id}&contact_id=${contactId}&tab=opportunity details`
        });
    };

    useEffect(() => {
        const fetchStagesAndPipeline = async () => {
            if (opportunity?.id) {
                setLoadingStages(true);
                try {
                    const promises: any[] = [getOpportunityById(opportunity.id)];

                    if (opportunity.pipline_id) {
                        promises.push(getOpportunityStages(opportunity.pipline_id, 'all', i18n.language));
                        promises.push(axios.get(`/piplines/${opportunity.pipline_id}`).then(res => res.data.data));
                    }

                    const [fullOpp, stagesData, pipelineData] = await Promise.all(promises);

                    if (fullOpp) {
                        setDetailedOpportunity(fullOpp);
                    }

                    if (stagesData) setStages(stagesData);
                    if (pipelineData) setPipelineName(pipelineData?.name || "");
                } catch (error) {
                    console.error("Failed to fetch opportunity details, stages or pipeline", error);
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
        } else if (!open) {
            setDetailedOpportunity(null);
        }
    }, [open, opportunity?.id, opportunity?.pipline_id, i18n.language]);

    if (!displayOpp) return null;

    // Logic to determine active stage index
    const currentStageId = displayOpp.opportunityStage?.id;
    const activeIndex = stages.findIndex(s => s.id === currentStageId);

    const ownerName = displayOpp.owner ? `${displayOpp.owner.first_name} ${displayOpp.owner.last_name || ''}`.trim() : t("common.na", "N/A");

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                className="sm:max-w-[450px] overflow-y-auto p-0 bg-white"
                onOpenAutoFocus={(e) => e.preventDefault()}
            >
                <div className="p-6">
                    <SheetHeader className="flex flex-row items-center justify-between space-y-0 p-0 pb-6">
                        <SheetTitle className="text-sm sm:text-xl font-semibold">{pipelineName || t("opportunity.add_opportunity.label_pipeline", "Pipeline")}</SheetTitle>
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

                        {/* Opportunity Details */}
                        <div className="space-y-4">
                            <h3 className="text-sm sm:text-[16px] font-semibold border-b pb-2">{t("opportunity.add_opportunity.header_opportunity_details", "Opportunity Details")}</h3>
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.opportunity_name", "Opportunity Name")}</Label>
                                    <Input
                                        value={displayOpp.opportunity_name || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_stage", "Stage")}</Label>
                                    <Input
                                        value={displayOpp.opportunityStage?.name || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_status", "Status")}</Label>
                                    <Input
                                        value={displayOpp.opportunityStatus?.status || t("dashboard.table.open", "Open")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_opportunity_amount", "Opportunity Value")}</Label>
                                    <Input
                                        value={`$${Number(displayOpp.opportunity_value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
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
                                        value={displayOpp.followers?.map((f: any) => (typeof f === 'string' ? f : (f.name || `${f.first_name || ''} ${f.last_name || ''}`.trim()))).filter(Boolean).join(', ') || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("contact.details.business_name", "Business Name")}</Label>
                                    <Input
                                        value={displayOpp.business_name || t("common.na", "N/A")}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Contact Details */}
                        <div className="space-y-4">
                            <h3 className="text-sm sm:text-[16px] font-semibold border-b pb-2">{t("opportunity.add_opportunity.header_contact_details", "Contact Details")}</h3>
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_name", "Contact Name")}</Label>
                                    <Input
                                        value={displayOpp.contact_name || (displayOpp.contact ? `${displayOpp.contact.first_name} ${displayOpp.contact.last_name || ''}`.trim() : t("common.na", "N/A"))}
                                        readOnly
                                        className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("opportunity.add_opportunity.label_primary_phone_no", "Contact Number")}</Label>
                                    {(() => {
                                        const phone = displayOpp.phone_no || displayOpp.contact?.phone_no;

                                        if (!phone || phone === "N/A") {
                                            return (
                                                <Input
                                                    value={t("common.na", "N/A")}
                                                    readOnly
                                                    className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                                />
                                            );
                                        }

                                        const phoneNumber = phone.replace(/\s+/g, "");
                                        return (
                                            <Input
                                                value={formatPhoneNumber(phoneNumber)}
                                                readOnly
                                                className="font-normal h-9 text-black opacity-100 focus-visible:ring-0 focus-visible:ring-offset-0"
                                            />
                                        );
                                    })()}
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">{t("common.email", "Email")}</Label>
                                    <Input
                                        value={displayOpp.email || displayOpp.contact?.email || t("common.na", "N/A")}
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
                        {t("opportunity.view_opportunity_details", "View Activity Log")}
                    </Button>
                </div>
            </SheetContent>
        </Sheet>
    );
};

export default OpportunityDetailsSheet;
