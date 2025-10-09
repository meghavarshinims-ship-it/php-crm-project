<?php

namespace App\Imports;

use App\Models\Tenant\Contact;
use App\Models\Tenant\Tag;
use App\Models\Tenant\Employee;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\SkipsFailures;
use Maatwebsite\Excel\Concerns\Importable;

class ContactImport implements ToCollection, WithHeadingRow, WithValidation, SkipsOnFailure
{
    use Importable, SkipsFailures;

    public function collection(Collection $rows)
    {
        foreach ($rows as $row) {
            // Split name into first and last name
            $names = explode(' ', $row['name'], 2);
            $first_name = $names[0];
            $last_name = $names[1] ?? $names[0];

            // Find agent by email
            $agent_id = null;
            if (!empty($row['agent']) && $row['agent'] !== '-') {
                $agent = Employee::where('work_email', $row['agent'])->first();
                $agent_id = $agent ? $agent->id : null;
            }

            // Create contact
            $contact = Contact::create([
                'first_name' => $first_name,
                'last_name' => $last_name,
                "email" => $row["email"],
                'phone_no' => $row['phone_no'] !== '-' ? $row['phone_no'] : null,
                'agent_id' => $agent_id,
                'agent_assign_date' => $row['date'] !== '-' ? Carbon::parse($row['date']) : null,
            ]);

            // Attach tags
            if (!empty($row['tags']) && $row['tags'] !== '-') {
                $tagNames = explode(',', $row['tags']);
                $tagIds = [];
                foreach ($tagNames as $tagName) {
                    $tag = Tag::firstOrCreate(['name' => trim($tagName)]);
                    $tagIds[] = $tag->id;
                }
                $contact->tags()->sync($tagIds);
            }
        }
    }

    public function rules(): array
    {
        return [
            '*.name' => ['required', 'string', 'max:255'],
            '*.phone_no' => ['required', Rule::unique("tenant.contacts", "phone_no")->whereNull("deleted_at")],
            '*.email' => ['required', Rule::unique("tenant.contacts", "email")->whereNull("deleted_at")],
            '*.tags' => ['nullable', 'string'],
            '*.agent' => ['required', 'email'],
            '*.date' => ['required', 'date'],
        ];
    }
}
