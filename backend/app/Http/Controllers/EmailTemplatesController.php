<?php

namespace App\Http\Controllers;

use App\Http\Requests\EmailTemplatesRequest;
use App\Http\Requests\RemoveEmailTemplateAttachmentRequest;
use App\Http\Resources\EmailTemplateResource;
use App\Models\Tenant\EmailTemplate;
use App\Models\Tenant\Media;
use Illuminate\Http\Request;

class EmailTemplatesController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit', 15);
        $lang = $request->input('lang', 'en');
        
        // Force translation if not English, or use request parameter
        $view = $request->get('view', 'listEmailTemplate'); // dropdown | detail

        // ✅ Merge view into request so Resources can read it
        $request->merge([
            'view' => $view,
        ]);
        
        if ($lang !== 'en' && !$request->has('translation')) {
            $request->merge(['translation' => true]);
        }
        
        $query = EmailTemplate::applyFilters($request->all());

        if ($limit === 'all') {
            $emailTemplates = $query->get();
        } else {
            $emailTemplates = $query->paginate($limit);
        }
        
        return apiResponse(200, "Email Templates retrieved successfully", EmailTemplateResource::collection($emailTemplates));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(EmailTemplatesRequest $request)
    {
          
        if(!$request->has('category')) {
            $request->merge(['category' => 'Default']);
        }
        $emailTemplate = EmailTemplate::createFromRequest($request);

        $emailTemplate = new EmailTemplateResource($emailTemplate);

        return apiResponse(200, "Email Template saved successfully", $emailTemplate);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, EmailTemplate $emailTemplate)
    {
        $view = $request->get('view', 'listEmailTemplate');
        $request->merge([
            'view' => $view,
        ]);
        $emailTemplate = new EmailTemplateResource($emailTemplate);

        return apiResponse(200, "Email Template retrived successfully", $emailTemplate);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(EmailTemplatesRequest $request, EmailTemplate $emailTemplate)
    {
        $emailTemplate = $emailTemplate->updateFromRequest($request);

        $emailTemplate = new EmailTemplateResource($emailTemplate);

        return apiResponse(200, "Email Template updated successfully", $emailTemplate);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(EmailTemplate $emailTemplate)
    {
        $emailTemplate->delete();

        return apiResponse(200, "Email Template deleted successfully");
    }

    public function addAttachments(Request $request, EmailTemplate $emailTemplate)
    {
        $request->validate([
            "attachments.*" => [
                "required",
                'file',
                'max:4096'
            ]
        ]);

        if ($request->hasFile('attachments') && is_array($request->attachments)) {
            foreach ($request->attachments as $key => $attachment) {
                $emailTemplate->addMedia($attachment)
                    ->toMediaCollection('attachments');
            }
        }

        $emailTemplate = new EmailTemplateResource($emailTemplate);

        return apiResponse(200, "Attachment updated successfully", $emailTemplate);
    }

    public function removeAttachments(RemoveEmailTemplateAttachmentRequest $request, EmailTemplate $emailTemplate)
    {
        Media::where('model_type', get_class($emailTemplate))
                ->where('model_id', $emailTemplate->id)
                ->where('id', $request->media_id)
                ->first()
                ->delete();

        // $contact->updateContactUpdatedAt();

        // auditRelationChange($contact, 'updated', 'documents', null, 'Document Deleted', false);

        $emailTemplate = new EmailTemplateResource($emailTemplate);

        return apiResponse(200, "Attachment deleted successfully", $emailTemplate);
    }
}
