// src/components/contact/CollapsibleSection.tsx

import React from 'react';
import { CollapsibleSectionProps } from '../types/ContactFormTypes';

export const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
    title,
    sectionId,
    activeSection,
    onToggle,
    children,
}) => {
    const isCollapsed = activeSection !== sectionId;

    return (
        <div>
            <div
                className="cursor-pointer font-semibold text-base mb-2 flex items-center justify-between"
                onClick={() => onToggle(sectionId)}
            >
                {title && <span className="font-semibold text-base text-[#0F172A]">{title}</span>}

                <span
                    className={`flex items-center gap-2 text-xs ${
                        title === '' ? 'block md:hidden' : ''
                    }`}
                >
                    {isCollapsed ? (
                        <img src="/images/clientdetail/Downarrow.svg" alt="arrowIcon" />
                    ) : (
                        <img src="/images/clientdetail/Uparrow.svg" alt="arrowIcon" />
                    )}
                </span>
            </div>

            {!isCollapsed && (
                <div
                    className={`space-y-3 pt-2 ${
                        title === '' ? 'border-none' : 'border-t-1'
                    }`}
                >
                    {children}
                </div>
            )}
        </div>
    );
};