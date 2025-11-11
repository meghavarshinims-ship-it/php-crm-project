import React from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

type PaymentStatus = 'Paid' | 'Pending' | 'Overdue'

interface BillingOverviewProps {
  amountDue?: number
  dueDate?: string
  lastPayment?: { amount: number; date: string }
  monthlyCreditsUsed?: number
  monthlyCreditsTotal?: number
  paymentStatus?: PaymentStatus
  planRenewalFrequency?: string
}

const BillingOverview: React.FC<BillingOverviewProps> = ({
  amountDue = 0,
  dueDate = '4 Aug 2024',
  lastPayment = { amount: 2000, date: '4 Aug 2024' },
  monthlyCreditsUsed = 12,
  monthlyCreditsTotal = 20,
  paymentStatus = 'Pending',
  planRenewalFrequency = 'Monthly renewal',
}) => {

  const getStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'Paid':
        return (
          <Badge variant='outline' className='border border-green-200 bg-green-100 text-green-700'>
            Paid
          </Badge>
        )
      case 'Pending':
        return (
          <Badge variant='outline' className='border border-yellow-200 bg-yellow-100 text-yellow-700'>
            Pending
          </Badge>
        )
      case 'Overdue':
        return (
          <Badge variant='outline' className='border border-red-200 bg-red-100 text-red-700'>
            Overdue
          </Badge>
        )
      default:
        return null
    }
  }

  return (
    <div className='space-y-6'>
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-[1fr]'>
        {/* LEFT CARD */}
        <Card className='rounded-lg border bg-white py-0 shadow-sm'>
          <CardContent className='space-y-6 p-6'>
            <div className='grid grid-cols-1 gap-6 lg:grid-cols-[1fr_2fr]'>
              <div>
                <div>
                  <p className='text-muted-foreground text-sm'>Bill Amount</p>
                  <p className='text-4xl leading-tight font-semibold'>₹{amountDue.toLocaleString()}</p>
                  <p className='text-muted-foreground mt-1 text-xs'>
                    Due Date: <span className='font-bold text-gray-800'>{dueDate}</span>
                  </p>
                </div>

                <Button className='mt-3 h-9 px-4' disabled={paymentStatus === 'Paid'}>
                  {paymentStatus === 'Paid' ? 'Already Paid' : 'Pay Now'}
                </Button>

                <div className='mt-4 flex items-center gap-2 text-sm'>
                  <span className='text-muted-foreground'>Payment Status:</span>
                  {getStatusBadge(paymentStatus)}
                </div>
              </div>

              <div className='grid grid-cols-1 gap-6 border-l pl-6 md:grid-cols-2'>
                <div className='space-y-8 border-r border-gray-300'>
                  <div>
                    <p className='text-muted-foreground text-sm'>Invoice total</p>
                    <p className='text-base font-medium'>₹{amountDue.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className='text-muted-foreground text-sm'>Plan renewal frequency</p>
                    <p className='text-base font-medium'>{planRenewalFrequency}</p>
                    <Button variant='secondary' size='sm' className='mt-2 text-xs'>
                      Upgrade package
                    </Button>
                  </div>
                </div>

                <div className='space-y-8'>
                  <div>
                    <p className='text-muted-foreground text-sm'>Monthly credits used</p>
                    <p className='text-base font-medium'>
                      {monthlyCreditsUsed} / <span className='text-muted-foreground text-[12px]'>{monthlyCreditsTotal}</span>
                    </p>
                  </div>
                  <div>
                    <p className='text-muted-foreground text-sm'>Last Payment</p>
                    <div className='mt-1 flex items-center justify-between text-sm'>
                      <p className='font-semibold'>
                        ₹{lastPayment.amount.toLocaleString()}{' '}
                        <span className='text-muted-foreground mx-3 text-[16px]'>•</span> {lastPayment.date}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default BillingOverview
