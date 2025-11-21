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
    toast.success('Product saved successfully', { duration: 3000 })
    setTimeout(() => {
      navigate({ to: `/${identifier}/products` })
    }, 500)
  }

  const handleSaveAndNew = () => {
    toast.success('Product saved successfully', { duration: 3000 })
    clearForm()
  }

  return (
    <div className="space-y-6 py-4 w-full">
      {/* Enhanced Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 px-2 pb-4 border-b border-gray-200">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="p-2 text-2xl font-bold text-gray-900">Create Product</h1>
         </div>
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button 
            type="button"
            onClick={handleCancel}
            className="flex-1 sm:flex-none bg-white text-black border border-gray-300 hover:bg-gray-50 rounded-md shadow-none h-9 px-4 font-medium"
          >
            Cancel
          </Button>
          <Button 
            type="button"
            onClick={handleSaveAndNew}
            className="flex-1 sm:flex-none bg-gray-100 text-black border border-gray-400 hover:bg-gray-200 rounded-md shadow-none h-9 px-4 font-medium"
          >
            Save and New
          </Button>
          <Button 
            type="button"
            className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] rounded-md flex-1 sm:flex-none shadow-none h-9 px-4 font-medium" 
            onClick={handleSave}
          >
            Save
          </Button>
        </div>
      </div>

      <form ref={formRef} key={formKey} className="px-2 space-y-6">
        {/* Product Image Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              Product Image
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
                <p className="text-sm font-medium text-gray-700 mb-1">Upload Product Image</p>
                <p className="text-xs text-muted-foreground">Recommended: 500x500px, JPG or PNG format</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Information Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              Product Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="product-owner" className="text-sm font-semibold text-gray-700">
                  Product Owner
                </Label>
                <Input
                  id="product-owner"
                  defaultValue="Mohan Raj"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-code" className="text-sm font-semibold text-gray-700">
                  Product Code
                </Label>
                <Input 
                  id="product-code" 
                  placeholder="Enter product code"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-active" className="text-sm font-semibold text-gray-700">
                  Product Active
                </Label>
                <Select>
                  <SelectTrigger id="product-active" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                        <span>Active</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="no">
                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 rounded-full border-2 border-gray-400"></div>
                        <span>Inactive</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-name" className="text-sm font-semibold text-gray-700">
                  Product Name <span className="text-destructive ml-1">*</span>
                </Label>
                <Input 
                  id="product-name" 
                  placeholder="Enter product name"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="vendor-name" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Building2 className="h-3.5 w-3.5 text-gray-500" />
                  Vendor Name
                </Label>
                <Input 
                  id="vendor-name" 
                  placeholder="Enter vendor name"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="manufacturer" className="text-sm font-semibold text-gray-700">
                  Manufacturer
                </Label>
                <Select>
                  <SelectTrigger id="manufacturer" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder="Select manufacturer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manufacturer1">Manufacturer 1</SelectItem>
                    <SelectItem value="manufacturer2">Manufacturer 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-category" className="text-sm font-semibold text-gray-700">
                  Product Category
                </Label>
                <Select>
                  <SelectTrigger id="product-category" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="category1">Category 1</SelectItem>
                    <SelectItem value="category2">Category 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="sales-start-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  Sales Start Date
                </Label>
                <DatePicker 
                  id="sales-start-date"
                  value={salesStartDate}
                  onChange={setSalesStartDate}
                  placeholder="Select sales start date"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sales-end-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  Sales End Date
                </Label>
                <DatePicker 
                  id="sales-end-date"
                  value={salesEndDate}
                  onChange={setSalesEndDate}
                  placeholder="Select sales end date"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="support-start-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  Support Start Date
                </Label>
                <DatePicker 
                  id="support-start-date"
                  value={supportStartDate}
                  onChange={setSupportStartDate}
                  placeholder="Select support start date"
                  className="h-10 border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="support-end-date" className="text-sm font-semibold text-gray-700 flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-gray-500" />
                  Support End Date
                </Label>
                <DatePicker 
                  id="support-end-date"
                  value={supportEndDate}
                  onChange={setSupportEndDate}
                  placeholder="Select support end date"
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
              Price Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="unit-price" className="text-sm font-semibold text-gray-700">
                  Unit Price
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
                  Tax
                </Label>
                <Select>
                  <SelectTrigger id="tax" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder="Select tax" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tax1">Tax 1</SelectItem>
                    <SelectItem value="tax2">Tax 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="commission-rate" className="text-sm font-semibold text-gray-700">
                  Commission Rate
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
                  Taxable
                </Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stock Information Section - Enhanced */}
        <Card className="border-gray-200 shadow-sm hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              Stock Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="charge-unit" className="text-sm font-semibold text-gray-700">
                  Charge Unit
                </Label>
                <Select defaultValue="box">
                  <SelectTrigger id="charge-unit" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="box">Box</SelectItem>
                    <SelectItem value="piece">Piece</SelectItem>
                    <SelectItem value="unit">Unit</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity-in-stock" className="text-sm font-semibold text-gray-700">
                  Quantity in Stock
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
                  Handler
                </Label>
                <Select>
                  <SelectTrigger id="handler" className="w-full h-10 border-gray-300 focus:border-[var(--crm-btn-color)]">
                    <SelectValue placeholder="Select handler" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="handler1">Handler 1</SelectItem>
                    <SelectItem value="handler2">Handler 2</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="qty-ordered" className="text-sm font-semibold text-gray-700">
                  Qty Ordered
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
                  Reorder Level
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
                  Quantity in Demand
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
              Description Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="">
              <Label htmlFor="description" className="text-sm font-semibold text-gray-700">
                Description
              </Label>
              <Textarea
                id="description"
                placeholder="Enter detailed product description..."
                className="min-h-[140px] border-gray-300 focus:border-[var(--crm-btn-color)] focus:ring-[var(--crm-btn-color)]/20 resize-none"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Provide a comprehensive description of your product features and benefits
              </p>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
