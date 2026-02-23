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
    $lang = $request->input('lang', 'en');
    
    // Force translation if not English, or use request parameter
    if ($lang !== 'en' && !$request->has('translation')) {
        $request->merge(['translation' => true]);
    }
    
    // OR always enable translation when lang is specified
    // $request->merge(['translation' => $lang !== 'en']);
    
    // Get paginated results
    $paginatedInvoices = $this->service->list($filters, $perPage);

    // Build summary query directly in controller
    $summaryQuery = Invoice::query();
    
    // Apply same filters as list() method
    if (!empty($filters['company_id'])) {
        $summaryQuery->where('company_id', $filters['company_id']);
    }
    if (!empty($filters['status'])) {
        $summaryQuery->where('status', $filters['status']);
    }
    if (!empty($filters['q'])) {
        $summaryQuery->where('invoice_number', 'like', '%' . $filters['q'] . '%');
    }
    
    $today = now()->format('Y-m-d');
    $nextWeek = now()->addDays(7)->format('Y-m-d');
    
    $summary = $summaryQuery->selectRaw('
        SUM(total_amount + (total_amount * tax_percentage / 100)) as over_total,
        SUM(paid_amount) as over_paid_amount,
        SUM(GREATEST((total_amount + (total_amount * tax_percentage / 100)) - paid_amount, 0)) as un_paid_amount,
        SUM(CASE WHEN due_date BETWEEN ? AND ? THEN GREATEST((total_amount + (total_amount * tax_percentage / 100)) - paid_amount, 0) ELSE 0 END) as due_in_7_days,
        MAX(updated_at) as latest_update_all,
        MAX(CASE WHEN paid_amount > 0 THEN updated_at END) as latest_paid_update,
        MAX(CASE WHEN (total_amount + (total_amount * tax_percentage / 100)) > paid_amount THEN updated_at END) as latest_unpaid_update,
        MAX(CASE WHEN due_date BETWEEN ? AND ? THEN updated_at END) as latest_due_soon_update
    ', [$today, $nextWeek, $today, $nextWeek])->first();

    $format = fn($date) => $date ? Carbon::parse($date)->format('m/d/Y') : null;

    // Pass the modified request to the resource
    $invoiceCollection = InvoiceResource::collection($paginatedInvoices)
        ->toArray($request);

    return response()->json([
        'data' => $invoiceCollection,
        'meta' => [
            'summary' => [
                'over_total' => number_format($summary['over_total'], 2),
                'over_total_date' => $format($summary['latest_update_all']),
                'over_paid_amount' => number_format($summary['over_paid_amount'], 2),
                'over_paid_amount_date' => $format($summary['latest_paid_update']),
                'un_paid_amount' => number_format($summary['un_paid_amount'], 2),
                'un_paid_date' => $format($summary['latest_unpaid_update']),
                'due_in_7_days' => number_format($summary['due_in_7_days'], 2),
                'due_in_7_days_date' => $format($summary['latest_due_soon_update']),
            ],
            'pagination' => [
                'current_page' => $paginatedInvoices->currentPage(),
                'last_page' => $paginatedInvoices->lastPage(),
                'per_page' => $paginatedInvoices->perPage(),
                'total' => $paginatedInvoices->total(),
            ],
            'links' => [
                'first' => $paginatedInvoices->url(1),
                'last' => $paginatedInvoices->url($paginatedInvoices->lastPage()),
                'prev' => $paginatedInvoices->previousPageUrl(),
                'next' => $paginatedInvoices->nextPageUrl(),
            ],
        ]
    ]);
}
public function getlist(Request $request)
{
    $filters = $request->only(['company_id','status','q','tab','per_page','lang']);
    $perPage = (int) ($filters['per_page'] ?? 15);
    $lang = $request->input('lang', 'en');
    
    // Force translation if not English, or use request parameter
    if ($lang !== 'en' && !$request->has('translation')) {
        $request->merge(['translation' => true]);
    }
      $request->merge([               
                'view' => 'invoicelist'
            ]);
    // OR always enable translation when lang is specified
    // $request->merge(['translation' => $lang !== 'en']);
    
    // Get paginated results
    $paginatedInvoices = $this->service->list($filters, $perPage);

    // Build summary query directly in controller
    $summaryQuery = Invoice::query();
    
    // Apply same filters as list() method
    if (!empty($filters['company_id'])) {
        $summaryQuery->where('company_id', $filters['company_id']);
    }
    if (!empty($filters['status'])) {
        $summaryQuery->where('status', $filters['status']);
    }
    if (!empty($filters['q'])) {
        $summaryQuery->where('invoice_number', 'like', '%' . $filters['q'] . '%');
    }
    
    $today = now()->format('Y-m-d');
    $nextWeek = now()->addDays(7)->format('Y-m-d');
    
    $summary = $summaryQuery->selectRaw('
        SUM(total_amount + (total_amount * tax_percentage / 100)) as over_total,
        SUM(paid_amount) as over_paid_amount,
        SUM(GREATEST((total_amount + (total_amount * tax_percentage / 100)) - paid_amount, 0)) as un_paid_amount,
        SUM(CASE WHEN due_date BETWEEN ? AND ? THEN GREATEST((total_amount + (total_amount * tax_percentage / 100)) - paid_amount, 0) ELSE 0 END) as due_in_7_days,
        MAX(updated_at) as latest_update_all,
        MAX(CASE WHEN paid_amount > 0 THEN updated_at END) as latest_paid_update,
        MAX(CASE WHEN (total_amount + (total_amount * tax_percentage / 100)) > paid_amount THEN updated_at END) as latest_unpaid_update,
        MAX(CASE WHEN due_date BETWEEN ? AND ? THEN updated_at END) as latest_due_soon_update
    ', [$today, $nextWeek, $today, $nextWeek])->first();

    $format = fn($date) => $date ? Carbon::parse($date)->format('m/d/Y') : null;

    // Pass the modified request to the resource
    $invoiceCollection = InvoiceResource::collection($paginatedInvoices,'invoicelist')
        ->toArray($request);

    return response()->json([
        'data' => $invoiceCollection,
        'meta' => [
            'summary' => [
                'over_total' => number_format($summary['over_total'], 2),
                'over_total_date' => $format($summary['latest_update_all']),
                'over_paid_amount' => number_format($summary['over_paid_amount'], 2),
                'over_paid_amount_date' => $format($summary['latest_paid_update']),
                'un_paid_amount' => number_format($summary['un_paid_amount'], 2),
                'un_paid_date' => $format($summary['latest_unpaid_update']),
                'due_in_7_days' => number_format($summary['due_in_7_days'], 2),
                'due_in_7_days_date' => $format($summary['latest_due_soon_update']),
            ],
            'current_page' => $paginatedInvoices->currentPage(),
            'last_page' => $paginatedInvoices->lastPage(),
            'per_page' => $paginatedInvoices->perPage(),
            'total' => $paginatedInvoices->total(),
            'pagination' => [
                'current_page' => $paginatedInvoices->currentPage(),
                'last_page' => $paginatedInvoices->lastPage(),
                'per_page' => $paginatedInvoices->perPage(),
                'total' => $paginatedInvoices->total(),
            ],
            'links' => [
                'first' => $paginatedInvoices->url(1),
                'last' => $paginatedInvoices->url($paginatedInvoices->lastPage()),
                'prev' => $paginatedInvoices->previousPageUrl(),
                'next' => $paginatedInvoices->nextPageUrl(),
            ],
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
