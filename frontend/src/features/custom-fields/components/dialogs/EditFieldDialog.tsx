// src/features/custom-fields/components/dialogs/EditFieldDialog.tsx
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
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { FIELD_TYPES, OBJECTS } from '../../constants/field-types.constants';
import { CustomField, UpdateFieldDto, FieldOption } from '../../types/custom-fields.types';
import { useCustomFieldMutations } from '../../hooks/useCustomFieldMutations';
import { GripVertical, Trash2, Plus } from 'lucide-react';

interface EditFieldDialogProps {
    field: CustomField;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditFieldDialog({ field, open, onOpenChange }: EditFieldDialogProps) {
    const { update, remove, restore } = useCustomFieldMutations();
    const [options, setOptions] = useState<FieldOption[]>([]);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        reset,
        formState: { errors },
    } = useForm<UpdateFieldDto>({
        defaultValues: {
            field_name: field.field_name,
            object: field.object,
            placeholder: field.placeholder,
            allow_custom_values: field.allow_custom_values,
        },
    });

    useEffect(() => {
        if (field.options) {
            setOptions(field.options);
        }
    }, [field]);

    const handleClose = () => {
        reset();
        onOpenChange(false);
    };

    const handleAddOption = () => {
        setOptions([...options, { name: '' }]);
    };

    const handleRemoveOption = (index: number) => {
        setOptions(options.filter((_, i) => i !== index));
    };

    const handleOptionChange = (index: number, value: string) => {
        const newOptions = [...options];
        newOptions[index].name = value;
        setOptions(newOptions);
    };

    const onSubmit = async (data: UpdateFieldDto) => {
        const needsOptions = ['dropdown_single', 'dropdown_multiple', 'radio_select'].includes(field.field_type);

        const payload: UpdateFieldDto = {
            ...data,
            id: field.id,
            options: needsOptions ? options.filter(opt => opt.name.trim()) : undefined,
        };

        try {
            await update.mutateAsync(payload);
            handleClose();
        } catch (error) {
            // Error handled by mutation
        }
    };

    const handleDelete = async () => {
        try {
            await remove.mutateAsync(field.id);
            setShowDeleteConfirm(false);
            handleClose();
        } catch (error) {
            // Error handled by mutation
        }
    };

    const handleRestore = async () => {
        try {
            await restore.mutateAsync(field.id);
            handleClose();
        } catch (error) {
            // Error handled by mutation
        }
    };

    const needsOptions = ['dropdown_single', 'dropdown_multiple', 'radio_select'].includes(field.field_type);

    return (
        <>
            <Dialog open={open} onOpenChange={handleClose}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit Custom Field</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
                        {/* Field Type Badge (Read-only) */}
                        <div className="bg-[var(--crm-btn-color)] text-white px-4 py-2 rounded-md text-center">
                            {FIELD_TYPES.find(ft => ft.value === field.field_type)?.label}
                        </div>

                        {/* Field Name */}
                        <div className="space-y-2">
                            <Label htmlFor="field_name">Field Name *</Label>
                            <Input
                                id="field_name"
                                placeholder="Enter field name"
                                {...register('field_name', { required: 'Field name is required' })}
                            />
                            {errors.field_name && (
                                <p className="text-sm text-red-500">{errors.field_name.message}</p>
                            )}
                        </div>

                        {/* Object Selection (Read-only in edit mode) */}
                        <div className="space-y-2">
                            <Label>Object</Label>
                            <Input value={field.object} disabled className="capitalize" />
                        </div>

                        {/* Group/Folder */}
                        <div className="space-y-2">
                            <Label htmlFor="group">Group</Label>
                            <Input
                                id="group"
                                placeholder="Enter group name"
                                {...register('group')}
                            />
                        </div>

                        {/* Placeholder */}
                        <div className="space-y-2">
                            <Label htmlFor="placeholder">Placeholder</Label>
                            <Input
                                id="placeholder"
                                placeholder="Enter placeholder text"
                                {...register('placeholder')}
                            />
                        </div>

                        {/* Options (for dropdown, radio, etc.) */}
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
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {options.map((option, index) => (
                                        <div key={index} className="flex items-center gap-2">
                                            <GripVertical className="h-4 w-4 text-gray-400" />
                                            <Input
                                                placeholder="Option name"
                                                value={option.name}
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

                                {/* Allow Custom Values */}
                                <div className="flex items-center space-x-2 pt-2">
                                    <Checkbox
                                        id="allow_custom"
                                        checked={watch('allow_custom_values')}
                                        onCheckedChange={(checked) => setValue('allow_custom_values', checked as boolean)}
                                    />
                                    <Label htmlFor="allow_custom" className="text-sm font-normal">
                                        Allow custom values
                                    </Label>
                                </div>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div className="flex justify-between pt-4">
                            <div>
                                {field.is_deleted ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={handleRestore}
                                        disabled={restore.isPending}
                                    >
                                        {restore.isPending ? 'Restoring...' : 'Restore'}
                                    </Button>
                                ) : (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        onClick={() => setShowDeleteConfirm(true)}
                                    >
                                        Delete
                                    </Button>
                                )}
                            </div>
                            <div className="flex gap-2">
                                <Button type="button" variant="outline" onClick={handleClose}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={update.isPending}>
                                    {update.isPending ? 'Saving...' : 'Save'}
                                </Button>
                            </div>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will delete the custom field "{field.field_name}". You can restore it from the Deleted Fields tab.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            className="bg-red-500 hover:bg-red-600"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}