<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddOpportunityDocumentRequest;
use App\Http\Requests\RemoveOpportunityDocumentRequest;
use App\Http\Resources\OpportunityResource;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Media;
use Illuminate\Http\Request;

class OpportunityDocumentsController extends Controller
{
    public function addDocuments(AddOpportunityDocumentRequest $request, Opportunity $opportunity)
    {
        if ($request->hasFile('documents') && is_array($request->documents)) {
            foreach ($request->documents as $key => $document) {
                $opportunity->addMedia($document)
                    ->toMediaCollection('attachments');
            }
        }

        $opportunity->touch();

        \App\Models\Tenant\Notification::create([
            'related_model' => 'Opportunity',
            'related_model_id' => $opportunity->id,
            'title' => 'Opportunity Document Uploaded',
            'description' => 'Opportunity document uploaded successfully by ' . auth()->user()->first_name . ' ' . auth()->user()->last_name,
            'type' => 'in_app', // Allowed ENUM
            // Defaulting both to the target employee or owner
            'created_by_user_id' => auth()->user()->id,
            'assigned_to_user_id' => $opportunity->owner_id,
            'is_read' => 0,
            'is_active' => 1,
        ]);

        $count = count($request->documents);
        $message = $count > 1 ? 'Documents Uploaded' : 'Document Uploaded';

        if (function_exists('auditRelationChange')) {
            auditRelationChange($opportunity, 'updated', 'attachments', null, $message, false);
        }

        $opportunity = new OpportunityResource($opportunity, 'detail');

        return apiResponse(200, "Document updated successfully", $opportunity);
    }

    public function removeDocuments(RemoveOpportunityDocumentRequest $request, Opportunity $opportunity)
    {
        $media = current_tenant_db()->table('media') ?? Media::query();

        Media::where('model_type', get_class($opportunity))
            ->where('model_id', $opportunity->id)
            ->where('id', $request->media_id)
            ->first()
            ->delete();

        $opportunity->touch();

        if (function_exists('auditRelationChange')) {
            auditRelationChange($opportunity, 'updated', 'attachments', null, 'Document Deleted', false);
        }

        $opportunity = new OpportunityResource($opportunity, 'detail');

        return apiResponse(200, "Document updated successfully", $opportunity);
    }
}
