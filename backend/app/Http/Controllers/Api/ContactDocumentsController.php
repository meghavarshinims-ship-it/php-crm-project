<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddContactDocumentRequest;
use App\Http\Requests\RemoveContactDocumentRequest;
use App\Http\Resources\ContactResource;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Media;
use Illuminate\Http\Request;

class ContactDocumentsController extends Controller
{
    public function addDocuments(AddContactDocumentRequest $request, Contact $contact)
    {
        if ($request->hasFile('documents') && is_array($request->documents)) {
            foreach ($request->documents as $key => $document) {
                $contact->addMedia($document)
                    ->toMediaCollection('documents');
            }
        }

        $contact->updateContactUpdatedAt();

        $count = count($request->documents);
        $message = $count > 1 ? 'Documents Uploaded' : 'Document Uploaded';

        auditRelationChange($contact, 'updated', 'documents', null, $message, false);

        $contact = new ContactResource($contact);

        return apiResponse(200, "Document updated successfully", $contact);
    }

    public function removeDocuments(RemoveContactDocumentRequest $request, Contact $contact)
    {
        Media::where('model_type', get_class($contact))
                ->where('model_id', $contact->id)
                ->where('id', $request->media_id)
                ->first()
                ->delete();

        $contact->updateContactUpdatedAt();

        auditRelationChange($contact, 'updated', 'documents', null, 'Document Deleted', false);

        $contact = new ContactResource($contact);

        return apiResponse(200, "Document updated successfully", $contact);
    }
}
