<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactTagRequest;
use App\Http\Requests\RemoveContactTagsRequest;
use App\Models\Tenant\Contact;
use Illuminate\Http\Request;

class ContactTagsController extends Controller
{
    public function updateContactTags(ContactTagRequest $request)
    {
        foreach ($request->data as $item) {
            $contact = Contact::find($item['id']);
            $old = $contact->tags()->pluck('tag_id')->toArray();
            $contact?->tags()->sync($item['tags']);
            auditRelationChange($contact, 'updated', 'tags', $old, $request->tags);

            $contact->updateContactUpdatedAt();
        }

        return apiResponse(200, "Tags updated successfully");
    }

    public function removeContactTags(RemoveContactTagsRequest $request)
    {
        Contact::whereIn('id', $request->ids)->each(function ($contact) {
            $old = $contact->tags()->pluck('tag_id')->toArray();
            $contact->tags()->detach();
            auditRelationChange($contact, 'updated', 'tags', $old, []);

            $contact->updateContactUpdatedAt();
        });

        return apiResponse(200, "Tags updated successfully");
    }
}
