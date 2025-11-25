<?php
 
namespace App\Http\Controllers\Api;
 
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Services\Contracts\InvoiceServiceInterface;
use App\Http\Resources\InvoiceResource;
use App\Http\Requests\StoreInvoiceRequest;
use App\Http\Requests\UpdateInvoiceRequest;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Carbon\Carbon;
use App\Models\Invoice; 
use App\Models\Company; 
use Illuminate\Support\Facades\DB; // Add this
use Mpdf\Mpdf; // Add this
 
class InvoiceController extends Controller
{
    public function __construct(protected InvoiceServiceInterface $service)
    {
    }
 
    public function index(Request $request)
    {
        $filters = $request->only(['company_id','status','q','tab','per_page']);
    $perPage = (int) ($filters['per_page'] ?? 15);
 
    $paginatedInvoices = $this->service->list($filters, $perPage);
 
 
    $latestUpdateAll = null;
    $latestPaidUpdate = null;
    $latestUnpaidUpdate = null;
    $latestDueSoonUpdate = null;
 
    // Compute summary on current page
    $today = Carbon::today();
    $overTotal = $overPaidAmount = $unPaidAmount = $dueIn7Days = 0;
 
    foreach ($paginatedInvoices->items() as $invoice) {
 
    $updatedAt = Carbon::parse($invoice->updated_at);
    $latestUpdateAll = $latestUpdateAll ? max($latestUpdateAll, $updatedAt) : $updatedAt;
 
 
        $baseAmount = (float) $invoice->total_amount;
        $taxPercent = (float) $invoice->tax_percentage;
        $taxAmount = ($baseAmount * $taxPercent) / 100;
        $grandTotal = $baseAmount + $taxAmount;
        $overTotal += $grandTotal;
 
 
        $paidAmount = (float)$invoice->paid_amount;
        $remaining = max($grandTotal - $paidAmount, 0);
        if ($remaining > 0) {
            $unPaidAmount += $remaining;
        }
 
 
       $dueDate = $invoice->due_date ? Carbon::parse($invoice->due_date) : null;
 
        if ($dueDate && $dueDate->gte($today) && $dueDate->lte($today->copy()->addDays(7))) {
            $dueIn7Days += $remaining;
        }
 
     
      //  if ($dueDate && $dueDate->lt($today) && $remaining > 0) {
 
            $overPaidAmount += $paidAmount;
        //}
 
 
          if ($paidAmount > 0) {
        $latestPaidUpdate = $latestPaidUpdate ? max($latestPaidUpdate, $updatedAt) : $updatedAt;
    }
    if ($remaining > 0) {
        $latestUnpaidUpdate = $latestUnpaidUpdate ? max($latestUnpaidUpdate, $updatedAt) : $updatedAt;
    }
 
    $dueDate = Carbon::parse($invoice->due_date);
    if ($dueDate && $dueDate->gte($today) && $dueDate->lte($today->copy()->addDays(7))) {
        $latestDueSoonUpdate = $latestDueSoonUpdate ? max($latestDueSoonUpdate, $updatedAt) : $updatedAt;
    }
 
 
 
    }
 
    $format = fn($date) => $date ? Carbon::parse($date)->format('m/d/Y') : null;
 
 
    // Wrap paginator in ResourceCollection with meta
    return InvoiceResource::collection($paginatedInvoices)
        ->additional([
            'meta' => [
                'summary' => [
                    'over_total' => number_format($overTotal,2),
                    'over_total_date' => $format($latestUpdateAll),
                    'over_paid_amount' => number_format($overPaidAmount,2),
                    'over_paid_amount_date' => $format($latestPaidUpdate),
                    'un_paid_amount' => number_format($unPaidAmount,2),
                     'un_paid_date' => $format($latestUnpaidUpdate),
                    'due_in_7_days' => number_format($dueIn7Days,2),
                    'due_in_7_days_date' =>  $format($latestDueSoonUpdate),
                ]
            ]
        ]);
 
    }
 
    public function show(int $id)
    {
        $invoice = $this->service->find($id);
        if (! $invoice) {
            return response()->json(['message' => 'Invoice not found'], Response::HTTP_NOT_FOUND);
        }
        return new InvoiceResource($invoice);
    }
 
    public function store(StoreInvoiceRequest $request)
    {
        $invoice = $this->service->create($request->validated());
        return (new InvoiceResource($invoice))
            ->response()
            ->setStatusCode(Response::HTTP_CREATED);
    }
 
    public function update(UpdateInvoiceRequest $request, int $id)
    {
        try {
            $invoice = $this->service->update($id, $request->validated());
            return new InvoiceResource($invoice);
        } catch (ModelNotFoundException $e) {
            return response()->json(['message' => 'Invoice not found'], Response::HTTP_NOT_FOUND);
        }
    }
 
    public function destroy(int $id)
    {
        try {
            $this->service->delete($id);
            return response()->json(null, Response::HTTP_NO_CONTENT);
        } catch (ModelNotFoundException $e) {
            return response()->json(['message' => 'Invoice not found'], Response::HTTP_NOT_FOUND);
        }
    }
 
 public function pdfDownload($id = null)
    {
        return $this->generatePdf($id, 'D'); // 'D' for download
    }
 

 
private function generatePdf($id, $outputMode)
{
    // Retrieve invoice as model
    $invoice = Invoice::findOrFail($id);

    // Fetch company based on company_id
    $company = null;
    if ($invoice->company_id) {
        $company = Company::find($invoice->company_id);
    }
    $clientName = $company->name ?? 'N/A';

    // Calculations
    $taxAmount   = round($invoice->total_amount * ($invoice->tax_percentage / 100), 2);
    $totalAmount = round($invoice->total_amount + $taxAmount, 2);
    $paidAmount  = $invoice->paid_amount ?? 0;
    $amountDue   = round($totalAmount - $paidAmount, 2);

    // Load logo
    $logoBase64 = null;
    $logoPath = public_path('images/logo-img.png');

    if (file_exists($logoPath) && is_readable($logoPath)) {
        $logoBase64 = 'data:image/png;base64,' . base64_encode(file_get_contents($logoPath));
    }

    // Render HTML for PDF
    $html = view('pdf.invoice', [
        'invoice'     => $invoice,
        'clientName'  => $clientName,
        'amountDue'   => $amountDue,
        'taxAmount'   => $taxAmount,
        'totalAmount' => $totalAmount,
        'logoBase64'  => $logoBase64,
        'viewType'    => 'export',
    ])->render();

    // Generate PDF
    $mpdf = new \Mpdf\Mpdf();
    $mpdf->WriteHTML($html);

    
   $pdfContent = $mpdf->Output('', 'S');

    $filename = 'invoice-' . $invoice->id . '-' . date('Y-m-d') . '.pdf';
    
       $origin = env('FRONTEND_URL', '*');

    // Return as Laravel response with CORS headers
    return response($pdfContent, 200, [
        'Content-Type' => 'application/pdf',
        'Content-Disposition' => ($outputMode === 'D')
            ? "attachment; filename=\"$filename\""
            : "inline; filename=\"$filename\"",
        'Access-Control-Allow-Origin' => $origin,
        'Access-Control-Allow-Credentials' => 'true',
    ]);
}

}