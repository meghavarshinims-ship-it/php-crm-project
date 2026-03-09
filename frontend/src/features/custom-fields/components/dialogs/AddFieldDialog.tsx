// src/features/custom-fields/components/dialogs/AddFieldDialog.tsx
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FIELD_TYPES, OBJECTS } from '../../constants/field-types.constants';
import { AddFolderDialog } from './AddFolderDialog';
import { CreateFieldDto, FieldType, FieldOption, CreateFolderFieldDto, Folder } from '../../types/custom-fields.types';
import { useCustomFieldMutations } from '../../hooks/useCustomFieldMutations';
import { useFolders } from '../../hooks/useFolders';
import { Plus, GripVertical, Trash2, AlertCircle } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface AddFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedFolder?: Folder;
}

interface ExtendedCreateFieldDto extends CreateFieldDto {
  deletable?: boolean;
}

export function AddFieldDialog({ open, onOpenChange, selectedFolder }: AddFieldDialogProps) {
  const { t } = useTranslation();
  const { create } = useCustomFieldMutations();
  const [isAddFolderOpen, setAddFolderOpen] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ExtendedCreateFieldDto>({
    defaultValues: {
      deletable: true,
      field_type: 'single_line'
    }
  });

  useEffect(() => {
    if (open && selectedFolder) {
      setValue('object', selectedFolder.type);
      setValue('folder_id', String(selectedFolder.id));
    }
  }, [open, selectedFolder, setValue]);

  const selectedType = watch('field_type');
  const selectedObject = watch('object');
  const { data: foldersData } = useFolders(1, { type: selectedObject }, { enabled: !!selectedObject });
  const folders = foldersData as Folder[] | undefined;

  // Reset folder selection when object (module) changes
  useEffect(() => {
    // If object changes and it's not the one from the selectedFolder prop, reset folder_id
    if (selectedObject && (!selectedFolder || selectedObject !== selectedFolder.type)) {
      setValue('folder_id', '', { shouldValidate: true });
    }
  }, [selectedObject, setValue, selectedFolder]);

  const [options, setOptions] = useState<FieldOption[]>([]);

  const handleClose = () => {
    setOptions([]);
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

  const onSubmit = async (data: CreateFieldDto) => {
    const trimmedFieldName = data.field_name?.trim();
    const trimmedPlaceholder = data.placeholder?.trim();

    const folderId = data.folder_id ? Number(data.folder_id) : folders?.[0]?.id;

    if (!folderId) {
      return;
    }

    const needsOptions = ['dropdown_single', 'dropdown_multiple', 'radio_select'].includes(data.field_type);

    const mapInputType = (type: FieldType): string => {
      switch (type) {
        case 'single_line': return 'text';
        case 'multi_line': return 'textarea';
        case 'dropdown_single':
        case 'dropdown_multiple':
          return 'select';
        case 'radio_select': return 'radio';
        default: return type;
      }
    };

    const payload: CreateFolderFieldDto = {
      custom_folder_id: folderId,
      key: trimmedFieldName.toLowerCase().replace(/\s+/g, '_'),
      label: trimmedFieldName,
      fields: {
        label: trimmedFieldName,
        input_type: mapInputType(data.field_type),
        placeholder: trimmedPlaceholder,
        required: data.is_required || false,
        value: "",
        industry_type: ["homeBuilder"],
        selection_type: data.field_type === 'dropdown_multiple' ? 'multiple' : 'single',
        options: needsOptions ? options.filter(opt => opt.name.trim()).map(o => o.name) : undefined
      },
      sort_order: 0,
      deletable: watch('deletable') !== false
    };

    try {
      await create.mutateAsync(payload);
      handleClose();
    } catch (error) {
      // Error handled by mutation
    }
  };

  const needsOptions = selectedType && ['dropdown_single', 'dropdown_multiple', 'radio_select'].includes(selectedType);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto transition-all duration-300 bg-white sm:max-w-lg p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{t('custom_fields.dialog.new_field')}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          {/* Hidden fields to validate Select values */}
          <input
            type="hidden"
            {...register('field_type', { required: t('custom_fields.dialog.field_type_required') as string })}
          />
          <input
            type="hidden"
            {...register('object', { required: t('custom_fields.dialog.object_required') as string })}
          />
          <input
            type="hidden"
            {...register('folder_id', { required: t('custom_fields.dialog.folder_name_required') as string })}
          />

          {/* Field Name */}
          <div className="space-y-2">
            <Label htmlFor="field_name">{t('custom_fields.form.field_name')} <span className='text-destructive'>*</span></Label>
            <Input
              id="field_name"
              placeholder={t('custom_fields.form.field_name_placeholder')}
              {...register('field_name', {
                required: t('custom_fields.dialog.field_name_required'),
                validate: (v) =>
                  (typeof v === 'string' && v.trim().length > 0) ||
                  (t('custom_fields.dialog.field_name_required') as string),
              })}
              className={`
                          ${errors.field_name ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                        `}
            />
            {errors.field_name && (
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {errors.field_name.message}
              </p>
            )}
          </div>

          {/* Input Type Dropdown */}
          <div className="space-y-2">
            <Label htmlFor="field_type">{t('custom_fields.form.field_type')} <span className='text-destructive'>*</span></Label>
            <Select
              value={selectedType}
              onValueChange={(v) => setValue('field_type', v as FieldType, { shouldValidate: true, shouldDirty: true })}
            >
              <SelectTrigger id="field_type" className={`w-full [&>svg]:!text-black [&>svg]:opacity-100  ${errors.field_type ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}>
                <SelectValue placeholder={t('custom_fields.form.field_type_placeholder')} />
              </SelectTrigger>
              <SelectContent>
                {FIELD_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {t(`custom_fields.field_types.${type.value}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.field_type && (
              <p className="text-xs text-red-500">{errors.field_type.message as string}</p>
            )}
          </div>

          {/* Object Selection */}
          <div className="space-y-2">
            <Label htmlFor="object">{t('custom_fields.form.object')} <span className='text-destructive'>*</span></Label>
            <Select value={selectedObject} onValueChange={(v) => setValue('object', v, { shouldValidate: true, shouldDirty: true })}>
              <SelectTrigger id="object" className={`w-full [&>svg]:!text-black [&>svg]:opacity-100  ${errors.object ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}>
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
            {errors.object && (
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {t('custom_fields.dialog.object_required')}
              </p>
            )}
          </div>

          {/* Folder Selection */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <Label htmlFor="folder_id">{t('custom_fields.table.folder')} <span className='text-destructive'>*</span></Label>
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 text-xs text-blue-600"
                onClick={() => setAddFolderOpen(true)}
              >
                {t('custom_fields.add_folder')}
              </Button>
            </div>
            <Select
              value={watch('folder_id')}
              disabled={!selectedObject}
              onValueChange={(v) => setValue('folder_id', v, { shouldValidate: true, shouldDirty: true })}
            >
              <SelectTrigger id="folder_id" className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                <SelectValue placeholder={t('custom_fields.form.target_folder_placeholder')} />
              </SelectTrigger>
              <SelectContent>
                {folders?.map((folder) => (
                  <SelectItem key={folder.id} value={String(folder.id)}>
                    {folder.fields.label || folder.key}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.folder_id && (
              <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                <AlertCircle className='h-4 w-4' />
                {t('custom_fields.dialog.folder_name_required')}
              </p>
            )}
          </div>

          {/* Placeholder */}
          <div className="space-y-2">
            <Label htmlFor="placeholder">{t('custom_fields.form.placeholder')} <span className='text-destructive'>*</span></Label>
            <Input
              id="placeholder"
              placeholder={t('custom_fields.form.placeholder_placeholder')}
              {...register('placeholder', {
                required: t('custom_fields.dialog.placeholder_required', { defaultValue: 'Placeholder is required' }),
                validate: (v) =>
                  (typeof v === 'string' && v.trim().length > 0) ||
                  (t('custom_fields.dialog.placeholder_required', { defaultValue: 'Placeholder is required' }) as string),
              })}
              className={`
                          ${errors.placeholder ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                        `}
            />
            {errors.placeholder && (
              <p className="text-xs text-red-500">{errors.placeholder.message as string}</p>
            )}
          </div>

          {/* Mandatory Checkbox */}
          <div className="flex items-center space-x-2 py-2">
            <Checkbox
              id="is_required"
              checked={watch('is_required')}
              onCheckedChange={(checked) => setValue('is_required', !!checked)}
            />
            <Label
              htmlFor="is_required"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              {t('custom_fields.form.is_required', { defaultValue: 'Mandatory Field' })}
            </Label>
          </div>

          {/* Options (for dropdown, radio, etc.) */}
          {needsOptions && (
            <div className="space-y-2 pt-2">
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
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-6 border-t">
            <Button type="button" variant="outline" onClick={handleClose}>
              {t('custom_fields.dialog.cancel')}
            </Button>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? t('custom_fields.dialog.saving') : t('custom_fields.dialog.save')}
            </Button>
          </div>
        </form>
      </DialogContent>

      <AddFolderDialog
        open={isAddFolderOpen}
        onOpenChange={setAddFolderOpen}
        defaultType={selectedObject}
      />
    </Dialog>
  );
}
