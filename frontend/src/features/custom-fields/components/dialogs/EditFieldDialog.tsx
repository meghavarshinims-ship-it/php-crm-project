import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { useCustomFieldMutations } from '../../hooks/useCustomFieldMutations';
import { useEditFieldStore } from '../../store/edit-field.store';
import { Plus, GripVertical, Trash2, AlertCircle } from 'lucide-react';

export function EditFieldDialog() {
    const { t } = useTranslation();
    const { editingField, open, setOpen, setEditingField } = useEditFieldStore();
    const { update } = useCustomFieldMutations();

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        reset,
        formState: { errors },
    } = useForm<any>();

    const [options, setOptions] = useState<string[]>([]);

    useEffect(() => {
        if (editingField) {
            setValue('label', editingField.label);
            setValue('key', editingField.key);
            // Assuming structure from JSON provided
            if (editingField.fields) {
                setValue('placeholder', editingField.fields.placeholder);
                setValue('required', editingField.fields.required);
                const fieldOpts = editingField.fields.options || [];
                // Ensure options are strings
                setOptions(fieldOpts.map((o: any) => typeof o === 'string' ? o : o.name || ''));
            } else {
                // Legacy structure fallback
                setValue('placeholder', editingField.placeholder);
            }
            // Set deletable value from custom_folder.deletable
            setValue('deletable', editingField.custom_folder?.deletable !== false);
        }
    }, [editingField, setValue]);

    // Reset and populate form when dialog opens
    useEffect(() => {
        if (open && editingField) {
            // Reset form first
            reset();

            // Then populate with current field data
            setValue('label', editingField.label);
            setValue('key', editingField.key);

            if (editingField.fields) {
                setValue('placeholder', editingField.fields.placeholder);
                setValue('required', editingField.fields.required);
                const fieldOpts = editingField.fields.options || [];
                setOptions(fieldOpts.map((o: any) => typeof o === 'string' ? o : o.name || ''));
            } else {
                setValue('placeholder', editingField.placeholder);
                setOptions([]);
            }
        }
    }, [open, editingField, setValue, reset]);

    const handleClose = () => {
        setOpen(false);
        // Don't reset form or clear editingField here - keep data for reopening
    };

    const handleAddOption = () => {
        setOptions([...options, '']);
    };

    const handleRemoveOption = (index: number) => {
        setOptions(options.filter((_, i) => i !== index));
    };

    const handleOptionChange = (index: number, value: string) => {
        const newOptions = [...options];
        newOptions[index] = value;
        setOptions(newOptions);
    };


    const onSubmit = async (data: any) => {
        if (!editingField) return;

        const trimmedLabel = (data.label ?? '').toString().trim();
        const trimmedPlaceholder = (data.placeholder ?? '').toString().trim();

        const inputType = editingField.fields?.input_type || 'text';
        const needsOptions = ['select', 'radio', 'checkbox'].includes(inputType);

        // Construct update payload with deletable property
        const payload = {
            id: editingField.id, // Using string or number ID
            label: trimmedLabel,
            fields: {
                ...editingField.fields,
                label: trimmedLabel,
                placeholder: trimmedPlaceholder,
                required: data.required,
                options: needsOptions ? options.filter(opt => opt.trim()) : undefined
            },
            deletable: data.deletable !== false // Include deletable status
        };

        try {
            await update.mutateAsync(payload as any);
            // Clear the editing field and reset form after successful save
            setEditingField(null);
            reset();
            setOptions([]);
            handleClose();
        } catch (error) {
            // Error handled by mutation
        }
    };

    if (!editingField) return null;

    const inputType = editingField.fields?.input_type || 'text';
    const needsOptions = ['select', 'radio', 'checkbox', 'dropdown_single', 'radio_select'].includes(inputType)
        || (editingField.field_type && ['dropdown_single', 'radio_select'].includes(editingField.field_type)); // Legacy check

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg bg-white">
                <DialogHeader>
                    <DialogTitle>{t('custom_fields.edit_field')}</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">

                    {/* Field Label */}
                    <div className="space-y-2">
                        <Label htmlFor="edit-label">{t('custom_fields.form.field_label')} <span className='text-destructive'>*</span></Label>
                        <Input
                            id="edit-label"
                            placeholder={t('custom_fields.form.field_name_placeholder')}
                            {...register('label', {
                                required: t('custom_fields.dialog.label_required'),
                                validate: (v: any) =>
                                    (typeof v === 'string' && v.trim().length > 0) ||
                                    (t('custom_fields.dialog.label_required') as string),
                            })}
                            className={`
                                        ${errors.label ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                                    `}
                        />
                        {errors.label && (
                            <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                <AlertCircle className='h-4 w-4' />
                                {errors.label.message as string}
                            </p>
                        )}
                    </div>

                    {/* Read-only Key */}
                    <div className="space-y-2">
                        <Label htmlFor="edit-key">{t('custom_fields.form.field_key_readonly')}</Label>
                        <Input
                            id="edit-key"
                            disabled
                            value={editingField.key || editingField.field_name}
                            className="bg-gray-100 cursor-not-allowed"
                        />
                    </div>

                    {/* Placeholder */}
                    <div className="space-y-2">
                        <Label htmlFor="edit-placeholder">{t('custom_fields.form.placeholder')}  <span className='text-destructive'>*</span></Label>
                        <Input
                            id="edit-placeholder"
                            {...register('placeholder', {
                                required: t('custom_fields.dialog.placeholder_required', { defaultValue: 'Placeholder is required' }),
                                validate: (v: any) =>
                                    (typeof v === 'string' && v.trim().length > 0) ||
                                    (t('custom_fields.dialog.placeholder_required', { defaultValue: 'Placeholder is required' }) as string),
                            })}
                            placeholder={t('custom_fields.form.placeholder_placeholder')}
                            className={`
                                        ${errors.placeholder ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                                    `}
                        />
                        {errors.placeholder && (
                            <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                <AlertCircle className='h-4 w-4' />
                                {errors.placeholder.message as string}
                            </p>
                        )}
                    </div>

                    {/* Options */}
                    {needsOptions && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>{t('custom_fields.form.options')}</Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleAddOption}
                                >
                                    <Plus className="h-4 w-4 mr-1" />
                                    {t('custom_fields.form.add_option')}
                                </Button>
                            </div>
                            <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-2">
                                {options.map((option, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                        <GripVertical className="h-4 w-4 text-gray-400" />
                                        <Input
                                            placeholder={t('custom_fields.form.option_name')}
                                            value={option}
                                            onChange={(e) => handleOptionChange(index, e.target.value)}
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleRemoveOption(index)}
                                        >
                                            <Trash2 className="h-4 w-4 text-red-500" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}


                    {/* Required Checkbox */}
                    <div className="flex items-center space-x-2 pt-2">
                        <Checkbox
                            id="edit-required"
                            checked={watch('required')}
                            onCheckedChange={(checked) => setValue('required', checked as boolean)}
                        />
                        <Label htmlFor="edit-required" className="text-sm font-normal">
                            {t('custom_fields.form.required_field')}
                        </Label>
                    </div>

                    {/* Deletable Checkbox */}
                    {/* <div className="flex items-center space-x-2">
                        <Checkbox
                            id="edit-deletable"
                            checked={watch('deletable') !== false}
                            onCheckedChange={(checked) => setValue('deletable', checked as boolean, { shouldDirty: true })}
                        />
                        <Label htmlFor="edit-deletable" className="text-sm font-normal">
                            {t('custom_fields.form.allow_deletion')}
                        </Label>
                    </div> */}

                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={handleClose}>{t('custom_fields.dialog.cancel')}</Button>
                        <Button type="submit" disabled={update.isPending}>
                            {update.isPending ? t('custom_fields.dialog.saving') : t('custom_fields.dialog.save_changes')}
                        </Button>
                    </div>

                </form>
            </DialogContent>
        </Dialog>
    );
}