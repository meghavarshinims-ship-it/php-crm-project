// src/components/contact/ContactIconsRow.tsx

import React from 'react';
import { Mail, Phone, Folder, NotepadText, Tag, MessageSquareMore, MessageCircle, Notebook } from 'lucide-react';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import FolderIcon from '@/assets/Contact/FolderIcon.svg';
import MessageSquareMoreIcon from '@/assets/Contact/MessageIcon.svg';
import TagIcon from '@/assets/Contact/TagsIcon.svg';
import { useContactStore } from '@/stores/contactStore';
import { useTranslation } from "react-i18next";

type TabKey = "call" | "chat" | "email" | "notes" | "task" | 'document';

interface IconsRowProps {
    setActiveTab: (tab: TabKey) => void;
    setOpenShowAllTags: React.Dispatch<React.SetStateAction<boolean>>;
}

export const IconsRow: React.FC<IconsRowProps> = ({
    setActiveTab,
    // setOpenShowAllTags,
}) => {
    const { t } = useTranslation();
    const iconLabels: Record<string, string> = {
        Mail: t('common.email'),
        Phone: t('common.call'),
        MessageSquareMore: t('contact.details.tabs.text'),
        Folder: t('common.documents'),
        Tag: t('common.tags'),
        NotepadText: t('common.task'),
        Notebook: t('opportunity.opportunity_tab.notes'),
        MessageCircle: t('common.whatsapp'),
    };

    return (
        <TooltipProvider>
            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-2 w-auto lg:w-full lg:flex-col lg:items-center">
                {[Phone, MessageSquareMore, MessageCircle, Mail, Notebook, NotepadText, Folder,].map((Icon, i) => {
                    const iconMap: Record<any, any> = {
                        MessageSquareMore: MessageSquareMoreIcon,
                        Folder: FolderIcon,
                        Tag: TagIcon,
                        MessageCircle: "/images/clientdetail/whatsapp.svg",
                    };

                    const isCustomImg =
                        Icon === MessageSquareMore ||
                        Icon === Folder ||
                        Icon === Tag ||
                        Icon === MessageCircle;

                    const label = iconLabels[Icon.displayName || Icon.name] || "Action";

                    return (
                        <Tooltip key={i}>
                            <TooltipTrigger asChild>
                                <div
                                    className="brounded-md cursor-pointer flex justify-center items-center"
                                    style={{ width: '28px', height: '56px' }}
                                    onClick={() => {
                                        switch (Icon) {
                                            case MessageSquareMore:
                                                useContactStore.getState().setShowWhatsAppChat(false);
                                                setActiveTab("chat");
                                                break;
                                            case Folder:
                                                setActiveTab("document");
                                                break;
                                            // case Tag:
                                            //     setOpenShowAllTags(true);
                                            //     break;
                                            case NotepadText:
                                                //setActiveTab("call");
                                                window.dispatchEvent(new CustomEvent('highlight-tasks-card'));
                                                break;
                                            case Notebook:
                                                setActiveTab("notes");
                                                break;
                                            case MessageCircle:
                                                setActiveTab("chat");
                                                useContactStore.getState().setShowWhatsAppChat(true);
                                                break;
                                            case Mail:
                                                setActiveTab("email");
                                                break;
                                            case Phone:
                                                setActiveTab("call");
                                                break;
                                        }
                                    }}
                                >
                                    {isCustomImg ? (
                                        <img
                                            src={iconMap[Icon.displayName || Icon.name]}
                                            alt={label}
                                            className="w-4 h-4 cursor-pointer"
                                        />
                                    ) : (
                                        <Icon className="w-4 h-4 cursor-pointer text-[#505050]" />
                                    )}
                                </div>
                            </TooltipTrigger>
                            <TooltipContent side="top" sideOffset={-20}>
                                <p>{label}</p>
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
            </div>
        </TooltipProvider>
    );
};