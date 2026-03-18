<?php

namespace App\Services;

use App\Models\Tenant\Contact;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Constants\Pagination;
use App\Models\Tenant\ContactAttachment;
use App\Models\Tenant\ContactTask;
use Illuminate\Support\Facades\Storage;
use Twilio\Rest\Client;

class ContactService
{
    /**
     * Get a paginated list of contacts with relations.
     */
    public function listContacts(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $query = Contact::with(['tags', 'employees', 'secondaryContacts', 'notes'])
            ->applyFilters($request->all()) // Ensure filters are applied
            ->orderBy('id', 'desc');

        // Always use standard pagination to support random page jumps (page=X) as well as sequential nav
        return $query->paginate($limit);
    }

    /**
     * Create a new contact with related data.
     */
    public function createContact(Request $request)
    {
        return DB::transaction(function () use ($request) {

            $data = $request instanceof \App\Http\Requests\ContactRequest ? $request->getContactPayload() : $request->all();

            // Handle profile picture upload
            if ($request->hasFile('profile_picture')) {
                $data['profile_picture'] = $request->file('profile_picture')->store('contact_profiles', 'public');
            }

            $contact = Contact::create($data);
            try {
                app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Created', 'Contact', $contact->id);
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Contact Created Email Trigger failed: ' . $e->getMessage());
            }

            if ($request->filled('realtor_info')) {
                $contact->realtorInfo()->updateOrCreate([], $request->realtor_info);
            }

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

            $data = $request instanceof \App\Http\Requests\ContactRequest ? $request->getContactPayload() : $request->all();

            // Handle profile picture upload
            if ($request->hasFile('profile_picture')) {
                $data['profile_picture'] = $request->file('profile_picture')->store('contact_profiles', 'public');
            }

            $contact->update($data);

            try {
                app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Updated', 'Contact', $contact->id);
            } catch (\Exception $e) {
                \Illuminate\Support\Facades\Log::error('Contact Updated Email Trigger failed: ' . $e->getMessage());
            }

            if ($request->filled('realtor_info')) {
                $contact->realtorInfo()->updateOrCreate([], $request->realtor_info);
            }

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
    public function getContactDetail($id)
    {
        return Contact::with(['tags', 'employees', 'secondaryContacts', 'notes', 'attachments', 'tasks', 'sms', 'emails', 'properties'])->findOrFail($id);
    }
    public function addAttachment($contactId, $file)
    {
        $contact = Contact::findOrFail($contactId);

        $path = $file->store('contact_attachments', 'public');

        return $contact->attachments()->create([
            'file_path' => $path,
            'file_name' => $file->getClientOriginalName(),
            'file_type' => $file->getClientMimeType(),
        ]);
    }

    public function deleteAttachment($attachmentId)
    {
        $attachment = ContactAttachment::findOrFail($attachmentId);

        // Optionally delete the file from storage
        Storage::disk('public')->delete($attachment->file_path);

        return $attachment->delete();
    }

    public function createTask($contactId, $data)
    {
        $data['contact_id'] = $contactId;

        return ContactTask::create($data);
    }
    public function updateTask($taskId, $data)
    {
        $task = ContactTask::findOrFail($taskId);


        $task->update($data);
        return $task;
    }
    public function deleteTask($taskId)
    {
        $task = ContactTask::findOrFail($taskId);
        $task->delete();
    }
    public function markTaskCompleted($taskId)
    {
        $task = ContactTask::findOrFail($taskId);
        $task->is_completed = 1;
        $task->save();
        return $task;
    }
    public function sendSmsToContact($contactId, $message, $mobile = null)
    {
        $contact = Contact::findOrFail($contactId);
        $to = $mobile ?: $contact->mobile_no;

        //log sms
        $contact->sms()->create([
            'to_mobile' => $to,
            'message' => $message,
        ]);

        // $contact->emails()->create([
        //     'subject' => 'Welcome',
        //     'body' => 'Hello!',
        //     'to_email' => $contact->email,
        // ]);

        // Only send SMS if not local environment
        if (app()->environment('local')) {
            return true;
        }

        $twilio = new Client(config('services.twilio.sid'), config('services.twilio.token'));

        $twilio->messages->create($to, [
            'from' => config('services.twilio.from'),
            'body' => $message,
        ]);

        return true;
    }

    /**
     * Sync related models for a contact.
     */
    protected function syncRelations(Contact $contact, Request $request)
    {
        // Tags
        if ($request->has('tags')) {
            $contact->tags()->sync($request->tags ?? []);
        }

        // Employees
        if ($request->has('employees') || $request->has('followers')) {
            $employees = $request->employees ?? $request->followers ?? [];
            $contact->employees()->sync($employees);
        }

        // Secondary Contacts
        if ($request->has('secondary_contacts')) {
            $contact->secondaryContacts()->delete();
            if (!empty($request->secondary_contacts)) {
                $contact->secondaryContacts()->createMany($request->secondary_contacts);
            }
        }

        // Notes
        if ($request->has('notes')) {
            $contact->notes()->delete();
            if (!empty($request->notes)) {
                $contact->notes()->createMany($request->notes);
            }
        }
    }
    /**
     * Get contact emails for dropdown with search and pagination
     */
public function getContactEmailsForDropdown(Request $request)
{
    $limit  = $request->get('limit', 20);
    $search = $request->get('search');

    $query = Contact::query()
        ->whereNotNull('email')
        ->where('email', '!=', '')
        ->orderBy('id', 'asc'); // ✅ UNIQUE & REQUIRED for cursor pagination

    if (!empty($search)) {
        $query->where(function ($q) use ($search) {
            $q->where('email', 'like', "%{$search}%")
              ->orWhere('first_name', 'like', "%{$search}%")
              ->orWhere('last_name', 'like', "%{$search}%")
              ->orWhereRaw(
                  "CONCAT(first_name, ' ', last_name) LIKE ?",
                  ["%{$search}%"]
              );
        });
    }

    $contacts = $query->cursorPaginate(
        $limit,
        ['id', 'first_name', 'last_name', 'email'],
        'cursor'
    );

    $data = collect($contacts->items())->map(function ($contact) {
        $displayName = trim($contact->first_name . ' ' . $contact->last_name);

        return [
            'id'           => $contact->id,
            'email'        => $contact->email,
            'name'         => $displayName ?: 'Unknown',
            'display_text' => $displayName
                ? "{$displayName} ({$contact->email})"
                : $contact->email,
            'first_name'   => $contact->first_name,
            'last_name'    => $contact->last_name,
        ];
    });

    // ✅ Total should respect search filters
    $totalContacts = (clone $query)->count();

    return response()->json([
        'data' => $data,
        'meta' => [
            'per_page'    => $contacts->perPage(),
            'next_cursor' => optional($contacts->nextCursor())->encode(),
            'prev_cursor' => optional($contacts->previousCursor())->encode(),
            'has_more'    => $contacts->hasMorePages(),
            'total'       => $totalContacts,

            // Cursor pagination does NOT support these
            'current_page' => null,
            'last_page'    => null,
        ],
    ]);
}



    /**
     * Get contacts for email campaign with last 7 days statistics.
     */
    public function getContactsForEmailCampaign(Request $request)
    {
        $limit = $request->get('limit', 20);
        $query = Contact::query()->orderBy('id', 'desc');

        // Apply filters
        $query->applyFilters($request->all());

        return $query->paginate($limit);
    }
}
