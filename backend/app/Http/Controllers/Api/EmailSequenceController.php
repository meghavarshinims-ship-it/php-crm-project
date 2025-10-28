<?php
namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailSequence;
use Illuminate\Http\Request;
use Carbon\Carbon;
use App\Http\Requests\EmailSequenceRequest;
 
 
class EmailSequenceController extends Controller
{
    public function index()
    {
        $sequences = EmailSequence::with('timezone')
            ->where('record_status', 1)
            ->get();
 
        return response()->json($sequences);
    }
    public function store(EmailSequenceRequest $request)
    {
        $validated = $request->validated();
        $validated['created_by'] = auth()->id() ?? null;
        $validated['created_ip'] = $request->ip();
        $validated['record_status'] = 1;
        $validated['created_at'] = Carbon::now('UTC');
        $sequence = EmailSequence::create($validated);
        return response()->json([
            'message' => 'Email sequence created successfully.',
            'data' => $sequence
        ], 201);
    }
    public function show($id)
    {
        $sequence = EmailSequence::with('timezone')->findOrFail($id);
        return response()->json($sequence);
    }
    public function update(EmailSequenceRequest $request, $id)
    {
        $sequence = EmailSequence::findOrFail($id);
        $validated = $request->validated();
        $validated['updated_by'] = auth()->id() ?? null;
        $validated['updated_ip'] = $request->ip();
        $validated['updated_at'] = Carbon::now('UTC');
        $sequence->update($validated);
 
        return response()->json([
            'message' => 'Email sequence updated successfully.',
            'data' => $sequence
        ]);
    }
    public function destroy(Request $request, $id)
    {
        $sequence = EmailSequence::findOrFail($id);
        $sequence->update([
            'deleted_by' => auth()->id() ?? null,
            'deleted_ip' => $request->ip(),
            'record_status' => 0,
            'deleted_at' => Carbon::now('UTC'),
        ]);
 
        $sequence->delete();
 
        return response()->json(['message' => 'Email sequence deleted successfully.']);
    }
}