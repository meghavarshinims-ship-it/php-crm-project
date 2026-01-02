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
import { Checkbox } from '@/components/ui/checkbox';
import { OBJECTS } from '../../constants/field-types.constants';
import { CreateFolderDto } from '../../types/custom-fields.types';
import { useFolderMutations } from '../../hooks/useFolders';

interface AddFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface FormValues {
  key: string;
  label: string;
  type: string;
  collapsed: boolean;
  deletable: boolean;
}

export function AddFolderDialog({ open, onOpenChange }: AddFolderDialogProps) {
  const { create } = useFolderMutations();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      collapsed: false,
      deletable: true,
    }
  });

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  const onSubmit = async (data: FormValues) => {
    // Transform form data to match API structure
    const payload: CreateFolderDto = {
      key: data.key,
      type: data.type,
      deletable: data.deletable,
      fields: {
        label: data.label,
        collapsed: data.collapsed,
        industry_type: [],
      }
    };

    try {
      await create.mutateAsync(payload);
      handleClose();
    } catch (error) {
      // Error handled by mutation
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Custom Folder</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          {/* Folder Key */}
          <div className="space-y-2">
            <Label htmlFor="key">
              Folder Key *
              <span className="text-xs text-gray-500 ml-2">
                (Unique identifier, e.g., "general_information")
              </span>
            </Label>
            <Input
              id="key"
              placeholder="general_information"
              {...register('key', { 
                required: 'Folder key is required',
                pattern: {
                  value: /^[a-z0-9_]+$/,
                  message: 'Only lowercase letters, numbers, and underscores allowed'
                }
              })}
            />
            {errors.key && (
              <p className="text-sm text-red-500">{errors.key.message}</p>
            )}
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
            <Select onValueChange={(v) => setValue('type', v)}>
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
          {/* <div className="flex items-center space-x-2">
            <Checkbox
              id="collapsed"
              checked={watch('collapsed')}
              onCheckedChange={(checked) => setValue('collapsed', checked as boolean)}
            />
            <Label htmlFor="collapsed" className="text-sm font-normal">
              Start collapsed by default
            </Label>
          </div> */}

          {/* Deletable */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="deletable"
              checked={watch('deletable')}
              onCheckedChange={(checked) => setValue('deletable', checked as boolean)}
            />
            <Label htmlFor="deletable" className="text-sm font-normal">
              Allow deletion (custom folder)
            </Label>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? 'Creating...' : 'Create Folder'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}