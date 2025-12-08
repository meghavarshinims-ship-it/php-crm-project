<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;

use App\Models\Tenant\ContactUpload;
use App\Models\Tenant\Contact;
use App\Models\Tenant\ContactUploadLog;

class ProcessContactUpload implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $upload;

    public function __construct(ContactUpload $upload)
    {
        $this->upload = $upload;
    }

    public function handle()
    {
        // Prevent double execution
        $upload = DB::transaction(function () {
            $u = ContactUpload::where('id', $this->upload->id)
                ->lockForUpdate()
                ->first();

            if (in_array($u->processing_status, ['processing', 'completed'])) {
                return null;
            }

            $u->processing_status = 'processing';
            $u->save();
            return $u;
        });

        if (!$upload) return;
        $this->upload = $upload;

        // Open CSV
        $filePath = storage_path('app/' . $this->upload->file_path);
        if (!file_exists($filePath)) return $this->failUpload("File not found");

        $handle = fopen($filePath, 'r');
        if (!$handle) return $this->failUpload("Unable to open file");

        $headers = fgetcsv($handle);
        if (!$headers) return $this->failUpload("Invalid CSV header");

        // Normalize headers
        $headerToKey = [];
        foreach ($headers as $header) {
            $key = preg_replace('/[^a-z0-9_]/', '', strtolower(trim(str_replace(' ', '_', $header))));
            $headerToKey[$header] = $key;
        }

        // Count rows
        $this->upload->total_rows = $this->countRows($filePath);
        $this->upload->save();

        $rowNumber = 1;
        $batchSize = 500;
        $batch = [];
        $processedEmails = [];

        // Process rows
        while (($row = fgetcsv($handle)) !== false) {
            $rowNumber++;
            $raw = array_combine($headers, $row);
            if (!$raw) {
                $this->logError($rowNumber, [], "Invalid row format");
                continue;
            }

            $data = [];
            foreach ($raw as $header => $value) {
                $key = $headerToKey[$header];
                $data[$key] = is_string($value) ? trim($value) : $value;
            }

            $mapped = $this->mapRow($data, $this->upload->mapping ?? []);

            // Validate required fields
            if (empty($mapped['email'])) {
                $this->logError($rowNumber, $data, "Email is required");
                continue;
            }

            if (!filter_var($mapped['email'], FILTER_VALIDATE_EMAIL)) {
                $this->logError($rowNumber, $data, "Invalid email format");
                continue;
            }

            if (empty($mapped['first_name'])) {
                $this->logError($rowNumber, $data, "First name is required");
                continue;
            }

            if (isset($processedEmails[$mapped['email']])) {
                $this->logError($rowNumber, $data, "Duplicate email in CSV");
                continue;
            }

            $existing = Contact::where('email', $mapped['email'])->first();
            $uploadType = $this->upload->type ?? 'create';

            // Strict rules based on type
            if ($uploadType === 'create' && $existing) {
                $this->logError($rowNumber, $data, "Email already exists");
                continue;
            }

            if ($uploadType === 'update' && !$existing) {
                $this->logError($rowNumber, $data, "Email not found");
                continue;
            }

            // Mark email processed
            $processedEmails[$mapped['email']] = true;

            $relations = $mapped['_relations'] ?? null;
            unset($mapped['_relations']);

            $batch[] = [
                'data'      => [...$mapped, 'updated_at' => now()],
                'relations' => $relations,
                'existing'  => $existing,
                'row'       => $rowNumber,
            ];

            if (count($batch) >= $batchSize) {
                $this->insertBatch($batch);
                $batch = [];
            }
        }

        if (!empty($batch)) $this->insertBatch($batch);

        fclose($handle);

        $this->upload->processing_status = 'completed';
        $this->upload->status = 'completed';
        $this->upload->save();
    }

    private function countRows($filePath)
    {
        $h = fopen($filePath, 'r');
        fgetcsv($h); // skip header
        $count = 0;
        while (fgetcsv($h) !== false) $count++;
        fclose($h);
        return $count;
    }

    private function logError($row, $data, $msg)
    {
        ContactUploadLog::create([
            'upload_id'  => $this->upload->id,
            'row_number' => $row,
            'status'     => 'error',
            'data'       => $data,
            'message'    => $msg,
        ]);
        $this->upload->increment('error_count');
    }

    private function insertBatch($batch)
    {
        foreach ($batch as $item) {

            $mapped = $item['data'];
            $relations = $item['relations'];
            $row = $item['row'];
            $existing = $item['existing'];
            $type = $this->upload->type ?? 'create';

            try {

                // CREATE
                if ($type === 'create') {
                    if ($existing) {
                        ContactUploadLog::create([
                            'upload_id'  => $this->upload->id,
                            'row_number' => $row,
                            'status'     => 'error',
                            'data'       => $mapped,
                            'message'    => 'Cannot create: email already exists (' . $mapped['email'] . ')',
                        ]);
                        $this->upload->increment('error_count');
                        continue;
                    }
                    $contact = Contact::create($mapped);
                    ContactUploadLog::create([
                        'upload_id'  => $this->upload->id,
                        'row_number' => $row,
                        'status'     => 'success',
                        'data'       => $mapped,
                        'message'    => 'Created new contact',
                    ]);
                    $this->upload->increment('success_count');

                    if ($relations) {
                        $warnings = $this->syncRelations($contact, $relations);
                        if ($warnings) {
                            ContactUploadLog::create([
                                'upload_id'  => $this->upload->id,
                                'row_number' => $row,
                                'status'     => 'warning',
                                'data'       => $mapped,
                                'message'    => 'Created (Warnings: ' . implode(', ', $warnings) . ')',
                            ]);
                            $this->upload->increment('warning_count');
                        }
                    }
                    continue;
                }

                // UPDATE / CREATE-OR-UPDATE
                if (!$existing) {
                    ContactUploadLog::create([
                        'upload_id'  => $this->upload->id,
                        'row_number' => $row,
                        'status'     => 'error',
                        'data'       => $mapped,
                        'message'    => 'Cannot update: existing contact missing (email: '.$mapped['email'].')',
                    ]);
                    $this->upload->increment('error_count');
                    continue;
                }

                $existing->update($mapped);
                $contact = $existing;

                $warnings = $relations ? $this->syncRelations($contact, $relations) : [];

                ContactUploadLog::create([
                    'upload_id'  => $this->upload->id,
                    'row_number' => $row,
                    'status'     => empty($warnings) ? 'success' : 'warning',
                    'data'       => $mapped,
                    'message'    => empty($warnings) ? 'Updated' : 'Updated (Warnings: ' . implode(', ', $warnings) . ')',
                ]);

                empty($warnings)
                    ? $this->upload->increment('success_count')
                    : $this->upload->increment('warning_count');

            } catch (\Throwable $e) {
                ContactUploadLog::create([
                    'upload_id'  => $this->upload->id,
                    'row_number' => $row,
                    'status'     => 'error',
                    'data'       => $mapped,
                    'message'    => 'Failed: '.$e->getMessage(),
                ]);
                $this->upload->increment('error_count');
            }
        }
    }

    private function syncRelations($contact, $relations)
    {
        $warnings = [];

        // Tags
        if (!empty($relations['tags'])) {
            $tagIds = [];
            foreach ($relations['tags'] as $tagName) {
                $tagIds[] = \App\Models\Tenant\Tag::firstOrCreate(['name' => $tagName])->id;
            }
            $contact->tags()->sync($tagIds);
        }

        // Source
        if (!empty($relations['source'])) {
            $source = \App\Models\Tenant\LeadSource::firstOrCreate(['name' => $relations['source']]);
            $contact->source_id = $source->id;
        }

        // Country
        if (!empty($relations['country'])) {
            $country = \App\Models\Country::where('name', $relations['country'])->first();
            $country ? $contact->country_id = $country->id : $warnings[] = "Country '{$relations['country']}' not found";
        }

        // State
        if (!empty($relations['state'])) {
            $state = \App\Models\State::where('name', $relations['state'])->first();
            $state ? $contact->state_id = $state->id : $warnings[] = "State '{$relations['state']}' not found";
        }

        // City
        if (!empty($relations['city'])) {
            $city = \App\Models\City::where('name', $relations['city'])->first();
            $city ? $contact->city_id = $city->id : $warnings[] = "City '{$relations['city']}' not found";
        }

        // Followers
        if (!empty($relations['followers'])) {
            $ids = [];
            $notFound = [];
            foreach ($relations['followers'] as $identifier) {
                $emp = \App\Models\Tenant\Employee::where('id', $identifier)
                    ->orWhere('work_email', $identifier)
                 //  ->orWhere('first_name', $identifier)
                    //->orWhere('last_name', $identifier)
                    ->orWhereRaw("CONCAT(first_name,' ',last_name)=?", [$identifier])
                    ->first();
                $emp ? $ids[] = $emp->id : $notFound[] = $identifier;
            }
            if ($ids) $contact->followers()->sync($ids);
            if ($notFound) $warnings[] = "Followers not found: ".implode(', ', $notFound);
        }

        $contact->save();
        return $warnings;
    }

    private function mapRow($data, $mapping)
    {
        $mapped = [];
        $rel = [];

        foreach ($mapping as $csv => $field) {
            if (empty($field)) continue;
            $value = $data[$csv] ?? null;
            $value = is_string($value) ? trim($value) : $value;

            // Relations
            if (in_array($field, ['tags','followers']) && $value) {
                $rel[$field] = array_filter(array_map('trim', explode(',', $value)));
                continue;
            }
            if (in_array($field, ['country','state','city']) && $value) {
                $rel[$field] = $value;
                continue;
            }
            if ($field === 'source' && $value) {
                $rel['source'] = $value;
                continue;
            }

            if ($field === 'dob' && $value) {
                try { $value = \Carbon\Carbon::parse($value)->format('Y-m-d'); } catch (\Throwable) { $value = null; }
            }

            $mapped[$field] = $value;
        }

        if ($rel) $mapped['_relations'] = $rel;
        return $mapped;
    }

    private function failUpload($msg)
    {
        $this->upload->processing_status = 'failed';
        $this->upload->error_message = $msg;
        $this->upload->save();
    }
}
