<?php

namespace App\Services;

use App\Models\Tenant\Contact;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Constants\Pagination;

class ContactService
{
    /**
     * Get a paginated list of contacts with relations.
     */
    public function listContacts(Request $request)
    {
        return Contact::with(['tags', 'employees', 'secondaryContacts', 'notes'])
            ->orderBy('id', 'desc')
            ->paginate($request->get('per_page', Pagination::PER_PAGE));
    }

    /**
     * Create a new contact with related data.
     */
    public function createContact(Request $request)
    {
        return DB::transaction(function () use ($request) {

            $contact = Contact::create($request->only((new Contact)->getFillable()));

            $this->syncRelations($contact, $request);

            return $contact->load(['tags', 'employees', 'secondaryContacts', 'notes']);
        });
    }

    /**
     * Update an existing contact and its relations.
     */
    public function updateContact(Request $request, $id)
    {
        return DB::transaction(function () use ($request, $id) {
            $contact = Contact::findOrFail($id);
            $contact->update($request->only((new Contact)->getFillable()));

            $this->syncRelations($contact, $request);

            return $contact->load(['tags', 'employees', 'secondaryContacts', 'notes']);
        });
    }

    /**
     * Delete a contact.
     */
    public function deleteContact($id)
    {
        $contact = Contact::findOrFail($id);
        $contact->delete();
    }

    /**
     * Sync related models for a contact.
     */
    protected function syncRelations(Contact $contact, Request $request)
    {
        // Tags
        if ($request->filled('tags')) {
            $contact->tags()->sync($request->tags);
        }

        // Employees
        if ($request->filled('employees')) {
            $contact->employees()->sync($request->employees);
        }

        // Secondary Contacts
        if ($request->filled('secondary_contacts')) {
            $contact->secondaryContacts()->delete();
            $contact->secondaryContacts()->createMany($request->secondary_contacts);
        }

        // Notes
        if ($request->filled('notes')) {
            $contact->notes()->delete();
            $contact->notes()->createMany($request->notes);
        }
    }
}
