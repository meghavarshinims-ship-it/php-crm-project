<?php

namespace App\Http\Controllers\Api;

use App\Exports\ContactExport;
use App\Http\Controllers\Controller;
use App\Http\Requests\ExportContactRequest;
use Maatwebsite\Excel\Facades\Excel;
use App\Models\Tenant\Contact;
use PDF;
use Illuminate\Http\Request;

class ContactsExportController extends Controller
{
    /**
     * Handle the incoming request.
     */
    public function __invoke(ExportContactRequest $request)
    {
        $user = $request->user();
        $roleSlug = $user?->role?->slug;

        $fileName = 'contact-' . now()->format('d-m-y-h_i_s');
        $contacts = Contact::applyFilters($request->all())
            ->when(($roleSlug !== "super_admin" || $roleSlug !== "administrator"), function ($query) use ($user) {
                $query->where("agent_id", $user->id);
            })
            ->latest()
            ->get();

        if ($request->type == "CSV") {
            return Excel::download(new ContactExport(
                $contacts
            ), "$fileName.csv");
        }

        $contacts = $contacts->map(function($contact) {
            return [
                "name" => $contact->first_name,
                "email" => $contact->email,
                "phone_no" => $contact->phone_no ?? '-',
                "tags" => $contact->tags->pluck('name')->implode(', ') ?: '-',
                "created_at" => $contact->created_at 
                    ? refactorDateTimezone($contact->created_at, 'M d, Y h:i a') 
                    : '-',
                "last_contacted_at" => $contact->last_contacted_at 
                    ? refactorDateTimezone($contact->last_contacted_at, 'M d, Y h:i a') 
                    : '-',
            ];
        });

        $pdf = PDF::loadView('export-contacts', ['contacts' => $contacts]);

        return $pdf->download($fileName);
    }
}
