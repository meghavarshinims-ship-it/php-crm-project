<?php

// namespace App\Imports;

// use App\Models\Tenant\Contact;
// use App\Models\Tenant\Tag;
// use App\Models\Tenant\Employee;
// use Carbon\Carbon;
// use Illuminate\Support\Collection;
// use Illuminate\Validation\Rule;
// use Maatwebsite\Excel\Concerns\ToCollection;
// use Maatwebsite\Excel\Concerns\WithHeadingRow;
// use Maatwebsite\Excel\Concerns\WithValidation;
// use Maatwebsite\Excel\Concerns\SkipsOnFailure;
// use Maatwebsite\Excel\Concerns\SkipsFailures;
// use Maatwebsite\Excel\Concerns\Importable;

// class ContactImport implements ToCollection, WithHeadingRow, WithValidation, SkipsOnFailure
// {
//     use Importable, SkipsFailures;

//     protected $job;

//     public function __construct($job)
//     {
//         $this->job = $job;
//     }

//     public function collection(Collection $rows)
//     {
//         $agent = Employee::on("tenant")->where('id', $this->job->user_id)->first();
        
//         foreach ($rows as $row) {
//             // Create contact
//             $contact = Contact::create([
//                 'first_name' => $row["first_name"],
//                 "email" => $row["email"],
//                 'phone_no' => $row['phone'] !== '-' ? $this->formatPhone($row['phone']) : null,
//                 'last_name' => $row['last_name'] !== '-' ? $row['last_name'] : null,
//                 'business_name' => $row['business_name'] !== '-' ? $row['business_name'] : null,
//                 'business_email' => $row['additional_email'] !== '-' ? $row['additional_email'] : null,
//                 'home_phone_no' => $row['additional_phone'] !== '-' ? $this->formatPhone($row['additional_phone']) : null,
//                 'home_budget' => $row['project_budget'] !== '' ? $row['project_budget'] : null,
//                 'job_title' => $row['job_title'] !== '' ? $row['job_title'] : null,
//                 'gender' => $row['gender'] !== '' ? $row['gender'] : null,
//                 'agent_id' => $agent->id,
//             ]);

//             // Attach tags
//             if (!empty($row['tags']) && $row['tags'] !== '-') {
//                 $tagNames = explode(',', $row['tags']);
//                 $tagIds = [];
//                 foreach ($tagNames as $tagName) {
//                     $tag = Tag::firstOrCreate(['name' => trim($tagName)]);
//                     $tagIds[] = $tag->id;
//                 }
//                 $contact->tags()->sync($tagIds);
//             }
//         }
//     }
//     private function formatPhone($value)
//     {
//         if (is_numeric($value)) {
//             // Convert scientific or float to plain string
//             return number_format($value, 0, '', '');
//         }
//         return trim((string) $value);
//     }
//     public function rules(): array
//     {
//         return [
//             '*.phone' => ['nullable', Rule::unique("tenant.contacts", "phone_no")->whereNull("deleted_at")],
//             '*.email' => ['nullable', Rule::unique("tenant.contacts", "email")->whereNull("deleted_at")],
//             '*.first_name' => ['required', 'max:100'],
//             '*.last_name' => ['nullable', 'max:100'],
//             '*.business_name' => ['nullable', 'max:100'],
//             '*.additional_email' => ['nullable', 'email', 'max:100'],
//             '*.additional_phone' => ['nullable', 'max:100'],
//             '*.tags' => ['nullable'],
//         ];
//     }
// }


namespace App\Imports;

use App\Models\Tenant\Contact;
use App\Models\Tenant\Tag;
use App\Models\Tenant\Employee;
use Illuminate\Support\LazyCollection;
use Illuminate\Support\Facades\DB;

class ContactImport
{
    protected $job;
    protected $agent;

    public function __construct($job)
    {
        $this->job = $job;
        $this->agent = Employee::on("tenant")->find($job->user_id);
    }

    public function import($filePath)
    {
        LazyCollection::make(function () use ($filePath) {

            $handle = fopen($filePath, 'r');

            // Read the CSV header
            $header = fgetcsv($handle);

            while (($row = fgetcsv($handle)) !== false) {
                yield array_combine($header, $row);
            }

            fclose($handle);

        })
        ->chunk(5000) // safe chunk
        ->each(function ($rows) {

            foreach ($rows as $row) {
                $this->processRow($row);
            }

        });
    }

    private function processRow($row)
    {
        // Create contact
        $contact = Contact::create([
            'first_name'     => $row["first_name"],
            "email"          => $row["email"],
            'phone_no'       => $row['phone'] !== '-' ? $this->formatPhone($row['phone']) : null,
            'last_name'      => $row['last_name'] !== '-' ? $row['last_name'] : null,
            'business_name'  => $row['business_name'] !== '-' ? $row['business_name'] : null,
            'business_email' => $row['additional_email'] !== '-' ? $row['additional_email'] : null,
            'home_phone_no'  => $row['additional_phone'] !== '-' ? $this->formatPhone($row['additional_phone']) : null,
            'home_budget'    => $row['project_budget'] !== '' ? $row['project_budget'] : null,
            'job_title'      => $row['job_title'] !== '' ? $row['job_title'] : null,
            'gender'         => $row['gender'] !== '' ? $row['gender'] : null,
            'agent_id'       => $this->agent->id,
        ]);

        try {
            app(\App\Services\EmailSequenceService::class)->triggerWelcomeEmails('Contact Created', 'Contact', $contact->id);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Contact Created Email Trigger failed: ' . $e->getMessage());
        }

        // Tags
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

    private function formatPhone($value)
    {
        if (is_numeric($value)) {
            return number_format($value, 0, '', '');
        }
        return trim((string)$value);
    }
    
    public function rules(): array
    {
        return [
            '*.phone' => ['nullable', Rule::unique("tenant.contacts", "phone_no")->whereNull("deleted_at")],
            '*.email' => ['nullable', Rule::unique("tenant.contacts", "email")->whereNull("deleted_at")],
            '*.first_name' => ['required', 'max:100'],
            '*.last_name' => ['nullable', 'max:100'],
            '*.business_name' => ['nullable', 'max:100'],
            '*.additional_email' => ['nullable', 'email', 'max:100'],
            '*.additional_phone' => ['nullable', 'max:100'],
            '*.tags' => ['nullable'],
        ];
    }
}
