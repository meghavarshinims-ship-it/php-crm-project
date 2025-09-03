<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailTemplate;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use App\Http\Requests\EmailTemplateRequest;
use App\Models\Tenant\EmailTemplatePart;
use Illuminate\Http\Request;

class EmailTemplateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
         $query = EmailTemplate::with(['createdBy', 'header', 'footer']);

        if ($request->category) {
            $query->where('category', $request->category);
        }

        if ($request->is_active !== null) {
            $query->where('is_active', $request->boolean('is_active'));
        }

        $templates = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return apiResponse(200, "Templates fetched successfully", $templates);
    }

    public function store(EmailTemplateRequest $request): JsonResponse
    {
        $template = EmailTemplate::create([
            'name' => $request->name,
            'subject' => $request->subject,
            'html_content' => $request->html_content,
            'text_content' => $request->text_content,
            'variables' => $request->variables,
            'category' => $request->category,
            'header_id' => $request->header_id,
            'footer_id' => $request->footer_id,
            'use_default_header' => $request->boolean('use_default_header', true),
            'use_default_footer' => $request->boolean('use_default_footer', true),
            'created_by' => Auth::id(),
        ]);

        return apiResponse(201, "Template created successfully", $template->load(['createdBy']));
    }

    public function show(EmailTemplate $emailTemplate): JsonResponse
    {
        return apiResponse(200, "Template details fetched successfully", $emailTemplate->load(['createdBy']));
    }

    public function update(EmailTemplateRequest $request, EmailTemplate $emailTemplate): JsonResponse
    {
        $emailTemplate->update($request->only([
            'name', 'subject', 'html_content', 'text_content', 
            'variables', 'category', 'is_active'
        ]));

        return apiResponse(200, "Template updated successfully", $emailTemplate->load(['createdBy']));
    }

    public function destroy(EmailTemplate $emailTemplate): JsonResponse
    {
        if ($emailTemplate->campaigns()->exists()) {
            return apiResponse(422, "Cannot delete template that is being used by campaigns");
        }

        $emailTemplate->delete();

        return apiResponse(200, "Template deleted successfully");
    }

    public function preview(Request $request, EmailTemplate $emailTemplate): JsonResponse
    {
        $request->validate([
            'data' => 'nullable|array'
        ]);

        $previewData = $request->data ?? [];
        $renderedContent = $emailTemplate->renderTemplate($previewData);

        return apiResponse(200, "Template preview generated", [
            'subject' => $emailTemplate->subject,
            'html_content' => $renderedContent,
            'text_content' => $emailTemplate->text_content
        ]);
    }

    public function getCategories(): JsonResponse
    {
        $categories = EmailTemplate::distinct('category')
            ->whereNotNull('category')
            ->pluck('category');

        return apiResponse(200, "Categories fetched successfully", $categories);
    }
    public function getHeadersAndFooters(): JsonResponse
    {
        $headers = EmailTemplatePart::where('type', 'header')
            ->where('is_active', true)
            ->orderBy('is_default', 'desc')
            ->orderBy('name')
            ->get(['id', 'name', 'is_default', 'description']);

        $footers = EmailTemplatePart::where('type', 'footer')
            ->where('is_active', true)
            ->orderBy('is_default', 'desc')
            ->orderBy('name')
            ->get(['id', 'name', 'is_default', 'description']);

        return apiResponse(200, "Headers and footers fetched successfully", [
            'headers' => $headers,
            'footers' => $footers
        ]);
    }
}