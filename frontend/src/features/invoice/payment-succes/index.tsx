import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Info } from "lucide-react";
import { getInvoiceById, InvoiceListResponse } from "../api/invoice";
import { useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

const PaymentSuccess = () => {
  const { t } = useTranslation();
  const [invoice, setInvoice] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const { invoice_id }: any = useSearch({
    from: "/(auth)/payment-success/",
  });

  const invoiceId = invoice_id;

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        const response: InvoiceListResponse = await getInvoiceById(invoiceId);
        setInvoice(response.data);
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
        <p className="text-gray-500">{t("payment.loading")}</p>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-red-500">{t("payment.not_found")}</p>
      </div>
    );
  }

  const totalAmount = parseFloat(invoice.total_amount) || 0;
  const taxPercentage = parseFloat(invoice.tax_percentage) || 0;

  const subtotal = totalAmount / (1 + taxPercentage / 100);

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50 p-4">
      <Card className="w-full max-w-2xl shadow-lg">
        <CardHeader className="text-center bg-green-50 py-6 rounded-t-lg">
          <CheckCircle className="w-14 h-14 text-green-600 mx-auto mb-2" />
          <CardTitle className="text-2xl text-green-700 font-bold">
            {t("payment.success_title")}
          </CardTitle>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Company Info */}
          <div>
            <h3 className="text-gray-700 font-semibold text-lg">
              {t("payment.company")}
            </h3>
            <p className="text-gray-800">{invoice.company_name}</p>
          </div>

          {/* Billing Table */}
          <div>
            <h3 className="text-gray-700 font-semibold text-lg mb-2">
              {t("payment.billing_details")}
            </h3>
            <table className="w-full border border-gray-300 rounded-lg border-collapse">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-2 border text-left">
                    {t("payment.billing_type")}
                  </th>
                  <th className="px-4 py-2 border text-left">
                    {t("payment.frequency")}
                  </th>
                  <th className="px-4 py-2 border text-right">
                    {t("payment.amount")}
                  </th>
                  <th className="px-4 py-2 border text-right">
                    {t("payment.total")}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="px-4 py-2 border">{invoice.billing_type}</td>
                  <td className="px-4 py-2 border">{invoice.billing_frequency}</td>
                  <td className="px-4 py-2 border text-right">
                    ${subtotal.toFixed(2)}
                  </td>
                  <td className="px-4 py-2 border text-right">
                    ${subtotal.toFixed(2)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Amount Breakdown */}
          <div className="space-y-1 text-right mt-2">
            <div className="text-gray-600">
              {t("payment.subtotal")}: ${subtotal.toFixed(2)}
            </div>
            <div className="text-gray-600">
              {t("payment.tax")}: $
              {(subtotal * taxPercentage / 100).toFixed(2)}
            </div>
            <div className="font-semibold text-gray-800 text-lg">
              {t("payment.grand_total")}: $
              {(subtotal + subtotal * taxPercentage / 100).toFixed(2)}
            </div>
          </div>

          {/* Payment Note */}
          <div className="flex items-start bg-yellow-50 p-4 rounded-md text-yellow-700">
            <Info className="w-5 h-5 mr-2 mt-0.5" />
            <p className="text-sm">{t("payment.note")}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PaymentSuccess;
