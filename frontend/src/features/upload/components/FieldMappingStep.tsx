import React, { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, CheckCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// Type definitions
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

export const FieldMappingStep: React.FC<{
  initiatedResponse: ApiResponse;
  onContinue: () => void;
  onBack: () => void;
}> = ({ initiatedResponse, onContinue, onBack }) => {
  const [fields, setFields] = useState<UploadField[]>([]);

  // Transform API response to fields array
  useEffect(() => {
    if (initiatedResponse && initiatedResponse.file_mapping) {
      const transformedFields: UploadField[] = initiatedResponse.file_mapping.map((item) => ({
        columnHeader: item.label,
        previewData: item.preview,
        status: 'pending',
        object: initiatedResponse.type,
        mappedTo: '',
        key: item.key
      }));
      setFields(transformedFields);
    }
  }, [initiatedResponse]);

  // Handle mapping changes
  const handleMappingChange = (index: number, value: string) => {
    const updatedFields = [...fields];
    updatedFields[index].mappedTo = value;
    updatedFields[index].status = value ? 'mapped' : 'pending';
    setFields(updatedFields);
  };

  const pendingCount = fields.filter(f => f.status === 'pending').length;

  // Get field mapping options from static_mapping
  const fieldMappingOptions = initiatedResponse?.static_mapping
    ? Object.entries(initiatedResponse.static_mapping).map(([key, label]) => ({
        value: key,
        label: label
      }))
    : [];

  return (
    <div className="space-y-6 p-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Field Mapping</h2>
        <p className="text-sm text-gray-600">
          File: <span className="font-medium">{initiatedResponse?.file_name}</span>
        </p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-1">Mapping guide</h3>
        <p className="text-sm text-blue-700">
          Ensure all required fields are correctly mapped for a smooth import process.
          Validate and finalize your data before completing the import.
        </p>
      </div>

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

      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Column header in file
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Preview Information
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Object
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                  Fields
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {fields.map((field, index) => (
                <tr key={field.key} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900 font-medium">
                    {field.columnHeader}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    <div className="max-w-xs truncate">
                      {field.previewData.join(', ')}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      field.status === 'mapped'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}>
                      {field.status === 'mapped' && <CheckCircle className="w-3 h-3 mr-1" />}
                      {field.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 capitalize">
                    {field.object}
                  </td>
                  <td className="px-4 py-3">
                    <Select
                      value={field.mappedTo || ''}
                      onValueChange={(value) => handleMappingChange(index, value)}
                    >
                      <SelectTrigger className="w-full text-sm">
                        <SelectValue placeholder="Please Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {fieldMappingOptions.map(option => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-yellow-800">
            You have {pendingCount} unmapped field{pendingCount > 1 ? 's' : ''}.
            Please map all fields before continuing.
          </p>
        </div>
      )}

      <div className="flex justify-between pt-4">
        <button
          onClick={onBack}
          className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Back
        </button>
        <button
          onClick={onContinue}
          disabled={pendingCount > 0}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-colors"
        >
          Continue
          <ArrowRight className="w-4 h-4 ml-2" />
        </button>
      </div>
    </div>
  );
};