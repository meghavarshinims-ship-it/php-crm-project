// src/features/contacts/components/upload/ContactUploadWizard.tsx

import React, { useState } from 'react';
import { CheckCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import FileUploadStep from './FileUploadStep';
import { FieldMappingStep, ApiResponse } from './FieldMappingStep';
import ImportProgressStep from './ProgressStep';

// ============================================
// STEP INDICATOR COMPONENT
// ============================================
interface StepIndicatorProps {
  currentStep: 'upload' | 'mapping' | 'progress';
}

const StepIndicator: React.FC<StepIndicatorProps> = ({ currentStep }) => {
  const { t } = useTranslation();

  const steps = [
    { id: 'upload', label: t('upload.steps.start'), step: 1 },
    { id: 'upload-complete', label: t('upload.steps.upload'), step: 2 },
    { id: 'mapping', label: t('upload.steps.map'), step: 3 },
    { id: 'progress', label: t('upload.steps.done'), step: 4 },
  ];

  // Map step IDs to indices
  const stepMapping = {
    upload: 0, // Start step
    mapping: 2, // Map step (skips upload-complete)
    progress: 3, // Verify step
  };

  const currentStepIndex = stepMapping[currentStep];

  const getStepStatus = (stepIndex: number): 'completed' | 'current' | 'upcoming' => {
    if (stepIndex < currentStepIndex) return 'completed';
    if (stepIndex === currentStepIndex) return 'current';
    return 'upcoming';
  };

  return (
    <div className="flex items-center mt-6 flex-wrap gap-2">
      {steps.map((step, index) => {
        const status = getStepStatus(index);
        const isCompleted = status === 'completed';
        const isCurrent = status === 'current';
        const isLast = index === steps.length - 1;

        return (
          <React.Fragment key={step.id}>
            {/* Step Circle and Label */}
            <div className="flex items-center">
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 ${isCompleted || isCurrent
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-500'
                  }`}
              >
                {isCompleted ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <span className="text-sm font-medium">{step.step}</span>
                )}
              </div>
              <span
                className={`ml-2 font-medium transition-colors text-sm sm:text-lg duration-300 ${isCompleted || isCurrent ? 'text-blue-600' : 'text-gray-400'
                  }`}
              >
                {step.label}
              </span>
            </div>

            {/* Connector Line */}
            {!isLast && (
              <div
                className={`flex-1 h-1 mx-2 transition-all duration-300 rounded ${isCompleted ? 'bg-blue-600' : 'bg-gray-200'
                  }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

// ============================================
// MAIN WIZARD COMPONENT
// ============================================
const ContactUploadWizard: React.FC = () => {
  const { t } = useTranslation();
  const [importMode, setImportMode] = useState('create');
  const [currentStep, setCurrentStep] = useState<'upload' | 'mapping' | 'progress'>('upload');
  const [initiatedResponse, setInitiatedResponse] = useState<ApiResponse>({
    upload_id: 0,
    file_name: '',
    type: '',
    static_mapping: {},
    file_mapping: [],
  });
  const IMPORT_MODES = [
    {
      value: 'create-or-update',
      label: t('upload.file_upload.modes.create_or_update_label'),
      description: t('upload.file_upload.modes.create_or_update_description'),
    },
    {
      value: 'create',
      label: t('upload.file_upload.modes.create_label'),
      description: t('upload.file_upload.modes.create_description'),
    },
    {
      value: 'update',
      label: t('upload.file_upload.modes.update_label'),
      description: t('upload.file_upload.modes.update_description'),
    },
  ];

  const importModeLabel =
    IMPORT_MODES.find((mode) => mode.value === importMode)?.label || '';

  return (
    <div className="bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            {t('upload.wizard_title')}
          </h1>
          <p className="text-gray-600">
            {importModeLabel}
          </p>

          {/* Progress Steps */}
          <StepIndicator currentStep={currentStep} />
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-sm p-4 sm:p-6">
          {currentStep === 'upload' && (
            <FileUploadStep
              setCurrentStep={setCurrentStep}
              setInitiatedResponse={setInitiatedResponse as any}
              importMode={importMode}
              setImportMode={setImportMode}
            />
          )}

          {currentStep === 'mapping' && (
            <FieldMappingStep
              onContinue={() => setCurrentStep('progress')}
              onBack={() => setCurrentStep('upload')}
              initiatedResponse={initiatedResponse}
            />
          )}

          {currentStep === 'progress' && (
            <ImportProgressStep
              progress={{
                stage: 'complete',
                percentage: 100,
                message: t('upload.progress.initiated_message'),
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactUploadWizard;