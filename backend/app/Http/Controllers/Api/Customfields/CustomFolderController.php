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
        // if ($request->filled('type')) {
        //     $query->where('type', $request->type);
        // }
        // if ($request->filled('key')) {
        //     $query->where('key', $request->key);
        // }
        // if ($request->filled('label')) {
        //     $label = $request->label;
        //     $query->where(function ($q) use ($label) {
        //         $q->where('fields->label', $label)
        //             ->orWhere('fields->labels->default', $label)
        //             ->orWhere('fields->labels->homeBuilder', $label);
        //     });
        // }
        $perPage = min((int) $request->get('per_page', 10), 100);
        $data = $query->withCount('customFolderFields')->orderBy('id')->paginate($perPage);
        return $this->customFieldsService->jsonResponse(
            \App\Http\Resources\CustomFolderResource::collection($data),
            "Custom folders fetched successfully.",
            "No custom folders found."
        );
    }
    public function indexByType(Request $request)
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
        $perPage = min((int) $request->get('per_page', 10), 100);
        $data = $query->with('customFolderFields')->orderBy('id')->paginate($perPage);
        return $this->customFieldsService->jsonResponse(
            \App\Http\Resources\CustomFolderResource::collection($data),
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

        return $this->customFieldsService->jsonResponse(
            new \App\Http\Resources\CustomFolderResource($folder),
            'Custom folder created successfully.',
            'No custom folder found.'
        );
    }
    public function show(CustomFolder $customFolder)
    {
        return $this->customFieldsService->jsonResponse(
            new \App\Http\Resources\CustomFolderResource($customFolder),
            'Custom folder retrieved successfully.',
            'No custom folder found.'
        );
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

        return $this->customFieldsService->jsonResponse(
            new \App\Http\Resources\CustomFolderResource($customFolder),
            'Custom folder updated successfully.',
            'No custom folder found.'
        );
    }
    public function destroy(CustomFolder $customFolder)
    {
        if (!$customFolder->deletable) {
            return $this->customFieldsService->jsonError([
                'message' => 'This folder cannot be deleted'
            ], 403);
        }
        $customFolder->delete();
        return $this->customFieldsService->jsonResponse(
            new \App\Http\Resources\CustomFolderResource($customFolder),
            'Custom folder deleted successfully.',
            'No custom folder found.'
        );
    }
    public function restore($id)
    {
        $folder = CustomFolder::withTrashed()->findOrFail($id);
        $folder->restore();

        return $this->customFieldsService->jsonResponse(
            new \App\Http\Resources\CustomFolderResource($folder),
            'Custom folder restored successfully.',
            'No custom folder found.'
        );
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
            \App\Http\Resources\CustomFolderResource::collection($data),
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
        return $this->customFieldsService->jsonResponse(
            $types,
            'Custom folder types fetched successfully.',
            'No custom folder types found.'
        );
    }
}
