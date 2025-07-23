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
        $contacts = Contact::whereIn("id", $request->ids)->get();

        $contacts->map(function ($contact) use ($request) {
            $contact->tags()->sync($request->tags);
        });

        return apiResponse(200, "Tags updated successfully");
    }
}
