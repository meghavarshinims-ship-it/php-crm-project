// src/features/custom-fields/components/dialogs/AddFieldDialog.tsx
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FIELD_TYPES, OBJECTS } from '../../constants/field-types.constants';
import { AddFolderDialog } from './AddFolderDialog';
import { CreateFieldDto, FieldType, FieldOption, CreateFolderFieldDto, Folder } from '../../types/custom-fields.types';
import { useCustomFieldMutations } from '../../hooks/useCustomFieldMutations';
import { useFolders } from '../../hooks/useFolders';
import { Plus, GripVertical, Trash2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { useCustomFieldsStore } from '../../store/custom-fields.store';
import { FieldPreview } from '../field-types/FieldPreview';

interface AddFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedFolder?: Folder;
}

// Extended CreateFieldDto to include deletable property
interface ExtendedCreateFieldDto extends CreateFieldDto {
  deletable?: boolean;
}

export function AddFieldDialog({ open, onOpenChange }: AddFieldDialogProps) {
  const { t } = useTranslation();
  const [step, setStep] = useState<'type' | 'config'>('type');
  const [selectedType, setSelectedType] = useState<FieldType | null>(null);
  const { create } = useCustomFieldMutations();
  const { activeAddFieldTab, setActiveAddFieldTab } = useCustomFieldsStore();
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
      deletable: true // Default to allow deletion
    }
  });

  const selectedObject = watch('object');
  const { data: foldersData } = useFolders(1, { object: selectedObject }, { enabled: !!selectedObject });
  const folders = foldersData as Folder[] | undefined;

  const [options, setOptions] = useState<FieldOption[]>([]);

  const handleClose = () => {
    setStep('type');
    setSelectedType(null);
    setOptions([]);
    reset();
    onOpenChange(false);
  };

  const handleTypeSelect = (type: FieldType) => {
    setSelectedType(type);
    setValue('field_type', type);
    setStep('config');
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
    const folderId = data.folder_id ? Number(data.folder_id) : folders?.[0]?.id;

    if (!folderId) {
      console.error('No folder selected');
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
      key: data.field_name.toLowerCase().replace(/\s+/g, '_'),
      label: data.field_name,
      fields: {
        label: data.field_name,
        input_type: mapInputType(data.field_type),
        placeholder: data.placeholder,
        required: data.is_required || false,
        value: "",
        industry_type: ["homeBuilder"], // Default as per request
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

  const renderFieldTypeSelector = () => {
    const categories = [
      { key: 'text_input', label: t('custom_fields.field_types.text_input') },
      { key: 'values', label: t('custom_fields.field_types.values') },
      { key: 'choosing_options', label: t('custom_fields.field_types.choosing_options') },
      // { key: 'others', label: t('custom_fields.field_types.others') },
    ];

    return (
      <Tabs value={activeAddFieldTab} onValueChange={setActiveAddFieldTab} className="w-full">
        <TabsList className="flex justify-center gap-6 bg-transparent p-0 rounded-r-none rounded-l-none w-full">
          {categories.map((cat) => (
            <TabsTrigger key={cat.key} value={cat.key}
              className="relative pb-2 text-base font-medium data-[state=active]:text-(--crm-btn-color) px-4 text-gray-600 
              after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-[#5D5BD4] after:scale-x-0 
              data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-white py-3"
            >
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map((cat) => (
          <TabsContent key={cat.key} value={cat.key} className="space-y-3 mt-4 min-h-[200px]">
            <div className="grid grid-cols-3 gap-3">
              {FIELD_TYPES.filter(ft => ft.category === cat.key).map((fieldType) => (
                <Button
                  key={fieldType.value}
                  variant="outline"
                  className="h-20 flex flex-col items-center justify-center hover:bg-[var(--crm-btn-color)] hover:text-white transition-all"
                  onClick={() => handleTypeSelect(fieldType.value)}
                >
                  <span className="text-sm font-medium">{t(`custom_fields.field_types.${fieldType.value}`)}</span>
                </Button>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    );
  };

  const renderConfigForm = () => {
    const needsOptions = selectedType && ['dropdown_single', 'dropdown_multiple', 'radio_select'].includes(selectedType);

    return (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            {/* Field Type Badge */}
            <div className="bg-gray-600 text-white px-4 py-2 rounded-md text-center">
              {t(`custom_fields.field_types.${selectedType}`)}
            </div>

            {/* Field Name */}
            <div className="space-y-2">
              <Label htmlFor="field_name">{t('custom_fields.form.field_name')} <span className='text-destructive -ml-1.5'>*</span></Label>
              <Input
                id="field_name"
                placeholder={t('custom_fields.form.field_name_placeholder')}
                {...register('field_name', { required: t('custom_fields.dialog.field_name_required') })}
              />
              {errors.field_name && (
                <p className="text-xs text-red-500">{errors.field_name.message}</p>
              )}
            </div>

            {/* Object Selection */}
            <div className="space-y-2">
              <Label htmlFor="object">{t('custom_fields.form.object')} <span className='text-destructive -ml-1.5'>*</span></Label>
              <Select onValueChange={(v) => setValue('object', v)}>
                <SelectTrigger className='w-full'>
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
                <p className="text-xs text-red-500">{t('custom_fields.dialog.object_required')}</p>
              )}
            </div>

            {/* Folder Selection */}
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="folder_id">{t('custom_fields.table.folder')} <span className='text-destructive -ml-1.5'>*</span></Label>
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
                disabled={!selectedObject}
                onValueChange={(v) => setValue('folder_id', v)}
              >
                <SelectTrigger className='w-full'>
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
                <p className="text-xs text-red-500">{t('custom_fields.dialog.folder_name_required')}</p>
              )}
            </div>

            {/* Placeholder */}
            <div className="space-y-2">
              <Label htmlFor="placeholder">{t('custom_fields.form.placeholder')}</Label>
              <Input
                id="placeholder"
                placeholder={t('custom_fields.form.placeholder_placeholder')}
                {...register('placeholder')}
              />
            </div>

            {/* Deletable Checkbox */}
            {/* <div className="flex items-center space-x-2">
              <Checkbox
                id="deletable"
                checked={watch('deletable') !== false}
                onCheckedChange={(checked) => setValue('deletable', checked as boolean, { shouldDirty: true })}
              />
              <Label htmlFor="deletable" className="text-sm font-normal">
                {t('custom_fields.form.allow_deletion')}
              </Label>
            </div> */}

            {/* Options (for dropdown, radio, etc.) */}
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
                <div className="space-y-2 max-h-48 overflow-y-auto">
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

                {/* Allow Custom Values */}
                <div className="flex items-center space-x-2 pt-2">
                  <Checkbox
                    id="allow_custom"
                    checked={watch('allow_custom_values')}
                    onCheckedChange={(checked) => setValue('allow_custom_values', checked as boolean)}
                  />
                  <Label htmlFor="allow_custom" className="text-sm font-normal">
                    {t('custom_fields.form.allow_custom_values')}
                  </Label>
                </div>
              </div>
            )}
          </div>

          {/* Preview Section */}
          <div className="space-y-4">
            <div className="bg-gray-50/50 rounded-lg p-6 border border-gray-100 h-full">
              <h3 className="text-sm font-medium text-gray-500 mb-4 uppercase tracking-wider">{t('custom_fields.preview.title')}</h3>
              <div className="bg-white p-4 rounded-md border shadow-sm">
                <FieldPreview
                  fieldType={selectedType as FieldType}
                  placeholder={watch('placeholder')}
                  options={options}
                  label={watch('field_name') || t('custom_fields.preview.label')}
                />
              </div>
              <p className="text-xs text-gray-400 mt-4 text-center">
                {t('custom_fields.preview.description')}
              </p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button type="button" variant="outline" onClick={() => setStep('type')}>
            {t('custom_fields.dialog.back')}
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? t('custom_fields.dialog.saving') : t('custom_fields.dialog.save')}
          </Button>
        </div>
      </form>
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className={cn(
        "max-h-[90vh] overflow-y-auto transition-all duration-300 bg-white",
        step === 'config' ? "sm:max-w-4xl" : "sm:max-w-xl"
      )}>
        <DialogHeader>
          <DialogTitle>
            {step === 'type' ? t('custom_fields.dialog.new_field') : t('custom_fields.dialog.field_configuration')}
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          {step === 'type' ? renderFieldTypeSelector() : renderConfigForm()}
        </div>
      </DialogContent>

      <AddFolderDialog
        open={isAddFolderOpen}
        onOpenChange={setAddFolderOpen}
      />
    </Dialog>
  );
}