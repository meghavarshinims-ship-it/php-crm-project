<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use App\Http\Requests\EmailSequencesStepRequest;
use App\Models\Tenant\EmailSequencesStep;
use App\Models\Tenant\Integration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Services\EmailSequenceService;

class EmailSequencesStepController extends Controller
{
    protected EmailSequenceService $emailSequenceService;
    public function __construct(EmailSequenceService $emailSequenceService)
    {
        $this->emailSequenceService = $emailSequenceService;
    }
    public function index()
    {
        // Include soft-deleted records if needed
        $steps = EmailSequencesStep::with(['template', 'sequence'])->latest()->get();
        return response()->json($steps);
    }

    /**
     * Get all connected email accounts for the current user.
     */
    public function getConnectedEmails()
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Unauthorized'], 401);
        }

        $integrations = Integration::whereIn('account_identifier', ['email'])
            ->where('master_id', $user->id)
            ->whereNotNull('connected_account')
            ->select('id', 'connected_account as email', 'provider', 'status', 'is_default')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $integrations
        ]);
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
     public function bulkStore(Request $request)
    {
        $steps = $request->all();
        if (!is_array($steps) || empty($steps)) {
            return $this->emailSequenceService->jsonError([], 'Invalid or empty steps data.', 400);
        }
        
        $userId = auth()->id() ?? null;
        $ip = $request->ip();
        $insertData = [];
        $now = Carbon::now('UTC');
        $formRequest = new EmailSequencesStepRequest();
        $rules = $formRequest->rules();
        $messages = $formRequest->messages();
        $groupedSteps = collect($steps)->groupBy('sequences_id');
        $allErrors = [];
        DB::beginTransaction();
        try {
            foreach ($groupedSteps as $sequenceId => $stepsForSequence) {
               $maxOrder = EmailSequencesStep::where('sequences_id', $sequenceId)->max('step_order') ?? 0;
                $counter = $maxOrder + 1;
                foreach ($stepsForSequence as $index => $stepData) {
                    $validator = validator($stepData, $rules, $messages);
                    if ($validator->fails()) {
                        $allErrors[] = [
                            'sequence_id' => $sequenceId,
                            'step_index'  => $index,
                            'errors'      => $validator->errors(),
                        ];
                        continue;
                    }
                    $data = $validator->validated();
                    
                    // Extract tag_ids and remove from data to avoid column error
                    $tagIds = $data['tag_id'] ?? [];
                    unset($data['tag_id']);

                    $data['created_by']    = $userId;
                    $data['created_ip']    = $ip;
                    $data['record_status'] = 1;
                    $data['created_at']    = $now;
                    $data['updated_at']    = $now;
                    $data['step_order']    = $data['step_order'] ?? $counter++;
                    
                    // We need to create one by one to get ID for relationship, 
                    // or insert all then fetch and sync (complex with bulk). 
                    // For safety and relation handling, let's create individually inside transaction 
                    // OR use insertGetId logic if supported, but bulk::insert doesn't return IDs easily.
                    // Given the loop, create() is safer for relations though slightly slower.
                    // But if efficiency is key, we can keep the logic but we need to handle tags.
                    // Compromise: Use create() to get ID immediately for tagging.
                    
                    $step = EmailSequencesStep::create($data);
                    
                    if (!empty($tagIds)) {
                        $step->tags()->sync($tagIds);
                    }
                    
                    $insertData[] = $step->load('tags'); // Return with tags
                    // $insertData[] = $data; // Old way just array
                }
            }
            if (!empty($allErrors)) {
                DB::rollBack();
                return $this->emailSequenceService->jsonError($allErrors, 'Validation failed for one or more steps.');
            }
            // EmailSequencesStep::insert($insertData); // Already created in loop
            DB::commit();
            $affectedSequences = collect($insertData)->pluck('sequences_id')->unique();
            foreach ($affectedSequences as $sequenceId) {
                $this->emailSequenceService->recalculate($sequenceId);
            }
            return $this->emailSequenceService->jsonResponse(
                ['data' => $insertData],
                count($insertData) . ' steps inserted successfully with auto step_order.',
                'No steps inserted.'
            );
        } catch (\Throwable $e) {
            DB::rollBack();
            return $this->emailSequenceService->jsonError([], 'Bulk insert failed: ' . $e->getMessage(), 500);
        }
    }
    public function bulkUpdate(Request $request)
    {
        $steps = $request->all();

        if (!is_array($steps) || empty($steps)) {
            return $this->emailSequenceService->jsonError([], 'Invalid or empty steps data.', 400);
        }

        $formRequest = new EmailSequencesStepRequest();
        $rules = $formRequest->rules();
        $messages = $formRequest->messages();

        $allErrors = [];
        $updatedSteps = [];
        $sequencesToRecalculate = collect();

        DB::beginTransaction();

        try {
            foreach ($steps as $index => $stepData) {
                // 🔹 Validate step existence
                if (!isset($stepData['id']) || !EmailSequencesStep::where('id', $stepData['id'])->exists()) {
                    $allErrors[] = [
                        'step_index' => $index,
                        'errors'     => ['id' => ['Step ID is required and must exist.']],
                    ];
                    continue;
                }

                // 🔹 Run validation for the step data
                $validator = validator($stepData, $rules, $messages);
                if ($validator->fails()) {
                    $allErrors[] = [
                        'step_index' => $index,
                        'errors'     => $validator->errors(),
                    ];
                    continue;
                }

                // 🔹 Get step model
                $step = EmailSequencesStep::find($stepData['id']);
                if (!$step) {
                    continue;
                }

                $data = $validator->validated();

                // Extract tag_ids and remove from data to avoid column error
                $tagIds = $data['tag_id'] ?? null;
                unset($data['tag_id']);

                // 🔹 Compare old vs new timing fields
                $oldValues = [
                    'wait_for'          => $step->wait_for,
                    'wait_for_duration' => (string) $step->wait_for_duration,
                    'execution_time'    => $step->execution_time ? substr($step->execution_time, 0, 5) : null,
                    'step_order'       => $step->step_order,
                ];

                $newValues = [
                    'wait_for'          => $data['wait_for'] ?? null,
                    'wait_for_duration' =>  isset($data['wait_for_duration'])
                        ? number_format((float) $data['wait_for_duration'], 2, '.', '')
                        : null,
                    'execution_time'    => isset($data['execution_time']) ? substr($data['execution_time'], 0, 5) : null,
                    'step_order'       => $data['step_order'] ?? null,
                ];
                $shouldRecalculate = $oldValues !== $newValues;
                $data['updated_at'] = now('UTC');
                $step->update($data);

                // Sync tags if present in request (if not present, do we assume no change? Usually PUT means replace, but sometimes it's partial. 
                // However, request validation 'nullable' means it can be sent as null.
                // If the key exists in data, we should sync. If it doesn't exist, we might skip.
                // But validated() returns null if nullable field is missing or null? 
                // Let's assume if it is set (array or null), we sync.
                if (isset($tagIds)) {
                     $step->tags()->sync($tagIds);
                }

                $updatedSteps[] = $step->load('tags');

                // 🔹 Collect sequence for recalculation if timing changed
                if ($shouldRecalculate) {
                    $sequencesToRecalculate->push($step->sequences_id);
                }
            }

            // 🔹 Handle validation failures
            if (!empty($allErrors)) {
                DB::rollBack();
                return $this->emailSequenceService->jsonError($allErrors, 'Validation failed for one or more steps.');
            }

            DB::commit();

            // 🔹 Trigger recalculation for affected sequences (after commit)
            $uniqueSequences = $sequencesToRecalculate->unique()->values();
            foreach ($uniqueSequences as $sequenceId) {
                $this->emailSequenceService->recalculate($sequenceId);
            }

            return $this->emailSequenceService->jsonResponse(
                ['data' => $updatedSteps],
                count($updatedSteps) . ' steps updated successfully.',
                'No steps were updated.'
            );
        } catch (\Throwable $e) {
            DB::rollBack();
            return $this->emailSequenceService->jsonError([], 'Bulk update failed: ' . $e->getMessage(), 500);
        }
    }
    public function bulkDelete(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:email_sequences_steps,id',
        ]);

        try {
            $sequenceIds = EmailSequencesStep::whereIn('id', $validated['ids'])
                ->pluck('sequences_id')
                ->unique()
                ->toArray();
            $deletedCount = EmailSequencesStep::whereIn('id', $validated['ids'])->delete();
            foreach ($sequenceIds as $sequenceId) {
                $this->emailSequenceService->recalculate($sequenceId);
            }
            return $this->emailSequenceService->jsonResponse(
                ['data' => ['deleted_ids' => $validated['ids']]],
                $deletedCount . ' steps soft-deleted successfully and recalculated.',
                'No steps were deleted.'
            );
        } catch (\Throwable $e) {
            return $this->emailSequenceService->jsonError([], 'Bulk delete failed: ' . $e->getMessage(), 500);
        }
    }


    public function bulkRestore(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:email_sequences_steps,id',
        ]);
        try {
            $sequenceIds = EmailSequencesStep::onlyTrashed()
                ->whereIn('id', $validated['ids'])
                ->pluck('sequences_id')
                ->unique()
                ->toArray();
            $restoredCount = EmailSequencesStep::onlyTrashed()
                ->whereIn('id', $validated['ids'])
                ->restore();
            foreach ($sequenceIds as $sequenceId) {
                $this->emailSequenceService->recalculate($sequenceId);
            }
            return $this->emailSequenceService->jsonResponse(
                ['data' => ['restored_ids' => $validated['ids']]],
                $restoredCount . ' steps restored successfully and recalculated.',
                'No steps were restored.'
            );
        } catch (\Throwable $e) {
            return $this->emailSequenceService->jsonError([], 'Bulk restore failed: ' . $e->getMessage(), 500);
        }
    }

    public function bulkForceDelete(Request $request)
    {
        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'integer|exists:email_sequences_steps,id',
        ]);

        try {
            $sequenceIds = EmailSequencesStep::withTrashed()
                ->whereIn('id', $validated['ids'])
                ->pluck('sequences_id')
                ->unique()
                ->toArray();
            $deletedCount = EmailSequencesStep::withTrashed()
                ->whereIn('id', $validated['ids'])
                ->forceDelete();
            foreach ($sequenceIds as $sequenceId) {
                $this->emailSequenceService->recalculate($sequenceId);
            }
            return $this->emailSequenceService->jsonResponse(
                ['data' => ['deleted_ids' => $validated['ids']]],
                $deletedCount . ' steps permanently deleted and sequences recalculated.',
                'No steps were permanently deleted.'
            );
        } catch (\Throwable $e) {
            return $this->emailSequenceService->jsonError([], 'Bulk force delete failed: ' . $e->getMessage(), 500);
        }
    }
}
