import React, { useState, useRef, useEffect } from 'react'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
    Upload,
    Package,
    CalendarIcon,
    AlertCircle
} from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Calendar as CalendarComponent } from '@/components/ui/calendar'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from "react-i18next"
import { getProduct, updateProduct } from '@/api/product'
import { getActiveEmployees } from '@/api/Employee'
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import { SearchableSingleSelect } from '@/components/SearchableSingleSelect'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Employee, Product } from '../types/product'

// Date picker component with MM/dd/yyyy format
const formatDate = (date?: Date) => {
    if (!date) return ""
    const mm = String(date.getMonth() + 1).padStart(2, "0")
    const dd = String(date.getDate()).padStart(2, "0")
    const yyyy = date.getFullYear()
    return `${mm}/${dd}/${yyyy}`
}

const formatDateForApi = (date?: Date) => {
    if (!date) return ""
    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, "0")
    const dd = String(date.getDate()).padStart(2, "0")
    return `${yyyy}-${mm}-${dd}`
}

interface DatePickerProps {
    id: string
    value?: Date
    onChange: (date: Date | undefined) => void
    placeholder?: string
    className?: string
}

const DatePicker = ({ id, value, onChange, placeholder = "Select date", className }: DatePickerProps) => {

    const [open, setOpen] = useState(false)
    const [month, setMonth] = useState<Date | undefined>(value)

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <div className="relative w-full">
                    <Input
                        id={id}
                        value={formatDate(value)}
                        placeholder={placeholder}
                        readOnly
                        onClick={() => setOpen(true)}
                        className={`cursor-pointer ${className || ''}`}
                    />
                    <CalendarIcon
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                        size={18}
                    />
                </div>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                    mode="single"
                    selected={value}
                    month={month}
                    onMonthChange={setMonth}
                    onSelect={(date) => {
                        onChange(date)
                        if (date) setMonth(date)
                        setOpen(false)
                    }}
                    initialFocus
                />
            </PopoverContent>
        </Popover>
    )
}

