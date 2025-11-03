<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\EmailSequence;
use App\Http\Requests\EmailSequenceRequest;
use App\Http\Requests\EmailSequenceStatusUpdateRequest;
use Illuminate\Http\Request;
use Carbon\Carbon;

class EmailSequenceController extends Controller
{
    /**
     * Display all active sequences.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit')
            ? (int) $request->limit
            : config('crm.limit', 10);
        $filters = $request->only(['name', 'status']);
        $sequences = EmailSequence::query()
            ->withTimezoneRelation()
            ->active()
            ->applyFilters($filters)
            ->paginateData($limit);
        return response()->json($sequences);
    }
    public function all()
    {
        $sequences = EmailSequence::withTrashed()
            ->with('timezone')
            ->latest()
            ->get();

        return response()->json($sequences);
    }

    /**
     * Store a new sequence.
     */
    public function store(EmailSequenceRequest $request)
    {
        $validated = $request->validated();

        $validated['created_by'] = auth()->id() ?? null;
        $validated['created_ip'] = $request->ip();
        $validated['record_status'] = 1;
        $validated['created_at'] = Carbon::now('UTC');

        $sequence = EmailSequence::create($validated);

        return response()->json([
            'success' => true,
            'message' => 'Email sequence created successfully.',
            'data' => $sequence
        ], 201);
    }

    /**
     * Show a specific sequence (with soft-deleted support).
     */
    public function show($id, $type = 'full')
    {
        $sequence = EmailSequence::showType($type)->findOrFail($id);
        if (!$sequence) {
            return response()->json([
                'success' => false,
                'message' => 'Email sequence not found.'
            ], 404);
        }
        $responseData = [
            'type' => strtolower($type),
            'data' => $sequence,
            'success' => true,
        ];
        if (strtolower($type) === 'sequencestep') {
            $treeSequences = collect($sequence->sequencesstep ?? [])->map(function ($step) {
                return [
                    'id' => $step['id'],
                    'order' => $step['step_order'],
                    'title' => $step['action_name'],
                    'type' => strtolower($step['content_type'] ?? 'email'),
                    'actionName' => $step['action_name'],
                    'fromName' => $step['from_name'],
                    'fromEmail' => $step['from_email'],
                    'subject' => $step['subject'],
                    'cc' => $step['cc'],
                    'bcc' => $step['bcc'],
                    'template' => $step['template_type'],
                    'customContent' => $step['content_tags'],
                    'testEmail' => 'test@example.com',
                    'wait_for' => $step['wait_for'],
                    'wait_for_duration' => $step['wait_for_duration'],
                    'execution_time' => $step['execution_time'],
                    'step_type' => $step['step_type'],
                    'system_type' => $step['system_type'],
                    'content_type' => $step['content_type'],
                    'template_type' => $step['template_type'],
                    'template_id' => $step['template_id'],
                    'sequences_id' => $step['sequences_id'],
                    'content_tags' => $step['content_tags'],
                    'step_order' => $step['step_order'],
                    'template' => $step['template'],                ];
            })->values();
            $treeData = [
                'id' =>$sequence->id,
                'name' => $sequence->name ?? 'Default Trigger',
                'title' => $sequence->trigger_event ?? 'Default Trigger',
                'sequences' => $treeSequences,
            ];

            $responseData['tree_data'] = $treeData;
        }
        return response()->json($responseData);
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
            'success' => true,
            'message' => 'Email sequence updated successfully.',
            'data' => $sequence
        ]);
    }

    /**
     * Update status-related fields (partial update).
     */
    public function updateStatus(EmailSequenceStatusUpdateRequest $request, $id)
    {
        $sequence = EmailSequence::findOrFail($id);
        $validated = $request->validated();

        $validated['updated_by'] = auth()->id() ?? null;
        $validated['updated_ip'] = $request->ip();
        $validated['updated_at'] = Carbon::now('UTC');

        $sequence->update($validated);

        return response()->json([
            'success' => true,
            'message' => 'Email sequence status updated successfully.',
            'data' => $sequence
        ]);
    }

    /**
     * Soft delete a sequence.
     */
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

        return response()->json([
            'success' => true,
            'message' => 'Email sequence soft deleted successfully.'
        ]);
    }

    /**
     * Restore a soft-deleted sequence.
     */
    public function restore($id)
    {
        $sequence = EmailSequence::onlyTrashed()->findOrFail($id);
        $sequence->restore();

        return response()->json([
            'success' => true,
            'message' => 'Email sequence restored successfully.'
        ]);
    }

    /**
     * Permanently delete a sequence.
     */
    public function forceDelete($id)
    {
        $sequence = EmailSequence::withTrashed()->findOrFail($id);
        $sequence->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'Email sequence permanently deleted.'
        ]);
    }
}
