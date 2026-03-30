// c:\xampp\htdocs\crm\frontend\src\features\sequence\components\sequenceTable\FieldMappingStep.tsx

import React, { useState, useEffect, useMemo } from 'react';
import { AlertCircle, ArrowRight, CheckCircle, Loader2 } from 'lucide-react';
import { SearchableSingleSelect } from '@/components/SearchableSingleSelect';
import { useTranslation } from 'react-i18next';
import { useSaveFieldMapping } from '@/features/upload/hooks/useContactUpload';

// ============================================
// TYPES
// ============================================
interface UploadField {
  columnHeader: string;
  previewData: string[];
  status: 'pending' | 'mapped';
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
  initialMappings?: Record<string, string>;
  onContinue: (mappings: Record<string, string>) => void;
  onBack: () => void;
}

// ============================================
// COMPONENT
// ============================================
export const FieldMappingStep: React.FC<FieldMappingStepProps> = ({
  initiatedResponse,
  initialMappings = {},
  onContinue,
  onBack,
}) => {
  const { t } = useTranslation();

  const [fields, setFields] = useState<UploadField[]>([]);
  const saveMapping = useSaveFieldMapping();

  // Transform API response to fields array
  useEffect(() => {
    if (initiatedResponse?.file_mapping) {
      const transformedFields: UploadField[] = initiatedResponse.file_mapping.map((item) => ({
        columnHeader: item.label,
        previewData: item.preview,
        status: (initialMappings[item.key] ? 'mapped' : 'pending') as any,
        mappedTo: initialMappings[item.key] || '',
        key: item.key,
      }));
      setFields(transformedFields);
    }
  }, [initiatedResponse, initialMappings]);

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
    // Prepare the mapping data to send to API
    const mappingData = fields.reduce((acc, field) => {
      if (field.mappedTo) {
        acc[field.key] = field.mappedTo;
      }
      return acc;
    }, {} as Record<string, string>);

    saveMapping.mutate(
      { uploadId: initiatedResponse.upload_id, mapping: { mapping: mappingData } },
      {
        onSuccess: () => {
          onContinue(mappingData);
        },
      }
    );
  };

  // Check if mandatory fields are mapped
  const isEmailMapped = fields.some((field) => field.mappedTo === 'email');
  const isPhoneMapped = fields.some((field) => field.mappedTo === 'phone_no');
  const isFirstNameMapped = fields.some((field) => field.mappedTo === 'first_name');
  const areMandatoryFieldsMapped = (isEmailMapped || isPhoneMapped) && isFirstNameMapped;

  // const pendingCount = fields.filter((f) => f.status === 'pending').length;

  // Get field mapping options from static_mapping
  const fieldMappingOptions = initiatedResponse?.static_mapping
    ? Object.entries(initiatedResponse.static_mapping).map(([key, label]) => ({
      value: key,
      label: label,
    }))
    : [];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          {t('upload.mapping.title')}
        </h2>
        <p className="text-sm text-gray-600">
          {t('upload.mapping.file_label')}{' '}
          <span className="font-medium">{initiatedResponse?.file_name}</span>
        </p>
      </div>

      {/* Mapping Guide */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-medium text-blue-900 mb-1">
          {t('upload.mapping.guide.title')}
        </h3>
        <p className="text-sm text-blue-700">
          {t('upload.mapping.guide.description')}
        </p>
        <p className="text-sm text-blue-700 mt-2">
          <strong>{t('upload.mapping.guide.note_title')}</strong>{' '}
          {t('upload.mapping.guide.note_body')}
        </p>
      </div>

      {/* Required Fields Info */}
      <div className="bg-gray-50 rounded-lg p-4 space-y-2">
        <h4 className="text-sm font-medium text-gray-700">
          {t('upload.mapping.mandatory.title')}
        </h4>
        <div className="space-y-1">
          <div className="flex items-center text-sm text-gray-600">
            <span className="mr-2">•</span> {t('upload.mapping.mandatory.first_name')}
            {isFirstNameMapped ? (
              <CheckCircle className="w-4 h-4 text-green-600 ml-2" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 ml-2" />
            )}
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <span className="mr-2">•</span> {t('upload.mapping.mandatory.email')} or {t('upload.mapping.mandatory.phone')}
            {(isEmailMapped || isPhoneMapped) ? (
              <CheckCircle className="w-4 h-4 text-green-600 ml-2" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 ml-2" />
            )}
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
                  {t('upload.mapping.table.column_header')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('upload.mapping.table.preview_information')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('upload.mapping.table.status')}
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('upload.mapping.table.fields')}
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
                    <td className="px-4 py-3">
                      <SearchableSingleSelect
                        options={fieldMappingOptions.map((option) => ({
                          ...option,
                          disabled: mappedValues.has(option.value),
                        }))}
                        value={field.mappedTo || ''}
                        onValueChange={(value) => handleMappingChange(index, value)}
                        placeholder={t('upload.mapping.select.placeholder')}
                        searchPlaceholder={t('upload.mapping.select.search_placeholder')}
                        emptyMessage={t('upload.mapping.select.empty_message')}
                        className="w-full z-[51]"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Warning for unmapped mandatory fields */}
      {!areMandatoryFieldsMapped && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex items-start">
          <AlertCircle className="w-5 h-5 text-yellow-600 mr-2 mt-0 flex-shrink-0" />
          <p className="text-sm text-yellow-800">
            {t('upload.mapping.warnings.mandatory_unmapped')}
          </p>
        </div>
      )}

      {/* Success message when mandatory fields are mapped */}
      {areMandatoryFieldsMapped && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start">
          <CheckCircle className="w-5 h-5 text-green-600 mr-3 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-green-800">
            {t('upload.mapping.success.mandatory_mapped')}
          </p>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex justify-between pt-4 border-t">
        <button
          onClick={onBack}
          disabled={saveMapping.isPending}
          className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed h-[36px] flex items-center"
        >
          {t('upload.mapping.actions.back')}
        </button>
        <button
          onClick={handleContinue}
          disabled={!areMandatoryFieldsMapped || saveMapping.isPending}
          className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center transition-colors h-[36px]"
        >
          {saveMapping.isPending ? (
            <>
              <Loader2 className='h-6 w-6 animate-spin text-white' />
              {t('upload.mapping.actions.processing')}
            </>
          ) : (
            <>
              {t('upload.mapping.actions.continue')}
              <ArrowRight className="w-4 h-4 ml-2" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
