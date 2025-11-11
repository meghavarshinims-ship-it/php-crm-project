import React from 'react'
// import { ChevronDown, Crown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
// import {
//   DropdownMenu,
//   DropdownMenuContent,
//   DropdownMenuItem,
//   DropdownMenuTrigger,
// } from '@/components/ui/dropdown-menu'

// ✅ Step 1: Define a union type for payment status
type PaymentStatus = 'Paid' | 'Pending' | 'Overdue'

const BillingOverview: React.FC = () => {
  // ✅ Step 2: Explicitly declare the variable type, and use `as const`
  const paymentStatus = 'Pending' as PaymentStatus

  // ✅ Step 3: Clean badge rendering based on status
  const getStatusBadge = (status: PaymentStatus) => {
    switch (status) {
      case 'Paid':
        return (
          <Badge
            variant='outline'
            className='border border-green-200 bg-green-100 text-green-700'
          >
            Paid
          </Badge>
        )
      case 'Pending':
        return (
          <Badge
            variant='outline'
            className='border border-yellow-200 bg-yellow-100 text-yellow-700'
          >
            Pending
          </Badge>
        )
      case 'Overdue':
        return (
          <Badge
            variant='outline'
            className='border border-red-200 bg-red-100 text-red-700'
          >
            Overdue
          </Badge>
        )
      default:
        return null
    }
  }
  // const [selectedPlan, setSelectedPlan] = useState('Enterprise')

  // const plans = [
  //   {
  //     name: 'Starter',
  //     bg: 'bg-indigo-500',
  //     icon: <Crown className='h-4 w-4 text-white' />,
  //   },
  //   {
  //     name: 'Growth',
  //     bg: 'bg-purple-500',
  //     icon: <Crown className='h-4 w-4 text-white' />,
  //   },
  //   {
  //     name: 'Enterprise',
  //     bg: 'bg-yellow-500',
  //     icon: <Crown className='h-4 w-4 text-white' />,
  //   },
  //   {
  //     name: 'Custom',
  //     bg: 'bg-blue-500',
  //     icon: <Crown className='h-4 w-4 text-white' />,
  //   },
  // ]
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
                  <p className='text-4xl leading-tight font-semibold'>
                    ₹2,500.00
                  </p>
                  <p className='text-muted-foreground mt-1 text-xs'>
                    Due Date :{' '}
                    <span className='font-bold text-gray-800'>4 Aug 2024</span>
                  </p>
                </div>

                {/* Disable "Pay Now" if Paid */}
                <Button
                  className='mt-3 h-9 px-4'
                  disabled={paymentStatus === 'Paid'}
                >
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
                    <p className='text-muted-foreground text-sm'>
                      Invoice total
                    </p>
                    <p className='text-base font-medium'>₹2,500</p>
                    {/* <Button
                      variant='outline'
                      size='sm'
                      className='mt-2 text-xs'
                    >
                      See cost breakdown
                    </Button> */}
                  </div>
                  <div>
                    <p className='text-muted-foreground text-sm'>
                      Plan renewal frequency
                    </p>
                    <p className='text-base font-medium'>Monthly renewal</p>
                    <Button
                      variant='secondary'
                      size='sm'
                      className='mt-2 text-xs'
                    >
                      Upgrade package
                    </Button>
                  </div>
                </div>

                <div className='space-y-8'>
                  <div>
                    <p className='text-muted-foreground text-sm'>
                      Monthly credits used
                    </p>
                    <p className='text-base font-medium'>12 / <span className='text-muted-foreground text-[12px]'>20</span> </p>
                    {/* <Button
                      variant='outline'
                      size='sm'
                      className='mt-2 text-xs'
                    >
                      See cost breakdown
                    </Button> */}
                  </div>
                  <div>
                    <p className='text-muted-foreground text-sm'>
                      Last Payment
                    </p>
                    <div className='mt-1 flex items-center justify-between text-sm'>
                      <p className='font-semibold'>₹2,000   <span className='text-muted-foreground mx-3 text-[16px]'> • </span>  4 Aug 2024</p>
                      {/* <ExternalLink className='h-4 w-4 opacity-60' /> */}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* RIGHT CARD */}
        {/* <Card className='flex h-fit flex-col justify-between rounded-lg border border-b-2 border-b-yellow-500 bg-white py-0 shadow-sm'>
          <CardContent className='flex w-full justify-between space-y-6 p-6'>
            <div className='flex flex-col gap-3'>
              <div className='flex h-12 w-12 items-center justify-center rounded-sm bg-yellow-500 text-xl text-yellow-600'>
                <Crown className='h-8 w-8 text-white' />
              </div>
              <p className='text-lg font-semibold'>Gold Tier</p>
            </div>
            <div>
              <div>
                <p className='text-muted-foreground mt-1 text-sm'>
                  Next invoice date:
                </p>
                <p className='text-gray-800 mt-1 text-sm'>
                  <strong>Jul 22, 2024</strong>
                </p>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant='outline'
                    className='w-full justify-between text-sm font-medium mt-4'
                  >
                    <span className='flex items-center gap-2'>
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-md ${
                          plans.find((p) => p.name === selectedPlan)?.bg ||
                          'bg-gray-100'
                        }`}
                      >
                        {plans.find((p) => p.name === selectedPlan)?.icon}
                      </span>
                      <span className='font-medium'>{selectedPlan}</span>
                    </span>
                    <ChevronDown className='h-4 w-4 opacity-60' />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align='end'
                  className='w-full space-y-1 p-2'
                >
                  {plans.map((plan) => {
                    const isSelected = selectedPlan === plan.name
                    return (
                      <DropdownMenuItem
                        key={plan.name}
                        onClick={() => setSelectedPlan(plan.name)}
                        className={`flex cursor-pointer items-center justify-between rounded-md px-3 py-2 transition-colors ${isSelected ? 'bg-gray-100 font-semibold' : 'hover:bg-gray-50'}`}
                      >
                        <span className='flex items-center gap-3'>
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-md ${
                              isSelected ? `${plan.bg}` : `${plan.bg}`
                            }`}
                          >
                            {plan.icon}
                          </span>
                          <span
                            className={`${isSelected ? 'text-gray-900' : 'text-gray-700'}`}
                          >
                            {plan.name}
                          </span>
                        </span>
                        {isSelected && (
                          <span className='text-xs font-medium text-gray-500'>
                            ✓ Current plan
                          </span>
                        )}
                      </DropdownMenuItem>
                    )
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardContent>
        </Card> */}
      </div>

      
    </div>
  )
}

export default BillingOverview
