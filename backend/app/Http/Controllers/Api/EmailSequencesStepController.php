<?php
 
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\EmailSequencesStepRequest;
use App\Models\Tenant\EmailSequencesStep;
use Illuminate\Http\Request;
 
class EmailSequencesStepController extends Controller
{  public function index()
    {
        // Include soft-deleted records if needed
        $steps = EmailSequencesStep::with(['template', 'sequence'])->latest()->get();
        return response()->json($steps);
    }
 
    public function store(EmailSequencesStepRequest $request)
    {
        $validated = $request->validated();
 
        $validated['created_by'] = auth()->id() ?? null;
        $validated['created_ip'] = $request->ip();
        $validated['record_status'] = 1;
 
        $step = EmailSequencesStep::create($validated);
 
        return response()->json([
            'success' => true,
            'message' => 'Email Sequence Step created successfully.',
            'data' => $step
        ]);
    }
 
    public function show($id)
    {
        $step = EmailSequencesStep::withTrashed()->with(['template', 'sequence'])->findOrFail($id);
        return response()->json($step);
    }
 
    public function update(EmailSequencesStepRequest $request, $id)
    {
        $step = EmailSequencesStep::findOrFail($id);
        $validated = $request->validated();
 
        $step->update($validated);
 
        return response()->json([
            'success' => true,
            'message' => 'Email Sequence Step updated successfully.',
            'data' => $step
        ]);
    }
 
    // 🗑 Soft delete
    public function destroy($id)
    {
        $step = EmailSequencesStep::findOrFail($id);
        $step->delete();
 
        return response()->json([
            'success' => true,
            'message' => 'Email Sequence Step soft-deleted successfully.'
        ]);
    }
 
    // ♻️ Restore soft-deleted record
    public function restore($id)
    {
        $step = EmailSequencesStep::onlyTrashed()->findOrFail($id);
        $step->restore();
 
        return response()->json([
            'success' => true,
            'message' => 'Email Sequence Step restored successfully.'
        ]);
    }
 
    // 💀 Permanently delete (optional)
    public function forceDelete($id)
    {
        $step = EmailSequencesStep::withTrashed()->findOrFail($id);
        $step->forceDelete();
 
        return response()->json([
            'success' => true,
            'message' => 'Email Sequence Step permanently deleted.'
        ]);
    }
 
    // 🗂 Get all soft-deleted records
    public function trashed()
    {
        $steps = EmailSequencesStep::onlyTrashed()->with(['template', 'sequence'])->get();
 
        return response()->json($steps);
    }
}
 
 