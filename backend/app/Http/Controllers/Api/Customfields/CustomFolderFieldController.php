<?php

namespace App\Http\Controllers\Api\Customfields;

use App\Models\Tenant\Customfields\CustomFolderField;
use Illuminate\Http\Request;
use App\Http\Controllers\Controller;
use App\Services\Customfields\CustomFieldsService;
use Illuminate\Validation\Rule;
use App\Models\Tenant\Customfields\CustomFolder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class CustomFolderFieldController extends Controller
{
    protected CustomFieldsService $customFieldsService;

    public function __construct(CustomFieldsService $customFieldsService)
    {
        $this->customFieldsService = $customFieldsService;
    }

    public function index(Request $request)
    {
        $query = CustomFolderField::select(
            'id',
            'custom_folder_id',
            'key',
            'label',
            'fields',
            'sort_order',
            'deletable',
            'created_at',
            'updated_at'
        )->with('customFolder');

        // Filter by custom_folder_id
        if ($request->filled('custom_folder_id')) {
            $query->where('custom_folder_id', $request->custom_folder_id);
        }

        // Search by label (LIKE)
        if ($request->filled('label')) {
            $query->where('label', 'like', '%' . $request->label . '%');
        }

        // Filter by folder type
        if ($request->filled('type')) {
            $query->whereRelation('customFolder', 'type', $request->type);
        }

        $perPage = min((int) $request->get('per_page', 10), 100);

        $data = $query
            ->orderBy('sort_order')
            ->orderBy('id')
            ->paginate($perPage);

        return $this->customFieldsService->jsonResponse(
            \App\Http\Resources\CustomFolderFieldResource::collection($data),
            'Custom folder fields fetched successfully.',
            'No custom folder fields found.'
        );
    }


    public function store(Request $request)
    {
        $validated = $request->validate([
            'custom_folder_id' => [
                'required',
                'exists:tenant.custom_folders,id'
            ],
            'key' => [
                'required',
                'string',
                'max:191',
                Rule::unique(CustomFolderField::class, 'key')->where(function ($query) use ($request) {
                    return $query->where('custom_folder_id', $request->custom_folder_id);
                })
            ],
            'label'     => 'required|string|max:191',
            'fields'    => 'required|array',
            'sort_order' => 'integer',
            'deletable' => 'boolean'
        ]);

        $field = CustomFolderField::create($validated);

        return $this->customFieldsService->jsonResponse(
            $field,
            'Custom folder field created successfully.',
            'No custom folder field found.'
        );
    }

    public function show(CustomFolderField $customFolderField)
    {
        return $this->customFieldsService->jsonResponse(
            $customFolderField,
            'Custom folder field retrieved successfully.',
            'No custom folder field found.'
        );
    }

    public function update(Request $request, CustomFolderField $customFolderField)
    {
        $validated = $request->validate([
            'custom_folder_id' => [
                'sometimes',
                'exists:tenant.custom_folders,id'
            ],
            'key' => [
                'sometimes',
                'string',
                'max:191',
                Rule::unique(CustomFolderField::class, 'key')
                    ->ignore($customFolderField->id)
                    ->where(function ($query) use ($request, $customFolderField) {
                        return $query->where('custom_folder_id', $request->custom_folder_id ?? $customFolderField->custom_folder_id);
                    })
            ],
            'label'     => 'sometimes|string|max:191',
            'fields'    => 'sometimes|array',
            'sort_order' => 'sometimes|integer',
            'deletable' => 'sometimes|boolean'
        ]);

        $customFolderField->update($validated);

        return $this->customFieldsService->jsonResponse(
            $customFolderField,
            'Custom folder field updated successfully.',
            'No custom folder field found.'
        );
    }

    public function destroy(CustomFolderField $customFolderField)
    {
        if (!$customFolderField->deletable) {
            return response()->json([
                'status' => false,
                'message' => 'This field cannot be deleted'
            ], 403);
        }
        $customFolderField->delete();

        return $this->customFieldsService->jsonResponse(
            $customFolderField,
            'Custom folder field deleted successfully.',
            'No custom folder field found.'
        );
    }

    public function restore($id)
    {
        $field = CustomFolderField::withTrashed()->findOrFail($id);
        $field->restore();

        return $this->customFieldsService->jsonResponse(
            $field,
            'Custom folder field restored successfully.',
            'No custom folder field found.'
        );
    }

    public function onlyDeleted(Request $request)
    {
        $query = CustomFolderField::with('customFolder')->onlyTrashed();

         if ($request->filled('custom_folder_id')) {
            $query->where('custom_folder_id', $request->custom_folder_id);
        }

        // Search by label (LIKE)
        if ($request->filled('label')) {
            $query->where('label', 'like', '%' . $request->label . '%');
        }

        // Filter by folder type
        if ($request->filled('type')) {
            $query->whereRelation('customFolder', 'type', $request->type);
        }

        $perPage = min((int) $request->get('per_page', 10), 100);
        $data = $query->orderBy('id')->paginate($perPage);

        return $this->customFieldsService->jsonResponse(
            \App\Http\Resources\CustomFolderFieldResource::collection($data),
            'Deleted custom folder fields fetched successfully.',
            'No deleted custom folder fields found.'
        );
    }


    public function bulkUpdate(Request $request)
    {
        $fields = $request->all();

        if (!is_array($fields) || empty($fields)) {
            return $this->customFieldsService->jsonError([], 'Invalid or empty fields data.', 400);
        }

        $allErrors = [];
        $updatedFields = [];

        \Illuminate\Support\Facades\DB::beginTransaction();

        try {
            foreach ($fields as $index => $fieldData) {
                // Validate existence
                if (!isset($fieldData['id'])) {
                    $allErrors[] = [
                        'index' => $index,
                        'errors' => ['id' => ['Field ID is required.']]
                    ];
                    continue;
                }

                $field = CustomFolderField::find($fieldData['id']);
                if (!$field) {
                    $allErrors[] = [
                        'index' => $index,
                        'errors' => ['id' => ['Field not found.']]
                    ];
                    continue;
                }

                // Manual Validation for update
                $validator = \Illuminate\Support\Facades\Validator::make($fieldData, [
                    'custom_folder_id' => 'sometimes|exists:tenant.custom_folders,id',
                    'key' => [
                        'sometimes',
                        'string',
                        'max:191',
                        Rule::unique(CustomFolderField::class, 'key')
                            ->ignore($field->id)
                            ->where(function ($query) use ($fieldData, $field) {
                                return $query->where('custom_folder_id', $fieldData['custom_folder_id'] ?? $field->custom_folder_id);
                            })
                    ],
                    'label'      => 'sometimes|string|max:191',
                    'fields'     => 'sometimes|array',
                    'sort_order' => 'sometimes|integer',
                    'deletable'  => 'sometimes|boolean'
                ]);

                if ($validator->fails()) {
                    $allErrors[] = [
                        'index' => $index,
                        'errors' => $validator->errors()
                    ];
                    continue;
                }

                $field->update($validator->validated());
                $updatedFields[] = $field;
            }

            if (!empty($allErrors)) {
                \Illuminate\Support\Facades\DB::rollBack();
                return $this->customFieldsService->jsonError($allErrors, 'Validation failed for one or more fields.');
            }

            \Illuminate\Support\Facades\DB::commit();

            return $this->customFieldsService->jsonResponse(
                $updatedFields,
                count($updatedFields) . ' custom folder fields updated successfully.',
                'No custom folder fields updated.'
            );
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\DB::rollBack();
            return $this->customFieldsService->jsonError([], 'Bulk update failed: ' . $e->getMessage(), 500);
        }
    }

    public function bulkDelete(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:tenant.custom_folder_fields,id'
        ]);

        try {
            // Check deletable flag
            $nonDeletableCount = CustomFolderField::whereIn('id', $validated['ids'])
                ->where('deletable', false)
                ->count();

            if ($nonDeletableCount > 0) {
                return $this->customFieldsService->jsonError([], 'Some fields cannot be deleted.', 403);
            }

            $deletedCount = CustomFolderField::whereIn('id', $validated['ids'])->delete();

            return $this->customFieldsService->jsonResponse(
                ['deleted_ids' => $validated['ids']],
                $deletedCount . ' custom folder fields deleted successfully.',
                'No custom folder fields deleted.'
            );
        } catch (\Throwable $e) {
            return $this->customFieldsService->jsonError([], 'Bulk delete failed: ' . $e->getMessage(), 500);
        }
    }

    public function bulkRestore(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:tenant.custom_folder_fields,id'
        ]);

        try {
            $restoredCount = CustomFolderField::onlyTrashed()
                ->whereIn('id', $validated['ids'])
                ->restore();

            return $this->customFieldsService->jsonResponse(
                ['restored_ids' => $validated['ids']],
                $restoredCount . ' custom folder fields restored successfully.',
                'No custom folder fields restored.'
            );
        } catch (\Throwable $e) {
            return $this->customFieldsService->jsonError([], 'Bulk restore failed: ' . $e->getMessage(), 500);
        }
    }
    public function bulkUpdateCustomFolder(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'custom_folder_id' => 'required|exists:tenant.custom_folders,id',
            'ids'              => 'required|array|min:1',
            'ids.*'            => 'exists:tenant.custom_folder_fields,id',
        ]);

        if ($validator->fails()) {
            return $this->customFieldsService->jsonError(
                $validator->errors(),
                'Validation failed.',
                422
            );
        }

        DB::beginTransaction();

        try {
            $updatedCount = CustomFolderField::whereIn('id', $request->ids)
                ->update([
                    'custom_folder_id' => $request->custom_folder_id
                ]);

            DB::commit();

            return $this->customFieldsService->jsonResponse(
                ['updated' => $updatedCount],
                $updatedCount . ' custom folder fields updated successfully.'
            );
        } catch (\Throwable $e) {
            DB::rollBack();
            return $this->customFieldsService->jsonError(
                [],
                'Bulk update failed: ' . $e->getMessage(),
                500
            );
        }
    }
}
