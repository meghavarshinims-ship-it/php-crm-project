import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useInvoiceDetails } from '@/features/invoice/hooks/useInvoice'
import { useAuth } from '@/context/AuthContext'
import { useTranslation } from 'react-i18next'

const BillingOverview: React.FC = () => {
  const { t } = useTranslation()
  const { company } = useAuth()
  const { data: billingData, isLoading } = useInvoiceDetails(company?.id)

  const handlePayNow = () => {
    if (billingData?.stripe_checkout_link) {
      window.open(billingData.stripe_checkout_link, '_blank')
    }
  }

  const canPay =
    (billingData?.status === 'unpaid' || billingData?.status === 'partially_paid') &&
    !!billingData?.stripe_checkout_link;

  const statusStyles: Record<string, { label: string; bg: string; text: string; dot: string }> = {
    paid: { label: t('billing.paid'), bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' },
    partially_paid: { label: t('invoice.partially_paid'), bg: 'bg-orange-100', text: 'text-orange-700', dot: 'bg-orange-500' },
    unpaid: { label: t('billing.pending'), bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500' },
    overdue: { label: t('invoice.over_due'), bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' },
  }

  // Normalize and map status safely
  const statusKey = billingData?.status?.toLowerCase?.() || 'unpaid'
  const styles = statusStyles[statusKey]
  const displayLabel = styles?.label || billingData?.status || 'N/A'

  return (
    <div className='relative space-y-6'>
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-white bg-opacity-70">
          <p className="text-lg font-semibold text-gray-700">{t('billing.loading')}</p>
        </div>
      )}

      <Card className='rounded-lg border bg-white py-0 shadow-sm'>
        <CardContent className='space-y-6 p-6'>
          <div className='grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]'>
            {/* Left Section */}
            <div>
              <p className='text-muted-foreground text-sm'>{t('billing.bill_amount')}</p>
              <p className='text-4xl leading-tight font-semibold'>
                ${billingData?.amount_due?.toLocaleString() ?? 'N/A'}
              </p>
              <p className='text-muted-foreground mt-1 text-xs'>
                {t('billing.due_date_label')}{' '}
                <span className='font-bold text-gray-800'>
                  {billingData?.due_date ?? 'N/A'}
                </span>
              </p>

              <Button
                className='mt-3 h-9 px-4'
                disabled={!canPay}
                onClick={handlePayNow}
              >
                {t('billing.pay_now')}
              </Button>

              <div className='mt-4 flex items-center gap-2 text-sm'>
                <span className='text-muted-foreground'>{t('billing.payment_status')}</span>

                {!billingData?.invoice_id || billingData?.invoice_id < 0 ? (
                  <span className="font-semibold text-gray-500">{t('billing.no_invoice')}</span>
                ) : styles ? (
                  <span
                    className={`inline-flex items-center gap-2 rounded-sm px-2 py-1 text-xs font-semibold ${styles.bg} ${styles.text}`}
                  >
                    <span className={`h-2 w-2 rounded-full ${styles.dot}`}></span>
                    {displayLabel}
                  </span>
                ) : (
                  <span className="font-semibold">{displayLabel}</span>
                )}
              </div>

            </div>

            {/* Right Section */}
            <div className='grid grid-cols-1 gap-6 border-l pl-6 md:grid-cols-2'>
              <div className='space-y-8 border-r border-gray-300'>
                <div>
                  <p className='text-muted-foreground text-sm'>{t('billing.total_invoice_paid')}</p>
                  <p className='text-base font-medium'>
                    ${billingData?.total_paid_all_invoices?.toLocaleString() ?? 'N/A'}
                  </p>
                </div>

                <div>
                  <p className='text-muted-foreground text-sm'>{t('billing.last_payment')}</p>
                  <p className='mt-1 font-semibold'>
                    ${billingData?.last_payment?.amount?.toLocaleString() ?? 'N/A'}{' '}
                    <span className='text-muted-foreground mx-3 text-[16px]'>•</span>
                    {billingData?.last_payment?.date ?? 'N/A'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default BillingOverview
