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

    public function __construct(EmailSequenceService $emailSequenceService) {        
        $this->emailSequenceService = $emailSequenceService;
    }
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');
        $request->merge([
                'translation' => true,
                'lang' => $lang,
            ]);
        $query = Note::applyFilters($request->all())
            ->when($request->contact_id, function ($q, $contactId) {
                $q->where('contact_id', $contactId);
            })
            // $request->opportunity_id && !$request->contact_id
            ->when($request->opportunity_id, function ($q, $opportunityId) {
                $q->where('opportunity_id', $opportunityId);
            });

        // if neither contact_id nor opportunity_id is provided → return empty
        if (!$request->contact_id && !$request->opportunity_id) {
            return apiResponse(200, "Notes retrieved successfully", NoteResource::collection(collect([])));
        }

        $notes = $query->paginateData($limit);

        return apiResponse(200, "Notes retrieved successfully", NoteResource::collection($notes));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(NoteRequest $request)
    {
        $note = Note::createFromRequest($request);

        $note = new NoteResource($note);
        try {
            $this->emailSequenceService->triggerWelcomeEmails('Notes Created','Notes',$note->id);
        } catch (\Exception $e) {
            // Log the exception or handle it as needed
            
        }
       

        return apiResponse(200, "Note saved successfully", $note);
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
        $note = new NoteResource($note);
        try {
            $this->emailSequenceService->triggerWelcomeEmails('Notes Update','Notes',$note->id);
        } catch (\Exception $e) {
            // Log the exception or handle it as needed
            
        }

        return apiResponse(200, "Note updated successfully", $note);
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
