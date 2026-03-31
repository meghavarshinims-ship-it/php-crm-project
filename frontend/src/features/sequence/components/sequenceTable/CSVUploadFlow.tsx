import React, { useState } from 'react';
import { FieldMappingStep, ApiResponse } from './FieldMappingStep';
import { CSVStatusStep } from './CSVStatusStep';

interface CSVUploadFlowProps {
    initiatedResponse: ApiResponse;
    initialMappings?: Record<string, string>;
    onComplete: (mappings: Record<string, string>, uploadId: number, contactIds: number[], contactDetails: any[]) => void;
    onBack: () => void;
}

export const CSVUploadFlow: React.FC<CSVUploadFlowProps> = ({
    initiatedResponse,
    initialMappings = {},
    onComplete,
    onBack,
}) => {
    const [step, setStep] = useState<'mapping' | 'status'>('mapping');
    const [currentMappings, setCurrentMappings] = useState<Record<string, string>>(initialMappings);

    const handleMappingContinue = (mappings: Record<string, string>) => {
        setCurrentMappings(mappings);
        // Once mapping is saved, the backend starts processing the file.
        // We move to the status step to show the results.
        setStep('status');
    };

    if (step === 'mapping') {
        return (
            <div className="overflow-y-auto max-h-[calc(100vh-100px)] px-2 pb-4">
                <FieldMappingStep
                    initiatedResponse={initiatedResponse}
                    initialMappings={currentMappings}
                    onContinue={handleMappingContinue}
                    onBack={onBack}
                />
            </div>
        );
    }

    return (
        <div className="overflow-y-auto max-h-[calc(100vh-100px)] px-2 pb-4">
            <CSVStatusStep
                uploadId={initiatedResponse.upload_id}
                onComplete={(contactIds, contactDetails) => onComplete(currentMappings, initiatedResponse.upload_id, contactIds, contactDetails)}
                onBack={() => setStep('mapping')}
            />
        </div>
    );
};
