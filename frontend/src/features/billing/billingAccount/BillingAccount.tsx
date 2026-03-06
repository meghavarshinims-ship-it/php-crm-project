import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { CommonTable } from '@/components/common-table/CommonTable'
import Pagination from '@/components/pagination/pagination'
import { getInvoiceColumns } from '@/features/invoice/components/InvoiceColumns'
import { useInvoice } from '@/features/invoice/hooks/useInvoice'
import BillingOverview from './BillingOverview'
import { useTranslation } from 'react-i18next'

// 💡 Loading Skeleton for Billing Table
const BillingTableSkeleton = () => (
  <Card className='w-full rounded-xl bg-white shadow-sm'>
    <CardContent className='space-y-4 p-6'>
      {[...Array(6)].map((_, row) => (
        <div key={row} className='grid grid-cols-6 gap-4'>
          {[...Array(6)].map((_, col) => (
            <Skeleton key={col} className='h-5 w-full' />
          ))}
        </div>
      ))}
    </CardContent>
  </Card>
)

export default function BillingAccount() {
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState(1)
  const [searchQuery, setSearchQuery] = useState('')
  const [activeTab, setActiveTab] = useState('all')

  const { company } = useAuth()

  const { data: invoiceInfo, isLoading } = useInvoice(
    page,
    searchQuery,
    activeTab,
    company?.id,
    i18n.language
  )

  const tabs = [
    { key: 'all', label: t('billing.all') },
    { key: 'paid', label: t('billing.paid') },
    { key: 'unpaid', label: t('billing.pending') },
  ]

  const invoiceColumns = useMemo(() => getInvoiceColumns(t), [])
  const invoices = invoiceInfo?.data || []

  const handleTabChange = (tab: string) => {
    setActiveTab(tab)
    setPage(1)
  }

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
    setPage(1)
  }

  return (
    <div className='space-y-6'>
      {/* Top Billing Summary */}
      <BillingOverview />
      <Card className='gap-0 rounded-xl bg-white py-0 shadow-sm'>
        <div className='flex flex-wrap items-center justify-between gap-3 px-6 py-4'>
          <h3 className='text-base font-bold'>{t('billing.invoices')}</h3>
          <div className='flex flex-wrap items-center gap-3'>
            <div className='flex flex-wrap items-center gap-2'>
              {tabs.map((tab) => (
                <Button
                  key={tab.key}
                  variant={activeTab === tab.key ? 'default' : 'outline'}
                  className={`h-[36px] rounded-md px-4 text-sm font-medium ${activeTab === tab.key
                      ? 'bg-[var(--crm-btn-color)] text-white hover:bg-blue-700'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                    }`}
                  onClick={() => handleTabChange(tab.key)}
                >
                  {tab.label}
                </Button>
              ))}
            </div>
            <div className='relative w-full md:w-[240px]'>
              <Search className='absolute top-2.5 left-3 h-4 w-4 text-gray-400' />
              <Input
                type='text'
                placeholder={t('billing.search_clients')}
                value={searchQuery}
                onChange={handleSearchChange}
                className='h-[36px] rounded-md pl-9'
              />
            </div>
          </div>
        </div>
        {/* Table / Skeleton / Empty */}
        {isLoading ? (
          <BillingTableSkeleton />
        ) : invoices.length > 0 ? (
          <CardContent className='p-0'>
            <CommonTable
              columns={invoiceColumns}
              data={invoices}
              disableRowClick
            />
          </CardContent>
        ) : (
          <Card className='bg-white p-6 text-center text-gray-500 m-6'>
            {t('billing.no_invoice_records')}
          </Card>
        )}
      </Card>
      {/* Pagination */}
      {invoiceInfo?.meta && invoices.length > 0 && (
        <Pagination
          page={invoiceInfo.meta.current_page}
          total={invoiceInfo.meta.total}
          pageSize={invoiceInfo.meta.per_page}
          lastSize={invoiceInfo.meta.last_page}
          onPageChange={setPage}
        />
      )}
    </div>
  )
}
