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

        $uploadType = strtolower($this->upload->type ?? 'create'); // create, update, create-or-update

        // Process rows
        while (($row = fgetcsv($handle)) !== false) {
            $rowNumber++;

            $raw = array_combine($headers, $row);
            if (!$raw) {
                $this->logError($rowNumber, [], "Invalid row format");
                continue;
            }

            // Convert row into clean mapped field names
            $data = [];
            foreach ($raw as $header => $value) {
                $key = $headerToKey[$header];
                $data[$key] = is_string($value) ? trim($value) : $value;
            }

            $mapped = $this->mapRow($data, $this->upload->mapping ?? []);

            // Validate EMAIL
            if (empty($mapped['email'])) {
                $this->logError($rowNumber, $data, "Email is required");
                continue;
            }

            if (!filter_var($mapped['email'], FILTER_VALIDATE_EMAIL)) {
                $this->logError($rowNumber, $data, "Invalid email format");
                continue;
            }

            // Required first_name
            if (empty($mapped['first_name'])) {
                $this->logError($rowNumber, $data, "First name is required");
                continue;
            }

            // In-CSV duplicate email
            if (isset($processedEmails[$mapped['email']])) {
                $this->logError($rowNumber, $data, "Duplicate email in CSV");
                continue;
            }

            $existing = Contact::where('email', $mapped['email'])->first();

            // -------- TYPE RULES --------
            if ($uploadType === 'create') {
                if ($existing) {
                    $this->logError($rowNumber, $data, "Email already exists");
                    continue;
                }
            }

            if ($uploadType === 'update') {
                if (!$existing) {
                    $this->logError($rowNumber, $data, "Email not found for update");
                    continue;
                }
            }

            // create-or-update → always allowed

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
                $this->insertBatch($batch, $uploadType);
                $batch = [];
            }
        }

        if (!empty($batch)) $this->insertBatch($batch, $uploadType);

        fclose($handle);

        $this->upload->processing_status = 'completed';
        $this->upload->status = 'completed';
        $this->upload->save();
    }

    private function insertBatch($batch, $uploadType)
    {
        foreach ($batch as $item) {

            $mapped = $item['data'];
            $relations = $item['relations'];
            $row = $item['row'];
            $existing = $item['existing'];

            try {

                // -------------------------
                // CREATE
                // -------------------------
                if ($uploadType === 'create') {
                    $contact = Contact::create($mapped);

                    $this->logSuccess($row, $mapped, "Created contact");

                    if ($relations) {
                        $warnings = $this->syncRelations($contact, $relations);
                        $this->logWarningsIfAny($row, $mapped, $warnings, "Created");
                    }

                    continue;
                }

                // -------------------------------------------------
                // UPDATE
                // -------------------------------------------------
                if ($uploadType === 'update') {
                    if (!$existing) {
                        $this->logError($row, $mapped, "Cannot update: contact not found");
                        continue;
                    }

                    $existing->update($mapped);
                    $contact = $existing;

                    $warnings = $relations ? $this->syncRelations($contact, $relations) : [];

                    $this->logResult($row, $mapped, $warnings, "Updated");

                    continue;
                }

                // -------------------------------------------------
                // CREATE OR UPDATE
                // -------------------------------------------------
                if ($uploadType === 'create-or-update') {

                    if ($existing) {
                        $existing->update($mapped);
                        $contact = $existing;

                        $warnings = $relations ? $this->syncRelations($contact, $relations) : [];

                        $this->logResult($row, $mapped, $warnings, "Updated");

                    } else {
                        $contact = Contact::create($mapped);

                        $this->logSuccess($row, $mapped, "Created new contact");

                        if ($relations) {
                            $warnings = $this->syncRelations($contact, $relations);
                            $this->logWarningsIfAny($row, $mapped, $warnings, "Created");
                        }
                    }
                }

            } catch (\Throwable $e) {
                $this->logError($row, $mapped, "Failed: " . $e->getMessage());
            }
        }
    }

    // -----------------------------
    // LOGGING HELPERS
    // -----------------------------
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

    private function logSuccess($row, $data, $msg)
    {
        ContactUploadLog::create([
            'upload_id'  => $this->upload->id,
            'row_number' => $row,
            'status'     => 'success',
            'data'       => $data,
            'message'    => $msg,
        ]);
        $this->upload->increment('success_count');
    }

    private function logWarningsIfAny($row, $data, $warnings, $action)
    {
        if (!$warnings) return;

        ContactUploadLog::create([
            'upload_id'  => $this->upload->id,
            'row_number' => $row,
            'status'     => 'warning',
            'data'       => $data,
            'message'    => $action . ' (Warnings: ' . implode(', ', $warnings) . ')',
        ]);

        $this->upload->increment('warning_count');
    }

    private function logResult($row, $data, $warnings, $action)
    {
        if (empty($warnings)) {
            $this->logSuccess($row, $data, $action);
        } else {
            $this->logWarningsIfAny($row, $data, $warnings, $action);
        }
    }

    // -----------------------------
    // RELATIONS HANDLING
    // -----------------------------
    private function syncRelations($contact, $relations)
    {
        $warnings = [];

        // TAGS
        if (!empty($relations['tags'])) {
            $tagIds = [];
            foreach ($relations['tags'] as $tagName) {
                $tagIds[] = \App\Models\Tenant\Tag::firstOrCreate(['name' => $tagName])->id;
            }
            $contact->tags()->sync($tagIds);
        }

        // SOURCE
        if (!empty($relations['source'])) {
            $source = \App\Models\Tenant\LeadSource::firstOrCreate(['name' => $relations['source']]);
            $contact->source_id = $source->id;
        }

        // COUNTRY
        if (!empty($relations['country'])) {
            $country = \App\Models\Country::whereRaw("LOWER(name)=?", [strtolower($relations['country'])])->first();
            if ($country) {
                $contact->country_id = $country->id;
            } else {
                $warnings[] = "Country '{$relations['country']}' not found";
            }
        }

        // STATE
        if (!empty($relations['state'])) {
            $state = \App\Models\State::whereRaw("LOWER(name)=?", [strtolower($relations['state'])])->first();
            if ($state) {
                $contact->state_id = $state->id;
            } else {
                $warnings[] = "State '{$relations['state']}' not found";
            }
        }

        // CITY
        if (!empty($relations['city'])) {
            $city = \App\Models\City::whereRaw("LOWER(name)=?", [strtolower($relations['city'])])->first();
            if ($city) {
                $contact->city_id = $city->id;
            } else {
                $warnings[] = "City '{$relations['city']}' not found";
            }
        }

        // FOLLOWERS
        if (!empty($relations['followers'])) {
            $ids = [];
            $notFound = [];

            foreach ($relations['followers'] as $identifier) {
                $emp = \App\Models\Tenant\Employee::where('id', $identifier)
                    ->orWhere('work_email', $identifier)
                    ->orWhere('first_name', $identifier)
                    ->orWhere('last_name', $identifier)
                    ->orWhereRaw("LOWER(CONCAT(first_name,' ',last_name)) = ?", [strtolower($identifier)])
                    ->first();

                if ($emp) {
                    $ids[] = $emp->id;
                } else {
                    $notFound[] = $identifier;
                }
            }

            if ($ids) $contact->followers()->sync($ids);
            if ($notFound) $warnings[] = "Followers not found: " . implode(', ', $notFound);
        }

        $contact->save();
        return $warnings;
    }

    // -----------------------------
    // MAP CSV → CONTACT FIELDS
    // -----------------------------
    private function mapRow($data, $mapping)
    {
        $mapped = [];
        $rel = [];

        foreach ($mapping as $csv => $field) {
            if (empty($field)) continue;
            $value = $data[$csv] ?? null;
            $value = is_string($value) ? trim($value) : $value;

            // Relations
            if (in_array($field, ['tags', 'followers']) && $value) {
                $rel[$field] = array_filter(array_map('trim', explode(',', $value)));
                continue;
            }

            if (in_array($field, ['country', 'state', 'city']) && $value) {
                $rel[$field] = $value;
                continue;
            }

            if ($field === 'source' && $value) {
                $rel['source'] = $value;
                continue;
            }

            // Date of birth
            if ($field === 'dob' && $value) {
                try {
                    $value = \Carbon\Carbon::parse($value)->format('Y-m-d');
                } catch (\Throwable) {
                    $value = null;
                }
            }

            $mapped[$field] = $value;
        }

        if ($rel) $mapped['_relations'] = $rel;

        return $mapped;
    }

    private function countRows($filePath)
    {
        $h = fopen($filePath, 'r');
        fgetcsv($h); 
        $count = 0;
        while (fgetcsv($h) !== false) $count++;
        fclose($h);
        return $count;
    }

    private function failUpload($msg)
    {
        $this->upload->processing_status = 'failed';
        $this->upload->error_message = $msg;
        $this->upload->save();
    }
}
