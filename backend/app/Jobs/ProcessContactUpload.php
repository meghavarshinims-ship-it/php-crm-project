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
use App\Models\Tenant\Customfields\CustomFolderField;
use App\Enums\CustomFolderType;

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
            $u->status = 'Processing';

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
        $headers = array_map('trim', $this->sanitizeUtf8($headers));

        // Normalize headers


        // Count rows
        // $this->upload->total_rows = $this->countRows($filePath);
        // $this->upload->save();
        $this->upload->update([
            'total_rows'    => 0,
            'success_count' => 0,
            'error_count'   => 0,
            'warning_count' => 0,
        ]);
        $rowNumber = 1;
        $batchSize = 500;
        $batch = [];
        $processedEmails = [];
        $processedPhones = [];

        $uploadType = strtolower($this->upload->type ?? 'Create'); // create, update, create-or-update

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
                // Use original header as key to match stored mapping
                $val = is_string($value) ? trim($value) : $value;
                $data[$header] = $this->sanitizeUtf8($val);
            }

            $mapped = $this->mapRow($data, $this->upload->mapping ?? []);
            $mapped['owner_id'] = $this->upload->user_id;
            $mapped['agent_id'] = $this->upload->user_id;
            $mapped['created_by'] = $this->upload->user_id;

              $warnings=[];



                // Validate EMAIL OR PHONE REQUIRED
            // Check if row has meaningful data (excluding system fields and relations)
            $hasData = false;
            foreach ($mapped as $key => $value) {
                if (!in_array($key, ['owner_id', 'agent_id', 'created_by', '_relations']) && !empty($value)) {
                    $hasData = true;
                    break;
                }
            }
            
            // Allow checking relations too if mapped data is empty but relations exist
             if (!$hasData && !empty($mapped['_relations'])) {
                 $hasData = true;
             }

            if (!$hasData) {
                continue; // Skip empty rows without error
            }

            $this->upload->increment('total_rows');

            try {
                // If the row has data but BOTH are missing, log error and skip
                if (empty($mapped['email']) && empty($mapped['phone_no'])) {
                     $this->logError($rowNumber, $data, "Either Email or Phone Number is required for contact identification");
                     continue;
                }

                // -------------------------------
                // PHONE NUMBER PARSING FIRST (Needed for validation)
                // -------------------------------
                $validPhone = null;
                if (!empty($mapped['phone_no'])) {
                    $phone = $mapped['phone_no'];
                    // Ensure it starts with +
                    if (!str_starts_with($phone, '+')) {
                        $this->logError($rowNumber, $data, "Phone Number: '{$phone}' must start with a valid country code (e.g. +91...)");
                        continue; // Strict phone validation if provided
                    }

                try {
                    $phoneUtil = \libphonenumber\PhoneNumberUtil::getInstance();
                    $numberProto = $phoneUtil->parse($phone, null);
                    
                    if (!$phoneUtil->isValidNumber($numberProto)) {
                         $this->logError($rowNumber, $data, "Phone Number: '{$phone}' is not a valid number");
                         continue;
                    }
                } catch (\libphonenumber\NumberParseException $e) {
                    $this->logError($rowNumber, $data, "Phone Number: '{$phone}' is invalid (Error: " . $e->getMessage() . ")");
                    continue;
                }
                // Store sanitized phone for storage/checks
                $validPhone = preg_replace('/[^0-9]/', '', $phone); 
                $mapped['phone_no'] = $validPhone;
            }

          
            // $this->upload->increment('total_rows');

            // Validate Email Format if present
            if (!empty($mapped['email'])) {
                if (!filter_var($mapped['email'], FILTER_VALIDATE_EMAIL)) {
                    $this->logError($rowNumber, $data, "Invalid email format");
                    continue;
                }
                // In-CSV duplicate email check
                if (isset($processedEmails[$mapped['email']])) {
                    $this->logError($rowNumber, $data, "Duplicate email in CSV: " . $mapped['email']);
                    continue;
                }
            }

            // In-CSV duplicate phone check
            if ($validPhone && isset($processedPhones[$validPhone])) {
                $this->logError($rowNumber, $data, "Duplicate phone in CSV: " . $mapped['phone_no']);
                continue;
            }

            // -------------------------------
            // REMOVED ORIGINAL PHONE BLOCK HERE (MOVED UP)
            // -------------------------------

            // -------------------------------
            // FIRST NAME
            // -------------------------------
            $firstName = $mapped['first_name'] ?? '';

            // Check empty first name (this is critical → log as error and skip)
            if (empty($firstName)) {
                $this->logError($rowNumber, $data, "first_name is required");
                continue; // skip saving the row entirely
            } else {
                // Check if length exceeds 50 characters
                if (strlen($firstName) > 50) {
                    $this->logError($rowNumber, $data, "First Name: '{$firstName}' must not exceed 50 characters");
                    continue;
                }
                
                // Check if first name contains only letters and spaces
                if (!preg_match('/^[a-zA-Z\s]+$/', $firstName)) {
                    $this->logError($rowNumber, $data, "First Name: '{$firstName}' can only contain letters and spaces");
                    continue;
                }
            }



            // -------------------------------
            // LAST NAME
            // -------------------------------
            $lastName = $mapped['last_name'] ?? '';
            if ($lastName) {
                if (strlen($lastName) > 50) {
                    $warnings[] = "Last Name: '{$lastName}' exceeds 50 characters and will not be saved";
                    unset($mapped['last_name']);
                }
                elseif (!preg_match('/^[a-zA-Z\s]+$/', $lastName)) {
                    $warnings[] = "Last Name: '{$lastName}' can only contain letters and spaces";
                    unset($mapped['last_name']);
                }
            }


            
            $first = $mapped['first_name'] ?? '';
            $last  = $mapped['last_name'] ?? '';

            $fullName = trim($first . ' ' . $last);  
            $mapped['full_name'] = $fullName;
           




            // -------------------------------
            // GENDER
            // -------------------------------
            $gender = $mapped['gender'] ?? null;

            if ($gender) {
                $genderLower = strtolower($gender);

                if (!in_array($genderLower, ['male', 'female', 'other'])) {
                    $warnings[] = "Gender: '{$gender}' must be 'male', 'female', or 'other'";
                    unset($mapped['gender']);
                } else {
                    $mapped['gender'] = $genderLower;
                }
            }


            $dob = $mapped['dob'] ?? null;
            if ($dob) {
                try {
                    $dob = \Carbon\Carbon::parse($dob)->format('Y-m-d');
                    $mapped['dob'] = $dob;
                } catch (\Throwable $e) {
                    $warnings[] = "Date of Birth: '{$dob}' is not a valid date";
                    unset($mapped['dob']); // remove invalid DOB but continue processing row
                }
            }


              $first_contact_date = $mapped['first_contact_date'] ?? null;
            if ($first_contact_date) {
                try {
                    $first_contact_date = \Carbon\Carbon::parse($first_contact_date)->format('Y-m-d');
                    $mapped['first_contact_date'] = $first_contact_date;
                } catch (\Throwable $e) {
                    $warnings[] = "First Contract Date: '{$first_contact_date}' is not a valid date";
                    unset($mapped['first_contact_date']); // remove invalid DOB but continue processing row
                }
            }

              $second_contact_date = $mapped['second_contact_date'] ?? null;
            if ($second_contact_date) {
                try {
                    $second_contact_date = \Carbon\Carbon::parse($second_contact_date)->format('Y-m-d');
                    $mapped['second_contact_date'] = $second_contact_date;
                } catch (\Throwable $e) {
                    $warnings[] = "Second Contract Date: '{$second_contact_date}' is not a valid date";
                    unset($mapped['second_contact_date']); // remove invalid DOB but continue processing row
                }
            }


            // -------------------------------
            // ZIP CODE
            // -------------------------------
            $zipCode = $mapped['zip_code'] ?? '';

            if ($zipCode && strlen($zipCode) > 50) {
                $warnings[] = "Zip Code: '{$zipCode}' must not exceed 50 characters";
                unset($mapped['zip_code']);
            }


            if (!empty($mapped['business_email']) && !filter_var($mapped['business_email'], FILTER_VALIDATE_EMAIL)) {
                $warnings[] = "Business Email: '{$mapped['business_email']}' is not a valid email";
                unset($mapped['business_email']); // optional: remove invalid value
            }


            // -------------------------------
            // JOB TITLE
            // -------------------------------
            $jobTitle = $mapped['job_title'] ?? '';
            if ($jobTitle && strlen($jobTitle) > 50) {
                $warnings[] = "job_title: '{$jobTitle}' exceeds 50 characters and will not be saved";
                unset($mapped['job_title']);
            }

            // -------------------------------
            // INDUSTRY
            // -------------------------------
            $industry = $mapped['industry'] ?? '';
            if ($industry && strlen($industry) > 50) {
                $warnings[] = "industry: '{$industry}' exceeds 50 characters and will not be saved";
                unset($mapped['industry']);
            }

            // -------------------------------
            // BUSINESS NAME
            // -------------------------------
            $businessName = $mapped['business_name'] ?? '';
            if ($businessName && strlen($businessName) > 50) {
                $warnings[] = "business_name: '{$businessName}' exceeds 50 characters and will not be saved";
                unset($mapped['business_name']);
            }


            // -------------------------------
            // SOCIAL URLS
            // -------------------------------
                $fieldLabels = [
                'facebook_url' => 'Facebook URL',
                'instagram_url' => 'Instagram URL',
                'linkedin_url' => 'Linkedin URL',
                'home_budget' => 'Project Budject',
            ];

            // SOCIAL URL VALIDATION
            $socialFields = ['facebook_url', 'instagram_url', 'linkedin_url'];

            foreach ($socialFields as $field) {
                if (!empty($mapped[$field])) {
                    if (!filter_var($mapped[$field], FILTER_VALIDATE_URL)) {
                        $label = $fieldLabels[$field] ?? $field;
                        $warnings[] = "{$label}: '{$mapped[$field]}' is not a valid URL and will not be saved";
                        unset($mapped[$field]);
                    }
                }
            }



            // -------------------------------
            // HOME BUDGET
            // -------------------------------
            if (!empty($mapped['home_budget'])) {
                if (strlen($mapped['home_budget']) > 50) {
                    $warnings[] = "Project Budject: '{$mapped['home_budget']}' exceeds 50 characters and will not be saved";
                    unset($mapped['home_budget']);
                }
            }





            // -------------------------------
            // SECONDARY CONTACT
            // -------------------------------
            $secData = [];
            $secFields = [
                'secondary_first_name' => 'first_name',
                'secondary_last_name' => 'last_name',
                'secondary_relationship' => 'relationship',
                'secondary_mobile_no' => 'mobile_no',
                'secondary_email' => 'email',
            ];
            
            $hasSecondary = false;
            foreach ($secFields as $csvKey => $dbKey) {
                if (array_key_exists($csvKey, $mapped)) {
                    $val = $mapped[$csvKey];
                    if ($val !== '' && $val !== null) {
                        $secData[$dbKey] = $val;
                        $hasSecondary = true;
                    }
                    unset($mapped[$csvKey]); 
                }
            }

            if ($hasSecondary) {
                 if (!empty($secData['first_name'])) {
                     if (strlen($secData['first_name']) > 50) {
                        $warnings[] = "Secondary Contact First Name exceeds 50 chars";
                        unset($secData['first_name']);
                     } elseif (!preg_match('/^[a-zA-Z\s]+$/', $secData['first_name'])) {
                        $warnings[] = "Secondary Contact First Name invalid chars";
                        unset($secData['first_name']);
                     }
                 }

                 if (!empty($secData['last_name'])) {
                     if (strlen($secData['last_name']) > 50) {
                        $warnings[] = "Secondary Contact Last Name exceeds 50 chars";
                        unset($secData['last_name']);
                     } elseif (!preg_match('/^[a-zA-Z\s]+$/', $secData['last_name'])) {
                        $warnings[] = "Secondary Contact Last Name invalid chars";
                        unset($secData['last_name']);
                     }
                 }

                 if (!empty($secData['email']) && !filter_var($secData['email'], FILTER_VALIDATE_EMAIL)) {
                      $warnings[] = "Secondary Contact Email invalid";
                      unset($secData['email']);
                 }

                 if (!empty($secData['mobile_no']) && strlen($secData['mobile_no']) > 50) {
                      $warnings[] = "Secondary Contact Mobile exceeds 50 chars";
                      unset($secData['mobile_no']);
                 }

                 if (!empty($secData['relationship'])) {
                     $relUpper = strtoupper($secData['relationship']);
                     $cases = array_column(\App\Enums\SecondaryContactRealtionshipEnum::cases(), 'value');
                     if (!in_array($relUpper, $cases)) {
                         $warnings[] = "Secondary Contact Relationship '{$secData['relationship']}' invalid";
                         unset($secData['relationship']);
                     } else {
                         $secData['relationship'] = $relUpper;
                     }
                 }

                 if (!empty($secData)) {
                     $mapped['_secondary_contact'] = $secData;
                 }
            }

            // CHECK DUPLICATE BY EMAIL OR PHONE
            $existing = null;
            if (!empty($mapped['email'])) {
                 $existing = Contact::where('email', $mapped['email'])->first();
            }
            if (!$existing && !empty($validPhone)) {
                 $existing = Contact::where('phone_no', $validPhone)->first();
            }


            // -------- TYPE RULES --------
            if ($uploadType === 'create') {
                if ($existing) {
                    $this->logError($rowNumber, $data, "Contact already exists (Email/Phone)");
                    continue;
                }
            }

            if ($uploadType === 'update') {
                if (!$existing) {
                    $this->logError($rowNumber, $data, "Contact not found for update (Email/Phone)");
                    continue;
                }
            }

            // create-or-update → always allowed

            if (!empty($mapped['email'])) {
                $processedEmails[$mapped['email']] = true;
            }
            if ($validPhone) {
                $processedPhones[$validPhone] = true;
            }

            $relations = $mapped['_relations'] ?? null;
            unset($mapped['_relations']);

            $batch[] = [
                'data'      => [...$mapped, 'updated_at' => now(), '_row_warnings' => $warnings],

                'relations' => $relations,
                'existing'  => $existing,
                'row'       => $rowNumber,
            ];

                if (count($batch) >= $batchSize) {
                    $this->insertBatch($batch, $uploadType);
                    $batch = [];
                }

            } catch (\Throwable $e) {
                $this->logError($rowNumber, $data, "Processing Error: " . $e->getMessage());
            }
        }

        if (!empty($batch)) $this->insertBatch($batch, $uploadType);

        fclose($handle);

    $this->upload->update([
    'processing_status' => 'completed',
    'status' => 'completed',
    'completed_at' => now(),
]);
    }

    public function failed(\Throwable $exception)
    {
        $this->upload->update([
            'processing_status' => 'failed',
            'status' => 'failed',
            'error_message' => $exception->getMessage(),
            'completed_at' => now(),
        ]);
    }

  private function insertBatch($batch, $uploadType)
{
    foreach ($batch as $item) {

        $mapped = $item['data'];
        $row = $item['row'];
        $existing = $item['existing'];
        $relations = $item['relations'];

        $rowWarnings = $mapped['_row_warnings'] ?? [];
        $secondaryData = $mapped['_secondary_contact'] ?? null;
        unset($mapped['_row_warnings'], $mapped['_secondary_contact']); // remove before saving

        try {

            if ($uploadType === 'create') {
                $contact = Contact::create($mapped);
                $relationWarnings = $relations ? $this->syncRelations($contact, $relations) : [];
                if ($secondaryData) $this->saveSecondary($contact, $secondaryData);
                $allWarnings = array_merge($rowWarnings, $relationWarnings);

                if (!empty($allWarnings)) {
                    $this->logWarningsIfAny($row, $mapped, $allWarnings, "Created");
                } else {
                    $this->logSuccess($row, $mapped, "Created contact");
                }

                continue;
            }

            if ($uploadType === 'update') {
                if (!$existing) {
                    $this->logError($row, $mapped, "Cannot update: contact not found");
                    continue;
                }

                $existing->update($mapped);
                $contact = $existing;
                $relationWarnings = $relations ? $this->syncRelations($contact, $relations) : [];
                if ($secondaryData) $this->saveSecondary($contact, $secondaryData);
                $allWarnings = array_merge($rowWarnings, $relationWarnings);

                if (!empty($allWarnings)) {
                    $this->logWarningsIfAny($row, $mapped, $allWarnings, "Updated");
                } else {
                    $this->logSuccess($row, $mapped, "Updated contact");
                }

                continue;
            }

            // create-or-update
            if ($uploadType === 'create-or-update') {
                if ($existing) {
                    $existing->update($mapped);
                    $contact = $existing;
                    $relationWarnings = $relations ? $this->syncRelations($contact, $relations) : [];
                    if ($secondaryData) $this->saveSecondary($contact, $secondaryData);
                    $allWarnings = array_merge($rowWarnings, $relationWarnings);

                    if (!empty($allWarnings)) {
                        $this->logWarningsIfAny($row, $mapped, $allWarnings, "Updated");
                    } else {
                        $this->logSuccess($row, $mapped, "Updated contact");
                    }
                } else {
                    $contact = Contact::create($mapped);
                    $relationWarnings = $relations ? $this->syncRelations($contact, $relations) : [];
                    if ($secondaryData) $this->saveSecondary($contact, $secondaryData);
                    $allWarnings = array_merge($rowWarnings, $relationWarnings);

                    if (!empty($allWarnings)) {
                        $this->logWarningsIfAny($row, $mapped, $allWarnings, "Created");
                    } else {
                        $this->logSuccess($row, $mapped, "Created new contact");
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

        // -------------------------------
        // TAGS (case-insensitive)
        // -------------------------------
        if (!empty($relations['tags'])) {
            $tagIds = [];
            foreach ($relations['tags'] as $tagName) {
                // Check lowercase first
                $tag = \App\Models\Tenant\Tag::whereRaw('LOWER(name) = ?', [strtolower($tagName)])->first();
                if (!$tag) {
                    $tag = \App\Models\Tenant\Tag::create(['name' => $tagName]);
                }
                $tagIds[] = $tag->id;
            }
            $contact->tags()->sync($tagIds);
        }

        // -------------------------------
        // SOURCE (case-insensitive)
        // -------------------------------
        if (!empty($relations['source'])) {
            $sourceName = $relations['source'];
            $source = \App\Models\Tenant\LeadSource::whereRaw('LOWER(name) = ?', [strtolower($sourceName)])->first();
            if (!$source) {
                $source = \App\Models\Tenant\LeadSource::create(['name' => $sourceName]);
            }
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
            
            // Trim both key (header) and value to be safe
            $csv = trim($csv);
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

        

            $mapped[$field] = $value;
        }

        // --- Custom Fields Logic ---
        $definedCustomKeys = CustomFolderField::whereHas('customFolder', function ($q) {
            $q->where('type', CustomFolderType::CONTACT);
        })->where('deletable', true)->pluck('key')->toArray();

        $customPayload = [];
        foreach ($mapped as $key => $val) {
            if (in_array($key, $definedCustomKeys)) {
                $customPayload[$key] = $val;
                unset($mapped[$key]);
            }
        }

        if (!empty($customPayload)) {
            $mapped['custom_fields'] = $customPayload;
        }
        // ---------------------------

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

    private function saveSecondary($contact, $data)
    {
        \App\Models\Tenant\SecondaryContact::updateOrCreate(
            ['contact_id' => $contact->id],
            $data
        );
    }

    /**
     * Recursive UTF-8 sanitation to prevent "Malformed UTF-8 characters" errors
     */
    private function sanitizeUtf8($data)
    {
        if (is_array($data)) {
            foreach ($data as $key => $value) {
                $data[$key] = $this->sanitizeUtf8($value);
            }
            return $data;
        }

        if (is_string($data)) {
            // Remove invalid UTF-8 sequences and convert to UTF-8
            return mb_convert_encoding($data, 'UTF-8', 'UTF-8');
        }

        return $data;
    }
}
