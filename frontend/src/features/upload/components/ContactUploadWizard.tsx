import React, { useState } from 'react';
import { UploadField, UploadProgress } from '../types/types_constants';
import { CheckCircle } from 'lucide-react';
import ImportProgressStep from './ProgressStep';
import FieldMappingStep from './FieldMappingStep';
import FileUploadStep from './FileUploadStep';
import { FileUploadResponse } from '@/lib/api';


const ContactUploadWizard: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<'upload' | 'mapping' | 'progress'>('upload');
  const [initiatedResponse, setInitiatedResponse] = useState<FileUploadResponse>({success: false, message: '', progress: 0});
  // const [importMode, setImportMode] = useState('create-update');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fields, setFields] = useState<UploadField[]>([]);
  const [importProgress, setImportProgress] = useState<UploadProgress>({
    stage: 'uploading',
    percentage: 0,
    message: 'Preparing import...'
  });

  const handleMappingChange = (index: number, mappedTo: string) => {
    setFields(prev => prev.map((field, i) => 
      i === index 
        ? { ...field, mappedTo, status: mappedTo ? 'mapped' : 'pending' }
        : field
    ));
  };

  return (
    <div className="bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Imports</h1>
          <p className="text-gray-600">Import contacts and opportunities</p>
          
          {/* Progress Steps */}
          <div className="flex items-center mt-6 space-x-4">
            <div className={`flex items-center ${currentStep === 'upload' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep === 'upload' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}>
                {currentStep !== 'upload' ? <CheckCircle className="w-5 h-5" /> : '1'}
              </div>
              <span className="ml-2 font-medium">Start</span>
            </div>
            <div className="flex-1 h-1 bg-gray-200" />
            <div className={`flex items-center ${currentStep === 'mapping' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep === 'mapping' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}>
                {currentStep === 'progress' ? <CheckCircle className="w-5 h-5" /> : '2'}
              </div>
              <span className="ml-2 font-medium">Upload</span>
            </div>
            <div className="flex-1 h-1 bg-gray-200" />
            <div className={`flex items-center ${currentStep === 'mapping' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep === 'mapping' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}>
                3
              </div>
              <span className="ml-2 font-medium">Map</span>
            </div>
            <div className="flex-1 h-1 bg-gray-200" />
            <div className={`flex items-center ${currentStep === 'progress' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                currentStep === 'progress' ? 'bg-blue-600 text-white' : 'bg-gray-200'
              }`}>
                4
              </div>
              <span className="ml-2 font-medium">Verify</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-lg shadow-sm p-6">
          {currentStep === 'upload' && (
            <FileUploadStep
              setUploadProgress={setUploadProgress}
              setCurrentStep={setCurrentStep}
              setInitiatedResponse={setInitiatedResponse}
              // importMode={importMode}
            />
          )}

          {currentStep === 'mapping' && (
            <FieldMappingStep
              fields={fields}
              onMappingChange={handleMappingChange}
              onContinue={() => setCurrentStep('progress')}
              onBack={() => setCurrentStep('upload')}
              initiatedResponse={initiatedResponse}
            />
          )}

          {currentStep === 'progress' && (
            <ImportProgressStep progress={importProgress} />
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactUploadWizard;