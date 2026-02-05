// src/features/custom-fields/components/field-types/FieldPreview.tsx
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { FieldType, FieldOption } from '../../types/custom-fields.types';
import { useTranslation } from 'react-i18next';

interface FieldPreviewProps {
    fieldType: FieldType;
    placeholder?: string;
    options?: FieldOption[];
    label?: string;
}

export function FieldPreview({
    fieldType,
    placeholder,
    options = [],
    label
}: FieldPreviewProps) {
    const { t } = useTranslation();

    const displayPlaceholder = placeholder || t('custom_fields.form.placeholder');
    const displayLabel = label || t('custom_fields.preview.label');

    const renderPreview = () => {
        switch (fieldType) {
            case 'single_line':
                return (
                    <Input
                        placeholder={displayPlaceholder}
                        disabled
                        className="bg-gray-50"
                    />
                );

            case 'multi_line':
                return (
                    <Textarea
                        placeholder={displayPlaceholder}
                        disabled
                        className="bg-gray-50"
                        rows={3}
                    />
                );

            case 'text_box_list':
                return (
                    <div className="space-y-2">
                        <Input placeholder={t('custom_fields.preview.item', { count: 1, defaultValue: 'Item 1' })} disabled className="bg-gray-50" />
                        <Input placeholder={t('custom_fields.preview.item', { count: 2, defaultValue: 'Item 2' })} disabled className="bg-gray-50" />
                    </div>
                );

            case 'number':
                return (
                    <Input
                        type="number"
                        placeholder={displayPlaceholder || "0"}
                        disabled
                        className="bg-gray-50"
                    />
                );

            case 'phone':
                return (
                    <Input
                        type="tel"
                        placeholder={displayPlaceholder || "+1 (555) 000-0000"}
                        disabled
                        className="bg-gray-50"
                    />
                );

            case 'monetary':
                return (
                    <div className="flex">
                        <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-100 text-gray-500">
                            $
                        </span>
                        <Input
                            type="number"
                            placeholder={displayPlaceholder || "0.00"}
                            disabled
                            className="rounded-l-none bg-gray-50"
                        />
                    </div>
                );

            case 'dropdown_single':
                return (
                    <Select disabled>
                        <SelectTrigger className="bg-gray-50 w-full">
                            <SelectValue placeholder={displayPlaceholder || t('custom_fields.preview.select_option')} />
                        </SelectTrigger>
                        <SelectContent>
                            {options.length > 0 ? (
                                options.map((opt, idx) => (
                                    <SelectItem key={idx} value={opt.name}>
                                        {opt.name}
                                    </SelectItem>
                                ))
                            ) : (
                                <SelectItem value="option1">{t('custom_fields.preview.option', { count: 1, defaultValue: 'Option 1' })}</SelectItem>
                            )}
                        </SelectContent>
                    </Select>
                );

            case 'dropdown_multiple':
                return (
                    <div className="space-y-2">
                        {options.length > 0 ? (
                            options.slice(0, 3).map((opt, idx) => (
                                <div key={idx} className="flex items-center space-x-2">
                                    <Checkbox id={`preview-${idx}`} disabled />
                                    <Label htmlFor={`preview-${idx}`} className="text-sm font-normal">
                                        {opt.name}
                                    </Label>
                                </div>
                            ))
                        ) : (
                            <>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="preview-1" disabled />
                                    <Label htmlFor="preview-1" className="text-sm font-normal">
                                        {t('custom_fields.preview.option', { count: 1, defaultValue: 'Option 1' })}
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <Checkbox id="preview-2" disabled />
                                    <Label htmlFor="preview-2" className="text-sm font-normal">
                                        {t('custom_fields.preview.option', { count: 2, defaultValue: 'Option 2' })}
                                    </Label>
                                </div>
                            </>
                        )}
                    </div>
                );

            case 'radio_select':
                return (
                    <RadioGroup disabled>
                        {options.length > 0 ? (
                            options.slice(0, 3).map((opt, idx) => (
                                <div key={idx} className="flex items-center space-x-2">
                                    <RadioGroupItem value={opt.name} id={`radio-${idx}`} disabled />
                                    <Label htmlFor={`radio-${idx}`} className="text-sm font-normal">
                                        {opt.name}
                                    </Label>
                                </div>
                            ))
                        ) : (
                            <>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="option1" id="radio-1" disabled />
                                    <Label htmlFor="radio-1" className="text-sm font-normal">
                                        {t('custom_fields.preview.option', { count: 1, defaultValue: 'Option 1' })}
                                    </Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="option2" id="radio-2" disabled />
                                    <Label htmlFor="radio-2" className="text-sm font-normal">
                                        {t('custom_fields.preview.option', { count: 2, defaultValue: 'Option 2' })}
                                    </Label>
                                </div>
                            </>
                        )}
                    </RadioGroup>
                );

            case 'checkbox':
                return (
                    <div className="flex items-center space-x-2">
                        <Checkbox id="checkbox-preview" disabled />
                        <Label htmlFor="checkbox-preview" className="text-sm font-normal">
                            {displayPlaceholder || t('custom_fields.preview.checkbox_label')}
                        </Label>
                    </div>
                );

            case 'date_picker':
                return (
                    <div className="border rounded-md p-3 bg-gray-50">
                        <Calendar
                            mode="single"
                            disabled
                            className="pointer-events-none opacity-60"
                        />
                    </div>
                );

            case 'file_upload':
                return (
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center bg-gray-50">
                        <div className="text-gray-400">
                            <svg
                                className="mx-auto h-12 w-12 mb-3"
                                stroke="currentColor"
                                fill="none"
                                viewBox="0 0 48 48"
                            >
                                <path
                                    d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                                    strokeWidth={2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                            <p className="text-sm">{t('custom_fields.preview.file_upload_help')}</p>
                        </div>
                    </div>
                );

            case 'signature':
                return (
                    <div className="border-2 border-gray-300 rounded-lg p-6 bg-gray-50">
                        <div className="text-center text-gray-400">
                            <svg
                                className="mx-auto h-12 w-12 mb-3"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                                />
                            </svg>
                            <p className="text-sm">{t('custom_fields.preview.signature_help')}</p>
                        </div>
                    </div>
                );

            default:
                return (
                    <div className="text-gray-400 text-sm">
                        {t('custom_fields.preview.no_preview')}
                    </div>
                );
        }
    };

    return (
        <div className="space-y-2">
            <Label className="text-sm font-medium">{displayLabel}</Label>
            {renderPreview()}
        </div>
    );
}