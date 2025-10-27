<?php

namespace App\Services;

use App\Models\Tenant\Billing;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BillingService
{
    /**
     * Get a paginated list of billing records.
     */
    public function listBillings(Request $request)
    {
        $query = Billing::query();

        // Search by company or type
        if ($search = $request->get('q')) {
            $query->where(function ($q) use ($search) {
                $q->where('company', 'LIKE', "%{$search}%")
                  ->orWhere('company_type', 'LIKE', "%{$search}%")
                  ->orWhere('billing_type', 'LIKE', "%{$search}%");
            });
        }

        // Filter by billing frequency
        if ($billingFrequency = $request->get('billing_frequency')) {
            $query->where('billing_frequency', $billingFrequency);
        }

        return $query->orderBy('id', 'desc')
            ->paginate($request->get('per_page', 15));
    }

    /**
     * Show a single billing record.
     */
    public function show($id)
    {
        return Billing::findOrFail($id);
    }

    /**
     * Create a new billing record.
     */
    public function createBilling(Request $request)
    {
        return DB::transaction(function () use ($request) {
            $data = $request->all();

            // Optionally calculate total_amount including tax
            if (isset($data['billing_type_cost']) && isset($data['tax_percentage'])) {
                $data['total_amount'] = $data['billing_type_cost'] + ($data['billing_type_cost'] * $data['tax_percentage'] / 100);
            }

            return Billing::create($data);
        });
    }

    /**
     * Update an existing billing record.
     */
    public function updateBilling(Request $request, $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $billing = Billing::findOrFail($id);
            $data = $request->all();

            // Recalculate total_amount if cost or tax changed
            if (isset($data['billing_type_cost']) || isset($data['tax_percentage'])) {
                $billingTypeCost = $data['billing_type_cost'] ?? $billing->billing_type_cost;
                $taxPercentage = $data['tax_percentage'] ?? $billing->tax_percentage;
                $data['total_amount'] = $billingTypeCost + ($billingTypeCost * $taxPercentage / 100);
            }

            $billing->update($data);

            return $billing;
        });
    }

    /**
     * Delete a billing record.
     */
    public function deleteBilling($id)
    {
        $billing = Billing::findOrFail($id);
        $billing->delete();
    }
}
