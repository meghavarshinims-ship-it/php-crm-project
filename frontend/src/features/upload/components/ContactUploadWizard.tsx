import React, { useState } from 'react';
import { simulateFileUpload, simulateImport, UploadField, UploadProgress } from '../types/types_constants';
import { CheckCircle } from 'lucide-react';
import ImportProgressStep from './ProgressStep';
import FieldMappingStep from './FieldMappingStep';
import FileUploadStep from './FileUploadStep';


const ContactUploadWizard: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<'upload' | 'mapping' | 'progress'>('upload');
  const [importMode, setImportMode] = useState('create-update');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [fileId, setFileId] = useState<string | null>(null);
  const [fields, setFields] = useState<UploadField[]>([]);
  const [importProgress, setImportProgress] = useState<UploadProgress>({
    stage: 'uploading',
    percentage: 0,
    message: 'Preparing import...'
  });

  const handleFileSelect = async (file: File) => {
    setSelectedFile(file);
    setIsUploading(true);
    setUploadProgress(0);

    // Simulate upload progress
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return prev;
        }
        return prev + 10;
      });
    }, 150);

    try {
      const result = await simulateFileUpload(file);
      setUploadProgress(100);
      setFileId(result.fileId);
      setFields(result.fields);
      
      setTimeout(() => {
        setIsUploading(false);
        setCurrentStep('mapping');
      }, 500);
    } catch (error) {
      console.error('Upload failed:', error);
      setIsUploading(false);
    }
  };

  const handleMappingChange = (index: number, mappedTo: string) => {
    setFields(prev => prev.map((field, i) => 
      i === index 
        ? { ...field, mappedTo, status: mappedTo ? 'mapped' : 'pending' }
        : field
    ));
  };

  const handleImportStart = async () => {
    setCurrentStep('progress');
    
    const mappings = fields.reduce((acc, field) => {
      if (field.mappedTo) {
        acc[field.columnHeader] = field.mappedTo;
      }
      return acc;
    }, {} as Record<string, string>);

    const stages: UploadProgress[] = [
      { stage: 'parsing', percentage: 25, message: 'Parsing CSV file...' },
      { stage: 'mapping', percentage: 50, message: 'Mapping fields...' },
      { stage: 'importing', percentage: 75, message: 'Importing contacts...' },
      { stage: 'complete', percentage: 100, message: 'Import completed successfully!' }
    ];

    for (const stage of stages) {
      setImportProgress(stage);
      await new Promise(resolve => setTimeout(resolve, 1000));
    }

    await simulateImport(fileId!, mappings, importMode);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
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
              onFileSelect={handleFileSelect}
              isUploading={isUploading}
              uploadProgress={uploadProgress}
              importMode={importMode}
              onImportModeChange={setImportMode}
            />
          )}

          {currentStep === 'mapping' && (
            <FieldMappingStep
              fields={fields}
              onMappingChange={handleMappingChange}
              onContinue={handleImportStart}
              onBack={() => setCurrentStep('upload')}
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