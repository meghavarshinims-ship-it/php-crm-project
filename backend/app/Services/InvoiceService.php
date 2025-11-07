<?php

namespace App\Services;

use App\Models\Invoice;
use App\Services\Contracts\InvoiceServiceInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Eloquent\ModelNotFoundException;

class InvoiceService implements InvoiceServiceInterface
{
        public function list(array $filters = [], int $perPage = 15): LengthAwarePaginator
        {
            $query = Invoice::query();

            if (isset($filters['company_id'])) {
                $query->where('company_id', $filters['company_id']);
            }

            if (isset($filters['status'])) {
                $query->where('status', $filters['status']);
            }

            if (!empty($filters['q'])) {
                $query->where(function($q) use ($filters) {
                    $q->where('invoice_notes', 'like', '%'.$filters['q'].'%')
                    ->orWhere('status', 'like', '%'.$filters['q'].'%')
                    // Search company name
                    ->orWhereHas('company', function($q2) use ($filters) {
                        $q2->where('name', 'like', '%'.$filters['q'].'%');
                    });
                });
            }

        if (isset($filters['tab']) && $filters['tab'] != 'all') {

        if ($filters['tab'] == 'paid') {
            $query->where('status', 'paid');
        } else if ($filters['tab'] == 'unpaid') {
            $query->where(function($q) {
                $q->where('status', 'unpaid')
                ->orWhere('status', 'partially_paid');
            });
        } else if ($filters['tab'] == 'overdue') {
        $query->where(function($q) {
                $today = now()->toDateString();
                $q->whereRaw('paid_amount < total_amount')
                ->where('due_date', '<', $today);
            });
        }

    }

    return $query->orderBy('id', 'desc')->paginate($perPage); 

    }

    public function find(int $id): ?Invoice
    {
        return Invoice::find($id);
    }

    public function create(array $data): Invoice
    {
        return DB::transaction(function () use ($data) {
            // you could compute derived fields here if needed
            return Invoice::create($data);
        });
    }

    public function update(int $id, array $data): Invoice
    {
        return DB::transaction(function () use ($id, $data) {
            $invoice = Invoice::find($id);
            if (! $invoice) {
                throw new ModelNotFoundException("Invoice not found: {$id}");
            }
            $invoice->update($data);
            return $invoice->fresh();
        });
    }

    public function delete(int $id): bool
    {
        return DB::transaction(function () use ($id) {
            $invoice = Invoice::find($id);
            if (! $invoice) {
                throw new ModelNotFoundException("Invoice not found: {$id}");
            }
            return (bool) $invoice->delete();
        });
    }
}
