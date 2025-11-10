<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DefaultEmailTemplate;
use Illuminate\Http\Request;
use App\Services\EmailSequenceService;

class DefaultEmailTemplateController extends Controller
{
    protected EmailSequenceService $emailSequenceService;

    public function __construct(EmailSequenceService $emailSequenceService)
    {
        $this->emailSequenceService = $emailSequenceService;
    }

    // CREATE
    public function store(Request $request)
    {
        $request->validate([
            'template_name' => 'required|string|max:191',
            'content'       => 'nullable|string', // full HTML allowed
        ]);

        $template = DefaultEmailTemplate::create([
            'template_name' => $request->input('template_name'),
            'content'       => $request->input('content'), // HTML inserted as raw text
            'record_status' => 1,
            'created_by'    => auth()->id(),
            'created_ip'    => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Template created successfully',
            'data'    => $template,
        ], 201);
    }

    // READ (all active)
    public function index()
    {
        $templates = DefaultEmailTemplate::select('id', 'template_name', 'content', 'record_status', 'created_at')
            ->active()
            ->get();

        return response()->json([
            'success' => $templates->isNotEmpty(),
            'message' => $templates->isNotEmpty() ? 'Templates retrieved successfully' : 'No templates found',
            'data'    => $templates,
        ], 200);
    }

    // READ (single)
    public function show($id)
    {
        $template = DefaultEmailTemplate::select('id', 'template_name', 'content', 'record_status', 'created_at')
            ->active()
            ->find($id);

        if (!$template) {
            return response()->json([
                'success' => false,
                'message' => 'Template not found',
                'data'    => [],
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Template retrieved successfully',
            'data'    => $template,
        ], 200);
    }

    // UPDATE
    public function update(Request $request, $id)
    {
        $request->validate([
            'template_name' => 'required|string|max:191',
            'content'       => 'nullable|string',
        ]);

        $template = DefaultEmailTemplate::withTrashed()->find($id);

        if (!$template) {
            return response()->json([
                'success' => false,
                'message' => 'Template not found',
            ], 404);
        }

        $template->update([
            'template_name' => $request->input('template_name'),
            'content'       => $request->input('content'),
            'updated_by'    => auth()->id(),
            'updated_ip'    => $request->ip(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Template updated successfully',
            'data'    => $template,
        ]);
    }

    // DELETE (soft delete + set inactive)
    public function destroy(Request $request, $id)
    {
        $template = DefaultEmailTemplate::find($id);

        if (!$template) {
            return response()->json([
                'success' => false,
                'message' => 'Template not found',
                'data'    => [],
            ], 404);
        }

        $template->update([
            'record_status' => 0,
            'deleted_by'    => auth()->id(),
            'deleted_ip'    => $request->ip(),
        ]);

        $template->delete(); // soft delete

        return response()->json([
            'success' => true,
            'message' => 'Template deactivated successfully',
            'data'    => $template,
        ], 200);
    }

    // ACTIVATE (set record_status = 1)
    public function activate(Request $request, $id)
    {
        $template = DefaultEmailTemplate::withTrashed()->find($id);

        if (!$template) {
            return response()->json([
                'success' => false,
                'message' => 'Template not found',
                'data'    => [],
            ], 404);
        }

        $template->update([
            'record_status' => 1,
            'updated_by'    => auth()->id(),
            'updated_ip'    => $request->ip(),
        ]);

        if ($template->trashed()) {
            $template->restore();
        }

        return response()->json([
            'success' => true,
            'message' => 'Template activated successfully',
            'data'    => $template,
        ], 200);
    }
}
