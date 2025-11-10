<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DefaultEmailTemplate;
use Illuminate\Http\Request;

class DefaultEmailTemplateController extends Controller
{
    // CREATE
    public function store(Request $request)
    {
        $request->validate([
            'template_name' => 'required|string|max:191',
            'content' => 'nullable|string',
        ]);

        $template = DefaultEmailTemplate::create([
            'template_name' => $request->template_name,
            'content'       => $request->content,
            'record_status' => 1,
            'created_by'    => auth()->id(),
            'created_ip'    => $request->ip(),
        ]);

        return response()->json($template, 201);
    }

    // READ (all active)
    public function index()
    {
        $templates = DefaultEmailTemplate::select('id', 'template_name', 'content', 'record_status', 'created_at')
            ->active()
            ->get();

        return response()->json($templates);
    }

    // READ (single)
    public function show($id)
    {
        $template = DefaultEmailTemplate::select('id', 'template_name', 'content', 'record_status', 'created_at')
            ->active()
            ->findOrFail($id);

        return response()->json($template);
    }

    // UPDATE
    public function update(Request $request, $id)
    {
        $request->validate([
            'template_name' => 'required|string|max:191',
            'content' => 'nullable|string',
        ]);

        $template = DefaultEmailTemplate::findOrFail($id);
        $template->update([
            'template_name' => $request->template_name,
            'content'       => $request->content,
            'updated_by'    => auth()->id(),
            'updated_ip'    => $request->ip(),
        ]);

        return response()->json($template);
    }

    // DELETE (soft delete + set inactive)
    public function destroy(Request $request, $id)
    {
        $template = DefaultEmailTemplate::findOrFail($id);
        $template->update([
            'record_status' => 0,
            'deleted_by'    => auth()->id(),
            'deleted_ip'    => $request->ip(),
        ]);
        $template->delete(); // soft delete

        return response()->json(['message' => 'Template deactivated successfully']);
    }

    // ACTIVATE (set record_status = 1)
    public function activate(Request $request, $id)
    {
        $template = DefaultEmailTemplate::withTrashed()->findOrFail($id);
        $template->update([
            'record_status' => 1,
            'updated_by'    => auth()->id(),
            'updated_ip'    => $request->ip(),
        ]);
        if ($template->trashed()) {
            $template->restore();
        }

        return response()->json(['message' => 'Template activated successfully']);
    }
}
