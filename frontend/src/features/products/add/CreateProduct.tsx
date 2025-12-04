import { useState, useRef } from 'react'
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
  CheckCircle2,
 // Plus,
 // Grid3x3,
  CalendarIcon
} from 'lucide-react'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Calendar as CalendarComponent } from '@/components/ui/calendar'
import { toast } from '@/lib/toast-utils'
import { useTranslation } from "react-i18next"


// Date picker component with MM/dd/yyyy format
const formatDate = (date?: Date) => {
  if (!date) return ""
  const mm = String(date.getMonth() + 1).padStart(2, "0")
  const dd = String(date.getDate()).padStart(2, "0")
  const yyyy = date.getFullYear()
  return `${mm}/${dd}/${yyyy}`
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
      const { t } = useTranslation();

  const params = useParams({ strict: false })
  const identifier = (params as any)?.identifier
  // const [productImage, setProductImage] = useState<string>('/images/formAvatar.png')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const formRef = useRef<HTMLFormElement | null>(null)
  const [formKey, setFormKey] = useState(0)
  const [salesStartDate, setSalesStartDate] = useState<Date | undefined>(undefined)
  const [salesEndDate, setSalesEndDate] = useState<Date | undefined>(undefined)
  const [supportStartDate, setSupportStartDate] = useState<Date | undefined>(undefined)
  const [supportEndDate, setSupportEndDate] = useState<Date | undefined>(undefined)

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      // reader.onloadend = () => {
      //   setProductImage(reader.result as string)
      // }
      reader.readAsDataURL(file)
    }
  }

  const handleCancel = () => {
    navigate({ to: `/${identifier}/products` })
  }

  const clearForm = () => {
    // Reset form
    if (formRef.current) {
      formRef.current.reset()
    }
    // Reset image
    // setProductImage('/images/formAvatar.png')
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    // Reset date states
    setSalesStartDate(undefined)
    setSalesEndDate(undefined)
    setSupportStartDate(undefined)
    setSupportEndDate(undefined)
    // Force re-render of Select components by changing key
    setFormKey(prev => prev + 1)
  }

  const handleSave = () => {
    toast.success(t("product_list.product_sucess"), { duration: 3000 })
    setTimeout(() => {
      navigate({ to: `/${identifier}/products` })
    }, 500)
  }

  const handleSaveAndNew = () => {
    toast.success(t("product_list.product_sucess"), { duration: 3000 })
    clearForm()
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
        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            type="button"
            onClick={handleCancel}
            className="flex-1 sm:flex-none bg-white text-black border border-gray-300 hover:bg-gray-50 rounded-md shadow-none h-9 px-4 font-medium"
          >
            {t("product_list.button_cancel")}
          </Button>
          <Button 
            type="button"
            onClick={handleSaveAndNew}
            className="flex-1 sm:flex-none bg-gray-100 text-black border border-gray-400 hover:bg-gray-200 rounded-md shadow-none h-9 px-4 font-medium"
          >
            {t("product_list.button_save_new")}
          </Button>
          <Button 
            type="button"
            className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] rounded-md flex-1 sm:flex-none shadow-none h-9 px-4 font-medium" 
            onClick={handleSave}
          >
            {t("product_list.button_save")}
          </Button>
        </div>
      </div>

      <form ref={formRef} key={formKey} className="px-2 space-y-6">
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
                  <AvatarImage src="https://skadai.hexagonsolutions.net/static/images/logo-bot-arche-crm-removebg-preview.png" alt="Product" className="object-cover" />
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
                <Label htmlFor="product-owner" className="text-sm font-semibold text-gray-700">
                    {t("product_list.label_product_owner")}
                </Label>
                <Input
                  id="product-owner"
                  defaultValue="Mohan Raj"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-code" className="text-sm font-semibold text-gray-700">
                 {t("product_list.label_product_code")}
                </Label>
                <Input 
                  id="product-code" 
                  placeholder= {t("product_list.placeholder_product_code")}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-active" className="text-sm font-semibold text-gray-700">
                 {t("product_list.label_product_active")}
                </Label>
                <Select>
                  <SelectTrigger id="product-active" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder= {t("product_list.placeholder_product_active")}/>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <span>{t("product_list.active")}</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="no">
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 rounded-full border-2 border-gray-400"></div>
                        <span>{t("product_list.inactive")}</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-name" className="text-sm font-semibold text-gray-700">
                  {t("product_list.label_product_name")}<span className="text-destructive ml-1">*</span>
                </Label>
                <Input 
                  id="product-name" 
                 placeholder= {t("product_list.placeholder_product_name")}
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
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
                <Select>
                  <SelectTrigger id="manufacturer" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue  placeholder={t("product_list.placeholder_manufacturer")} />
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
                <Select>
                  <SelectTrigger id="product-category" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder={t("product_list.placeholder_product_category")}  />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="category1">{t("product_list.category_1")}</SelectItem>
                    <SelectItem value="category2">{t("product_list.category_2")}</SelectItem>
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
                  value={salesStartDate}
                  onChange={setSalesStartDate}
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
                  value={salesEndDate}
                  onChange={setSalesEndDate}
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
                  value={supportStartDate}
                  onChange={setSupportStartDate}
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
                  value={supportEndDate}
                  onChange={setSupportEndDate}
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
                <Select>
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
                <Select defaultValue="box">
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
                <Select>
                  <SelectTrigger id="handler" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue  placeholder={t("product_list.placeholder_handler")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="handler1">{t("product_list.handler_1")}</SelectItem>
                    <SelectItem value="handler2">{t("product_list.handler_2")}</SelectItem>
                  </SelectContent>
                </Select>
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
              <Label htmlFor="description" className="text-sm font-semibold text-gray-700">
                 {t("product_list.label_description")}
              </Label>
              <Textarea
                id="description"
               placeholder={t("product_list.placeholder_description")}
                className="min-h-[140px] border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20 resize-none"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {t("product_list.desc_content")}
              </p>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
