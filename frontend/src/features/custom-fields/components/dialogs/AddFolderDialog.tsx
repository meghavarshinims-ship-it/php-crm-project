import { useEffect } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
// import { Checkbox } from '@/components/ui/checkbox';
import { OBJECTS } from '../../constants/field-types.constants';
import { CreateFolderDto } from '../../types/custom-fields.types';
import { useFolderMutations } from '../../hooks/useFolders';
import { AlertCircle } from 'lucide-react';

interface AddFolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultType?: string;
}

interface FormValues {
  key: string;
  label: string;
  type: string;
  collapsed: boolean;
  deletable: boolean;
}

export function AddFolderDialog({ open, onOpenChange, defaultType }: AddFolderDialogProps) {
  const { t } = useTranslation();
  const { create } = useFolderMutations();

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    reset,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      collapsed: false,
      deletable: true,
      type: defaultType || '',
    }
  });

  // Ensure 'type' is set if defaultType changes or dialog opens
  useEffect(() => {
    if (open && defaultType) {
      setValue('type', defaultType);
    }
  }, [open, defaultType, setValue]);

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  const onSubmit = async (data: FormValues) => {
    const key = data.key?.trim();
    const label = data.label?.trim();
    const type = data.type?.trim();

    // Extra guard: never allow submit without selecting object/type
    if (!type) {
      setError('type', {
        type: 'required',
        message: t('custom_fields.dialog.object_required'),
      });
      return;
    }
    if (!key) {
      setError('key', {
        type: 'required',
        message: t('custom_fields.dialog.unique_key_required', { defaultValue: 'Unique key is required' }),
      });
      return;
    }
    if (!label) {
      setError('label', {
        type: 'required',
        message: t('custom_fields.dialog.folder_name_required'),
      });
      return;
    }

    // Transform form data to match API structure
    const payload: CreateFolderDto = {
      key,
      type,
      deletable: data.deletable,
      fields: {
        label,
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
      <DialogContent className="sm:max-w-lg p-4 sm:p-6 bg-white">
        <DialogHeader>
          <DialogTitle>{t('custom_fields.dialog.new_folder')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          {/* Hidden field to validate Select value */}
          <input
            type="hidden"
            {...register('type', {
              required: t('custom_fields.dialog.object_required'),
              validate: (v) =>
                (typeof v === 'string' && v.trim().length > 0) ||
                (t('custom_fields.dialog.object_required') as string),
            })}
          />

          {/* Folder Key */}
          <div className="space-y-2">
            <Label htmlFor="key">
              {t('custom_fields.table.unique_key')} <span className='text-destructive'>*</span>
              <span className="text-xs text-gray-500 ml-2">
                (e.g., "general_information")
              </span>
            </Label>
            <Input
              id="key"
              placeholder="Enter Unique Key"
              {...register('key', {
                required: t('custom_fields.dialog.unique_key_required', { defaultValue: 'Unique key is required' }),
                validate: (v) =>
                  (typeof v === 'string' && v.trim().length > 0) ||
                  (t('custom_fields.dialog.unique_key_required', { defaultValue: 'Unique key is required' }) as string),
                pattern: {
                  value: /^[a-z0-9_]+$/,
                  message: t('custom_fields.dialog.unique_key_pattern_error')
                }
              })}
              className={`
                          ${errors.key ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                        `}
            />
            {errors.key && (
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {errors.key.message}
              </p>
            )}
          </div>

          {/* Folder Label */}
          <div className="space-y-2">
            <Label htmlFor="label">
              {t('custom_fields.form.folder_name')} <span className='text-destructive'>*</span>
              {/* <span className="text-xs text-gray-500 ml-2">
                ({t('custom_fields.form.folder_name_placeholder')})
              </span> */}
            </Label>
            <Input
              id="label"
              placeholder={t('custom_fields.form.folder_name_placeholder')}
              {...register('label', {
                required: t('custom_fields.dialog.folder_name_required'),
                validate: (v) =>
                  (typeof v === 'string' && v.trim().length > 0) ||
                  (t('custom_fields.dialog.folder_name_required') as string),
              })}
              className={`
                          ${errors.key ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                        `}
            />
            {errors.label && (
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {errors.label.message}
              </p>
            )}
          </div>

          {/* Object Type Selection */}
          <div className="space-y-2">
            <Label htmlFor="type">{t('custom_fields.form.object')} <span className='text-destructive'>*</span></Label>
            <Select
              value={watch('type')}
              onValueChange={(v) => setValue('type', v, { shouldValidate: true, shouldDirty: true })}
            >
              <SelectTrigger className={`w-full [&>svg]:!text-black [&>svg]:opacity-100 ${errors.type ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''
                }`}>
                <SelectValue placeholder={t('custom_fields.form.object_placeholder')} />
              </SelectTrigger>
              <SelectContent>
                {OBJECTS.map((obj) => (
                  <SelectItem key={obj.value} value={obj.value}>
                    {t(`custom_fields.objects.${obj.value}`, { defaultValue: obj.label })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.type && (
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {t('custom_fields.dialog.object_required')}
              </p>
            )}
          </div>

          {/* Deletable */}
          {/* <div className="flex items-center space-x-2">
            <Checkbox
              id="deletable"
              checked={watch('deletable')}
              onCheckedChange={(checked) => setValue('deletable', checked as boolean)}
            />
            <Label htmlFor="deletable" className="text-sm font-normal">
              {t('custom_fields.form.allow_deletion')}
            </Label>
          </div> */}

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={handleClose}>
              {t('custom_fields.dialog.cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? t('custom_fields.dialog.saving') : t('custom_fields.add_folder')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}