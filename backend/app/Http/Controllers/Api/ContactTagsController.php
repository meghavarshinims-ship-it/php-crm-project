<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ContactTagRequest;
use App\Models\Tenant\Contact;
use Illuminate\Http\Request;

class ContactTagsController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(ContactTagRequest $request)
    {
        foreach ($request->data as $item) {
            $contact = Contact::find($item['id']);

            if (array_key_exists('tags', $item)) {
                // If 'tags' is present but empty, remove all tags
                $contact->tags()->sync($item['tags'] ?? []);
            }
        }

        return apiResponse(200, "Tags updated successfully");
    }
}
