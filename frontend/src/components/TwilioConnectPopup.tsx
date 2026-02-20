import React from 'react';
import {
    Dialog,
    DialogContent,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChevronRight, Key, Settings, CheckCircle2 } from "lucide-react";
import TwilioIcon from "@/assets/softwareIntegration/TwilioIcon.svg";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";

interface TwilioConnectPopupProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export const TwilioConnectPopup: React.FC<TwilioConnectPopupProps> = ({ open, onOpenChange }) => {
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });
    const { t } = useTranslation();

    const handleOpenIntegration = () => {
        onOpenChange(false);
        navigate({ to: `/${identifier}/integrations`, search: { highlight: 'twilio' } });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="w-[95vw] sm:max-w-[520px] p-0 overflow-hidden border-none shadow-2xl rounded-2xl max-h-[90vh] flex flex-col gap-0">
                <div className="flex-1 overflow-y-auto bg-white">
                    <div className="p-5 sm:p-8">
                        <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-2">
                                <img src={TwilioIcon} alt="Twilio" className="h-7 sm:h-8" />
                            </div>
                        </div>

                        <div className="space-y-2 mb-6 sm:mb-8">
                            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 leading-tight">
                                {t("software_integration.twilio.connect_modal_title") || "Connect your Twilio account"}
                            </h2>
                            <p className="text-gray-500 text-xs sm:text-sm leading-relaxed">
                                {t("software_integration.twilio.connect_modal_desc") || "Follow these steps to integrate Twilio with our CRM and start connecting with your customers over SMS and calls."}
                            </p>
                        </div>

                        <Accordion type="single" collapsible className="w-full mb-6 sm:mb-8 border rounded-xl overflow-hidden divide-y divide-gray-100">
                            {/* Step 1: How to connect */}
                            <AccordionItem value="step-1" className="border-none">
                                <AccordionTrigger className="px-4 sm:px-5 py-4 hover:bg-gray-50 transition-all hover:no-underline group">
                                    <div className="flex items-center gap-3 sm:gap-4 text-left">
                                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                                            <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        </div>
                                        <div>
                                            <p className="text-[10px] sm:text-xs font-semibold text-gray-900 uppercase tracking-tight">
                                                {t("software_integration.twilio.step_label_1") || "Step 1"}
                                            </p>
                                            <p className="text-sm text-gray-600 font-medium">
                                                {t("software_integration.twilio.step_1") || "How to connect Twilio?"}
                                            </p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="px-4 sm:px-5 pb-5 pt-0">
                                    <div className="pl-10 sm:pl-12 space-y-3">
                                        <p className="text-xs sm:text-sm text-gray-500 italic">
                                            {t("software_integration.twilio.step_1_detail") || "Follow these simple steps in your CRM settings:"}
                                        </p>
                                        <ul className="space-y-2 text-xs sm:text-sm text-gray-700">
                                            <li className="flex gap-2">
                                                <span className="text-blue-500 font-bold shrink-0">•</span>
                                                {t("software_integration.twilio.step_1_sub_1") || "Navigate to the Integrations page using the button below."}
                                            </li>
                                            <li className="flex gap-2">
                                                <span className="text-blue-500 font-bold shrink-0">•</span>
                                                {t("software_integration.twilio.step_1_sub_2") || "Locate the 'Twilio' card in the list."}
                                            </li>
                                            <li className="flex gap-2">
                                                <span className="text-blue-500 font-bold shrink-0">•</span>
                                                {t("software_integration.twilio.step_1_sub_3") || "Click 'Connect' to open the configuration."}
                                            </li>
                                            <li className="flex gap-2">
                                                <span className="text-blue-500 font-bold shrink-0">•</span>
                                                {t("software_integration.twilio.step_1_sub_4") || "Fill in the required fields from your Twilio Console."}
                                            </li>
                                        </ul>
                                    </div>
                                    <div className="mt-4 p-3 bg-gray-50 rounded-lg border border-gray-100">
                                        <p className="text-[10px] font-bold text-gray-500 uppercase mb-2">
                                            {t("software_integration.twilio.fields_to_fill_title") || "Required Fields:"}
                                        </p>
                                        <p className="text-[11px] sm:text-xs text-gray-600 leading-relaxed">
                                            {t("software_integration.twilio.fields_list") || "Account SID, Auth Token, From Number, API Key, API Secret, and App SID."}
                                        </p>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>

                            {/* Step 2: Credentials */}
                            <div className="px-4 sm:px-5 py-4 sm:py-5 flex items-center gap-3 sm:gap-4 bg-white">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                                    <Key className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] sm:text-xs font-semibold text-gray-900 uppercase tracking-tight">
                                        {t("software_integration.twilio.step_label_2") || "Step 2"}
                                    </p>
                                    <p className="text-sm text-gray-900 font-medium truncate">
                                        {t("software_integration.twilio.step_2") || "Find credentials in Twilio Console"}
                                    </p>
                                    <p className="text-[11px] sm:text-xs text-gray-500 truncate">
                                        {t("software_integration.twilio.step_2_sub") || "Log in to your Twilio account to get your keys."}
                                    </p>
                                </div>
                            </div>

                            {/* Step 3: Success */}
                            <div className="px-4 sm:px-5 py-4 sm:py-5 flex items-center gap-3 sm:gap-4 bg-white">
                                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-green-50 text-green-600 flex items-center justify-center shrink-0">
                                    <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                </div>
                                <div>
                                    <p className="text-[10px] sm:text-xs font-semibold text-gray-900 uppercase tracking-tight">
                                        {t("software_integration.twilio.step_label_3") || "Step 3"}
                                    </p>
                                    <p className="text-sm text-gray-900 font-medium">
                                        {t("software_integration.twilio.step_3") || "Test and Verify Integration"}
                                    </p>
                                </div>
                            </div>
                        </Accordion>

                        <div className="mb-6 sm:mb-8">
                            <p className="text-xs sm:text-sm text-gray-600">
                                {t("software_integration.twilio.need_help") || "Need help?"}{" "}
                                <a
                                    href="https://www.twilio.com/docs/usage/api"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#455DE4] hover:underline font-medium inline-flex items-center gap-0.5"
                                >
                                    {t("software_integration.twilio.integration_guide") || "official Twilio API guide."}
                                </a>
                            </p>
                        </div>

                        <Button
                            onClick={handleOpenIntegration}
                            className="w-full bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white py-6 sm:py-7 rounded-xl text-sm sm:text-md font-semibold flex items-center justify-center gap-2 group shadow-lg shadow-blue-100 transition-all"
                        >
                            {t("software_integration.twilio.open_integration_btn") || "Go to Integration Page"}
                            <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </div>
                </div>

                <div className="bg-gray-50 p-4 shrink-0 border-t border-gray-100">
                    <button
                        onClick={() => onOpenChange(false)}
                        className="w-full text-gray-500 hover:text-gray-800 font-medium text-xs sm:text-sm transition-colors text-center py-1 font-semibold"
                    >
                        {t("common.cancel") || "Cancel"}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
};
