import { useEffect } from 'react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
// import { Checkbox } from '@/components/ui/checkbox';
import { OBJECTS } from '../../constants/field-types.constants';
import { Folder, UpdateFolderDto } from '../../types/custom-fields.types';
import { useFolderMutations } from '../../hooks/useFolders';

interface EditFolderDialogProps {
    folder: Folder;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

interface FormValues {
    label: string;
    type: string;
    collapsed: boolean;
    deletable: boolean;
}

export function EditFolderDialog({ folder, open, onOpenChange }: EditFolderDialogProps) {
    const { update } = useFolderMutations();

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        reset,
        formState: { errors, isDirty },
    } = useForm<FormValues>({
        defaultValues: {
            label: '',
            type: '',
            collapsed: false,
            deletable: true,
        }
    });

    useEffect(() => {
        if (folder) {
            reset({
                label: folder.fields.label || folder.key,
                type: folder.type,
                collapsed: folder.fields.collapsed || false,
                deletable: folder.deletable,
            });
        }
    }, [folder, reset]);

    const handleClose = () => {
        reset();
        onOpenChange(false);
    };

    const onSubmit = async (data: FormValues) => {
        if (!isDirty) {
            handleClose();
            return;
        }

        // Transform form data to match API structure
        const payload: UpdateFolderDto = {
            id: folder.id,
            key: folder.key, // Key usually doesn't change, but required by DTO? Or just ID. Check API.
            type: data.type,
            deletable: data.deletable,
            fields: {
                ...folder.fields,
                label: data.label,
                collapsed: data.collapsed,
            }
        };

        try {
            await update.mutateAsync(payload);
            handleClose();
        } catch (error) {
            // Error handled by mutation
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Edit Custom Folder</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">

                    {/* Folder Key (Read Only) */}
                    <div className="space-y-2">
                        <Label htmlFor="key" className="text-gray-500">Folder Key</Label>
                        <Input
                            id="key"
                            value={folder.key}
                            disabled
                            className="bg-gray-100"
                        />
                    </div>

                    {/* Folder Label */}
                    <div className="space-y-2">
                        <Label htmlFor="label">
                            Folder Label *
                            <span className="text-xs text-gray-500 ml-2">
                                (Display name)
                            </span>
                        </Label>
                        <Input
                            id="label"
                            placeholder="General Information"
                            {...register('label', { required: 'Folder label is required' })}
                        />
                        {errors.label && (
                            <p className="text-sm text-red-500">{errors.label.message}</p>
                        )}
                    </div>

                    {/* Object Type Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="type">Object Type *</Label>
                        <Select
                            onValueChange={(v) => setValue('type', v, { shouldDirty: true })}
                            defaultValue={folder.type}
                            value={watch('type')}
                        >
                            <SelectTrigger className='w-full'>
                                <SelectValue placeholder="Select object type" />
                            </SelectTrigger>
                            <SelectContent>
                                {OBJECTS.map((obj) => (
                                    <SelectItem key={obj.value} value={obj.value}>
                                        {obj.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.type && (
                            <p className="text-sm text-red-500">{errors.type.message}</p>
                        )}
                    </div>

                    {/* Collapsed */}
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="collapsed"
                            checked={watch('collapsed')}
                            onCheckedChange={(checked) => setValue('collapsed', checked as boolean, { shouldDirty: true })}
                        />
                        <Label htmlFor="collapsed" className="text-sm font-normal">
                            Start collapsed by default
                        </Label>
                    </div>

                    {/* Deletable */}
                    {/* <div className="flex items-center space-x-2">
                        <Checkbox
                            id="deletable"
                            checked={watch('deletable')}
                            onCheckedChange={(checked) => setValue('deletable', checked as boolean, { shouldDirty: true })}
                        />
                        <Label htmlFor="deletable" className="text-sm font-normal">
                            Allow deletion (custom folder)
                        </Label>
                    </div> */}

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={handleClose}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={update.isPending}>
                            {update.isPending ? 'Updating...' : 'Update Folder'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
