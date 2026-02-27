import React, { useState, useRef, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getTicketCategories, createServiceRequest } from '@/api/serviceRequest'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { toast } from '@/lib/toast-utils'
import { Loader2, Trash2 } from 'lucide-react'
import { InputField } from '@/features/contacts/form/InputField'
import { Form, FormControl, FormField, FormItem, FormLabel } from '@/components/ui/form'
import uploadIcon from "@/assets/Contact/uploadFolderInFormIcon.svg"
import { getFileIcons } from '@/features/contacts/ClientDetail/common/CreationModel'
import { useAuth } from '@/context/AuthContext'
import { CustomFormMessage } from '@/features/contacts/form/FormMessage'

interface CreateServiceRequestDialogProps {
    open: boolean
    setOpen: (open: boolean) => void
}

const extractApiKey = (url?: string) => {
    if (!url || !url.includes('?')) return '';
    try {
        const queryString = url.split('?')[1];
        const searchParams = new URLSearchParams(queryString);
        return searchParams.get('access_key') || '';
        // return "uK8Z57pYE3rC9aXPbhijsdHqRTUNfAlOWv6c0zVI";
    } catch (e) {
        return '';
    }
}

export function CreateServiceRequestDialog({ open, setOpen }: CreateServiceRequestDialogProps) {
    const { t } = useTranslation()
    const { company } = useAuth()
    const queryClient = useQueryClient()
    const fileRef = useRef<HTMLInputElement | null>(null)
    const [files, setFiles] = useState<File[]>([])
    const [isDragging, setIsDragging] = useState(false)
    const [disabled, setDisabled] = useState(false)

    const apiKey = extractApiKey(company?.tickets_url || undefined)

    const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.svg', '.pdf', '.doc', '.docx', '.zip', '.csv'];
    const MAX_FILE_SIZE_MB = 250;
    const MAX_FILES = 10;

    const form = useForm({
        defaultValues: {
            email: '',
            summary: '',
            description: '',
            category: '',
            priority: '2', // Default priority (Medium)
        }
    })

    const { data: categories } = useQuery({
        queryKey: ['ticketCategories', apiKey],
        queryFn: () => getTicketCategories(apiKey),
        enabled: open,
    })

    const mutation = useMutation({
        mutationFn: (formData: FormData) => createServiceRequest({ formData, apiKey }),
        onSuccess: () => {
            toast.success(t('service_request.success_msg'), { duration: 3000 })
            queryClient.invalidateQueries({ queryKey: ['serviceRequests'] })
            handleClose()
        },
        onError: (error: any) => {
            toast.error(error.response?.data?.message || t('service_request.failed_msg'), { duration: 3000 })
        },
    })

    const handleClose = () => {
        setOpen(false)
        form.reset()
        setFiles([])
        setDisabled(false)
    }

    const isAllowedFileType = (fileName: string): boolean => {
        const extension = fileName.toLowerCase().slice(fileName.lastIndexOf('.'));
        return ALLOWED_EXTENSIONS.includes(extension);
    };

    const processFiles = (selectedFiles: File[]) => {
        if (!selectedFiles.length) return;

        setFiles((prev) => {
            if (prev.length >= MAX_FILES) {
                toast.error(`You can upload a maximum of ${MAX_FILES} files`, { duration: 3000 });
                return prev;
            }

            const remainingSlots = MAX_FILES - prev.length;
            const allowedFiles = selectedFiles.slice(0, remainingSlots).map((file) => {
                // Check file type
                if (!isAllowedFileType(file.name)) {
                    toast.error(
                        `"${file.name}" is not supported. Allowed formats: ${ALLOWED_EXTENSIONS.join(', ')}`,
                        { duration: 3000 }
                    );
                    setDisabled(true);
                    return Object.assign(file, { invalid: true });
                }

                // Check file size
                const isTooLarge = file.size / 1024 / 1024 > MAX_FILE_SIZE_MB;
                if (isTooLarge) {
                    toast.error(`"${file.name}" exceeds ${MAX_FILE_SIZE_MB} MB limit`, { duration: 3000 });
                    setDisabled(true);
                    return Object.assign(file, { invalid: true });
                }

                return file;
            });

            const updatedFiles = [...prev, ...allowedFiles];
            const hasInvalid = updatedFiles.some((f: any) => f.invalid);
            setDisabled(hasInvalid);

            return updatedFiles;
        });
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
        processFiles(selectedFiles);
    }

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFiles = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
        processFiles(droppedFiles);
    };

    const handleRemoveFile = (fileToRemove: File) => {
        setFiles((prev) => {
            const updatedFiles = prev.filter((f) => f !== fileToRemove);
            const hasInvalid = updatedFiles.some((f: any) => f.invalid);
            setDisabled(hasInvalid);
            return updatedFiles;
        });
    }

    const onSubmit = (data: any) => {
        const formData = new FormData()
        formData.append('email', data.email)
        formData.append('summary', data.summary)
        formData.append('description', data.description)
        formData.append('category', data.category)
        formData.append('priority', data.priority)

        files.forEach((file) => {
            if (!(file as any).invalid) {
                formData.append('attachments[]', file)
            }
        })

        mutation.mutate(formData)
    }

    useEffect(() => {
        if (!open) {
            handleClose()
        }
    }, [open])

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className='sm:max-w-[500px] max-h-[90vh] w-[95vw] overflow-hidden rounded-2xl sm:w-[500px] md:w-[600px] sm:max-w-xl bg-white flex flex-col p-0'>
                <DialogHeader className='px-6 pt-6 pb-2'>
                    <div className='flex items-center justify-between'>
                        <DialogTitle className='text-xl font-bold'>{t('service_request.create_title')}</DialogTitle>
                    </div>
                </DialogHeader>

                <Separator className='opacity-50' />

                <div className='flex-1 overflow-y-auto px-6 py-4'>
                    <Form {...form}>
                        {/* Use space-y-6 to provide more room for absolute error messages */}
                        <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6 text-left pb-4'>
                            <InputField
                                name='email'
                                label={t('service_request.email')}
                                placeholder={t('contact.add_contact_form.placeholder_email')}
                                form={form}
                                rules={{
                                    required: { value: true, message: t('contact.add_contact_form.validation_email') },
                                    pattern: {
                                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                        message: t('user_profile.email_required') || 'Invalid email address'
                                    }
                                }}
                            />

                            <InputField
                                name='summary'
                                label={t('service_request.summary')}
                                placeholder={t('service_request.summary')}
                                form={form}
                                rules={{ required: { value: true, message: t('common.this_field_cannot_be_empty') } }}
                            />

                            <InputField
                                name='description'
                                label={t('service_request.description')}
                                placeholder={t('service_request.description')}
                                as='textarea'
                                form={form}
                                rules={{ required: { value: true, message: t('common.this_field_cannot_be_empty') } }}
                            />

                            <div className='grid grid-cols-2 gap-4'>
                                <FormField
                                    control={form.control}
                                    name="category"
                                    rules={{ required: { value: true, message: t('common.this_field_cannot_be_empty') } }}
                                    render={({ field, fieldState: { error } }) => (
                                        <FormItem className='flex flex-col items-start relative'>
                                            <FormLabel className="font-semibold gap-0 mb-0">
                                                <span className="text-black">{t('service_request.category')}</span>
                                                <span className="text-destructive">*</span>
                                            </FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className={error ? 'border-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30 w-full' : 'w-full text-left'}>
                                                        <SelectValue placeholder={t('common.select')} />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    {Array.isArray(categories) && categories.map((cat) => (
                                                        <SelectItem key={cat.id} value={cat.id.toString()}>
                                                            {cat.category_name || cat.name || `Category ${cat.id}`}
                                                        </SelectItem>
                                                    ))}
                                                    {(!Array.isArray(categories) && (categories as any)?.data) && (categories as any).data.map((cat: any) => (
                                                        <SelectItem key={cat.id} value={cat.id.toString()}>
                                                            {cat.category_name || cat.name || `Category ${cat.id}`}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                            <CustomFormMessage error={error} />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="priority"
                                    render={({ field }) => (
                                        <FormItem className='flex flex-col items-start relative'>
                                            <FormLabel className="font-semibold gap-0 mb-0">
                                                <span className="text-black">{t('service_request.priority')}</span>
                                                <span className="text-destructive">*</span>
                                            </FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                                                <FormControl>
                                                    <SelectTrigger className='w-full text-left'>
                                                        <SelectValue placeholder={t('common.select')} />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value='1'>{t('common.low')}</SelectItem>
                                                    <SelectItem value='2'>{t('common.medium')}</SelectItem>
                                                    <SelectItem value='3'>{t('common.high')}</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className='space-y-4 pt-2'>
                                <Label className='font-semibold block text-left'>{t('service_request.attachments')}</Label>
                                <label
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        setIsDragging(true);
                                    }}
                                    onDragLeave={() => setIsDragging(false)}
                                    onDrop={handleDrop}
                                    className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer text-center text-sm space-y-2 transition ${isDragging ? "border-indigo-500 bg-blue-50" : "border-[var(--crm-btn-color)] bg-white"
                                        }`}
                                >
                                    <div className="p-2 bg-white rounded-lg mb-2">
                                        <img src={uploadIcon} alt="upload" className="w-12 h-12" />
                                    </div>
                                    <p className="text-black font-semibold">{t("contact.details.docs_tab.drag_your_file")}</p>
                                    <div className="flex items-center gap-2 w-full justify-center">
                                        <div className="flex-1 border-t border-gray-100 max-w-[60px]"></div>
                                        <p className="text-gray-500 text-xs font-semibold">{t("contact.details.docs_tab.or")}</p>
                                        <div className="flex-1 border-t border-gray-100 max-w-[60px]"></div>
                                    </div>

                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="border border-gray-300 bg-gray-50 h-8"
                                        onClick={() => fileRef.current?.click()}
                                    >
                                        {t("contact.details.docs_tab.browse_files")}
                                    </Button>
                                    <input
                                        type="file"
                                        className="hidden"
                                        multiple
                                        onChange={handleFileChange}
                                        ref={fileRef}
                                        accept={ALLOWED_EXTENSIONS.join(',')}
                                    />
                                </label>

                                {files.length > 0 && (
                                    <div className='space-y-2 max-h-[180px] overflow-y-auto px-1'>
                                        {files.map((file: any, index: number) => (
                                            <div
                                                key={index}
                                                className={`flex items-center justify-between p-2 border rounded-lg shadow-sm ${file.invalid ? 'bg-red-50 border-red-400' : 'bg-white'
                                                    }`}
                                            >
                                                <div className="flex items-center gap-2 overflow-hidden text-left">
                                                    <img src={getFileIcons(file.name)} alt="" className="w-6 h-6 flex-shrink-0" />
                                                    <div className="overflow-hidden">
                                                        <p className={`font-medium text-xs truncate ${file.invalid ? 'text-red-600' : ''}`}>
                                                            {file.name}
                                                        </p>
                                                        <p className={`text-[10px] ${file.invalid ? 'text-red-500' : 'text-gray-500'}`}>
                                                            {(file.size / 1024 / 1024).toFixed(2)} MB
                                                            {file.invalid && (file.size / 1024 / 1024) > MAX_FILE_SIZE_MB && ' — exceeds limit'}
                                                            {file.invalid && !isAllowedFileType(file.name) && ' — invalid format'}
                                                        </p>
                                                    </div>
                                                </div>
                                                <button
                                                    type='button'
                                                    onClick={() => handleRemoveFile(file)}
                                                    className="text-gray-400 hover:text-red-500 flex-shrink-0"
                                                >
                                                    <Trash2 className="w-3.3 h-3.3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </form>
                    </Form>
                </div>

                <Separator className='opacity-50' />

                <DialogFooter className='px-6 py-4 flex flex-row justify-end space-x-2'>
                    <DialogClose asChild>
                        <Button type='button' variant='outline' className='rounded-md'>
                            {t('common.cancel')}
                        </Button>
                    </DialogClose>
                    <Button
                        type='button'
                        onClick={form.handleSubmit(onSubmit)}
                        disabled={mutation.isPending || disabled}
                        className='bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white rounded-md min-w-[100px]'
                    >
                        {mutation.isPending && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}
                        {t('common.create')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
