<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NoteRequest;
use App\Http\Resources\NoteResource;
use App\Models\Tenant\Note;
use Illuminate\Http\Request;

class NotesController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $notes = Note::applyFilters($request->all())
            ->where("contact_id", $request->contact_id)
            ->paginateData($limit);

        $notes = NoteResource::collection($notes);

        return apiResponse(200, "Notes retrived successfully", $notes);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(NoteRequest $request)
    {
        $note = Note::createFromRequest($request);

        $note = new NoteResource($note);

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
