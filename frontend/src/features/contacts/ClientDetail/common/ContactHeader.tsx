// src/components/contact/ContactHeader.tsx

import React, { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Pencil, Loader2, X } from 'lucide-react';
import { Tag } from '../types/ContactFormTypes';
import ShowAllTagsDialog from '../../components/ContactTable/dialogs/ShowAllTagsDialog';
interface ContactHeaderProps {
    contact: any;
    contactTags: Tag[];
    collapsedAll: boolean;
    setCollapsedAll: (value: boolean) => void;
    onProfileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onProfileRemove?: () => void;
    isUploading?: boolean;
}

const colorClasses = [
    'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
    'bg-[#FAFAFF] text-[#5925DC]',
    'bg-[#FFFAF5] text-[#C4320A]',
];

export const ContactHeader: React.FC<ContactHeaderProps> = ({
    contact,
    contactTags,
    collapsedAll,
    setCollapsedAll,
    onProfileUpload,
    onProfileRemove,
    isUploading = false,
}) => {
    const [showTagModal, setShowTagModal] = useState(false);
    return (
        <div className="flex items-center gap-4 px-2 sm:px-4 py-4 bg-white lg:sticky lg:top-0 lg:z-9 lg:w-full lg:h-20">
            <div className="relative w-12 h-12 group">
                <Avatar className='w-12 h-12'>
                    <AvatarImage src={contact?.profile} alt={'User'} className="object-cover" />
                    <AvatarFallback>
                        {contact?.first_name ? contact?.first_name.charAt(0).toUpperCase() : 'U'}
                    </AvatarFallback>
                </Avatar>
                <div className="absolute bottom-[-5px] right-[-5px] p-[6px] shadow-md bg-white rounded-xl flex items-center justify-center">
                    {!contact?.profile ? (
                        <label htmlFor="profile-upload" className="cursor-pointer text-sm">
                            <Pencil className='w-[18px] h-[18px] bg-transparent' />
                        </label>
                    ) : (
                        <button
                            type="button"
                            onClick={onProfileRemove}
                            className="cursor-pointer text-sm"
                        >
                            <X className='w-[18px] h-[18px] text-red-600' />
                        </button>
                    )}
                </div>
                <input
                    type="file"
                    id="profile-upload"
                    accept="image/*"
                    onChange={onProfileUpload}
                    className="hidden"
                />
                {isUploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 rounded-full z-20">
                        <Loader2 className="w-6 h-6 animate-spin text-white" />
                    </div>
                )}
            </div>
            <div>
                <h2 className="font-semibold text-base text-[#0F172A]">
                    {(contact?.first_name || contact?.last_name)
                        ? `${contact?.first_name || ''} ${contact?.last_name || ''}`.trim()
                        : 'Jerry Helfer'}
                </h2>

                {contactTags.length > 0 && (
                    <div className="flex gap-1 text-[10px] mt-1 flex-wrap items-center overflow-auto h-[44px]">
                        {contactTags.slice(0, 1).map((tag, i) => (
                            <span
                                key={tag.name}
                                className={`inline-flex items-center text-md rounded-md ${colorClasses[i % 3]} px-[15px]`}
                            >
                                <span className="pr-1 text-lg scale-[1.2]">•</span>
                                <span className="font-semibold text-xs">{tag.name}</span>
                            </span>
                        ))}

                        {contactTags.length > 1 && (
                            <button
                                onClick={() => setShowTagModal(true)}
                                className="font-semibold text-xs p-[3.5px] px-[12px] border-2 border-[#E2E4E9] text-md rounded-md cursor-pointer hover:bg-[#F3F4F8]"
                            >
                                +{contactTags.length - 1}
                            </button>
                        )}

                    </div>
                )}
            </div>
            <ShowAllTagsDialog
                open={showTagModal}
                setOpen={setShowTagModal}
                tagsData={contactTags}
            />
            <div>
                <span
                    onClick={() => setCollapsedAll(!collapsedAll)}
                    className="block lg:hidden"
                >
                    {collapsedAll ? (
                        <img src="/images/clientdetail/Uparrow.svg" alt="arrowIcon" />
                    ) : (
                        // <img src="/images/clientdetail/Downarrow.svg" alt="arrowIcon" />
                        <span></span>
                    )}
                </span>
            </div>
        </div>
    );
};