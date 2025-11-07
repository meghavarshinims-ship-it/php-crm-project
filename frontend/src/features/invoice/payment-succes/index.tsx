import  { useEffect, useState } from "react"; 
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Info } from "lucide-react";
import { getInvoiceById } from "../api/invoice";
import { InvoiceListResponse } from "../api/invoice";
import { useSearch } from "@tanstack/react-router";

const PaymentSuccess = () => {
  const [invoice, setInvoice] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

   const { invoice_id }: any = useSearch({
       from: '/(auth)/payment-success/',
     })

     const invoiceId = invoice_id;


  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const response: InvoiceListResponse = await getInvoiceById(invoiceId);
        setInvoice(response.data); // assuming single invoice returned
      } catch (error) {
        console.error("Failed to fetch invoice:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchInvoice();
  }, [invoiceId]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-red-500">Page not found.</p>
      </div>
    );
  }

 const totalAmount = parseFloat(invoice.total_amount) || 0;  // includes tax
const taxPercentage = parseFloat(invoice.tax_percentage) || 0;

// Calculate subtotal (amount before tax)
const subtotal = totalAmount / (1 + taxPercentage / 100);


  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-2xl shadow-lg">
        {/* Header */}
        <CardHeader className="text-center bg-green-50 py-6 rounded-t-lg">
          <CheckCircle className="w-14 h-14 text-green-600 mx-auto mb-2" />
          <CardTitle className="text-2xl text-green-700 font-bold">
            Payment Successful!
          </CardTitle>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Company Info */}
          <div>
            <h3 className="text-gray-700 font-semibold text-lg">Company:</h3>
            <p className="text-gray-800">{invoice.company_name}</p>
          </div>

          {/* Billing Table */}
          <div>
            <h3 className="text-gray-700 font-semibold text-lg mb-2">Billing Details</h3>
            <table className="w-full border border-gray-300 rounded-lg border-collapse">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-2 border border-gray-300 text-left">Billing Type</th>
                  <th className="px-4 py-2 border border-gray-300 text-left">Frequency</th>
                  <th className="px-4 py-2 border border-gray-300 text-right">Amount</th>
                  <th className="px-4 py-2 border border-gray-300 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-4 py-2 border border-gray-300">{invoice.billing_type}</td>
                  <td className="px-4 py-2 border border-gray-300">{invoice.billing_frequency}</td>
                  <td className="px-4 py-2 border border-gray-300 text-right">${subtotal.toFixed(2)}</td>
                  <td className="px-4 py-2 border border-gray-300 text-right">${subtotal.toFixed(2)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Amount Breakdown */}
          <div className="space-y-1 text-right mt-2">
            <div className="text-gray-600">
              <span>Subtotal: ${subtotal.toFixed(2)}</span>
            </div>
            <div className="text-gray-600">
              <span>Tax: ${(subtotal * (parseFloat(invoice.tax_percentage) || 0) / 100).toFixed(2)}</span>
            </div>
            <div className="font-semibold text-gray-800 text-lg">
              <span>Grand Total: ${(subtotal + (subtotal * (parseFloat(invoice.tax_percentage) || 0) / 100)).toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Note */}
          <div className="flex items-start bg-yellow-50 p-4 rounded-md text-yellow-700">
            <Info className="w-5 h-5 mr-2 mt-0.5" />
            <p className="text-sm">
              This is a confirmation of your payment. Please keep this record for your reference.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccess;
