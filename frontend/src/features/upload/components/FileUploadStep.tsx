// src/features/contacts/components/upload/FileUploadStep.tsx

import React, { useEffect, useRef, useState } from 'react';
import { Upload, X, FileText, AlertCircle } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useUploadFileMutation, FileUploadResponse } from '../hooks/useUploadFileMutation';

// ============================================
// TYPES
// ============================================
interface FileUploadStepProps {
    setCurrentStep: (step: 'upload' | 'mapping' | 'progress') => void;
    setInitiatedResponse: (response: FileUploadResponse['data']) => void;
}

// ============================================
// CONSTANTS
// ============================================
const IMPORT_MODES = [
    {
        value: 'create-or-update',
        label: 'Create and update contacts',
        description: 'New contacts will be created and existing contacts will be updated based on email or phone number.',
    },
    {
        value: 'create',
        label: 'Create contacts',
        description: 'Only new contacts will be created. Existing contacts will be skipped.',
    },
    {
        value: 'update',
        label: 'Update contacts',
        description: 'Only existing contacts will be updated. New contacts will be skipped.',
    },
];

const MAX_FILE_SIZE = 1024 * 1024 * 1024; // 1GB
const ALLOWED_EXTENSIONS = ['.csv'];

// ============================================
// UTILITY FUNCTIONS
// ============================================
const validateFile = (file: File): { valid: boolean; error?: string } => {
    if (file.size > MAX_FILE_SIZE) {
        return {
            valid: false,
            error: `File size exceeds 1GB limit. Current size: ${(file.size / 1024 / 1024 / 1024).toFixed(2)}GB`,
        };
    }

    if (file.size === 0) {
        return {
            valid: false,
            error: 'File is empty. Please upload a valid CSV file.',
        };
    }

    const fileName = file.name.toLowerCase();
    const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) => fileName.endsWith(ext));

    if (!hasValidExtension) {
        return {
            valid: false,
            error: 'Invalid file type. Please upload a CSV file (.csv)',
        };
    }

    return { valid: true };
};

const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
};

// ============================================
// COMPONENT
// ============================================
const FileUploadStep: React.FC<FileUploadStepProps> = ({
    setCurrentStep,
    setInitiatedResponse,
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [dragActive, setDragActive] = useState(false);
    const [fileError, setFileError] = useState<string | null>(null);
    const [importMode, setImportMode] = useState('create');

    const { mutation, progress, initiatedResponse, isUploading } = useUploadFileMutation();

    // Process file selection
    const processFile = (file: File) => {
        setFileError(null);

        const validation = validateFile(file);

        if (!validation.valid) {
            setFileError(validation.error || 'Invalid file');
            setSelectedFile(null);
            return;
        }

        setSelectedFile(file);

        // Start upload
        mutation.mutate({
            file,
            importMode,
            onProgress: (currentProgress) => {
                console.log(`Upload progress: ${currentProgress}%`);
            },
        });
    };

    // Handle file input change
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            processFile(file);
        }
    };

    // Handle drag events
    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.type === 'dragenter' || e.type === 'dragover') {
            setDragActive(true);
        } else if (e.type === 'dragleave') {
            setDragActive(false);
        }
    };

    // Handle drop event
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const file = e.dataTransfer.files?.[0];
        if (file) {
            processFile(file);
        }
    };

    // Handle file removal
    const handleRemoveFile = () => {
        setSelectedFile(null);
        setFileError(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Handle successful upload
    useEffect(() => {
        if (initiatedResponse && initiatedResponse.success) {
            setCurrentStep('mapping');
            setInitiatedResponse(initiatedResponse.data);
        }
    }, [initiatedResponse, setCurrentStep, setInitiatedResponse]);

    // Handle errors
    useEffect(() => {
        if (mutation.isError && mutation.error) {
            setFileError(mutation.error.message || 'Upload failed. Please try again.');
        }
    }, [mutation.isError, mutation.error]);

    // Get import mode description
    const importModeDescription =
        IMPORT_MODES.find((mode) => mode.value === importMode)?.description || '';

    return (
        <div className="space-y-6">
            {/* Import Mode Selection */}
            <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-700">
                    Choose how to import contacts
                </Label>

                <Select value={importMode} onValueChange={setImportMode} disabled={isUploading}>
                    <SelectTrigger className="w-full disabled:cursor-not-allowed disabled:opacity-50">
                        <SelectValue placeholder="Select import mode" />
                    </SelectTrigger>
                    <SelectContent>
                        {IMPORT_MODES.map((mode) => (
                            <SelectItem key={mode.value} value={mode.value}>
                                {mode.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>

                {importModeDescription && (
                    <p className="text-xs text-gray-500 mt-2">{importModeDescription}</p>
                )}
            </div>
            {/* File Upload Area */} 
            <div
                className={`relative bg-white border-2 border-dashed rounded-lg p-12 text-center transition-all ${dragActive
                        ? 'border-blue-500 bg-blue-50'
                        : fileError
                            ? 'border-red-300 bg-red-50'
                            : 'border-gray-300 hover:border-blue-400'
                    } ${isUploading ? 'pointer-events-none opacity-60' : ''}`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="hidden"
                    id="file-upload"
                />

                {!selectedFile ? (
                    <>
                        <Upload
                            className={`mx-auto h-12 w-12 mb-4 ${dragActive ? 'text-blue-500' : 'text-gray-400'
                                }`}
                        />
                        <div className="space-y-2">
                            <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                            <p className="text-xs text-gray-500">CSV (max size 1GB)</p>
                        </div>
                        <label
                            htmlFor="file-upload"
                            className="mt-4 inline-block px-6 py-2.5 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors font-medium"
                        >
                            Select File
                        </label>
                    </>
                ) : (
                    <div className="flex items-center justify-center space-x-4">
                        <div className="flex items-center space-x-3 bg-gray-50 px-4 py-3 rounded-lg">
                            <FileText className="h-8 w-8 text-blue-600" />
                            <div className="text-left">
                                <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                                <p className="text-xs text-gray-500">{formatFileSize(selectedFile.size)}</p>
                            </div>
                        </div>
                        {!isUploading && (
                            <button
                                onClick={handleRemoveFile}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                aria-label="Remove file"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        )}
                    </div>
                )}
            </div>

            {/* Error Display */}
            {fileError && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
                    <AlertCircle className="w-5 h-5 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
                    <div className="flex-1">
                        <p className="text-sm font-medium text-red-800">Upload Error</p>
                        <p className="text-sm text-red-700 mt-1">{fileError}</p>
                    </div>
                </div>
            )}

            

            {/* Upload Progress */}
            {isUploading && progress > 0 && (
                <div className="space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-700">Uploading file...</span>
                        <span className="text-sm font-medium text-gray-700">{Math.round(progress)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                        <div
                            className="bg-blue-600 h-2.5 rounded-full transition-all duration-300 ease-out"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Info Box */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-blue-900 mb-2">Before uploading:</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                    <li>• Ensure your CSV file has headers in the first row</li>
                    <li>• Remove any special characters from column names</li>
                    <li>• Make sure email addresses and phone numbers are properly formatted</li>
                    <li>• Maximum file size is 1GB</li>
                </ul>
            </div>
        </div>
    );
};

export default FileUploadStep;