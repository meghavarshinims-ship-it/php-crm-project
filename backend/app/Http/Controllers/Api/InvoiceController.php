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

    // Compute summary on current page
    $today = Carbon::today();
    $overTotal = $overPaidAmount = $unPaidAmount = $dueIn7Days = 0;

    foreach ($paginatedInvoices->items() as $invoice) {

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
      
      //  if ($dueDate && $dueDate->lt($today) && $remaining > 0) {

            $overPaidAmount += $paidAmount;
        //}


        if ($dueDate && $dueDate->between($today, $today->copy()->addDays(7))) {
            $dueIn7Days += $remaining;
        }
    }

    // Wrap paginator in ResourceCollection with meta
    return InvoiceResource::collection($paginatedInvoices)
        ->additional([
            'meta' => [
                'summary' => [
                    'over_total' => number_format($overTotal,2),
                    'over_paid_amount' => number_format($overPaidAmount,2),
                    'un_paid_amount' => number_format($unPaidAmount,2),
                    'due_in_7_days' => number_format($dueIn7Days,2),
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
}
