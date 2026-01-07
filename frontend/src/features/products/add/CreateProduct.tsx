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
  Calendar,
  Building2,
  CalendarIcon,
  AlertCircle
} from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Calendar as CalendarComponent } from '@/components/ui/calendar'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from "react-i18next"
import { createProduct } from '@/api/product'
import { getActiveEmployees } from '@/api/Employee'
import { SearchableSingleSelect } from '@/components/SearchableSingleSelect'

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

export default function CreateProduct() {
  const navigate = useNavigate()
  const { t , i18n } = useTranslation();

  const params = useParams({ strict: false })
  const identifier = (params as any)?.identifier

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // State for fields that are difficult to grab via FormData directly (Select, DatePicker, Checkbox)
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
  // Employees State
  const [employees, setEmployees] = useState<any[]>([])

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const data = await getActiveEmployees(i18n.language)
        if (Array.isArray(data)) {
          setEmployees(data)
        }
      } catch (error) {
        console.error("Failed to fetch employees", error)
      }
    }
    fetchEmployees()
  }, [i18n.language])

  const [taxable, setTaxable] = useState(false)
  const [productImagePreview, setProductImagePreview] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setProductImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleCancel = () => {
    navigate({ to: `/${identifier}/products` })
  }

  const handleSave = async (saveAndNew = false) => {
    setLoading(true)
    const newErrors: Record<string, string> = {}
    try {
      const formData = new FormData()

      const getValue = (id: string) => (document.getElementById(id) as HTMLInputElement)?.value || ''

     // Client-side validation
      if (!selects.product_owner) {
        newErrors.product_owner = "product_list.validation.product_owner_required"
      }

      if (!getValue('product-code')) {
        newErrors.product_code = "product_list.validation.product_code_required"
      }

      if (!selects.product_active) {
        newErrors.product_active = "product_list.validation.product_active_required"
      }

      const productName = getValue('product-name').trim()
      if (!productName) {
        newErrors.product_name = "product_list.validation.product_name_required"
      } else if (productName.length < 3) {
        newErrors.product_name = "product_list.validation.product_name_min"
      } else if (productName.length > 50) {
        newErrors.product_name = "product_list.validation.product_name_max"
      }

      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors)
        setLoading(false)
        return
      }

      // Correct Field Mapping based on Backend Request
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

      // Boolean status
      formData.append('is_active', selects.product_active === 'yes' ? '1' : '0')

      formData.append('manufacturer', selects.manufacturer)
      // If category is selected, append it (assuming value is ID)
      if (selects.category) formData.append('category_id', selects.category)

      formData.append('tax', selects.tax)
      formData.append('charge_unit', selects.charge_unit)

      // Checkbox
      formData.append('taxable', taxable ? '1' : '0')

      // Dates
      if (dates.sales_start_date) formData.append('sales_start_date', formatDateForApi(dates.sales_start_date))
      if (dates.sales_end_date) formData.append('sales_end_date', formatDateForApi(dates.sales_end_date))
      if (dates.support_start_date) formData.append('support_start_date', formatDateForApi(dates.support_start_date))
      if (dates.support_end_date) formData.append('support_end_date', formatDateForApi(dates.support_end_date))

      // Image
      if (fileInputRef.current?.files?.[0]) {
        formData.append('image', fileInputRef.current.files[0])
      }

      await createProduct(formData)

      toast.success(t("product_list.product_sucess"), {duration: 3000})

      if (saveAndNew) {
        window.location.reload()
      } else {
        navigate({ to: `/${identifier}/products` })
      }

    } catch (error: any) {
      console.error(error)
      if (error?.response?.data?.errors) {
        const errors = error.response.data.errors
        Object.values(errors).forEach((err: any) => {
          toast.error(Array.isArray(err) ? err[0] : err, {duration: 3000})
        })
      } else {
        const errorMessage = error?.response?.data?.message || "Failed to create product"
        toast.error(errorMessage, {duration: 3000})
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 py-4 w-full">
      {/* Enhanced Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2 pb-4 border-b border-gray-200">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="p-2 text-2xl font-bold text-gray-900">{t("product_list.product_create_header")}</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="px-2 space-y-6">
        {/* Product Image Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              {t("product_list.label_product_image")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-6">
              <div className="relative group">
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
                <p className="text-xs text-muted-foreground">{t("product_list.label_upload_product_image_desc")}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Information Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              {t("product_list.header_product_information")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="product-owner" className="text-sm font-semibold text-gray-700 gap-0">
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
                    className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)]"
                  />
                  {errors.product_owner && (
                    <div className="flex items-center gap-1 text-red-500">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <span className="text-xs">{t(errors.product_owner)}</span>
                    </div>
                  )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-code" className="text-sm font-semibold text-gray-700 gap-0">
                  {t("product_list.label_product_code")}<span className="text-destructive ml-1">*</span>
                </Label>
                <Input
                  id="product-code"
                  placeholder={t("product_list.placeholder_product_code")}
                  maxLength={20}
                  onChange={() =>
                    setErrors(prev => ({ ...prev, product_code: "" }))
                  }
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                  onKeyDown={(e) => {
                  const allowedKeys = ["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab",];
                    if (!/[0-9]/.test(e.key) && !allowedKeys.includes(e.key)) {e.preventDefault();}}}
                  onPaste={(e) => {const paste = e.clipboardData.getData("text"); if (!/^\d+$/.test(paste)) { e.preventDefault();}}}
                />
                {errors.product_code && (
                 <div className="flex items-center gap-1 text-red-500">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    <span className="text-xs">{t(errors.product_code)}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-active" className="text-sm font-semibold text-gray-700 gap-0">
                  {t("product_list.label_product_active")}<span className="text-destructive ml-1">*</span>
                </Label>
                <Select onValueChange={(val: string) => {
                    setSelects(prev => ({ ...prev, product_active: val }))
                    setErrors(prev => ({ ...prev, product_active: "" }))
                  }}
                  value={selects.product_active}>
                  <SelectTrigger id="product-active" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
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
                    <div className="flex items-center gap-1 text-red-500">
                      <AlertCircle className="h-4 w-4 flex-shrink-0" />
                      <span className="text-xs">{t(errors.product_active)}</span>
                    </div>
                  )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-name" className="text-sm font-semibold text-gray-700 gap-0">
                  {t("product_list.label_product_name")}<span className="text-destructive ml-1">*</span>
                </Label>
                <Input
                  id="product-name"
                  placeholder={t("product_list.placeholder_product_name")}
                  onChange={() =>
                    setErrors(prev => ({ ...prev, product_name: "" }))
                  }
                  maxLength={50}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
                {errors.product_name && (
                  <div className="flex items-center gap-1 text-red-500">
                    <AlertCircle className="h-4 w-4 flex-shrink-0" />
                    <span className="text-xs">{t(errors.product_name)}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="vendor-name" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-gray-500" />
                  {t("product_list.label_vendor_name")}
                </Label>
                <Input
                  id="vendor-name"
                  placeholder={t("product_list.placeholder_vendor_name")}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manufacturer" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_manufacturer")}
                </Label>
                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, manufacturer: val }))} value={selects.manufacturer}>
                  <SelectTrigger id="manufacturer" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder={t("product_list.placeholder_manufacturer")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manufacturer1">{t("product_list.manufacture_1")}</SelectItem>
                    <SelectItem value="manufacturer2">{t("product_list.manufacture_2")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-category" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_product_category")}
                </Label>
                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, category: val }))} value={selects.category}>
                  <SelectTrigger id="product-category" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder={t("product_list.placeholder_product_category")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">{t("product_list.category_1")}</SelectItem>
                    <SelectItem value="2">{t("product_list.category_2")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sales-start-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  {t("product_list.label_sales_start_date")}
                </Label>
                <DatePicker
                  id="sales-start-date"
                  value={dates.sales_start_date}
                  onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, sales_start_date: date }))}
                  placeholder={t("product_list.placeholder_sales_start_date")}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sales-end-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  {t("product_list.label_sales_end_date")}
                </Label>
                <DatePicker
                  id="sales-end-date"
                  value={dates.sales_end_date}
                  onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, sales_end_date: date }))}
                  placeholder={t("product_list.placeholder_sales_end_date")}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="support-start-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  {t("product_list.label_support_start_date")}
                </Label>
                <DatePicker
                  id="support-start-date"
                  value={dates.support_start_date}
                  onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, support_start_date: date }))}
                  placeholder={t("product_list.placeholder_support_start_date")}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="support-end-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  {t("product_list.label_support_end_date")}
                </Label>
                <DatePicker
                  id="support-end-date"
                  value={dates.support_end_date}
                  onChange={(date: Date | undefined) => setDates(prev => ({ ...prev, support_end_date: date }))}
                  placeholder={t("product_list.placeholder_support_end_date")}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Price Information Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              {t("product_list.header_price_information")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="unit-price" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_unit_price")}
                </Label>
                <Input
                  id="unit-price"
                  type="number"
                  placeholder="0.00"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tax" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_tax")}
                </Label>
                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, tax: val }))} value={selects.tax}>
                  <SelectTrigger id="tax" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder={t("product_list.placeholder_tax")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tax1">{t("product_list.tax_1")}</SelectItem>
                    <SelectItem value="tax2">{t("product_list.tax_2")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="commission-rate" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_commission_rate")}
                </Label>
                <Input
                  id="commission-rate"
                  type="number"
                  placeholder="0.00"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="flex items-center space-x-3">
                <Checkbox
                  id="taxable"
                  checked={taxable}
                  onCheckedChange={(checked: boolean | string) => setTaxable(!!checked)}
                  className="h-5 w-5 border-2 border-gray-300 data-[state=checked]:bg-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                />
                <Label htmlFor="taxable" className="cursor-pointer text-sm font-semibold text-gray-700">
                  {t("product_list.checkbox_tax")}
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stock Information Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              {t("product_list.header_stock_information")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="charge-unit" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_charge_unit")}
                </Label>
                <Select onValueChange={(val: string) => setSelects(prev => ({ ...prev, charge_unit: val }))} value={selects.charge_unit}>
                  <SelectTrigger id="charge-unit" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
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
                <Label htmlFor="quantity-in-stock" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_quantity_in_stock")}
                </Label>
                <Input
                  id="quantity-in-stock"
                  type="number"
                  placeholder="0"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="handler" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_handler")}
                </Label>
                <SearchableSingleSelect
                    options={employees.map(emp => ({
                      value: String(emp.id),
                      label: `${emp.first_name} ${emp.last_name}`,
                    }))}
                    value={selects.handler}
                    onValueChange={(val) => setSelects(prev => ({ ...prev, handler: val }))}
                    placeholder={t("product_list.placeholder_handler") || "Select Handler"}
                    searchPlaceholder={t("common.search") || "Search"}
                    emptyMessage={t("contact.no_employees_found") || "No employees found"}
                    className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)]"
                  />

              </div>

              <div className="space-y-2">
                <Label htmlFor="qty-ordered" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_qty_ordered")}
                </Label>
                <Input
                  id="qty-ordered"
                  type="number"
                  placeholder="0"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="reorder-level" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_reorder_level")}
                </Label>
                <Input
                  id="reorder-level"
                  type="number"
                  placeholder="0"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity-in-demand" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_quantity_in_demand")}
                </Label>
                <Input
                  id="quantity-in-demand"
                  type="number"
                  placeholder="0"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Description Information Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              {t("product_list.header_description_information")}

            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="">
              <Label htmlFor="description" className="text-sm font-semibold text-gray-700 mb-3">
                {t("product_list.label_description")}
              </Label>
              <Textarea
                id="description"
                placeholder={t("product_list.placeholder_description")}
                className="min-h-[140px] border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20 resize-none"
              />
              <p className="text-xs text-muted-foreground mt-3">
                {t("product_list.desc_content")}
              </p>
            </div>
          </CardContent>
        </Card>
        <div className="flex gap-2 w-full sm:w-auto justify-end">
          <Button
            type="button"
            onClick={handleCancel}
            disabled={loading}
            className="flex-1 sm:flex-none bg-white text-black border border-gray-300 hover:bg-gray-50 rounded-md shadow-none h-9 px-4 font-medium"
          >
            {t("product_list.button_cancel")}
          </Button>
          <Button
            type="button"
            onClick={() => handleSave(true)}
            disabled={loading}
            className="flex-1 sm:flex-none bg-gray-100 text-black border border-gray-400 hover:bg-gray-200 rounded-md shadow-none h-9 px-4 font-medium"
          >
            {t("product_list.button_save_new")}
          </Button>
          <Button
            type="button"
            className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] rounded-md flex-1 sm:flex-none shadow-none h-9 px-4 font-medium"
            onClick={() => handleSave(false)}
            disabled={loading}
          >
            {extractLoadingText(loading, t("product_list.button_save"), t)}
          </Button>
        </div>
      </div>
    </div>
  )
}

function extractLoadingText(loading: boolean, text: string, t: any) {
  return loading ? t("common.saving") : text;
}
