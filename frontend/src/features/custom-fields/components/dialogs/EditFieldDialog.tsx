import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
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
import { Plus, GripVertical, Trash2 } from 'lucide-react';

export function EditFieldDialog() {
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
            // ✅ NEW: Set deletable value from custom_folder.deletable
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

        const inputType = editingField.fields?.input_type || 'text';
        const needsOptions = ['select', 'radio', 'checkbox'].includes(inputType);

        // ✅ UPDATED: Construct update payload with deletable property
        // Assuming we can update basic props
        const payload = {
            id: editingField.id, // Using string or number ID
            label: data.label,
            // key: data.key, // Key might not be editable
            fields: {
                ...editingField.fields,
                label: data.label,
                placeholder: data.placeholder,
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
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Edit Custom Field</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 py-4">

                    {/* Field Label */}
                    <div className="space-y-2">
                        <Label htmlFor="edit-label">Field Label</Label>
                        <Input
                            id="edit-label"
                            {...register('label', { required: 'Label is required' })}
                        />
                        {errors.label && (
                            <p className="text-sm text-red-500">{errors.label.message as string}</p>
                        )}
                    </div>

                    {/* Read-only Key */}
                    <div className="space-y-2">
                        <Label htmlFor="edit-key">Field Key (Read-only)</Label>
                        <Input
                            id="edit-key"
                            disabled
                            value={editingField.key || editingField.field_name}
                            className="bg-gray-100 cursor-not-allowed"
                        />
                    </div>

                    {/* Placeholder */}
                    <div className="space-y-2">
                        <Label htmlFor="edit-placeholder">Placeholder</Label>
                        <Input
                            id="edit-placeholder"
                            {...register('placeholder')}
                        />
                    </div>

                    {/* Options */}
                    {needsOptions && (
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <Label>Options</Label>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleAddOption}
                                >
                                    <Plus className="h-4 w-4 mr-1" />
                                    Add Option
                                </Button>
                            </div>
                            <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-2">
                                {options.map((option, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                        <GripVertical className="h-4 w-4 text-gray-400" />
                                        <Input
                                            placeholder="Option name"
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
                            Required Field
                        </Label>
                    </div>

                    {/* ✅ NEW: Deletable Checkbox */}
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="edit-deletable"
                            checked={watch('deletable') !== false}
                            onCheckedChange={(checked) => setValue('deletable', checked as boolean, { shouldDirty: true })}
                        />
                        <Label htmlFor="edit-deletable" className="text-sm font-normal">
                            Allow deletion (custom folder)
                        </Label>
                    </div>

                    <div className="flex justify-end gap-2 pt-4 border-t">
                        <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
                        <Button type="submit" disabled={update.isPending}>
                            {update.isPending ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>

                </form>
            </DialogContent>
        </Dialog>
    );
}