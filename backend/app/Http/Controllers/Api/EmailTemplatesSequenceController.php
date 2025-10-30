<?php
 
namespace App\Http\Controllers\Api;
 
use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailTemplatesSequence;
use App\Http\Requests\StoreEmailTemplatesSequenceRequest;
use App\Models\Tenant\Email;
use Illuminate\Http\Request;
 
class EmailTemplatesSequenceController extends Controller
{
    /**
     * Display a listing of active templates.
     */
    public function index()
    {
        $templates = EmailTemplatesSequence::latest()->get();
 
        return response()->json($templates);
    }
 
    /**
     * Display all templates including soft-deleted ones.
     */
    public function all()
    {
        $templates = EmailTemplatesSequence::withTrashed()->latest()->get();
 
        return response()->json($templates);
    }
 
    /**
     * Store a newly created template.
     */
    public function store(StoreEmailTemplatesSequenceRequest $request)
    {
        $validated = $request->validated();
 
        $validated['created_by'] = auth()->id() ?? null;
        $validated['created_ip'] = $request->ip();
 
        $template = EmailTemplatesSequence::create($validated);
 
        return response()->json([
            'success' => true,
            'message' => 'Template created successfully.',
            'data'    => $template,
        ]);
    }
 
    /**
     * Display the specified template (including soft-deleted).
     */
    public function show($id)
    {
        $template = EmailTemplatesSequence::withTrashed()->findOrFail($id);
 
        return response()->json($template);
    }
 
    /**
     * Update the specified template.
     */
    public function update(StoreEmailTemplatesSequenceRequest $request, $id)
    {
        $template = EmailTemplatesSequence::findOrFail($id);
 
        $validated = $request->validated();
        $validated['updated_by'] = auth()->id() ?? null;
        $validated['updated_ip'] = $request->ip();
 
        $template->update($validated);
 
        return response()->json([
            'success' => true,
            'message' => 'Template updated successfully.',
            'data'    => $template,
        ]);
    }
 
    /**
     * Soft delete the specified template.
     */
    public function destroy($id)
    {
        $template = EmailTemplatesSequence::findOrFail($id);
 
        $template->update([
            'deleted_by' => auth()->id() ?? null,
            'deleted_ip' => request()->ip(),
        ]);
 
        $template->delete();
 
        return response()->json([
            'success' => true,
            'message' => 'Template soft deleted successfully.',
        ]);
    }
 
    /**
     * Restore a soft-deleted template.
     */
    public function restore($id)
    {
        $template = EmailTemplatesSequence::onlyTrashed()->findOrFail($id);
        $template->restore();
 
        return response()->json([
            'success' => true,
            'message' => 'Template restored successfully.',
        ]);
    }
 
    /**
     * Permanently delete a template.
     */
    public function forceDelete($id)
    {
        $template = EmailTemplatesSequence::withTrashed()->findOrFail($id);
        $template->forceDelete();
 
        return response()->json([
            'success' => true,
            'message' => 'Template permanently deleted.',
        ]);
    }

    /**
     * Get all active templates (only id and template_name)
     */
    public function getAllNames()
    {
        $templates = EmailTemplatesSequence::select('id', 'template_name')
            ->whereNull('deleted_at')
            ->orderBy('template_name')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Template list fetched successfully.',
            'data' => $templates,
        ]);
    }
}
 
 