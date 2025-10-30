<?php

namespace App\Services\Contracts;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use App\Models\Invoice;

interface InvoiceServiceInterface
{
    public function list(array $filters = [], int $perPage = 15): LengthAwarePaginator;
    public function find(int $id): ?Invoice;
    public function create(array $data): Invoice;
    public function update(int $id, array $data): Invoice;
    public function delete(int $id): bool;
}
