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
        $fileName = 'contact-' . now()->format('d-m-y-h_i_s');
        $contacts = Contact::latest()->get();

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
                "agent" => $contact->agent ? $contact->agent->work_email : '-',
                "assigned_agent_date" => $contact->agent_assign_date ? $contact->agent_assign_date->format('F d, Y') : '-',
                "Priority" => $contact->priority ?? '-'
            ];
        });

        $pdf = PDF::loadView('export-contacts', ['contacts' => $contacts]);

        return $pdf->download($fileName);
    }
}
