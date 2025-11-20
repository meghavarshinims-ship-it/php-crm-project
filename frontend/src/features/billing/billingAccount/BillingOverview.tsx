import React from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useInvoiceDetails } from '@/features/invoice/hooks/useInvoice'
import { useAuth } from '@/context/AuthContext'

const BillingOverview: React.FC = () => {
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
    paid: { label: 'Paid', bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' },
    partially_paid: { label: 'Partially Paid', bg: 'bg-orange-100', text: 'text-orange-700', dot: 'bg-orange-500' },
    unpaid: { label: 'Pending', bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500' },
    overdue: { label: 'Overdue', bg: 'bg-red-100', text: 'text-red-700', dot: 'bg-red-500' },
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
          <p className="text-lg font-semibold text-gray-700">Loading...</p>
        </div>
      )}

      <Card className='rounded-lg border bg-white py-0 shadow-sm'>
        <CardContent className='space-y-6 p-6'>
          <div className='grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]'>
            {/* Left Section */}
            <div>
              <p className='text-muted-foreground text-sm'>Bill Amount</p>
              <p className='text-4xl leading-tight font-semibold'>
                ₹{billingData?.amount_due?.toLocaleString() ?? 'N/A'}
              </p>
              <p className='text-muted-foreground mt-1 text-xs'>
                Due Date:{' '}
                <span className='font-bold text-gray-800'>
                  {billingData?.due_date ?? 'N/A'}
                </span>
              </p>

              <Button
                className='mt-3 h-9 px-4'
                disabled={!canPay}
                onClick={handlePayNow}
              >
                Pay Now
              </Button>

              <div className='mt-4 flex items-center gap-2 text-sm'>
                  <span className='text-muted-foreground'>Payment Status:</span>

                  {!billingData?.invoice_id || billingData?.invoice_id < 0 ? (
                    <span className="font-semibold text-gray-500">No Invoice</span>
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
                  <p className='text-muted-foreground text-sm'>Total Invoice Paid</p>
                  <p className='text-base font-medium'>
                    ₹{billingData?.total_paid_all_invoices?.toLocaleString() ?? 'N/A'}
                  </p>
                </div>

                <div>
                  <p className='text-muted-foreground text-sm'>Last Payment</p>
                  <p className='mt-1 font-semibold'>
                    ₹{billingData?.last_payment?.amount?.toLocaleString() ?? 'N/A'}{' '}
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
