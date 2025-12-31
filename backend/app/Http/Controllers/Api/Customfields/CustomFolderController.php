<?php

namespace App\Http\Controllers\Api\Customfields;

use App\Models\Tenant\Customfields\CustomFolder;
use App\Enums\CustomFolderType;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Enum;
use App\Http\Controllers\Controller;
use App\Services\Customfields\CustomFieldsService;
use Illuminate\Validation\Rule;
use App\Helpers\DynamicTranslator;

class CustomFolderController extends Controller
{

    protected CustomFieldsService $customFieldsService;

    public function __construct(CustomFieldsService $customFieldsService)
    {
        $this->customFieldsService = $customFieldsService;
    }

    public function index(Request $request)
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
        $data = $query->orderBy('id')->paginate($perPage);
        return $this->customFieldsService->jsonResponse(
            $data,
            "Custom folders fetched successfully.",
            "No custom folders found."
        );
    }
    public function store(Request $request)
    {
        $validated = $request->validate([
            'key' => [
                'required',
                'string',
                'max:191',
                Rule::unique(CustomFolder::class, 'key')
            ],
            'type'      => ['required', new Enum(CustomFolderType::class)],
            'deletable' => 'boolean',
            'fields'    => 'required|array'
        ]);

        $folder = CustomFolder::create($validated);

        return response()->json([
            'message' => 'Custom folder created successfully',
            'data'    => $folder
        ], 201);
    }
    public function show(CustomFolder $customFolder)
    {
        return response()->json([
            'status'  => true,
            'message' => 'Custom folder retrieved successfully',
            'data'    => $customFolder
        ]);
    }
    public function update(Request $request, CustomFolder $customFolder)
    {
        $validated = $request->validate([
            'key' => [
                'sometimes',
                'string',
                'max:191',
                Rule::unique(CustomFolder::class, 'key')->ignore($customFolder->id)
            ],
            'type'      => ['sometimes', new Enum(CustomFolderType::class)],
            'deletable' => 'sometimes|boolean',
            'fields'    => 'sometimes|array'
        ]);

        $customFolder->update($validated);

        return response()->json([
            'message' => 'Custom folder updated successfully',
            'data'    => $customFolder
        ]);
    }
    public function destroy(CustomFolder $customFolder)
    {
        if (!$customFolder->deletable) {
            return response()->json([
                'message' => 'This folder cannot be deleted'
            ], 403);
        }
        $customFolder->delete();
        return response()->json([
            'message' => 'Custom folder deleted successfully'
        ]);
    }
    public function restore($id)
    {
        $folder = CustomFolder::withTrashed()->findOrFail($id);
        $folder->restore();

        return response()->json([
            'message' => 'Custom folder restored successfully'
        ]);
    }
    public function onlyDeleted(Request $request)
    {
        $query = CustomFolder::onlyTrashed()
            ->select(
                'id',
                'key',
                'deletable',
                'type',
                'fields',
                'created_at',
                'updated_at',
                'deleted_at'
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
        $data = $query->orderBy('id')->paginate($perPage);
        return $this->customFieldsService->jsonResponse(
            $data,
            'Deleted custom folders fetched successfully.',
            'No deleted custom folders found.'
        );
    }
    public function getTypes(Request $request)
    {
        $lang = $request->get('lang', 'en');
        $request->merge([
            'translation' => true,
            'lang' => $lang,
        ]);
        $types = collect(CustomFolderType::cases())->map(function ($case) use ($lang) {
            return [
                'key'   => $case->value,
                'label' => DynamicTranslator::auto_translate(
                    ucfirst($case->value),
                    $lang
                ),
            ];
        });
        return response()->json([
            'status'  => true,
            'message' => 'Custom folder types fetched successfully.',
            'data'    => $types
        ], 200);
    }
}
