// src/features/custom-fields/components/dialogs/AddFieldDialog.tsx
import { useState } from 'react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FIELD_TYPES, OBJECTS } from '../../constants/field-types.constants';
import { CreateFieldDto, FieldType, FieldOption } from '../../types/custom-fields.types';
import { useCustomFieldMutations } from '../../hooks/useCustomFieldMutations';
import { X, Plus, GripVertical, Trash2 } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface AddFieldDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddFieldDialog({ open, onOpenChange }: AddFieldDialogProps) {
  const [step, setStep] = useState<'type' | 'config'>('type');
  const [selectedType, setSelectedType] = useState<FieldType | null>(null);
  const { create } = useCustomFieldMutations();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateFieldDto>();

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
    const needsOptions = ['dropdown_single', 'dropdown_multiple', 'radio_select'].includes(data.field_type);
    
    const payload: CreateFieldDto = {
      ...data,
      options: needsOptions ? options.filter(opt => opt.name.trim()) : undefined,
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
      { key: 'text_input', label: 'Text Input' },
      { key: 'values', label: 'Values' },
      { key: 'choosing_options', label: 'Choosing Options' },
      { key: 'others', label: 'Others' },
    ];

    return (
      <Tabs defaultValue="text_input" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          {categories.map((cat) => (
            <TabsTrigger key={cat.key} value={cat.key}>
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map((cat) => (
          <TabsContent key={cat.key} value={cat.key} className="space-y-3 mt-4">
            <div className="grid grid-cols-3 gap-3">
              {FIELD_TYPES.filter(ft => ft.category === cat.key).map((fieldType) => (
                <Button
                  key={fieldType.value}
                  variant="outline"
                  className="h-20 flex flex-col items-center justify-center hover:bg-[var(--crm-btn-color)] hover:text-white transition-all"
                  onClick={() => handleTypeSelect(fieldType.value)}
                >
                  <span className="text-sm font-medium">{fieldType.label}</span>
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
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Field Type Badge */}
        <div className="bg-[var(--crm-btn-color)] text-white px-4 py-2 rounded-md text-center">
          {FIELD_TYPES.find(ft => ft.value === selectedType)?.label}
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

        {/* Object Selection */}
        <div className="space-y-2">
          <Label htmlFor="object">Object *</Label>
          <Select onValueChange={(v) => setValue('object', v)}>
            <SelectTrigger>
              <SelectValue placeholder="Select object" />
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
        <div className="flex justify-end gap-2 pt-4">
          <Button type="button" variant="outline" onClick={() => setStep('type')}>
            Back
          </Button>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </form>
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === 'type' ? 'New Custom Field' : 'Field Configuration'}
          </DialogTitle>
          <Button
            variant="ghost"
            size="sm"
            className="absolute right-4 top-4"
            onClick={handleClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </DialogHeader>

        <div className="py-4">
          {step === 'type' ? renderFieldTypeSelector() : renderConfigForm()}
        </div>
      </DialogContent>
    </Dialog>
  );
}