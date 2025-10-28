<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\BillingRequest;
use App\Services\BillingService;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;
use App\Constants\ApiResponseMessage;
use Illuminate\Support\Facades\Log;

class BillingController extends Controller
{
    protected BillingService $billingService;

    public function __construct(BillingService $billingService)
    {
        $this->billingService = $billingService;
    }

    // List all billings
    public function index(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            return $this->billingService->listBillings($request);
        });
    }

    // Store new billing
    public function store(BillingRequest $request)
    {
        return ApiResponse::send(function () use ($request) {
            $billing = $this->billingService->createBilling($request);
            return $billing;
        }, ApiResponseMessage::BILLING_CREATED, 201);
    }

    // Show specific billing
    public function show($id)
    {
        return ApiResponse::send(function () use ($id) {
            return $this->billingService->showBilling($id);
        });
    }

    // Update billing
    public function update(BillingRequest $request, $id)
    {
        return ApiResponse::send(function () use ($request, $id) {
            $billing = $this->billingService->updateBilling($request, $id);
            return $billing;
        }, ApiResponseMessage::BILLING_UPDATED);
    }

    // Delete billing
    public function destroy($id)
    {
        return ApiResponse::send(function () use ($id) {
            $billing = $this->billingService->showBilling($id);
            $this->billingService->deleteBilling($id);

            return null;
        }, ApiResponseMessage::BILLING_DELETED);
    }
}
