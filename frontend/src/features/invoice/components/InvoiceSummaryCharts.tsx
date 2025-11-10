import { Card } from "@/components/ui/card"
import { DollarSign, Wallet, CircleDollarSign, ArrowLeft, ArrowRight } from "lucide-react"
//import { InvoiceSummaryProps } from "../api/invoice";


interface InvoiceSummaryProps {
  summary?: {
    over_total?: number | string;
    over_total_date:string | null
    over_paid_amount?: number | string;
    over_paid_amount_date?:string | null
    un_paid_amount?: number | string;
    un_paid_date?: string | null
    due_in_7_days?: number | string;
    due_in_7_days_date?:string | null
  };
}

const InvoiceSummary: React.FC<InvoiceSummaryProps> = ({ summary }) => {


  const stats = [
    {
      title: "Total Invoices",
      value: `$${summary?.over_total ?? 0}`,
      icon: (
        <div className="flex items-center">
          <DollarSign className="w-5 h-5 text-green-600" />
          <ArrowLeft className="w-4 h-4 text-green-600 ml-[-5px]" />
        </div>
      ),
      color: "text-green-600",
      lastUpdate: summary?.over_total_date ?? '-',
    },
    {
      title: "Total Paid",
      value: `$${summary?.over_paid_amount ?? 0}`,
      icon: (
        <div className="flex items-center">
          <DollarSign className="w-5 h-5 text-blue-600" />
          <ArrowRight className="w-4 h-4 text-blue-600 ml-[-5px]" />
        </div>
      ),
      color: "text-blue-600",
      lastUpdate: summary?.over_paid_amount_date ?? '-',
    },
    {
      title: "Total Unpaid",
      value: `$${summary?.un_paid_amount ?? 0}`,
      icon: <Wallet className="w-5 h-5 text-amber-500" />,
      color: "text-amber-500",
       lastUpdate: summary?.un_paid_date ?? '-',
    },
    {
      title: "Upcoming Due (Next 7 Days)",
       value: `$${summary?.due_in_7_days ?? 0}`,
      icon: <CircleDollarSign className="w-5 h-5 text-red-500" />,
      color: "text-red-500",
     lastUpdate: summary?.due_in_7_days_date ?? '-',
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      {/* Summary Card Row */}
      <Card className="w-full rounded-lg border border-gray-200 shadow-sm bg-white py-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-200">
          {stats.map((item, index) => (
            <div key={index} className="py-3 px-5 flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                {item.icon}
                <span className="text-sm font-medium text-gray-600">
                  {item.title}
                </span>
              </div>
              <p className="text-2xl font-semibold text-gray-900">
                {item.value}
              </p>
              <p className="text-xs text-gray-500 mt-2 font-semibold">
                Last update: {item.lastUpdate}
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}

export default InvoiceSummary
