// src/features/custom-fields/components/dialogs/AddFolderDialog.tsx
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
import { OBJECTS } from '../../constants/field-types.constants';
import { CreateFolderDto } from '../../types/custom-fields.types';
import { useFolderMutations } from '../../hooks/useFolders';

interface AddFolderDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AddFolderDialog({ open, onOpenChange }: AddFolderDialogProps) {
    const { create } = useFolderMutations();

    const {
        register,
        handleSubmit,
        setValue,
        reset,
        formState: { errors },
    } = useForm<CreateFolderDto>();

    const handleClose = () => {
        reset();
        onOpenChange(false);
    };

    const onSubmit = async (data: CreateFolderDto) => {
        try {
            await create.mutateAsync(data);
            handleClose();
        } catch (error) {
            // Error handled by mutation
        }
    };

    return (
        <Dialog open={open} onOpenChange={handleClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>New Custom Field Folder</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
                    {/* Folder Name */}
                    <div className="space-y-2">
                        <Label htmlFor="folder_name">Folder Name *</Label>
                        <Input
                            id="folder_name"
                            placeholder="Enter folder name"
                            {...register('folder_name', { required: 'Folder name is required' })}
                        />
                        {errors.folder_name && (
                            <p className="text-sm text-red-500">{errors.folder_name.message}</p>
                        )}
                    </div>

                    {/* Object Selection */}
                    <div className="space-y-2">
                        <Label htmlFor="object">Select Object *</Label>
                        <Select onValueChange={(v) => setValue('object', v)}>
                            <SelectTrigger className='w-full'>
                                <SelectValue placeholder="Contact" />
                            </SelectTrigger>
                            <SelectContent>
                                {OBJECTS.map((obj) => (
                                    <SelectItem key={obj.value} value={obj.value}>
                                        {obj.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {errors.object && (
                            <p className="text-sm text-red-500">{errors.object.message}</p>
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-2 pt-4">
                        <Button type="button" variant="outline" onClick={handleClose}>
                            Back
                        </Button>
                        <Button type="submit" disabled={create.isPending}>
                            {create.isPending ? 'Saving...' : 'Save'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}