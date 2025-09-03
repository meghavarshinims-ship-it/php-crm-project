<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailTemplatePart;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class EmailTemplatePartController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = EmailTemplatePart::with(['createdBy']);

        if ($request->type) {
            $query->where('type', $request->type);
        }

        if ($request->category) {
            $query->where('category', $request->category);
        }

        if ($request->is_active !== null) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $parts = $query->orderBy('is_default', 'desc')
            ->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return apiResponse(200, "Template parts fetched successfully", $parts);
    }

    public function store(Request $request): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'required|in:header,footer',
            'html_content' => 'required|string',
            'variables' => 'nullable|array',
            'category' => 'nullable|string|max:100',
            'is_default' => 'nullable|boolean',
            'description' => 'nullable|string',
            'settings' => 'nullable|array',
            'settings.logo_url' => 'nullable|string|url',
            'settings.company_name' => 'nullable|string',
            'settings.contact_email' => 'nullable|email',
            'settings.contact_phone' => 'nullable|string',
            'settings.social_links' => 'nullable|array',
        ]);

        // If setting as default, remove default from others of same type
        if ($request->is_default) {
            EmailTemplatePart::where('type', $request->type)
                ->where('is_default', true)
                ->update(['is_default' => false]);
        }

        $part = EmailTemplatePart::create([
            'name' => $request->name,
            'type' => $request->type,
            'html_content' => $request->html_content,
            'variables' => $request->variables,
            'category' => $request->category,
            'is_default' => $request->boolean('is_default', false),
            'description' => $request->description,
            'settings' => $request->settings,
            'created_by' => Auth::id(),
        ]);

        return apiResponse(201, "Template part created successfully", $part->load(['createdBy']));
    }

    public function show(EmailTemplatePart $emailTemplatePart): JsonResponse
    {
        return apiResponse(200, "Template part details fetched successfully", $emailTemplatePart->load(['createdBy']));
    }

    public function update(Request $request, EmailTemplatePart $emailTemplatePart): JsonResponse
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'html_content' => 'required|string',
            'variables' => 'nullable|array',
            'category' => 'nullable|string|max:100',
            'is_default' => 'nullable|boolean',
            'description' => 'nullable|string',
            'settings' => 'nullable|array',
        ]);

        // If setting as default, remove default from others of same type
        if ($request->is_default && !$emailTemplatePart->is_default) {
            EmailTemplatePart::where('type', $emailTemplatePart->type)
                ->where('is_default', true)
                ->where('id', '!=', $emailTemplatePart->id)
                ->update(['is_default' => false]);
        }

        $emailTemplatePart->update($request->only([
            'name', 'html_content', 'variables', 'category', 
            'is_default', 'is_active', 'description', 'settings'
        ]));

        return apiResponse(200, "Template part updated successfully", $emailTemplatePart->load(['createdBy']));
    }

    public function destroy(EmailTemplatePart $emailTemplatePart): JsonResponse
    {
        if ($emailTemplatePart->is_default) {
            return apiResponse(422, "Cannot delete default template part");
        }

        $emailTemplatePart->delete();

        return apiResponse(200, "Template part deleted successfully");
    }

    public function preview(Request $request, EmailTemplatePart $emailTemplatePart): JsonResponse
    {
        $request->validate([
            'data' => 'nullable|array'
        ]);

        $previewData = $request->data ?? [
            'company_name' => 'Your Company',
            'contact_email' => 'contact@yourcompany.com',
            'unsubscribe_url' => '#unsubscribe'
        ];

        $renderedContent = $emailTemplatePart->renderPart($previewData);

        return apiResponse(200, "Template part preview generated", [
            'html_content' => $renderedContent
        ]);
    }
}