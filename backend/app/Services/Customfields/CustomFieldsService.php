<?php

namespace App\Services\Customfields;

use App\Models\Tenant\Customfields\CustomFolder;
use App\Enums\CustomFolderType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;
use Illuminate\Pagination\AbstractPaginator;
use Illuminate\Support\Collection;

class CustomFieldsService
{
    public function getCustomFolders(Request $request)
    {
        $query = CustomFolder::select(
            'id',
            'key',
            'deletable',
            'type',
            'fields',
            'created_at',
            'updated_at'
        );
        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }
        if ($request->filled('key')) {
            $query->where('key', $request->key);
        }
        if ($request->filled('label')) {
            $label = $request->label;

            $query->where(function ($q) use ($label) {
                $q->where('fields->label', $label)
                    ->orWhere('fields->labels->default', $label)
                    ->orWhere('fields->labels->homeBuilder', $label);
            });
        }
        $perPage = min((int) $request->get('per_page', 10), 100);

        return $query->orderBy('id')->paginate($perPage);
    }
    public function jsonResponse($data, string $successMessage, string $emptyMessage)
    {
        $records = [];
        $pagination = null;
        if ($data instanceof AbstractPaginator) {
            $records = $data->items();

            $pagination = [
                'current_page' => $data->currentPage(),
                'per_page'     => $data->perPage(),
                'total'        => $data->total(),
                'last_page'    => $data->lastPage(),
                'has_more'     => $data->hasMorePages(),
            ];
        }
        elseif ($data instanceof \Illuminate\Http\Resources\Json\AnonymousResourceCollection && $data->resource instanceof AbstractPaginator) {
             $records = $data;
             $paginator = $data->resource;
             $pagination = [
                'current_page' => $paginator->currentPage(),
                'per_page'     => $paginator->perPage(),
                'total'        => $paginator->total(),
                'last_page'    => $paginator->lastPage(),
                'has_more'     => $paginator->hasMorePages(),
            ];
        }
        elseif ($data instanceof Collection) {
            $records = $data;
        }
        elseif (is_array($data)) {
            $records = $data;
        }
        else {
            $records = $data;
        }

        if (!empty($records)) {
            return response()->json([
                'status'     => true,
                'message'    => $successMessage,
                'data'       => $records,
                'meta'       => $pagination
            ], 200);
        }
        return response()->json([
            'status'  => false,
            'message' => $emptyMessage,
            'data'    => [],
            'meta'    => $pagination
        ], 200);
    }
    public function jsonError($errors = [], string $message = 'Validation failed.', int $statusCode = 422)
    {
        return response()->json([
            'status' => false,
            'message' => $message,
            'errors' => $errors,
        ], $statusCode);
    }
}
