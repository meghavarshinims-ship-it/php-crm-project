import React from 'react';
import { FIELD_MAPPING_OPTIONS, UploadField } from '../types/types_constants';
import { AlertCircle, ArrowRight, CheckCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const FieldMappingStep: React.FC<{
    fields: UploadField[];
    onMappingChange: (index: number, mappedTo: string) => void;
    onContinue: () => void;
    onBack: () => void;
    initiatedResponse: any;
}> = ({ fields, onMappingChange, onContinue, onBack, initiatedResponse }) => {
    const pendingCount = fields.filter(f => f.status === 'pending').length;
    console.log(initiatedResponse)
    return (
        <div className="space-y-6">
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
                            <tr key={index} className="hover:bg-gray-50">
                                <td className="px-4 py-3 text-sm text-gray-900">
                                    {field.columnHeader}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-600">
                                    {field.previewData.join(', ')}
                                </td>
                                <td className="px-4 py-3">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${field.status === 'mapped'
                                        ? 'bg-green-100 text-green-800'
                                        : 'bg-gray-100 text-gray-800'
                                        }`}>
                                        {field.status === 'mapped' && <CheckCircle className="w-3 h-3 mr-1" />}
                                        {field.status}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-900">
                                    {field.object}
                                </td>

                                <td className="px-4 py-3">
                                    <Select
                                        value={field.mappedTo || ''}
                                        onValueChange={(value) => onMappingChange(index, value)}
                                    >
                                        <SelectTrigger className="w-full text-sm">
                                            <SelectValue placeholder="Please Select" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {FIELD_MAPPING_OPTIONS.map(option => (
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
                    className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                    Back
                </button>
                <button
                    onClick={onContinue}
                    disabled={pendingCount > 0}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                >
                    Continue
                    <ArrowRight className="w-4 h-4 ml-2" />
                </button>
            </div>
        </div>
    );
};

export default FieldMappingStep;