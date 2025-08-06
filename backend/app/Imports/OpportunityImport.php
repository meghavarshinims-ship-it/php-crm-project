<?php

namespace App\Imports;

use App\Models\Tenant\Opportunity;
use App\Models\Tenant\OpportunityStage;
use App\Models\Tenant\OpportunityStatus;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Tag;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\SkipsFailures;
use Maatwebsite\Excel\Concerns\Importable;

class OpportunityImport implements ToCollection, WithHeadingRow, WithValidation, SkipsOnFailure
{
    use Importable, SkipsFailures;

    public function collection(Collection $rows)
    {
        foreach ($rows as $row) {
            $owner = Employee::where('work_email', $row['owner'])->first();
            $follower = Employee::where('work_email', $row['follower'])->first();
            $stage = OpportunityStage::where('name', $row['stage'])->first();
            $status = OpportunityStatus::where('status', $row['status'])->first();

            $opportunity = Opportunity::create([
                'contact_name' => $row['contact_name'],
                'email' => $row['email'] !== '-' ? $row['email'] : null,
                'phone_no' => $row['phone_no'] !== '-' ? $row['phone_no'] : null,
                'opportunity_name' => $row['opportunity_name'],
                'opportunity_stage_id' => optional($stage)->id,
                'opportunity_status_id' => optional($status)->id,
                'owner_id' => optional($owner)->id,
                'follower_id' => optional($follower)->id,
            ]);

            // Tags
            if (!empty($row['tags']) && $row['tags'] !== '-') {
                $tagNames = explode(',', $row['tags']);
                $tagIds = [];
                foreach ($tagNames as $tagName) {
                    $tag = Tag::firstOrCreate(['name' => trim($tagName)]);
                    $tagIds[] = $tag->id;
                }
                $opportunity->tags()->sync($tagIds);
            }
        }
    }

    public function rules(): array
    {
        return [
            '*.contact_name' => ['required', 'string'],
            '*.opportunity_name' => ['required', 'string'],
            '*.email' => [
                'required', 
                "email:rfc,dns",
                Rule::unique("tenant.opportunities", "email")->whereNull("deleted_at")
            ],
            '*.phone_no' => [
                'nullable', 
                'regex:/^\(\d{3}\) \d{3}-\d{4}$/',
                Rule::unique("tenant.opportunities", "phone_no")->whereNull("deleted_at")
            ],
            '*.stage' => ['nullable', 'string'],
            '*.status' => ['nullable', 'string'],
            '*.owner' => ['nullable', 'email'],
            '*.follower' => ['nullable', 'email'],
            '*.tags' => ['nullable', 'string'],
        ];
    }
}
