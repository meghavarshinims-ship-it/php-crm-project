// src/features/contacts/components/upload/FieldMappingStep.tsx

import React, { useState, useEffect, useMemo } from 'react';
import { AlertCircle, ArrowRight, CheckCircle } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { uploadFieldMapping } from '../api/workingAPI';

// ============================================
// TYPES
// ============================================
interface UploadField {
  columnHeader: string;
  previewData: string[];
  status: 'pending' | 'mapped';
  object: string;
  mappedTo: string;
  key: string;
}

interface FileMapping {
  key: string;
  label: string;
  preview: string[];
}

export interface ApiResponse {
  upload_id: number;
  file_name: string;
  type: string;
  static_mapping: Record<string, string>;
  file_mapping: FileMapping[];
}

interface FieldMappingStepProps {
  initiatedResponse: ApiResponse;
  onContinue: () => void;
  onBack: () => void;
}

// ============================================
// COMPONENT
// ============================================
export const FieldMappingStep: React.FC<FieldMappingStepProps> = ({
  initiatedResponse,
  onContinue,
  onBack,
}) => {
  const [fields, setFields] = useState<UploadField[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Transform API response to fields array
  useEffect(() => {
    if (initiatedResponse?.file_mapping) {
      const transformedFields: UploadField[] = initiatedResponse.file_mapping.map((item) => ({
        columnHeader: item.label,
        previewData: item.preview,
        status: 'pending' as const,
        object: initiatedResponse.type,
        mappedTo: '',
        key: item.key,
      }));
      setFields(transformedFields);
    }
  }, [initiatedResponse]);

  // Get all currently mapped values (excluding the current field's own mapping)
  const getMappedValues = useMemo(() => {
    return (currentIndex: number): Set<string> => {
      const mappedValues = new Set<string>();
      fields.forEach((field, index) => {
        // Don't include the current field's mapping in the disabled list
        if (index !== currentIndex && field.mappedTo) {
          mappedValues.add(field.mappedTo);
        }
      });
      return mappedValues;
    };
  }, [fields]);

  // Handle mapping changes
  const handleMappingChange = (index: number, value: string) => {
    setFields((prevFields) =>
      prevFields.map((field, i) =>
        i === index
          ? { ...field, mappedTo: value, status: value ? 'mapped' : 'pending' }
          : field
      )
    );
  };

  // Handle continue
  const handleContinue = async () => {
    setIsSubmitting(true);

    // Prepare the mapping data to send to API
    const mappingData = fields.reduce((acc, field) => {
      if (field.mappedTo) {
        acc[field.key] = field.mappedTo;
      }
      return acc;
    }, {} as Record<string, string>);
    const reqData = {
      mapping: mappingData
    }

    console.log('Mappings to save:', mappingData);
    try {
      const response = await uploadFieldMapping(initiatedResponse.upload_id, reqData);
      console.log("save" + response)
    } catch (error) {
      console.error('Error saving mappings:', error);
    }
    onContinue();
  };

  const pendingCount = fields.filter((f) => f.status === 'pending').length;

  // Get field mapping options from static_mapping
  const fieldMappingOptions = initiatedResponse?.static_mapping
    ? Object.entries(initiatedResponse.static_mapping).map(([key, label]) => ({
      value: key,
      label: label,
    }))
    : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Field Mapping</h2>
        <p className="text-sm text-gray-600">
          File: <span className="font-medium">{initiatedResponse?.file_name}</span>
        </p>
      </div>

      {/* Mapping Guide */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-1">Mapping guide</h3>
        <p className="text-sm text-blue-700">
          Ensure all required fields are correctly mapped for a smooth import process. Validate
          and finalize your data before completing the import.
        </p>
        <p className="text-sm text-blue-700 mt-2">
          <strong>Note:</strong> Each field can only be mapped once. Already mapped fields will be
          disabled in other dropdowns.
        </p>
      </div>

      {/* Required Fields Info */}
      <div className="bg-gray-50 rounded-lg p-4 space-y-2">
        <h4 className="text-sm font-medium text-gray-700">Fields required to</h4>
        <div className="space-y-1">
          <div className="flex items-center text-sm text-gray-600">
            <span className="mr-2">›</span> Create contacts
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <span className="mr-2">›</span> Update contacts
          </div>
        </div>
      </div>

      {/* Mapping Table */}
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Column header in file
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Preview Information
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Object
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Fields
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {fields.map((field, index) => {
                // Get the set of already mapped values (excluding current field)
                const mappedValues = getMappedValues(index);

                return (
                  <tr key={field.key} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                      {field.columnHeader}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <div className="max-w-xs truncate" title={field.previewData.join(', ')}>
                        {field.previewData.join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${field.status === 'mapped'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                          }`}
                      >
                        {field.status === 'mapped' && <CheckCircle className="w-3 h-3 mr-1" />}
                        {field.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 capitalize">{field.object}</td>
                    <td className="px-4 py-3">
                      <Select
                        value={field.mappedTo || ''}
                        onValueChange={(value) => handleMappingChange(index, value)}
                      >
                        <SelectTrigger className="w-full text-sm">
                          <SelectValue placeholder="Please Select" />
                        </SelectTrigger>
                        <SelectContent>
                          {fieldMappingOptions.map((option) => {
                            const isDisabled = mappedValues.has(option.value);

                            return (
                              <SelectItem
                                key={option.value}
                                value={option.value}
                              // disabled={isDisabled}
                              // className={isDisabled ? 'opacity-50 cursor-not-allowed' : ''}
                              >
                                <div className="flex items-center justify-between w-full">
                                  <span>{option.label}</span>
                                  {isDisabled && (
                                    <span className="ml-2 text-xs text-gray-400">(already mapped)</span>
                                  )}
                                </div>
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Warning for unmapped fields */}
      {pendingCount > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-yellow-800">
            You have {pendingCount} unmapped field{pendingCount > 1 ? 's' : ''}. Please map all
            fields before continuing.
          </p>
        </div>
      )}

      {/* Success message when all fields are mapped */}
      {pendingCount === 0 && fields.length > 0 && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start">
          <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-green-800">
            All fields are mapped successfully! You can now proceed to the next step.
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-between pt-4 border-t">
        <button
          onClick={onBack}
          disabled={isSubmitting}
          className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Back
        </button>
        <button
          onClick={handleContinue}
          disabled={pendingCount > 0 || isSubmitting}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-colors"
        >
          {isSubmitting ? (
            <>
              <span className="animate-spin mr-2">⏳</span>
              Processing...
            </>
          ) : (
            <>
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};