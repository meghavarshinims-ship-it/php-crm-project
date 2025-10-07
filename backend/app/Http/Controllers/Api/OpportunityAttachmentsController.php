<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddOpportunityAttachmentRequest;
use App\Http\Requests\RemoveOpportunityAttachmentRequest;
use App\Http\Resources\OpportunityResource;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Media;
use Illuminate\Http\Request;

class OpportunityAttachmentsController extends Controller
{
    public function removeAttachments(RemoveOpportunityAttachmentRequest $request, Opportunity $opportunity)
    {
        Media::where('model_type', get_class($opportunity))
            ->where('model_id', $opportunity->id)
            ->where('id', $request->media_id)
            ->first()
            ->delete();

        auditRelationChange($opportunity, 'updated', 'attachments', null, 'Attachment Deleted', false);

        $opportunity = new OpportunityResource($opportunity);

        return apiResponse(200, "Attachment updated successfully", $opportunity);
    }
}
