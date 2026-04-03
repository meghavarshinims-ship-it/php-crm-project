<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NoteRequest;
use App\Http\Resources\NoteResource;
use App\Models\Tenant\Note;
use Illuminate\Http\Request;
use App\Services\EmailSequenceService;

class NotesController extends Controller
{

    protected EmailSequenceService $emailSequenceService;

    public function __construct(EmailSequenceService $emailSequenceService)
    {
        $this->emailSequenceService = $emailSequenceService;
    }
    public function index(Request $request)
    {
        $limit = min((int) $request->get('limit', config('crm.limit')), 100);
        $lang = $request->get('lang', 'en');
        $traslate = true;
        if ($lang == 'en') {
            $traslate = false;
        }
        $request->merge(['translation' => $traslate, 'lang' => $lang]);

        // If neither contact nor opportunity is provided, return empty
        if (!$request->contact_id && !$request->opportunity_id) {
            return apiResponse(200, 'Notes retrieved successfully', []);
        }

        // Build query with explicit selects
        $notes = Note::query()
            ->select([
                'id',
                'contact_id',
                'opportunity_id',
                'note',
                'created_at',
                'updated_at',
                'agent_id'
            ])
            ->when(
                $request->contact_id,
                fn($q) =>
                $q->where('contact_id', $request->contact_id)
            )
            ->when(
                $request->opportunity_id,
                fn($q) =>
                $q->where('opportunity_id', $request->opportunity_id)
            )
            // Only eager load REAL relationships
            ->with([
                'contact:id,first_name,last_name',
                'agent:id,first_name,last_name',
            ])
            ->latest('updated_at')
            ->paginate($limit);

        return apiResponse(
            200,
            'Notes retrieved successfully',
            NoteResource::collection($notes)
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(NoteRequest $request)
    {
        $note = Note::createFromRequest($request);

        $noteResource = new NoteResource($note);

        // Determine assigned user from contact or opportunity
        $assignedToUserId = null;
        if ($note->contact_id) {
            $assignedToUserId = $note->contact?->owner_id;
        } elseif ($note->opportunity_id) {
            $assignedToUserId = $note->opportunity?->owner_id;
        }

        if ($assignedToUserId) {
            \App\Models\Tenant\Notification::create([
                'related_model' => 'Note',
                'related_model_id' => $note->id,
                'title' => 'Note Created',
                'description' => 'Note created successfully by ' . auth()->user()->first_name . ' ' . auth()->user()->last_name,
                'type' => 'in_app', // Allowed ENUM: 'email', 'in_app', 'sms', 'system'
                'created_by_user_id' => auth()->user()->id,
                'assigned_to_user_id' => $assignedToUserId,
                'is_read' => 0,
                'is_active' => 1,
            ]);
        }
        try {
            $this->emailSequenceService->triggerWelcomeEmails('Notes Created', 'Notes', $note->id);
        } catch (\Exception $e) {
            // Log the exception or handle it as needed

        }


        return apiResponse(200, "Note saved successfully", $noteResource);
    }

    /**
     * Display the specified resource.
     */
    public function show(Note $note)
    {
        $note = new NoteResource($note);

        return apiResponse(200, "Note retrived successfully", $note);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(NoteRequest $request, Note $note)
    {
        $note->updateFromRequest($request);
        $noteResource = new NoteResource($note);

        // Determine assigned user from contact or opportunity
        $assignedToUserId = null;
        if ($note->contact_id) {
            $assignedToUserId = $note->contact?->owner_id;
        } elseif ($note->opportunity_id) {
            $assignedToUserId = $note->opportunity?->owner_id;
        }

        if ($assignedToUserId) {
            \App\Models\Tenant\Notification::create([
                'related_model' => 'Note',
                'related_model_id' => $note->id,
                'title' => 'Note Updated',
                'description' => 'Note updated successfully by ' . auth()->user()->first_name . ' ' . auth()->user()->last_name,
                'type' => 'in_app', // Allowed ENUM: 'email', 'in_app', 'sms', 'system'
                'created_by_user_id' => auth()->user()->id,
                'assigned_to_user_id' => $assignedToUserId,
                'is_read' => 0,
                'is_active' => 1,
            ]);
        }

        try {
            $this->emailSequenceService->triggerWelcomeEmails('Notes Update', 'Notes', $note->id);
        } catch (\Exception $e) {
            // Log the exception or handle it as needed

        }

        return apiResponse(200, "Note updated successfully", $noteResource);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Note $note)
    {
        $note->delete();

        return apiResponse(200, "Note deleted successfully");
    }
}