export default function EditProduct() {
    const navigate = useNavigate()
    const { t , i18n } = useTranslation();

    const params = useParams({ strict: false })
    const identifier = (params as any)?.identifier
    const { id } = useParams({ strict: false }) as { id: string }

    const fileInputRef = useRef<HTMLInputElement | null>(null)

    // State
    const [dates, setDates] = useState({
        sales_start_date: undefined as Date | undefined,
        sales_end_date: undefined as Date | undefined,
        support_start_date: undefined as Date | undefined,
        support_end_date: undefined as Date | undefined,
    })

    // Selects state
    const [selects, setSelects] = useState({
        product_active: 'yes',
        manufacturer: '',
        category: '',
        tax: '',
        charge_unit: 'box',
        handler: '',
        product_owner: ''
    })
    const [errors, setErrors] = useState<Record<string, string>>({})

    // Input default values state
    const [values, setValues] = useState({
        product_code: '',
        product_name: '',
        vendor_name: '',
        unit_price: '',
        commission_rate: '',
        quantity_in_stock: '',
        qty_ordered: '',
        reorder_level: '',
        quantity_in_demand: '',
        description: ''
    })

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { id, value } = e.target
        // Convert id like 'product-code' to 'product_code' for the state key
        const stateKey = id.replace(/-/g, '_')
        setValues(prev => ({ ...prev, [stateKey]: value }))
        setErrors(prev => ({ ...prev, product_code: "" }))
        setErrors(prev => ({ ...prev, product_name: "" }))
    }

    // const [employees, setEmployees] = useState<any[]>([])
    const [taxable, setTaxable] = useState(false)
    const [productImagePreview, setProductImagePreview] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    // const [fetching, setFetching] = useState(true)

    // Fetch Employees
    const { data: employees = [] } = useQuery<Employee[]>({
        queryKey: ['active-employees', i18n.language],
        queryFn: () => getActiveEmployees(i18n.language),
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    })

    const { data: product, isLoading: fetching } = useQuery<Product>({
        queryKey: ['product', id, i18n.language],
        queryFn: () => getProduct(Number(id), i18n.language),
        enabled: !!id,
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
    })

    // Fetch Product Data
    // useEffect(() => {
    //     const fetchData = async () => {
    //         if (!id) return
    //         setFetching(true)
    //         try {
    //             const product: any = await getProduct(parseInt(id),i18n.language)

    //             // Populate state
    //             setSelects({
    //                 product_active: product.is_active ? 'yes' : 'no',
    //                 manufacturer: product.manufacturer || '',
    //                 // Ensure category is string
    //                 category: product.category_id ? String(product.category_id) : '',
    //                 tax: product.tax || '',
    //                 charge_unit: product.charge_unit || 'box',
    //                 handler: product.handler_id ? String(product.handler_id) : '',
    //                 product_owner: product.owner_id ? String(product.owner_id) : ''
    //             })

    //             setValues({
    //                 product_code: product.product_code || '',
    //                 product_name: product.product_name || '',
    //                 vendor_name: product.vendor_name || '',
    //                 unit_price: product.unit_price || '',
    //                 commission_rate: product.commission_rate || '',
    //                 quantity_in_stock: product.quantity_in_stock || '',
    //                 qty_ordered: product.qty_ordered || '',
    //                 reorder_level: product.reorder_level || '',
    //                 quantity_in_demand: product.quantity_in_demand || '',
    //                 description: product.description || ''
    //             })

    //             setDates({
    //                 sales_start_date: product.sales_start_date ? new Date(product.sales_start_date) : undefined,
    //                 sales_end_date: product.sales_end_date ? new Date(product.sales_end_date) : undefined,
    //                 support_start_date: product.support_start_date ? new Date(product.support_start_date) : undefined,
    //                 support_end_date: product.support_end_date ? new Date(product.support_end_date) : undefined,
    //             })

    //             setTaxable(!!product.taxable)
    //             if (product.image_url) {
    //                 setProductImagePreview(product.image_url)
    //             }

    //         } catch (error) {
    //             console.error("Failed to fetch product", error)
    //             toast.error("Failed to load product details")
    //         } finally {
    //             setFetching(false)
    //         }
    //     }
    //     fetchData()
    // }, [id, i18n.language])
    
    useEffect(() => {
        if (!product) return

        setSelects(prev => ({
            ...prev,
            product_active: product.is_active ? 'yes' : 'no',
            manufacturer: product.manufacturer ?? '',
            category: product.category_id ? String(product.category_id) : '',
            tax: product.tax ?? '',
            charge_unit: product.charge_unit ?? 'box',
            handler: product.handler_id ? String(product.handler_id) : '',
            product_owner: product.owner_id ? String(product.owner_id) : '',
        }))

        setValues(prev => ({
            ...prev,
            product_code: product.product_code ?? '',
            product_name: product.product_name ?? '',
            vendor_name: product.vendor_name ?? '',
            unit_price: product.unit_price ?? '',
            commission_rate: product.commission_rate ?? '',
            quantity_in_stock: product.quantity_in_stock ?? '',
            qty_ordered: product.qty_ordered ?? '',
            reorder_level: product.reorder_level ?? '',
            quantity_in_demand: product.quantity_in_demand ?? '',
            description: product.description ?? '',
        }))
        setDates({
            sales_start_date: product.sales_start_date ? new Date(product.sales_start_date) : undefined,
            sales_end_date: product.sales_end_date ? new Date(product.sales_end_date) : undefined,
            support_start_date: product.support_start_date ? new Date(product.support_start_date) : undefined,
            support_end_date: product.support_end_date ? new Date(product.support_end_date) : undefined,
        })
        setTaxable(Boolean(product.taxable))
        setProductImagePreview(product.image_url ?? null)
    }, [product])


    const MAX_IMAGE_SIZE = 2 * 1024 * 1024
    const ALLOWED_TYPES = ["image/jpeg", "image/png"]

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
        if (!file) return
        if (!ALLOWED_TYPES.includes(file.type)) {
            setErrors(prev => ({
            ...prev,
            image: "product_list.validation.image_type",
            }))
            e.target.value = ""
            return
        }
        if (file.size > MAX_IMAGE_SIZE) {
            setErrors(prev => ({
            ...prev,
            image: "product_list.validation.image_size",
            }))
            e.target.value = ""
            return
        }
        setErrors(prev => ({ ...prev, image: "" }))
        const reader = new FileReader()
        reader.onloadend = () => {
            setProductImagePreview(reader.result as string)
        }
        reader.readAsDataURL(file)
    }


    const handleCancel = () => {
        navigate({ to: `/${identifier}/products` })
    }
    const queryClient = useQueryClient()

    // Mutation for updating a product
    const updateProductMutation = useMutation({
    mutationFn: ({ id, formData }: { id: number; formData: FormData }) => updateProduct(id, formData),
    onSuccess: () => {
        queryClient.invalidateQueries({
         queryKey: ['products'],
        })
    },
    onError: (error: any) => {
        console.error(error)
        if (error?.response?.data?.errors) {
        const errors = error.response.data.errors
        Object.values(errors).forEach((err: any) => {
            toast.error(Array.isArray(err) ? err[0] : err, { duration: 3000 })
        })
        } else {
        const errorMessage = error?.response?.data?.message || "Failed to update product"
        toast.error(errorMessage, { duration: 3000 })
        }
    },
    })

    // handleSave using the mutation
    const handleSave = async (saveAndNew = false) => {
    if (!id) return
    setLoading(true)

    try {
        const formData = new FormData()
        const newErrors: Record<string, string> = {}

        const getValue = (fieldId: string) => (document.getElementById(fieldId) as HTMLInputElement)?.value || ''

        // Validation
        if (!selects.product_owner) newErrors.product_owner = "product_list.validation.product_owner_required"
        if (!values.product_code) newErrors.product_code = "product_list.validation.product_code_required"
        if (!selects.product_active) newErrors.product_active = "product_list.validation.product_active_required"

        const productName = values.product_name?.trim()
        if (!productName) newErrors.product_name = "product_list.validation.product_name_required"
        else if (productName.length < 3) newErrors.product_name = "product_list.validation.product_name_min"
        else if (productName.length > 50) newErrors.product_name = "product_list.validation.product_name_max"

        if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors)
        setLoading(false)
        return
        }

        // Append all form data
        if (selects.product_owner) formData.append('owner_id', selects.product_owner)
        if (selects.handler) formData.append('handler_id', selects.handler)
        formData.append('product_code', getValue('product-code'))
        formData.append('product_name', getValue('product-name'))
        formData.append('vendor_name', getValue('vendor-name'))
        formData.append('unit_price', getValue('unit-price'))
        formData.append('commission_rate', getValue('commission-rate'))
        formData.append('quantity_in_stock', getValue('quantity-in-stock'))
        formData.append('qty_ordered', getValue('qty-ordered'))
        formData.append('reorder_level', getValue('reorder-level'))
        formData.append('quantity_in_demand', getValue('quantity-in-demand'))
        formData.append('description', (document.getElementById('description') as HTMLTextAreaElement)?.value || '')
        formData.append('is_active', selects.product_active === 'yes' ? '1' : '0')
        formData.append('manufacturer', selects.manufacturer)
        if (selects.category) formData.append('category_id', selects.category)
        formData.append('tax', selects.tax)
        formData.append('charge_unit', selects.charge_unit)
        formData.append('taxable', taxable ? '1' : '0')

        if (dates.sales_start_date) formData.append('sales_start_date', formatDateForApi(dates.sales_start_date))
        if (dates.sales_end_date) formData.append('sales_end_date', formatDateForApi(dates.sales_end_date))
        if (dates.support_start_date) formData.append('support_start_date', formatDateForApi(dates.support_start_date))
        if (dates.support_end_date) formData.append('support_end_date', formatDateForApi(dates.support_end_date))

        if (fileInputRef.current?.files?.[0]) {
        formData.append('image', fileInputRef.current.files[0])
        }

        // Use mutation
        await updateProductMutation.mutateAsync({ id: parseInt(id), formData })

        toast.success(t("product_list.product_update_success") || "Product updated successfully", { duration: 3000 })

        if (saveAndNew) {
        navigate({ to: `/${identifier}/products/add` })
        } else {
        navigate({ to: `/${identifier}/products` })
        }
    } finally {
        setLoading(false)
    }
    }

    // if (fetching) {
    //     return (
    //         // <div className="p-4">Loading...</div>
    //         <EditProductSkeleton />
    //     ) 
    // }

    function EditProductSkeleton() {
      return (
        // <div className="p-4">Loading...</div>
        <Card className="w-full rounded-xl bg-white shadow-sm">
            <CardContent className="grid grid-cols-12 gap-6 p-6">
                {[...Array(12)].map((_, i) => (
                    <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
                        <div className="h-5 w-24 bg-gray-300 rounded animate-pulse"></div>
                        <div className="h-10 w-full bg-gray-200 rounded-md animate-pulse"></div>
                    </div>
                ))}
                <div className="col-span-12 mt-6 flex justify-end gap-4">
                    <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
                    <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
                </div>
            </CardContent>
        </Card>
      )
    }

    return (
        <> 
           <PageHeader className='border-b' showBackButton backTo={`/${identifier}/products`}>{t("product_list.product_header")}</PageHeader>
           <Main className="pt-3 pl-2 pr-1 lg:pl-0 lg:pr-2 bg-white">
                <div className="space-y-6 px-2 w-full">
                    {/* Enhanced Header */}
                    
                    {fetching ? ( 
                        <EditProductSkeleton />
                    ) : (
                        <>
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2 pb-0 mb-0 border-gray-200">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-3">
                                        <h1 className="p-2 text-xl sm:text-2xl font-bold text-gray-900">{t("product_list.product_edit_header") || "Edit Product"}</h1>
                                    </div>
                                </div>               
                            </div>

                            <div className="px-0 sm:px-2 space-y-6">
                                {/* Product Information Section - Enhanced */}
                                <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow gap-3">
                                    <CardHeader className="px-3 sm:px-6">
                                        <CardTitle className="flex items-center gap-2 text-lg">
                                            {t("product_list.header_product_information")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="px-3 sm:px-6">
                                        <div className="grid gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-6">
                                            <div className="relative group z-1">
                                                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[var(--crm-btn-color)]/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity blur-xl"></div>
                                                <Avatar className="h-28 w-28 rounded-full border-4 border-white shadow-lg ring-2 ring-gray-100 relative z-10">
                                                    <AvatarImage src={productImagePreview || "https://skadai.hexagonsolutions.net/static/images/logo-bot-arche-crm-removebg-preview.png"} alt="Product" className="object-cover" />
                                                    <AvatarFallback className="bg-gradient-to-br from-blue-100 to-purple-100">
                                                        <Package className="h-12 w-12 text-blue-600" />
                                                    </AvatarFallback>
                                                </Avatar>
                                                <label
                                                    htmlFor="product-image-upload"
                                                    className="absolute -bottom-1 -right-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[var(--crm-btn-color)] text-white shadow-lg hover:bg-[var(--crm-btnHover-color)] hover:scale-110 transition-transform ring-4 ring-white z-20"
                                                >
                                                    <Upload className="h-4 w-4" />
                                                    <input
                                                        id="product-image-upload"
                                                        type="file"
                                                        accept="image/*"
                                                        className="hidden"
                                                        onChange={handleImageUpload}
                                                        ref={fileInputRef}
                                                    />
                                                </label>
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-sm font-medium text-gray-700 mb-1">{t("product_list.label_upload_product_image")}</p>
                                                <p className="text-xs text-muted-foreground">{t("company.form.logo_help")}</p>
                                            </div>
                                        </div>
                                        {errors.image && (
                                            <div className="mt-2 flex items-center gap-1 text-red-500">
                                                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                                <span className="text-xs">{t(errors.image)}</span>
                                            </div>
                                        )}
                                            </div>
                                            <div className="space-y-2">
                                                <Label htmlFor="product-owner" className="text-sm font-semibold text-black gap-0">
                                                    {t("product_list.label_product_owner")}<span className="text-destructive ml-1">*</span>
                                                </Label>
                                            <SearchableSingleSelect
                                                    options={employees.map(emp => ({
                                                        value: String(emp.id),
                                                        label: `${emp.first_name} ${emp.last_name}`,
                                                    }))}
                                                    value={selects.product_owner}
                                                    onValueChange={(val) => {
                                                        setSelects(prev => ({ ...prev, product_owner: val }))
                                                        setErrors(prev => ({ ...prev, product_owner: "" }))
                                                    }}
                                                    placeholder={t("contact.details.select_owner") || "Select Owner"}
                                                    searchPlaceholder={t("common.search") || "Search"}
                                                    emptyMessage={t("contact.no_match_found") || "No employees found."}
                                                    className={` ${errors.product_owner ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
                                                />
                                                {errors.product_owner && (
                                                    <div className="flex items-start gap-1 text-red-500">
                                                        <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                                        <span className="text-xs">{t(errors.product_owner)}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="product-code" className="text-sm font-semibold text-black gap-0">
                                                    {t("product_list.label_product_code")}<span className="text-destructive ml-1">*</span>
                                                </Label>
                                                <Input
                                                    id="product-code"
                                                    value={values.product_code}
                                                    onChange={handleInputChange}
                                                    maxLength={20}
                                                    placeholder={t("product_list.placeholder_product_code")}
                                                    className={` ${errors.product_code ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
                                                    onKeyDown={(e) => {
                                                        const allowedKeys = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"]
                                                        const alphaNumericRegex = /^[a-zA-Z0-9]$/

                                                        if (!alphaNumericRegex.test(e.key) && !allowedKeys.includes(e.key)) {
                                                        e.preventDefault()
                                                        }
                                                    }}
                                                    onPaste={(e) => {
                                                        const paste = e.clipboardData.getData("text")
                                                        const alphaNumericRegex = /^[a-zA-Z0-9]+$/

                                                        if (!alphaNumericRegex.test(paste)) {
                                                        e.preventDefault()
                                                        }
                                                    }}
                                                />
                                                {errors.product_code && (
                                                    <div className="flex items-start gap-1 text-red-500">
                                                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                                    <span className="text-xs">{t(errors.product_code)}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="product-active" className="text-sm font-semibold text-black gap-0">
                                                    {t("product_list.label_product_active")}<span className="text-destructive ml-1">*</span>
                                                </Label>
                                                <Select onValueChange={(val: string) => {
                                                        setSelects(prev => ({ ...prev, product_active: val }))
                                                        setErrors(prev => ({ ...prev, product_active: "" }))
                                                    }}
                                                    value={selects.product_active}>
                                                    <SelectTrigger id="product-active" className="w-full">
                                                        <SelectValue placeholder={t("product_list.placeholder_product_active")} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="yes">
                                                            <div className="flex items-center gap-2">
                                                                <span>{t("product_list.active")}</span>
                                                            </div>
                                                        </SelectItem>
                                                        <SelectItem value="no">
                                                            <div className="flex items-center gap-2">
                                                                <span>{t("product_list.inactive")}</span>
                                                            </div>
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                {errors.product_active && (
                                                <div className="flex items-start gap-1 text-red-500">
                                                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                                    <span className="text-xs">{t(errors.product_active)}</span>
                                                </div>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="product-name" className="text-sm font-semibold text-black gap-0">
                                                    {t("product_list.label_product_name")}<span className="text-destructive ml-1">*</span>
                                                </Label>
                                                <Input
                                                    id="product-name"
                                                    value={values.product_name}
                                                    onChange={handleInputChange}
                                                    placeholder={t("product_list.placeholder_product_name")}
                                                    maxLength={50}
                                                    className={` ${errors.product_code ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
                                                />
                                                {errors.product_name && (
                                                    <div className="flex items-start gap-1 text-red-500">
                                                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                                                    <span className="text-xs">{t(errors.product_name)}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="vendor-name" className="text-sm font-semibold text-black flex items-center gap-2">
                                                    {t("product_list.label_vendor_name")}
                                                </Label>
                                                <Input
                                                    id="vendor-name"
                                                    value={values.vendor_name}
                                                    onChange={handleInputChange}
                                                    placeholder={t("product_list.placeholder_vendor_name")}
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="manufacturer" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_manufacturer")}
                                                </Label>
                                                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, manufacturer: val }))} value={selects.manufacturer}>
                                                    <SelectTrigger id="manufacturer" className="w-full">
                                                        <SelectValue placeholder={t("product_list.placeholder_manufacturer")} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="manufacturer1">{t("product_list.manufacture_1")}</SelectItem>
                                                        <SelectItem value="manufacturer2">{t("product_list.manufacture_2")}</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="product-category" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_product_category")}
                                                </Label>
                                                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, category: val }))} value={selects.category}>
                                                    <SelectTrigger id="product-category" className="w-full">
                                                        <SelectValue placeholder={t("product_list.placeholder_product_category")} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="1">{t("product_list.category_1")}</SelectItem>
                                                        <SelectItem value="2">{t("product_list.category_2")}</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="sales-start-date" className="text-sm font-semibold text-black flex items-center gap-2">
                                                    {t("product_list.label_sales_start_date")}
                                                </Label>
                                                <DatePicker
                                                    id="sales-start-date"
                                                    value={dates.sales_start_date}
                                                    onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, sales_start_date: date }))}
                                                    placeholder={t("product_list.placeholder_sales_start_date")}
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="sales-end-date" className="text-sm font-semibold text-black flex items-center gap-2">
                                                    {t("product_list.label_sales_end_date")}
                                                </Label>
                                                <DatePicker
                                                    id="sales-end-date"
                                                    value={dates.sales_end_date}
                                                    onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, sales_end_date: date }))}
                                                    placeholder={t("product_list.placeholder_sales_end_date")}
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="support-start-date" className="text-sm font-semibold text-black flex items-center gap-2">
                                                    {t("product_list.label_support_start_date")}
                                                </Label>
                                                <DatePicker
                                                    id="support-start-date"
                                                    value={dates.support_start_date}
                                                    onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, support_start_date: date }))}
                                                    placeholder={t("product_list.placeholder_support_start_date")}
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="support-end-date" className="text-sm font-semibold text-black flex items-center gap-2">
                                                    {t("product_list.label_support_end_date")}
                                                </Label>
                                                <DatePicker
                                                    id="support-end-date"
                                                    value={dates.support_end_date}
                                                    onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, support_end_date: date }))}
                                                    placeholder={t("product_list.placeholder_support_end_date")}
                                                    className=""
                                                />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Price Information Section - Enhanced */}
                                <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow gap-3 sm:gap-6">
                                    <CardHeader className="px-3 sm:px-6">
                                        <CardTitle className="flex items-center gap-2 text-lg">
                                            {t("product_list.header_price_information")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="px-3 sm:px-6">
                                        <div className="grid gap-6 md:grid-cols-3">
                                            <div className="space-y-2">
                                                <Label htmlFor="unit-price" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_unit_price")}
                                                </Label>
                                                <Input
                                                    id="unit-price"
                                                    type="number"
                                                    value={values.unit_price}
                                                    onChange={handleInputChange}
                                                    placeholder="0.00"
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="tax" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_tax")}
                                                </Label>
                                                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, tax: val }))} value={selects.tax}>
                                                    <SelectTrigger id="tax" className="w-full">
                                                        <SelectValue placeholder={t("product_list.placeholder_tax")} />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="tax1">{t("product_list.tax_1")}</SelectItem>
                                                        <SelectItem value="tax2">{t("product_list.tax_2")}</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="commission-rate" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_commission_rate")}
                                                </Label>
                                                <Input
                                                    id="commission-rate"
                                                    type="number"
                                                    value={values.commission_rate}
                                                    onChange={handleInputChange}
                                                    placeholder="0.00"
                                                    className=""
                                                />
                                            </div>

                                            <div className="flex items-center space-x-3">
                                                <Checkbox
                                                    id="taxable"
                                                    checked={taxable}
                                                    onCheckedChange={(checked: boolean | string) => setTaxable(!!checked)}
                                                    className="h-5 w-5 border-2 border-gray-300 data-[state=checked]:bg-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                                                />
                                                <Label htmlFor="taxable" className="cursor-pointer text-sm font-semibold text-black">
                                                    {t("product_list.checkbox_tax")}
                                                </Label>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Stock Information Section - Enhanced */}
                                <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow gap-3 sm:gap-6">
                                    <CardHeader className="px-3 sm:px-6">
                                        <CardTitle className="flex items-center gap-2 text-lg">
                                            {t("product_list.header_stock_information")}
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="px-3 sm:px-6">
                                        <div className="grid gap-6 md:grid-cols-3">
                                            <div className="space-y-2">
                                                <Label htmlFor="charge-unit" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_charge_unit")}
                                                </Label>
                                                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, charge_unit: val }))} value={selects.charge_unit}>
                                                    <SelectTrigger id="charge-unit" className="w-full">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="box">{t("product_list.box")}</SelectItem>
                                                        <SelectItem value="piece">{t("product_list.piece")}</SelectItem>
                                                        <SelectItem value="unit">{t("product_list.unit")}</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="quantity-in-stock" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_quantity_in_stock")}
                                                </Label>
                                                <Input
                                                    id="quantity-in-stock"
                                                    type="number"
                                                    value={values.quantity_in_stock}
                                                    onChange={handleInputChange}
                                                    placeholder="0"
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="handler" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_handler")}
                                                </Label>
                                                <SearchableSingleSelect
                                                    options={employees.map(emp => ({
                                                        value: String(emp.id),
                                                        label: `${emp.first_name} ${emp.last_name}`,
                                                    }))}
                                                    value={selects.handler}
                                                    onValueChange={(val) =>
                                                        setSelects(prev => ({ ...prev, handler: val }))
                                                    }
                                                    placeholder={t("product_list.placeholder_handler") || "Select Handler"}
                                                    searchPlaceholder={t("common.search") || "Search"}
                                                    emptyMessage={t("contact.no_employees_found") || "No employees found"}
                                                    className=""
                                                    />

                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="qty-ordered" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_qty_ordered")}
                                                </Label>
                                                <Input
                                                    id="qty-ordered"
                                                    type="number"
                                                    value={values.qty_ordered}
                                                    onChange={handleInputChange}
                                                    placeholder="0"
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="reorder-level" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_reorder_level")}
                                                </Label>
                                                <Input
                                                    id="reorder-level"
                                                    type="number"
                                                    value={values.reorder_level}
                                                    onChange={handleInputChange}
                                                    placeholder="0"
                                                    className=""
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="quantity-in-demand" className="text-sm font-semibold text-black">
                                                    {t("product_list.label_quantity_in_demand")}
                                                </Label>
                                                <Input
                                                    id="quantity-in-demand"
                                                    type="number"
                                                    value={values.quantity_in_demand}
                                                    onChange={handleInputChange}
                                                    placeholder="0"
                                                    className=""
                                                />
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Description Information Section - Enhanced */}
                                <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                                    {/* <CardHeader>
                                        <CardTitle className="flex items-center gap-2 text-lg">
                                            {t("product_list.header_description_information")}

                                        </CardTitle>
                                    </CardHeader> */}
                                    <CardContent className="px-3 sm:px-6">
                                        <div className="">
                                            <Label htmlFor="description" className="text-sm font-semibold text-black mb-3">
                                                {t("product_list.label_description")}
                                            </Label>
                                            <Textarea
                                                id="description"
                                                value={values.description}
                                                onChange={handleInputChange}
                                                placeholder={t("product_list.placeholder_description")}
                                                className="min-h-[140px] resize-none"
                                            />
                                            {/* <p className="text-xs text-muted-foreground mt-3">
                                                {t("product_list.desc_content")}
                                            </p> */}
                                        </div>
                                    </CardContent>
                                </Card>
                                <div className="flex gap-2 w-full sm:w-auto justify-end">
                                    <Button
                                        type="button"
                                        variant='outline'
                                        onClick={handleCancel}
                                        disabled={loading}
                                        className="flex-1 sm:flex-none text-black border border-gray-300 rounded-md shadow-none h-9 px-4 font-medium"
                                    >
                                        {t("product_list.button_cancel")}
                                    </Button>
                                    <Button
                                        type="button"
                                        className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] rounded-md flex-1 sm:flex-none shadow-none h-9 px-4 font-medium"
                                        onClick={() => handleSave(false)}
                                        disabled={loading}
                                    >
                                        {extractLoadingText(loading, t("common.update") || "Update", t)}
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </Main>
        </>
    )
}

function extractLoadingText(loading: boolean, text: string, t: any) {
    return loading ?  t("common.updating") : text;
}
