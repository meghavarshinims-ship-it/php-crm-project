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

class InvoiceController extends Controller
{
    public function __construct(protected InvoiceServiceInterface $service)
    {
    }

    public function index(Request $request)
    {
        $filters = $request->only(['company_id', 'status', 'q', 'per_page']);
        $invoices = $this->service->list($filters, (int) ($request->query('per_page', 15)));

        return InvoiceResource::collection($invoices);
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
