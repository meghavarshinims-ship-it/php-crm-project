<?php

use App\Models\City;
use App\Models\Tenant\CalendarAppointment;
use App\Http\Controllers\Api\CalendarAppointmentController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Models\Tenant\Task;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Notification;
use App\Models\Tenant\Calendar;
use App\Models\Tenant\Community;
use App\Models\Tenant\Company;
use App\Models\Company as parentCompany;
use App\Models\Tenant\Contact;
use App\Models\Tenant\EmailLog;
use App\Models\Tenant\HomeDesign;
use Illuminate\Support\Str;
use App\Models\Tenant\MessageLog;
use App\Models\Tenant\Opportunity;
use App\Models\Tenant\Region;
use App\Models\Tenant\Tag;
use App\Models\Timezone;
use Carbon\Carbon;
use OwenIt\Auditing\Models\Audit;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use App\Http\Requests\CalendarAppointmentRequest;
use App\Http\Controllers\Api\BusinessProfileController;
use App\Mail\CalendarAppointmentForContactMail;
use App\Mail\CalendarAppointmentScheduleMail;
use Illuminate\Support\Facades\Mail;
use App\Http\Resources\CalendarAppointmentResource;
use App\Helpers\DynamicTranslator;
function apiResponse($code, $message, $data = [], $customMeta = [])
{

    // Ensure $customMeta is always an array
    $customMeta = $customMeta ?? [];

    // If data is a resource collection with paginator
    if ($data instanceof \Illuminate\Http\Resources\Json\ResourceCollection && $data->resource instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator) {
        $paginator = $data->resource;

        // Base pagination meta
        $paginationMeta = [
            'current_page' => $paginator->currentPage(),
            'last_page'    => $paginator->lastPage(),
            'per_page'     => $paginator->perPage(),
            'total'        => $paginator->total(),
        ];

        // Merge pagination, resource additional meta, and custom meta safely
        $meta = array_merge($paginationMeta, $customMeta);
        
        return response()->json([
            'code' => $code,
            'message' => $message,
            'data' => $data->collection,
            'meta' =>  $meta ,
            'links' => $data->resource->toArray()['links'] ?? [],
        ], $code);
    }

    // If data is a paginator
    if ($data instanceof \Illuminate\Contracts\Pagination\LengthAwarePaginator) {
        
        $paginationMeta = [
            'current_page' => $data->currentPage(),
            'last_page'    => $data->lastPage(),
            'per_page'     => $data->perPage(),
            'total'        => $data->total(),
        ];

        $meta = array_merge($paginationMeta, $customMeta);

        return response()->json([
            'code' => $code,
            'message' => $message,
            'data' => $data->items(),
            'meta' => $meta,
            'links' => [
                'first' => $data->url(1),
                'last' => $data->url($data->lastPage()),
                'prev' => $data->previousPageUrl(),
                'next' => $data->nextPageUrl(),
            ],
        ], $code);
    }

    return response()->json([
        'code' => $code,
        'message' => $message,
        'data' => $data,
    ], $code);
}

function getAuditTitle($audit)
{
    if ($audit->event === 'automation email') {
        return '';
    }
    $classBaseName = class_basename($audit->auditable_type);
      $classLabel = $classBaseName;
    if ($classBaseName === class_basename(CalendarAppointment::class)) {
        $classLabel = \Illuminate\Support\Str::headline($classBaseName);
    }
    $modified = $audit->getModified(); // ['field' => ['old' => ..., 'new' => ...]]

    if ($audit->event === 'created') {
        if ($classBaseName === class_basename(MessageLog::class)) {
            return "Message Sent";
        } elseif ($classBaseName === class_basename(EmailLog::class)) {
            return "Email Sent";
        } else {
                 return 'New ' . $classLabel. ' Added';

        }
    }

    if ($audit->event === 'updated') {
        $ignoreAuditFields = [
            'created_by', 'created_ip', 'created_at',
            'updated_by', 'updated_ip', 'updated_at',
            'deleted_by', 'deleted_ip', 'deleted_at',
            'record_status', 'last_stage_changed_at', 'last_status_changed_at', 'won_at', 'lost_at',
            'order', 'phone_number_country_code', 'home_phone_number_country_code', 'country_code',
            'currently_renting',
            'provider', 'sent_at', 'delivered_at', 'message_id', 'thread_id', 'references', 'in_reply_to', 'connected_email', 'mail_user_id', 'gmail_message_header_id',
        ];

        if (in_array($classBaseName, ['EmailLog', 'MessageLog'])) {
            $ignoreAuditFields[] = 'status';
        }

        // 🚨 GLOBAL PHONE LENGTH FILTER: Skip if old AND new are just country codes (<= 4 digits)
        $isJustCountryCode = function($val) {
            $digits = preg_replace('/[^0-9]/', '', (string)$val);
            return strlen($digits) > 0 && strlen($digits) <= 4;
        };

        if (isset($modified['message'])) {
            $msg = $modified['message']['new'] ?? $modified['message']['old'];
            if (is_string($msg)) return $msg;
            if (is_array($msg)) return implode(', ', $msg);
            return json_encode($msg);
        }

        $allChanges = [];
        foreach ($modified as $field => $change) {
            if (in_array($field, $ignoreAuditFields)) {
                continue;
            }

            $rawOld = $change['old'] ?? null;
            $rawNew = $change['new'] ?? null;

            if (in_array($field, ['phone_no', 'mobile_no', 'home_phone_no', 'work_phone_no', 'phone'])) {
                if (($isJustCountryCode($rawOld) || empty($rawOld)) && ($isJustCountryCode($rawNew) || empty($rawNew))) {
                    continue;
                }
            }

            $old = $change['old'] ?? [];
            $new = $change['new'] ?? [];

            // Normalize
            $old = is_array($old) ? $old : (is_string($old) ? json_decode($old, true) : []);
            $new = is_array($new) ? $new : (is_string($new) ? json_decode($new, true) : []);

            // Final fallback
            $old = is_array($old) ? $old : [];
            $new = is_array($new) ? $new : [];

            // If arrays are not simple (e.g., nested), avoid sort + diff
            $isSimpleList = fn($arr) => empty($arr) || array_keys($arr) === range(0, count($arr) - 1);

            // For complex structures like nested arrays or key-value data
            if (!$isSimpleList($old) || !$isSimpleList($new)) {
                $allChanges[] = ucfirst($field) . ' updated';
                continue;
            }

            $flatten = fn($arr) => array_filter($arr, fn($item) => is_scalar($item));

            $oldFlat = $flatten($old);
            $newFlat = $flatten($new);

            sort($oldFlat);
            sort($newFlat);

            $added = array_diff($newFlat, $oldFlat);
            $removed = array_diff($oldFlat, $newFlat);

            if (empty($added) && empty($removed) && in_array($field, ['tags', 'cities', 'communities', 'regions', 'homeDesigns', 'homeRequirements', 'followers'])) {
                continue;
            }

            switch ($field) {
                case 'tags':
                case 'cities':
                case 'communities':
                case 'regions':
                case 'homeDesigns':
                case 'homeRequirements':
                    $modelMap = [
                        'tags' => [Tag::class, 'Tags'],
                        'cities' => [City::class, 'Cities'],
                        'communities' => [Community::class, 'Communities'],
                        'regions' => [Region::class, 'Regions'],
                        'homeDesigns' => [HomeDesign::class, 'Home Designs'],
                        'homeRequirements' => [\App\Models\Tenant\HomeRequirement::class, 'Home Requirements'],
                    ];
                    [$modelClass, $label] = $modelMap[$field];
                    $oldNames = $modelClass::whereIn('id', $oldFlat)->pluck('name')->toArray();
                    $newNames = $modelClass::whereIn('id', $newFlat)->pluck('name')->toArray();
                    $oldStr = implode(', ', $oldNames);
                    $newStr = implode(', ', $newNames);
                    
                    if (empty($oldStr) && !empty($newStr)) {
                         $allChanges[] = "{$label} set to {$newStr}";
                    } elseif (!empty($oldStr) && empty($newStr)) {
                         $allChanges[] = "{$label} removed";
                    } else {
                         $allChanges[] = "{$label} changed from {$oldStr} to {$newStr}";
                    }
                    break;
                case 'realtorInfo':
                    $allChanges[] = 'Realtor Info updated';
                    break;
                case 'secondaryContact':
                    $allChanges[] = 'Secondary Contact updated';
                    break;
                case 'documents':
                    $allChanges[] = 'Documents updated';
                    break;
                case 'source_id':
                case 'source':
                case 'opportunity_source':
                    $oldSource = $rawOld ? App\Models\Tenant\LeadSource::find($rawOld) : null;
                    $newSource = $rawNew ? App\Models\Tenant\LeadSource::find($rawNew) : null;
                    $oldName = $oldSource ? $oldSource->name : $rawOld;
                    $newName = $newSource ? $newSource->name : $rawNew;
                    $label = 'Source';
                    if (empty($oldName) && !empty($newName)) {
                        $allChanges[] = "{$label} set to {$newName}";
                    } elseif (!empty($oldName) && empty($newName)) {
                        $allChanges[] = "{$label} removed";
                    } else {
                        $allChanges[] = "{$label} changed from {$oldName} to {$newName}";
                    }
                    break;
                case 'followers':
                    $oldNames = \App\Models\Tenant\Employee::whereIn('id', $oldFlat)->select('first_name', 'last_name')->get()->map(fn($e) => trim($e->first_name . ' ' . $e->last_name))->toArray();
                    $newNames = \App\Models\Tenant\Employee::whereIn('id', $newFlat)->select('first_name', 'last_name')->get()->map(fn($e) => trim($e->first_name . ' ' . $e->last_name))->toArray();
                    $oldStr = implode(', ', $oldNames);
                    $newStr = implode(', ', $newNames);
                    $label = 'Followers';
                    if (empty($oldStr) && !empty($newStr)) {
                         $allChanges[] = "{$label} set to {$newStr}";
                    } elseif (!empty($oldStr) && empty($newStr)) {
                         $allChanges[] = "{$label} removed";
                    } else {
                         $allChanges[] = "{$label} changed from {$oldStr} to {$newStr}";
                    }
                    break;
                case 'owner_id':
                case 'agent_id':
                case 'assigned_to':
                    $oldEmp = $rawOld ? App\Models\Tenant\Employee::find($rawOld) : null;
                    $newEmp = $rawNew ? App\Models\Tenant\Employee::find($rawNew) : null;
                    $oldName = $oldEmp ? trim($oldEmp->first_name . ' ' . $oldEmp->last_name) : $rawOld;
                    $newName = $newEmp ? trim($newEmp->first_name . ' ' . $newEmp->last_name) : $rawNew;
                    if (empty($oldName) && !empty($newName)) {
                        $allChanges[] = "Owner set to {$newName}";
                    } elseif (!empty($oldName) && empty($newName)) {
                        $allChanges[] = "Owner removed";
                    } else {
                        $allChanges[] = "Owner changed from {$oldName} to {$newName}";
                    }
                    break;
                case 'industry':
                case 'industry_id':
                case 'business_industry_id':
                    $oldIndustry = $rawOld ? \App\Models\Tenant\Industry::on('tenant')->find($rawOld) : null;
                    $newIndustry = $rawNew ? \App\Models\Tenant\Industry::on('tenant')->find($rawNew) : null;
                    $oldName = $oldIndustry ? $oldIndustry->name : $rawOld;
                    $newName = $newIndustry ? $newIndustry->name : $rawNew;
                    $label = 'Industry';
                    if (empty($oldName) && !empty($newName)) {
                        $allChanges[] = "{$label} set to {$newName}";
                    } elseif (!empty($oldName) && empty($newName)) {
                        $allChanges[] = "{$label} removed";
                    } else {
                        $allChanges[] = "{$label} changed from {$oldName} to {$newName}";
                    }
                    break;
                default:
                           if ($field === 'is_favorite' && $classBaseName === class_basename(EmailLog::class)) {
                        $favoriteTrue = [1, '1', true, 'true'];
                        $favoriteFalse = [0, '0', false, 'false'];

                        if (in_array($rawNew, $favoriteTrue, true)) {
                            $allChanges[] = 'Email marked as Favorite';
                            break;
                        }
                        if (in_array($rawNew, $favoriteFalse, true)) {
                            $allChanges[] = 'Email removed from Favorites';
                            break;
                        }
                        if ($rawOld !== null) {
                            $allChanges[] = in_array($rawOld, $favoriteTrue, true)
                                ? 'Email removed from Favorites'
                                : 'Email marked as Favorite';
                            break;
                        }
                        $allChanges[] = 'Email removed from Favorites';
                        break;
                    }
                    if($classBaseName === class_basename(Contact::class) && $field === 'first_contact_date') {
                        $allChanges[] = "Contact ".$audit->event;
                        break;
                    }
                    
                    if ($field === 'home_phone_no' || $field === 'work_phone_no') {
                        $label = 'Secondary No';
                    } elseif ($field === 'phone_no' || $field === 'mobile_no') {
                        $label = 'Primary No';
                    } elseif ($field === 'utm_url' || $field === 'source_url' || $field === 'sourceurl') {
                        $label = 'Source URL';
                    } elseif ($field === 'source_id' || $field === 'source' || $field === 'opportunity_source') {
                        $label = 'Source';
                    } else {
                        $label = \Illuminate\Support\Str::of($field)->replace('_', ' ')->title();
                    }

                    // Special handling for is_email_verified boolean field
                    if ($field === 'is_email_verified') {
                        $trueVals = [1, '1', true, 'true'];
                        $wasVerified = in_array($rawOld, $trueVals, true);
                        $isVerified  = in_array($rawNew, $trueVals, true);
                        if ($wasVerified === $isVerified) {
                            continue 2; // no real change
                        }
                        $allChanges[] = $isVerified ? 'Email Verified' : 'Email Unverified';
                        break;
                    }
                    
                    if ((is_scalar($rawOld) || is_null($rawOld)) && (is_scalar($rawNew) || is_null($rawNew))) {
                        $oldStr = trim((string)$rawOld);
                        $newStr = trim((string)$rawNew);

                        // Format phone numbers to include '+country_code ' prefix unconditionally
                        if (in_array($field, ['phone_no', 'mobile_no', 'phone', 'home_phone_no', 'work_phone_no'])) {
                            $formatPhoneStr = function($number) {
                                if (!$number) return $number;
                                if (str_contains($number, '+') && str_contains($number, ' ')) return $number;
                                $cleanNumber = preg_replace('/[^0-9+]/', '', (string)$number);
                                if (!str_starts_with($cleanNumber, '+')) $cleanNumber = '+' . $cleanNumber;
                                try {
                                    $phoneUtil = \libphonenumber\PhoneNumberUtil::getInstance();
                                    $parsed = $phoneUtil->parse($cleanNumber, null);
                                    return '+' . $parsed->getCountryCode() . ' ' . $parsed->getNationalNumber();
                                } catch (\Exception $e) {
                                    return $number;
                                }
                            };
                            $oldStr = $formatPhoneStr($oldStr);
                            $newStr = $formatPhoneStr($newStr);
                        }

                        // Treat null/empty and 0/false as equivalent (no real boolean change)
                        $normOld = ($oldStr === '' || $oldStr === '0' || $oldStr === 'false') ? '' : $oldStr;
                        $normNew = ($newStr === '' || $newStr === '0' || $newStr === 'false') ? '' : $newStr;
                        if ($normOld === $normNew) {
                            continue 2; // No meaningful change (e.g. null → 0), skip to next field
                        } elseif ($oldStr === '' && $newStr !== '') {
                            $allChanges[] = "{$label} set to {$newStr}";
                        } elseif ($oldStr !== '' && $newStr === '') {
                            $allChanges[] = "{$label} removed";
                        } elseif ($oldStr !== '' && $newStr !== '' && $oldStr !== $newStr) {
                            $allChanges[] = "{$label} changed from {$oldStr} to {$newStr}";
                        }
                        break;
                    }

                    $allChanges[] = $label . ' updated';
                    break;
            }
        }

        if (!empty($allChanges)) {
            return implode(".\n", array_unique($allChanges)) . ".";
        }
    }

    if ($audit->event === 'removed') {
        if (isset($modified['message'])) {
            $msg = $modified['message']['old'] ?? 'Item removed';
            return is_string($msg) ? $msg : 'Item removed';
        }

        return $classLabel. ' Removed';
    }

    if ($audit->event === 'deleted') {
        return $classLabel. ' Deleted';
    }

    return ucfirst($audit->event);
}

function buildChangeTitle($added, $removed, $modelClass, $label)
{
    $names = [];

    if (!empty($added)) {
        $addedNames = $modelClass::whereIn('id', $added)->pluck('name')->toArray();
        $names[] = "$label added: " . implode(', ', $addedNames);
    }

    if (!empty($removed)) {
        $removedNames = $modelClass::whereIn('id', $removed)->pluck('name')->toArray();
        $names[] = "$label removed: " . implode(', ', $removedNames);
    }

    return implode(' | ', $names);
}

function auditRelationChange($model, $event, $relationName, $old = [], $new = [], $isRelation = true)
{
    $request = request();
    $user = $request->user();

    if (class_basename($model) == class_basename(Contact::class)) {
        $contactId = $model->id;
        if (!$user) {
            $contact = Contact::find($contactId);
            $user = $contact?->agent;
        }
    } elseif (isset($model->contact_id)) {
        $contactId = $model->contact_id;
    } else {
        $contactId = null;
    }

    // If $old or $new is a string (custom message), directly log it
    if (is_string($old) || is_string($new)) {
        Audit::create([
            'user_id' => $user->id,
            'user_type' => get_class($user),
            'auditable_id' => $model->id,
            'auditable_type' => get_class($model),
            'event' => $event,
            'old_values' => is_string($old) ? ['message' => $old] : null,
            'new_values' => is_string($new) ? ['message' => $new] : null,
            'url' => $request->fullUrl(),
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
            'tags' => $isRelation ? "relations" : null,
            "contact_id" => $contactId
        ]);
        return;
    }

    // Otherwise, handle as array comparison (default case)
    $old = is_array($old) ? $old : [];
    $new = is_array($new) ? $new : [];

    sort($old);
    sort($new);

    if ($old == $new) {
        return; // No change
    }

    Audit::create([
        'user_id' => $user->id,
        'user_type' => get_class($user),
        'auditable_id' => $model->id,
        'auditable_type' => get_class($model),
        'event' => $event,
        'old_values' => [$relationName => empty($old) ? null : $old],
        'new_values' => [$relationName => $new],
        'url' => $request->fullUrl(),
        'ip_address' => $request->ip(),
        'user_agent' => $request->userAgent(),
        'tags' => $isRelation ? "relations" : null,
        "contact_id" => $contactId
    ]);
}

function getDashboardAuditTitle($audit, $isContact=false)
{
    static $lookups = null;
    if (!$lookups) {
        $lookups = preloadAuditLookups();
    }

    $classBaseName = class_basename($audit->auditable_type);
    
    $contact = null;
    if (!empty($audit->contact_id)) {
        $contact = \App\Models\Tenant\Contact::find($audit->contact_id);
    } elseif ($classBaseName === 'Contact') {
        $contact = \App\Models\Tenant\Contact::find($audit->auditable_id);
    }

    $oldValues = is_array($audit->old_values)
        ? $audit->old_values
        : (json_decode($audit->old_values, true) ?: []);

    $newValues = is_array($audit->new_values)
        ? $audit->new_values
        : (json_decode($audit->new_values, true) ?: []);

    // 👇 Define system fields to ignore globally
    $ignoreAuditFields = [
        'created_by', 'created_ip', 'created_at',
        'updated_by', 'updated_ip', 'updated_at',
        'deleted_by', 'deleted_ip', 'deleted_at',
        'record_status', 'last_stage_changed_at', 'last_status_changed_at', 'won_at', 'lost_at',
        'order', 'phone_number_country_code', 'home_phone_number_country_code', 'country_code',
        'currently_renting',
        'provider', 'sent_at', 'delivered_at', 'message_id', 'thread_id', 'references', 'in_reply_to', 'connected_email', 'mail_user_id', 'gmail_message_header_id',
    ];

    // 👇 Add Task-specific fields to ignore
    if ($classBaseName === 'Task') {
        $ignoreAuditFields = array_merge($ignoreAuditFields, [
            'appointment_id',
            'appointment_start_time', 
            'appointment_end_time', 
            'task_id',
            'agent_id',
            'assigned_to',
            'contact_id',
            'opportunity_id',
            'id',
            'user_id'
        ]);
    }
    
    if (in_array($classBaseName, ['EmailLog', 'MessageLog'])) {
        $ignoreAuditFields[] = 'status';
    }

    // Filter out ignored fields BEFORE formatting
    $oldValuesRaw = $oldValues;
    $newValuesRaw = $newValues;

    $oldValues = array_diff_key($oldValues, array_flip($ignoreAuditFields));
    $newValues = array_diff_key($newValues, array_flip($ignoreAuditFields));

    // Debug for Opportunity audits
    if ($classBaseName === 'Opportunity' && isset($oldValues['source_id']) || isset($newValues['source_id'])) {
    }

    // Format field changes
    $formatChanges = function ($oldValues, $newValues) use ($lookups, $classBaseName, $oldValuesRaw, $newValuesRaw, $contact) {
        $changes = [];

        foreach ($newValues as $field => $new) {
            $old = $oldValues[$field] ?? null;

            // 🚨 GLOBAL PHONE LENGTH FILTER for Dashboard: Skip if old AND new are just country codes (<= 4 digits)
            $isJustCountryCode = function($val) {
                $digits = preg_replace('/[^0-9]/', '', (string)$val);
                return strlen($digits) > 0 && strlen($digits) <= 4;
            };

            if (in_array($field, ['phone_no', 'mobile_no', 'home_phone_no', 'work_phone_no', 'phone', 'country_code', 'phone_number_country_code'])) {
                if (($isJustCountryCode($old) || empty($old)) && ($isJustCountryCode($new) || empty($new))) {
                    continue;
                }
            }

            if (array_key_exists("message", $newValues)) {
                $changes[] = $new;
                continue;
            }

            if ($field === 'is_favorite' && $classBaseName === class_basename(EmailLog::class)) {
                $favoriteTrue = [1, '1', true, 'true'];
                $favoriteFalse = [0, '0', false, 'false'];
                $prefix = 'Email ';

                if (in_array($new, $favoriteTrue, true)) {
                    $changes[] = "{$prefix}marked as Favorite";
                } elseif (in_array($new, $favoriteFalse, true)) {
                    $changes[] = "{$prefix}removed from Favorites";
                } elseif ($old !== null) {
                    $changes[] = in_array($old, $favoriteTrue, true)
                        ? "{$prefix}removed from Favorites"
                        : "{$prefix}marked as Favorite";
                } else {
                    $changes[] = "{$prefix}removed from Favorites";
                }
                continue;
            }

            // Handle is_email_verified BEFORE mapFieldValue — uses raw boolean semantics
            if ($field === 'is_email_verified') {
                $trueVals = [1, '1', true, 'true'];
                $wasVerified = in_array($old, $trueVals, true);
                $isVerified  = in_array($new, $trueVals, true);
                if ($wasVerified !== $isVerified) {
                    $changes[] = $isVerified ? 'Email Verified' : 'Email Unverified';
                }
                // Always skip further processing for this field
                continue;
            }

            $oldFormatted = mapFieldValue($field, $old, $lookups);
            $newFormatted = mapFieldValue($field, $new, $lookups);

            // Format phone numbers to include '+country_code ' prefix using libphonenumber unconditionally
            if (in_array($field, ['phone_no', 'mobile_no', 'phone', 'home_phone_no', 'work_phone_no'])) {
                $formatPhoneStr = function($number) {
                    if (!$number) return $number;
                    
                    // If it already contains a '+' and a space, assume it's already well-formatted
                    if (str_contains($number, '+') && str_contains($number, ' ')) return $number;

                    // Clean the string (except + if they mistakenly typed it)
                    $cleanNumber = preg_replace('/[^0-9+]/', '', (string)$number);
                    if (!str_starts_with($cleanNumber, '+')) {
                        $cleanNumber = '+' . $cleanNumber;
                    }

                    try {
                        $phoneUtil = \libphonenumber\PhoneNumberUtil::getInstance();
                        $parsed = $phoneUtil->parse($cleanNumber, null);
                        
                        $cc = $parsed->getCountryCode();
                        $national = $parsed->getNationalNumber();
                        
                        return '+' . $cc . ' ' . $national;
                    } catch (\Exception $e) {
                        return $number;
                    }
                };

                $oldFormatted = $formatPhoneStr($oldFormatted);
                $newFormatted = $formatPhoneStr($newFormatted);
            }

            if ((is_array($old) || is_array($new)) && !in_array($field, ['tags', 'cities', 'followers', 'homeRequirements'])) {
                $changes[] = Str::of($field)->snake()->replace('_', ' ')->title() . " was updated";
                continue;
            }

            if ($oldFormatted != $newFormatted) {
                // 👇 Handle EmailLog-specific toggle fields in a readable way
                if ($field === 'is_favorite') {
                    $changes[] = $newFormatted == 1 ? "Marked as Favorite" : "Unmarked as Favorite";
                    continue;
                }

                if ($field === 'is_read') {
                    $changes[] = $newFormatted == 1 ? "Marked as Read" : "Marked as Unread";
                    continue;
                }

                // ✅ Custom label handling
                if ($field === 'opportunity_status_id') {
                    $label = 'Opportunity status';
                } elseif ($field === 'opportunity_stage_id') {
                    $label = 'Opportunity Stage';
                } elseif ($field === 'source_id' || $field === 'source' || $field === 'opportunity_source') {
                    $label = 'Source';
                } elseif ($field === 'pipline_id' || $field === 'opportunity_pipeline_id') {
                    $label = 'pipeline name';
                } elseif ($field === 'owner_id') {
                    $label = 'Owner name';
                } elseif ($field === 'home_phone_no' || $field === 'work_phone_no') {
                    $label = 'Secondary No';
                } elseif ($field === 'phone_no' || $field === 'mobile_no' || $field === 'phone') {
                    $label = 'Primary No';
                } else {
                    $label = Str::of($field)->snake()->replace('_', ' ')->title();
                }

                // Handle many-to-many type fields
                if (in_array($field, ['tags', 'cities', 'followers', 'homeRequirements'])) {
                    if (empty($oldFormatted) && !empty($newFormatted)) {
                        $changes[] = ($field === 'tags' && $classBaseName === 'Opportunity') 
                            ? "The tag {$newFormatted} has been added" 
                            : "{$label} added: {$newFormatted}";
                    } elseif (!empty($oldFormatted) && empty($newFormatted)) {
                        $changes[] = ($field === 'tags' && $classBaseName === 'Opportunity') 
                            ? "The tag {$oldFormatted} has been removed" 
                            : "{$label} removed: {$oldFormatted}";
                    } else {
                        $changes[] = "{$label} changed from {$oldFormatted} to {$newFormatted}";
                    }
                } else {
                    // Handle scalar fields
                    if (empty($oldFormatted) && !empty($newFormatted)) {
                        $changes[] = "{$label} set to {$newFormatted}";
                    } elseif (!empty($oldFormatted) && empty($newFormatted)) {
                        $changes[] = "{$label} removed";
                    } else {
                        $changes[] = "{$label} changed from {$oldFormatted} to {$newFormatted}";
                    }
                }
            }
        }

        return $changes;
    };

    switch ($classBaseName) {
        case 'Contact':
            $contactName = $contact ? ucwords($contact->full_name ?: $contact->first_name) : 'Unknown';
            if ($isContact) {
                if ($audit->event === "created") {
                    return "Contact created\nYou can now add appointments, tasks, or notes for this contact";
                }
                if ($audit->event === "updated") {
                    // Prioritize custom message (e.g., from automation)
                    if (array_key_exists("message", $newValues) && !empty($newValues['message'])) {
                        if ($newValues["message"] === 'Document Uploaded' || $newValues["message"] === 'Documents Uploaded') {
                            $subMsg = $newValues["message"] === 'Documents Uploaded' ? 'Documents have been added.' : 'Document has been added.';
                            return $newValues["message"] . "\n" . $subMsg;
                        }
                        return $newValues["message"];
                    }

                    $changes = $formatChanges($oldValues, $newValues);
                    if (empty($changes)) {
                        return null; // No meaningful changes — frontend should hide this entry
                    }
                    $delimiter = $isContact ? ".\n" : ", ";
                    $trailing = $isContact ? "." : "";
                    return implode($delimiter, array_unique($changes)) . $trailing;
                }
                if ($audit->event === "deleted") {
                    return "Contact was deleted";
                }
            } else {
                if ($audit->event === "created") {
                    $newName = ucwords(($newValues['full_name'] ?? ($newValues['first_name'] ?? 'Unknown')));
                    return "Contact " . $newName . " was created\nYou can now add appointments, tasks, or notes for this contact";
                }
                if ($audit->event === "updated") {
                    // Prioritize custom message (e.g., from automation)
                    if (array_key_exists("message", $newValues) && !empty($newValues['message'])) {
                        $msg = $newValues["message"];
                        // If it's a call/task message, append contact name for clarity
                        if (in_array($msg, ['Call connected', 'Call disconnected', 'Call pending']) || 
                            strpos($msg, 'Task') !== false || strpos($msg, 'Email') !== false) {
                            return $msg . " for contact " . $contactName;
                        }
                        
                        if ($msg === 'Document Uploaded' || $msg === 'Documents Uploaded') {
                            $subMsg = $msg === 'Documents Uploaded' ? 'Documents have been added.' : 'Document has been added.';
                            return $msg . "\n" . $subMsg;
                        }
                        
                        return $msg;
                    }

                    $changes = $formatChanges($oldValues, $newValues);
                    if (empty($changes)) {
                        return null;
                    }
                    $delimiter = $isContact ? ".\n" : ", ";
                    $trailing = $isContact ? "." : "";
                    return "Contact " . $contactName . " was updated\n" . implode($delimiter, array_unique($changes)) . $trailing;
                }
                if ($audit->event === "deleted") {
                    $oldName = ucwords(($oldValues['full_name'] ?? ($oldValues['first_name'] ?? 'Unknown')));
                    return "Contact " . $oldName . " was deleted";
                }
            }
            break;

        case 'Opportunity':
            // First check for message field
            if (array_key_exists("message", $newValues)) {
                $message = $newValues["message"];
                $oppName = $audit?->auditable?->opportunity_name ?? $newValues['opportunity_name'] ?? $oldValues['opportunity_name'] ?? 'Opportunity';
                
                // Clean up the message - remove duplicate "Opportunity" patterns
                // Remove "Opportunity" from the beginning if followed by space and then "Opportunity" or "was"
                $message = preg_replace('/^Opportunity\s+(Opportunity|was)/i', '$1', $message);
                
                // If message starts with "was updated", prepend "Opportunity"
                if (preg_match('/^was\s+updated/i', $message)) {
                    $message = "Opportunity " . $message;
                }
                
                // Match the colon and replace with newline if present
                if (strpos($message, ':') !== false) {
                    $message = str_replace(':', "\n", $message);
                }
                
                return $message . ' for ' . $oppName;
            }
            
            $oppName = $newValues['opportunity_name'] ?? $oldValues['opportunity_name'] ?? $audit?->auditable?->opportunity_name ?? 'Opportunity';
            
            if ($audit->event === "created") {
                $msg = "Opportunity {$oppName} was created" . ($contact ? " for {$contact->first_name}" : '');
                
                $pipelineId = $newValues['pipline_id'] ?? $audit?->auditable?->pipline_id;
                $stageId = $newValues['opportunity_stage_id'] ?? $audit?->auditable?->opportunity_stage_id;
                $value = $newValues['opportunity_value'] ?? $audit?->auditable?->opportunity_value ?? 0;
                
                if ($pipelineId && $stageId) {
                    $pipeline = \App\Models\Tenant\Pipline::find($pipelineId);
                    $stage = \App\Models\Tenant\OpportunityStage::find($stageId);
                    
                    if ($pipeline && $stage) {
                        $decimals = (floor((float)$value) == (float)$value) ? 0 : 2;
                        $formattedValue = '$' . number_format((float)$value, $decimals);
                        $msg .= "\nNew deal added in {$pipeline->name} pipeline under {$stage->name} stage for {$formattedValue}.";
                    }
                }
                
                return $msg;
            }
            
            if ($audit->event === "updated") {
                // Check for status + timestamp combined message
                $statusId = $newValues['opportunity_status_id'] ?? null;
                $lostAt = $newValues['lost_at'] ?? null;
                $wonAt = $newValues['won_at'] ?? null;
                $lastStatusAt = $newValues['last_status_changed_at'] ?? null;
                
                $combinedMsg = null;
                if ($statusId && $lastStatusAt && ($lostAt || $wonAt)) {
                    $oldStatus = mapFieldValue('opportunity_status_id', $oldValues['opportunity_status_id'] ?? null, $lookups);
                    $newStatus = mapFieldValue('opportunity_status_id', $statusId, $lookups);
                    
                    if ($oldStatus != $newStatus) {
                        $tsLabel = $lostAt ? "Lost At" : "Won At";
                        $timestamp = $lostAt ?: $wonAt;
                        $combinedMsg = "Opportunity status changed from {$oldStatus} to {$newStatus}";
                        
                        // Remove these fields from the regular $changes so they aren't duplicated
                        unset($newValues['opportunity_status_id'], $newValues['lost_at'], $newValues['won_at'], $newValues['last_status_changed_at']);
                    }
                }

                $changes = $formatChanges($oldValues, $newValues);
                
                $msg = "Opportunity {$oppName} was updated";
                if ($combinedMsg || !empty($changes)) {
                    $msg .= "\n";
                    if ($combinedMsg) {
                        $msg .= $combinedMsg;
                        if (!empty($changes)) {
                            $msg .= " " . implode(', ', $changes);
                        }
                    } else {
                        $msg .= implode(', ', $changes);
                    }
                }
                
                return $msg;
            }
            
            if ($audit->event === "deleted") {
                return "Opportunity {$oppName} was deleted";
            }
            break;

        case 'CalendarAppointment':
            $contactName = $contact ? ucwords($contact->full_name ?: $contact->first_name) : '';
            if ($audit->event === "created") {
                $title = $newValues['title'] ?? $newValues['appointment_title'] ?? 'Appointment';
                $appTitle = ($title === 'Appointment') ? '' : " {$title}";
                $msg = "Calendar appointment{$appTitle} was created" . ($contactName ? " for {$contactName}" : '');
                
                $startTime = $newValues['start_time'] ?? $audit->auditable?->start_time ?? null;
                $endTime = $newValues['end_time'] ?? $audit->auditable?->end_time ?? null;
                
                if ($startTime && $endTime) {
                    $appointmentTz = $newValues['user_timezone'] ?? $audit->auditable?->user_timezone ?? null;
                    
                    $startCarbon = convertToUserTimezone($startTime, 'UTC', $appointmentTz);
                    $endCarbon = convertToUserTimezone($endTime, 'UTC', $appointmentTz);
                    
                    if ($startCarbon && $endCarbon) {
                        $dateStr = $startCarbon->format('d M');
                        $startStr = $startCarbon->format('g:i A');
                        $endStr = $endCarbon->format('g:i A');
                        $msg .= "\nScheduled on {$dateStr} from {$startStr} to {$endStr}.";
                    }
                }
                
                return $msg;
            }
            if ($audit->event === "updated") {
                $title = $newValues['title'] ?? $newValues['appointment_title'] ?? $audit->auditable?->title ?? $oldValues['title'] ?? $oldValues['appointment_title'] ?? 'Appointment';
                $appTitle = ($title === 'Appointment') ? '' : " {$title}";
                
                $relevantFields = [
                    'title'             => 'title',
                    'appointment_title' => 'title',
                    'start_time'        => 'time',
                    'end_time'          => 'end time',
                    'additional_info'   => 'description',
                    'status'            => 'status',
                    'priority'          => 'priority',
                    'user_timezone'     => 'timezone'
                ];
                
                $labeledChanges = [];
                foreach ($newValues as $k => $v) {
                    $oldV = $oldValues[$k] ?? null;
                    
                    // Normalization for comparison
                    $normOld = is_scalar($oldV) ? trim((string)$oldV) : json_encode($oldV);
                    $normNew = is_scalar($v) ? trim((string)$v) : json_encode($v);
                    
                    if ($normOld == $normNew) continue;

                    // Handle start_time splitting into date and time
                    if ($k === 'start_time') {
                        $oldDate = $oldV ? date('Y-m-d', strtotime((string)$oldV)) : '';
                        $newDate = $v ? date('Y-m-d', strtotime((string)$v)) : '';
                        $oldTime = $oldV ? date('H:i', strtotime((string)$oldV)) : '';
                        $newTime = $v ? date('H:i', strtotime((string)$v)) : '';
                        
                        if ($oldDate != $newDate) {
                            $labeledChanges['date'] = ['old' => $oldDate, 'new' => $newDate, 'label' => 'date'];
                        }
                        if ($oldTime != $newTime) {
                            $labeledChanges['start time'] = ['old' => $oldTime, 'new' => $newTime, 'label' => 'start time'];
                        }
                        continue;
                    }

                    if (isset($relevantFields[$k])) {
                        $label = $relevantFields[$k];
                        $labeledChanges[$label] = ['old' => $oldV, 'new' => $v, 'label' => $label];
                    }
                }
                
                if (count($labeledChanges) === 1) {
                    $labelKey = array_key_first($labeledChanges);
                    $change = $labeledChanges[$labelKey];
                    $label = $change['label'];
                    $oldVal = $change['old'];
                    $newVal = $change['new'];

                    // Keep description updates concise (no old/new text dump)
                    if ($label === 'description') {
                        $subjectTitle = $title !== 'Appointment' ? $title : 'Appointment';
                        return "{$subjectTitle} description was updated.";
                    }

                    // Keep title updates concise (no old/new text dump)
                    if ($label === 'title') {
                        $mainMsg = "Calendar appointment{$appTitle} was updated" . ($contactName ? " for {$contactName}" : '') . ".";
                        $subjectTitle = $title !== 'Appointment' ? $title : 'Appointment';
                        $mainMsg .= "\n{$subjectTitle} title was updated.";
                        return $mainMsg;
                    }
                    
                    if ($label === 'date') {
                        $oldVal = $oldVal ? \Carbon\Carbon::parse($oldVal)->format('d/m/Y') : 'None';
                        $newVal = \Carbon\Carbon::parse($newVal)->format('d/m/Y');
                    } elseif (strpos($label, 'time') !== false) {
                        $oldVal = $oldVal ? date('H:i', strtotime((string)$oldVal)) : 'None';
                        $newVal = date('H:i', strtotime((string)$newVal));
                    } elseif ($label === 'status') {
                        $statusMap = ['todo' => 'Pending', 'in_progress' => 'In Progress', 'done' => 'Completed'];
                        $oldVal = $statusMap[$oldVal] ?? ucfirst((string)$oldVal);
                        $newVal = $statusMap[$newVal] ?? ucfirst((string)$newVal);
                    } elseif (in_array($label, ['title', 'description'])) {
                        $oldVal = $oldVal ? "'{$oldVal}'" : 'None';
                        $newVal = "'{$newVal}'";
                    } else {
                        $oldVal = $oldVal ? ucfirst((string)$oldVal) : 'None';
                        $newVal = ucfirst((string)$newVal);
                    }
                    
                    $mainMsg = "Calendar appointment{$appTitle} was updated" . ($contactName ? " for {$contactName}" : '') . ".";
                    
                    if ($label === 'title') {
                        $mainMsg .= "\ntitle was updated from {$oldVal} to {$newVal}.";
                    } else {
                        $mainMsg .= "\n{$title} {$label} was updated from {$oldVal} to {$newVal}.";
                    }
                    return $mainMsg;
                }
                
                return "Calendar appointment" . ($title !== 'Appointment' ? " {$title}" : "") . " was updated" . ($contactName ? " for {$contactName}" : '') . ".\nMultiple appointment details were updated.";
            }
            if ($audit->event === "deleted") {
                $title = $oldValues['title'] ?? $oldValues['appointment_title'] ?? 'Appointment';
                $appTitle = ($title === 'Appointment') ? '' : " {$title}";
                return "Calendar appointment{$appTitle} was deleted";
            }
            break;

        case 'EmailLog':
            if ($audit->event === "created") {
                $toEmail = $newValues['to_email'] ?? $audit->auditable['to_email'] ?? null;
                return ($toEmail
                    ? "Email was sent to {$toEmail}" . ($contact ? " for contact {$contact->first_name}" : '')
                    : "Email was sent" . ($contact ? " for contact {$contact->first_name}" : ''))
                    . "\nThe message was successfully delivered with the contact details.";
            }
            if ($audit->event === "updated") {
                $changes = $formatChanges($oldValues, $newValues);
                if (empty($changes)) {
                    return null;
                }
                return "Email was updated: " . implode(', ', $changes);
            }
            if ($audit->event === "deleted") {
                $toEmail = $oldValues['to_email'] ?? $audit->auditable['to_email'] ?? null;
                return $toEmail
                    ? "Email log to {$toEmail} was deleted"
                    : "Email log was deleted";
            }
            break;

        case 'MessageLog':
            if ($audit->event === "created") {
                $msg = $newValues['message'] ?? null;
                $direction = $newValues['direction'] ?? 'outgoing';
                
                // ✅ Check if this is an attachment/media message
                $isMediaMessage = isMediaMessage($msg, $audit);
                
                if ($direction === 'incoming') {
                    if ($isMediaMessage) {
                        return "Attachment was received" 
                            . ($contact ? " from {$contact->first_name}" : '');
                    } else {
                        return "Message was received" 
                            . ($contact ? " from {$contact->first_name}" : '') 
                            . ($msg ? ": {$msg}" : '');
                    }
                } else {
                    if ($isMediaMessage) {
                        return "Attachment was sent" 
                            . ($contact ? " to {$contact->first_name}" : "")
                            . "\nThe template message has been sent to the contact.";
                    } else {
                        return "Message was sent" 
                            . ($contact ? " to {$contact->first_name}" : '') 
                            . ($msg ? ": {$msg}" : '')
                            . "\nThe template message has been sent to the contact.";
                    }
                }
            }

            if ($audit->event === "updated") {
                $msg = $newValues['message'] ?? $oldValues['message'] ?? null;
                $direction = $newValues['direction'] ?? $oldValues['direction'] ?? 'outgoing';
                
                // ✅ Check if this is an attachment/media message
                $isMediaMessage = isMediaMessage($msg, $audit);
                
                if ($direction === 'incoming') {
                    if ($isMediaMessage) {
                        return "Attachment was received" 
                            . ($contact ? " from {$contact->first_name}" : '');
                    } else {
                        return "Message was received" 
                            . ($contact ? " from {$contact->first_name}" : '') 
                            . ($msg ? ": {$msg}" : '');
                    }
                } else {
                    $changes = $formatChanges($oldValues, $newValues);
                    if (empty($changes)) {
                        return null;
                    }
                    if ($isMediaMessage) {
                        return "Attachment was updated" 
                            . ($contact ? " for {$contact->first_name}" : '');
                    } else {
                        return "Message was updated" 
                            . ($contact ? " for {$contact->first_name}" : '') 
                            . ($msg ? ": {$msg}" : '');
                    }
                }
            }
            break;

        case 'Call':
            if ($audit->event === "created") {
                return "Call was initiated" . ($contact ? " with {$contact->first_name}" : '');
            }
            break;

        case 'Task':
            $assignedToId = $newValues['assigned_to'] ?? $oldValues['assigned_to'] ?? $newValues['agent_id'] ?? $oldValues['agent_id'] ?? ($audit->auditable->assigned_to ?? ($audit->auditable->agent_id ?? null));
            $assignedName = '';
            if ($assignedToId && isset($lookups['employees'][$assignedToId])) {
                $assignedName = $lookups['employees'][$assignedToId];
            } elseif ($contact) {
                $assignedName = $contact->full_name ?: $contact->first_name;
            }
            $assignedName = trim(ucwords($assignedName));

            if ($audit->event === "created") {
                $mainMsg = "Task has been created for " . $assignedName . ".";
                
                $taskTitle = $newValues['title'] ?? $audit->auditable?->title ?? '';
                $dueDate = $newValues['due_date'] ?? $audit->auditable?->due_date ?? null;
                $startTime = $newValues['start_time'] ?? $audit->auditable?->start_time ?? null;
                $endTime = $newValues['end_time'] ?? $audit->auditable?->end_time ?? null;
                
                if ($taskTitle && $dueDate) {
                    $dateStr = \Carbon\Carbon::parse($dueDate)->format('d M Y');
                    $timeStr = "";
                    if ($startTime && $endTime) {
                        $startStr = \Carbon\Carbon::parse($startTime)->format('g:i A');
                        $endStr = \Carbon\Carbon::parse($endTime)->format('g:i A');
                        $timeStr = " at {$startStr} – {$endStr}";
                    }
                    $mainMsg .= "\n{$taskTitle}, scheduled for {$dateStr}{$timeStr}.";
                }
                
                return $mainMsg;
            }
            if ($audit->event === "updated") {
                // Use the newest title for the main message
                $currentTitle = $newValues['title'] ?? $audit->auditable?->title ?? $oldValues['title'] ?? 'Task';
                $changes = $formatChanges($oldValues, $newValues);
                
                if (empty($changes)) {
                    return '';
                }
                
                // Fields we want to track specifically for single-field update messages
                $relevantFields = [
                    'title'       => 'task title',
                    'description' => 'description',
                    'due_date'    => 'date',
                    'start_date'  => 'date',
                    'due_time'    => 'start time',
                    'start_time'  => 'start time',
                    'end_time'    => 'end time',
                    'status'      => 'status',
                    'priority'    => 'priority'
                ];
                
                // Filter to only actual value changes with normalization
                $labeledChanges = [];
                foreach ($newValues as $k => $v) {
                    if (isset($relevantFields[$k])) {
                        $oldV = $oldValues[$k] ?? null;
                        
                        // Normalization
                        $normOld = is_scalar($oldV) ? trim((string)$oldV) : json_encode($oldV);
                        $normNew = is_scalar($v) ? trim((string)$v) : json_encode($v);
                        
                        if (strpos($k, 'time') !== false) {
                            $normOld = $oldV ? date('H:i', strtotime((string)$oldV)) : '';
                            $normNew = $v ? date('H:i', strtotime((string)$v)) : '';
                        } elseif (strpos($k, 'date') !== false) {
                            $normOld = $oldV ? date('Y-m-d', strtotime((string)$oldV)) : '';
                            $normNew = $v ? date('Y-m-d', strtotime((string)$v)) : '';
                        }

                        if ($normOld != $normNew) {
                            $label = $relevantFields[$k];
                            $labeledChanges[$label] = ['key' => $k, 'old' => $oldV, 'new' => $v];
                        }
                    }
                }
                
                // If exactly ONE functional label changed (e.g., just 'date')
                if (count($labeledChanges) === 1) {
                    $label = array_key_first($labeledChanges);
                    $changeInfo = $labeledChanges[$label];
                    $field = $changeInfo['key'];
                    $oldVal = $changeInfo['old'];
                    $newVal = $changeInfo['new'];

                    // Keep description updates concise (no old/new text dump)
                    if ($field === 'description') {
                        $subjectTitle = $currentTitle !== 'Task' ? $currentTitle : 'Task';
                        return "{$subjectTitle} description was updated.";
                    }

                    // Keep title updates concise (no old/new text dump)
                    if ($field === 'title') {
                        $mainMsg = "Task " . ($currentTitle !== 'Task' ? "{$currentTitle} " : "") . "was updated" . ($assignedName ? " for {$assignedName}" : '') . ".";
                        $subjectTitle = $currentTitle !== 'Task' ? $currentTitle : 'Task';
                        $mainMsg .= "\n{$subjectTitle} title was updated.";
                        return $mainMsg;
                    }
                    
                    // Formatting based on field type
                    if (strpos($field, 'date') !== false) {
                        $oldVal = $oldVal ? \Carbon\Carbon::parse($oldVal)->format('d/m/Y') : 'None';
                        $newVal = \Carbon\Carbon::parse($newVal)->format('d/m/Y');
                    } elseif (strpos($field, 'time') !== false) {
                        $oldVal = $oldVal ? \Carbon\Carbon::parse($oldVal)->format('H:i') : 'None';
                        $newVal = \Carbon\Carbon::parse($newVal)->format('H:i');
                    } elseif ($field === 'status') {
                        $statusMap = ['todo' => 'Pending', 'in_progress' => 'In Progress', 'done' => 'Completed'];
                        $oldVal = $statusMap[$oldVal] ?? ucfirst((string)$oldVal);
                        $newVal = $statusMap[$newVal] ?? ucfirst((string)$newVal);
                    } elseif ($field === 'title' || $field === 'description') {
                        $oldVal = $oldVal ? "'{$oldVal}'" : 'None';
                        $newVal = "'{$newVal}'";
                    } else {
                        $oldVal = $oldVal ? ucfirst((string)$oldVal) : 'None';
                        $newVal = ucfirst((string)$newVal);
                    }
                    
                    $mainMsg = "Task " . ($currentTitle !== 'Task' ? "{$currentTitle} " : "") . "was updated" . ($assignedName ? " for {$assignedName}" : '') . ".";
                    
                    if ($label === 'task title') {
                        $mainMsg .= "\ntask title was updated from {$oldVal} to {$newVal}.";
                    } else {
                        $mainMsg .= "\n{$currentTitle} {$label} was updated from {$oldVal} to {$newVal}.";
                    }
                    return $mainMsg;
                }
                
                // Default message for multiple changes
                return "Task " . ($currentTitle !== 'Task' ? "{$currentTitle} " : "") . "was updated" . ($assignedName ? " for {$assignedName}" : '') . ".\nMultiple task details were updated.";
            }
            if ($audit->event === "deleted") {
                $title = $oldValues['title'] ?? 'Task';
                $taskTitle = ($title === 'Task') ? '' : " {$title}";
                return "Task{$taskTitle} was deleted";
            }
            break;

        default:
            return '';
    }
    return '';
}
function preloadAuditLookups()
{

    $leadSources = \App\Models\Tenant\LeadSource::all();

    $sourcesArray = [];
    foreach ($leadSources as $source) {
        $sourcesArray[$source->id] = $source->name;
    }
    
    // Also try pluck method
    $pluckedSources = \App\Models\Tenant\LeadSource::pluck('name', 'id')->toArray();
    $sources = $sourcesArray;
    
    return [
        'tags'      => Tag::pluck('name', 'id')->toArray(),
        'cities'    => City::pluck('name', 'id')->toArray(),
        'employees' => \App\Models\Tenant\Employee::pluck(\DB::raw("CONCAT_WS(' ', first_name, last_name)"), 'id')->toArray(),
        'pipelines' => \App\Models\Tenant\Pipline::pluck('name', 'id')->toArray(),
        'stages'    => \App\Models\Tenant\OpportunityStage::pluck('name', 'id')->toArray(),
        'statuses'  => \App\Models\Tenant\OpportunityStatus::pluck('status', 'id')->toArray(),
        'sources'   => \App\Models\Tenant\LeadSource::pluck('name', 'id')->toArray(),
        'homeRequirements'=> \App\Models\Tenant\HomeRequirement::pluck('name', 'id')->toArray(),
        'industries'      => \App\Models\Tenant\Industry::pluck('name', 'id')->toArray(),
    ];
}

function mapFieldValue($field, $value, $lookups)
{
    if (empty($value)) return '';

    // Convert strings like "1,2" to array
    if (is_string($value) && str_contains($value, ',')) {
        $value = explode(',', $value);
    }
    if (!is_array($value)) {
        $value = [$value];
    }

    $value = array_map(function ($v) use ($field) {  
        // Handle currency fields - add $ before the number
        if (in_array($field, ['opportunity_value', 'value', 'amount', 'price'])) {
            if (is_numeric($v)) {
                return '$' . number_format((float)$v, 2);
            }
        }
        return is_scalar($v) ? $v : json_encode($v);
    }, $value);  
    switch ($field) {
        case 'tags':
            return collect($value)->map(fn($id) => $lookups['tags'][$id] ?? $id)->implode(', ');
        case 'cities':
            return collect($value)->map(fn($id) => $lookups['cities'][$id] ?? $id)->implode(', ');
        case 'followers':
            return collect($value)->map(fn($id) => $lookups['employees'][$id] ?? $id)->implode(', ');
        case 'owner_id':
        case 'agent_id':
        case 'assigned_to':
            return collect($value)->map(function ($id) use ($lookups) {
                return $lookups['employees'][$id] ?? $lookups['employees'][(int)$id] ?? $id;
            })->implode(', ');
        case 'opportunity_stage_id':
            return collect($value)->map(function ($id) use ($lookups) {
                return $lookups['stages'][$id] ?? $lookups['stages'][(int)$id] ?? $id;
            })->implode(', ');
        case 'industry':
        case 'industry_id':
        case 'business_industry_id':
            return collect($value)->map(function ($id) use ($lookups) {
                return $lookups['industries'][$id] ?? $lookups['industries'][(int)$id] ?? $id;
            })->implode(', ');
        case 'pipline_id':
        case 'opportunity_pipeline_id':
            return collect($value)->map(function ($id) use ($lookups) {
                return $lookups['pipelines'][$id] ?? $lookups['pipelines'][(int)$id] ?? $id;
            })->implode(', ');
        case 'opportunity_status_id':
            return collect($value)->map(function ($id) use ($lookups) {
                return $lookups['statuses'][$id] ?? $lookups['statuses'][(int)$id] ?? $id;
            })->implode(', ');
        case 'source_id':
        case 'source':
        case 'opportunity_source': 
            return collect($value)->map(function ($id) use ($lookups) {
                // Try string key first, then integer key
                return $lookups['sources'][$id] ?? $lookups['sources'][(int)$id] ?? $id;
            })->implode(', ');
        case 'homeRequirements':
            return collect($value)->map(fn($id) => $lookups['homeRequirements'][$id] ?? $id)->implode(', ');
        default:
            return implode(', ', $value);
    }
}
function isMediaMessage($message, $audit)
{
    $mediaIndicators = [
        '[Media message]',
        '[Image]',
        '[Video]',
        '[Document]',
        '[Audio]',
        '[Voice message]'
    ];
    
    if (!empty($message)) {
        foreach ($mediaIndicators as $indicator) {
            if (stripos($message, $indicator) !== false) {
                return true;
            }
        }
    }
    
    // Check if message is empty but audit has media-related data
    if (empty($message) || trim($message) === '') {
        // Try to get the actual MessageLog to check for attachments
        if ($audit->auditable_id) {
            try {
                $messageLog = \App\Models\Tenant\MessageLog::find($audit->auditable_id);
                if ($messageLog && $messageLog->hasMedia('attachments')) {
                    return true;
                }
            } catch (\Exception $e) {
                // Ignore database errors when checking for media
            }
        }
        
        // Check response data for media indicators
        $response = $audit->auditable->response ?? null;
        if ($response) {
            $responseData = is_string($response) ? json_decode($response, true) : $response;
            if (is_array($responseData)) {
                // Check for WhatsApp media URLs or type indicators
                if (isset($responseData['media_url']) || 
                    isset($responseData['media_id']) ||
                    (isset($responseData['type']) && in_array($responseData['type'], ['image', 'video', 'document', 'audio']))) {
                    return true;
                }
            }
        }
    }
    
    return false;
}
function refactorDateTimezone($date, $format, $translation = true, $timezone = null)
{
    $request = request();
    $lang = $request->get('lang', 'en');
    $translate = $request->get('translation', false);
    
    // Use provided timezone, or getUserOrCompanyTimezone() as fallback
    $timezone = $timezone ?? getUserOrCompanyTimezone();
    
    if(!$translation){
        $translate = false;
    }
    
    // If already Carbon instance, clone to avoid mutating original
    if ($date instanceof Carbon) {
        $carbon = $date->copy();

        if ($timezone && $carbon->getTimezone() != $timezone) {
            $carbon->setTimezone($timezone);
        }
    } elseif ($date instanceof \DateTimeInterface) {
        $carbon = Carbon::instance($date);
        $carbon->setTimezone($timezone);
    } else {
        $carbon = Carbon::parse($date, 'UTC');
        $carbon->setTimezone($timezone);
    }
    
    if (!$translate || $lang === 'en') {
        return $carbon->format($format);
    }
    
    // Get the formatted date
    $formatted = $carbon->format($format);
    
    $months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    foreach ($months as $month) {
        if (strpos($formatted, $month) !== false) {
            $translatedMonth = DynamicTranslator::auto_translate(strtolower($month), $lang);
            $formatted = str_replace($month, $translatedMonth, $formatted);
            break;
        }
    }
    
    
    if (strpos($formatted, 'am') !== false) {
        $formatted = str_replace('am', DynamicTranslator::auto_translate('am', $lang), $formatted);
    }
    if (strpos($formatted, 'pm') !== false) {
        $formatted = str_replace('pm', DynamicTranslator::auto_translate('pm', $lang), $formatted);
    }
    
    return $formatted;
}
function refactorDateTimezoneHuman($date, $format = 'human', $lang = null)
{
    if (empty($date)) {
        return null;
    }

    // Get language from request if not provided
    if ($lang === null) {
        $lang = app('request')->get('lang', 'en');
    }

    $timezone = getUserOrCompanyTimezone();

    // Normalize to Carbon without mutating original
    if ($date instanceof Carbon) {
        $carbon = $date->copy();
    } elseif ($date instanceof \DateTimeInterface) {
        $carbon = Carbon::instance($date);
    } else {
        $carbon = Carbon::parse($date);
    }

    $carbon->setTimezone($timezone);

    // Human friendly relative time (e.g., "2 days ago", "5 minutes ago")
    if (in_array(strtolower((string)$format), ['human', 'relative', 'diff', 'ago'])) {
        $relativeTime = $carbon->diffForHumans(); // e.g. "1 hour ago"
        
        // Translate using DynamicTranslator if not English
        if ($lang !== 'en') {
            return \App\Helpers\DynamicTranslator::auto_translate($relativeTime, $lang);
        }
        
        return $relativeTime;
    }

    // Backward compatible: when a concrete PHP date format is provided
    return $carbon->format($format);
}


function getUserOrCompanyTimezone()
{
    $user = request()->user();
    $company = Company::first();

    if ($user && $user->timezone_id) {
        return Timezone::find($user->timezone_id)?->name ?? 'UTC';
    } elseif ($company && $company->timezone_id) {
        return Timezone::find($company->timezone_id)?->name ?? 'UTC';
    }

    return 'UTC';
}
function convertToUserTimezone($datetime, $calendarTimezone = null, $userTimezone = null)
{
    if (!$datetime) return null;

    // Detect user timezone if not provided
    $userTimezone = $userTimezone ?? getUserOrCompanyTimezone() ?? 'UTC';

    // Parse datetime as Carbon object in calendar timezone
    $dt = $datetime instanceof \Carbon\Carbon 
        ? $datetime->copy()
        : \Carbon\Carbon::parse($datetime, $calendarTimezone ?? 'UTC');

    // Convert to user timezone
    return $dt->setTimezone($userTimezone);
}
function getUserOrCompanyTimezoneDetails()
{
    $user = request()->user();
    $company = Company::first();

    if ($user && $user->timezone_id) {
        return Timezone::find($user->timezone_id) ?? Timezone::where('name', 'UTC')->first();
    } elseif ($company && $company->timezone_id) {
        return Timezone::find($company->timezone_id) ?? Timezone::where('name', 'UTC')->first();
    }

    return Timezone::where('name', 'UTC')->first();
}

/**
 * Convert UTC timestamp to user/company timezone and format for API response
 * Returns ISO 8601 format without microseconds for consistent JavaScript parsing
 * Optionally translates the formatted string for multi-language support
 * 
 * @param mixed $timestamp Carbon instance, DateTime, or string
 * @param bool $translate Whether to translate the formatted string
 * @param string|null $lang Target language for translation
 * @param string|null $timezone Target timezone (defaults to user/company timezone)
 * @return string|null ISO 8601 formatted timestamp with timezone (e.g., 2026-02-12T15:46:37+05:30)
 */
function convertTimestampForApi($timestamp, $translate = false, $lang = null, $timezone = null)
{
    if (empty($timestamp)) {
        return null;
    }

    $timezone = $timezone ?? getUserOrCompanyTimezone();

    // Parse as Carbon
    if ($timestamp instanceof \Carbon\Carbon) {
        $carbon = $timestamp->copy();
    } elseif ($timestamp instanceof \DateTimeInterface) {
        $carbon = \Carbon\Carbon::instance($timestamp);
    } else {
        $carbon = \Carbon\Carbon::parse($timestamp, 'UTC');
    }

    // Convert to user timezone
    $carbon->setTimezone($timezone);

    // Return ISO 8601 format WITHOUT microseconds
    // This ensures consistent JavaScript Date parsing
    $formatted = $carbon->format('Y-m-d\TH:i:sP'); // e.g., 2026-02-12T15:46:37+05:30
    
    // If translation is requested and language is not English, translate
    if ($translate && $lang && $lang !== 'en') {
        return \App\Helpers\DynamicTranslator::auto_translate($formatted, $lang);
    }
    
    return $formatted;
}

function getUserCompanyDetails()
{
    $company = Company::first();
    return $company;
}
function getUserParentCompanyDetails()
{
    $childCompany = Company::first();
    $company = parentCompany::where('id',$childCompany->company_id)->first();
    return $company;
}
function getLocationDetailsBasesOnIP($ip)
{
    $defaultLocation = [
        'city' => 'Unknown',
        'region' => 'Unknown',
        'timezone' => 'UTC',
        'country' => 'Unknown',
        'country_code' => 'Unknown',
        'latitude' => null,
        'longitude' => null,
    ];

    try {
        $response = \Illuminate\Support\Facades\Http::timeout(2)->get("http://ip-api.com/json/{$ip}?fields=status,message,country,countryCode,regionName,city,lat,lon,timezone");

        if ($response->successful()) {
            $data = $response->json();

            if (isset($data['status']) && $data['status'] === 'success') {
                return [
                    'city' => $data['city'] ?? 'Unknown',
                    'region' => $data['regionName'] ?? 'Unknown',
                    'country' => $data['country'] ?? 'Unknown',
                    'country_code' => $data['countryCode'] ?? 'Unknown',
                    'latitude' => $data['lat'] ?? null,
                    'longitude' => $data['lon'] ?? null,
                    'timezone' => $data['timezone'] ?? 'UTC',
                ];
            } else {
                // Log the error message from the API
                Log::warning('IP Geolocation failed: ' . ($data['message'] ?? 'Unknown error'));
            }
        } else {
            Log::warning('IP Geolocation HTTP request failed with status: ' . $response->status());
        }
    } catch (\Exception $e) {
        Log::error('IP Geolocation exception: ' . $e->getMessage());
    }

    return $defaultLocation;
}

function generateICS(array $data)
{
    $title = $data['title'] ?? 'No Title';
    $description = $data['description'] ?? '';
    $location = $data['location'] ?? '';
    $start = $data['start_time'] ?? now();
    $end = $data['end_time'] ?? now()->addHour();
    $timezone = $data['timezone'] ?? 'UTC';
    $reminderMinutes = $data['reminder_minutes'] ?? 30; // Default: 30 min before event
    // Convert times to iCalendar format
    $dtStart = new DateTime($start, new DateTimeZone($timezone));
    $dtEnd = new DateTime($end, new DateTimeZone($timezone));
    $dtStamp = new DateTime('now', new DateTimeZone('UTC'));

    $uid = uniqid() . '@example.com';

    $method = $data['method'] ?? 'PUBLISH';
    
    $ics = "BEGIN:VCALENDAR\r\n";
    $ics .= "VERSION:2.0\r\n";
    $ics .= "PRODID:-//Your Company//Appointment Scheduler//EN\r\n";
    $ics .= "CALSCALE:GREGORIAN\r\n";
    $ics .= "METHOD:{$method}\r\n";
    $ics .= "BEGIN:VEVENT\r\n";
    $ics .= "UID:$uid\r\n";
    $ics .= "DTSTAMP:" . $dtStamp->format('Ymd\THis\Z') . "\r\n";
    
    // Organizer (Host)
    if (!empty($data['organizer_email'])) {
        $orgName = $data['organizer_name'] ?? 'Organizer';
        $ics .= "ORGANIZER;CN=\"" . addcslashes($orgName, '"') . "\":mailto:{$data['organizer_email']}\r\n";
    }
    
    // Attendee (Guest)
    if (!empty($data['attendee_email'])) {
        $attName = $data['attendee_name'] ?? 'Guest';
        $ics .= "ATTENDEE;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=\"" . addcslashes($attName, '"') . "\":mailto:{$data['attendee_email']}\r\n";
    }

    $ics .= "DTSTART;TZID=$timezone:" . $dtStart->format('Ymd\THis') . "\r\n";
    $ics .= "DTEND;TZID=$timezone:" . $dtEnd->format('Ymd\THis') . "\r\n";
    $ics .= "SUMMARY:" . addcslashes($title, ",;") . "\r\n";
    $ics .= "DESCRIPTION:" . addcslashes($description, ",;") . "\r\n";
     if (!empty($location)) {
    $ics .= "LOCATION:" . addcslashes($location, ",;") . "\r\n";
    }

    // Add reminder (VALARM)
    $ics .= "BEGIN:VALARM\r\n";
    $ics .= "TRIGGER:-PT{$reminderMinutes}M\r\n"; // 30 minutes before
    $ics .= "ACTION:DISPLAY\r\n";
    $ics .= "DESCRIPTION:Reminder - " . addcslashes($title, ",;") . "\r\n";
    $ics .= "END:VALARM\r\n";

    $ics .= "END:VEVENT\r\n";
    $ics .= "END:VCALENDAR\r\n";

    return $ics;
}

function createCalendarAppointmentFromTask(Task $task, $timezone = null)
{
    $timezone = $timezone ?: getUserOrCompanyTimezone();
    try {
        $employee = Employee::find($task->agent_id);
        if (!$employee) {
            return [
                'success' => false,
                'data'    => null,
                'message' => "Assigned employee not found for Task ID {$task->id}"
            ];
        }
        
        $calendar = Calendar::where('team_member_id', $employee->id)
            ->where('is_employee_default_calendar', true)
            ->first();

        if (!$calendar) {
            $calendar = Calendar::where('team_member_id', $employee->id)
            ->where('record_status', 1)
            ->first();
            if (!$calendar) {
                return [
                    'success' => false,
                    'data'    => null,
                    'message' => "Default calendar not found for Employee ID {$employee->id}"
                ];
            }
        }

        $startDateTimeLocal = Carbon::createFromFormat(
            'Y-m-d H:i',
            $task->start_date->format('Y-m-d') . ' ' . $task->start_time,
            $timezone
        );

        // 3️⃣ Build end datetime in USER timezone
        $endDateTimeLocal = Carbon::createFromFormat(
            'Y-m-d H:i',
            $task->due_date->format('Y-m-d') . ' ' . $task->end_time,
            $timezone
        );

        // 4️⃣ Convert ONCE to UTC (this is what DB must store)
        $startTimeUTC = $startDateTimeLocal->copy()->setTimezone('UTC');
        $endTimeUTC   = $endDateTimeLocal->copy()->setTimezone('UTC');

       

        // Convert to UTC for storing in DB
        // $startTimeUTC = $startTimeUser->clone()->setTimezone('UTC');
        // $endTimeUTC   = $endTimeUser->clone()->setTimezone('UTC');
        // Contact handling
        $contactId = $task->contact_id ?? null;
        $contactEmail = $task->contact->email ?? null;
        // ✅ Get company using helper (NOT BusinessProfileController)
        $company = getUserCompanyDetails();

        if ($contactEmail && is_null($contactId)) {
            $contactId = Contact::where('email', $contactEmail)->value('id');
            if (!$contactId) {
                $contact = Contact::create([
                    'first_name' => $task->contact->first_name ?? null,
                    'last_name'  => $task->contact->last_name ?? null,
                    'email'      => $contactEmail,
                    'phone'      => $task->contact->phone ?? null,
                    'status'     => null,
                    'office_no'  => $company->id ?? null,
                ]);
                $contactId = $contact->id;
            }
        }

        $first_name = $task->contact->first_name ?? null;
        $last_name  = $task->contact->last_name ?? null;
        $email      = $contactEmail ?? null;
        $phone_no   = $task->contact->phone ?? null;
        $contactIdsToAttach = [];
        $finalGuestList = [];

        if (!is_null($contactId)) {
            $contact = Contact::find($contactId);
            if ($contact) {
                $first_name = $first_name ?? $contact->first_name;
                $last_name  = $last_name ?? $contact->last_name;
                $email      = $email ?? $contact->email;
                $phone_no   = $phone_no ?? $contact->phone;
                $finalGuestList[] = [
                    'contact_id' => $contact->id,
                    'email' => $contact->email,
                ];
                // $guestEmails = $contact->email ?? [];
                $contactIdsToAttach[] = $contact->id;
            }
        }

      



        // Create Calendar Appointment
        $appointment = CalendarAppointment::create([
            'calendar_id'        => $calendar->id,
            'first_name'         => $first_name,
            'last_name'          => $last_name,
            'email'              => $email,
            'phone'              => $phone_no,
            'appointment_title'  => $task->title,
            'team_member'        => $employee->id,
            'contact_id'         => $contactId,
            'status'             => 'confirmed',
            'start_time'         => $startTimeUTC,
            'end_time'           => $endTimeUTC,
            'additional_info'    => $task->description,
            'meeting_location'   => 'In Person',
            'meeting_url'        => '',
            'appointment_source' => 'Task Creation',
            'opportunity_id'     => $task->opportunity_id,
            'reminder_enabled'   => true,
            'reminder_before_minutes' => 30,
            'user_timezone'      => $timezone,
            'reminder_type'      => 'email',
            'person_address'     => $task->contact->address ?? 'Default Address',
            'guest_list'         => $finalGuestList ?? null,
            'appointment_color' => $calendar->meeting_colour ?? '#4DB251',
            'task_id' => $task->id
        ]);

        if (!empty($contactIdsToAttach)) {
            $appointment->contacts()->sync($contactIdsToAttach);
        }


        // Send emails
        // try {
        //     Mail::to($email)->send(new CalendarAppointmentForContactMail($company, $employee, $appointment, $contact, $timezone));
        //     Mail::to($employee->work_email)->send(new CalendarAppointmentScheduleMail($company, $employee, $appointment, $contact, $calendar));
        // } catch (\Exception $mailException) {
        //     return [
        //         'success' => false,
        //         'data'    => null,
        //         'message' => "Appointment created but failed to send email: ".$mailException->getMessage()
        //     ];
        // }

        return [
            'success' => true,
            'data'    => new CalendarAppointmentResource($appointment),
            'message' => "Calendar appointment created successfully"
        ];

    } catch (\Exception $e) {
        return [
            'success' => false,
            'data'    => null,
            'message' => "Failed to create appointment from Task ID {$task->id}: ".$e->getMessage()
        ];
    }
}

function updateCalendarAppointmentFromTask(Task $task, $timezone = null)
{
    $timezone = $timezone ?: getUserOrCompanyTimezone();
    try {

        $appointment = CalendarAppointment::where('task_id', $task->id)->first();

        if (!$appointment) {
            return [
                'success' => false,
                'message' => 'No existing appointment found for this task',
                'data'    => null
            ];
        }

        $employee = Employee::find($task->assigned_to);
        $company  = getUserCompanyDetails();

        $startDateTimeLocal = Carbon::createFromFormat(
            'Y-m-d H:i',
            $task->start_date->format('Y-m-d') . ' ' . $task->start_time,
            $timezone
        );

        // 3️⃣ Build end datetime in USER timezone
        $endDateTimeLocal = Carbon::createFromFormat(
            'Y-m-d H:i',
            $task->due_date->format('Y-m-d') . ' ' . $task->end_time,
            $timezone
        );

        // 4️⃣ Convert ONCE to UTC (this is what DB must store)
        $startTimeUTC = $startDateTimeLocal->copy()->setTimezone('UTC');
        $endTimeUTC   = $endDateTimeLocal->copy()->setTimezone('UTC');

        /**
         * Contact logic
         */
        $contactId     = $task->contact_id ?? null;
        $contactEmail  = $task->contact->email ?? null;
        $contactIds    = [];
        $guestList     = [];

        if ($contactEmail && !$contactId) {
            $contactId = Contact::where('email', $contactEmail)->value('id');

            if (!$contactId) {
                $contact = Contact::create([
                    'first_name' => $task->contact->first_name ?? null,
                    'last_name'  => $task->contact->last_name ?? null,
                    'email'      => $contactEmail,
                    'phone'      => $task->contact->phone ?? null,
                    'status'     => null,
                    'office_no'  => $company->id ?? null,
                ]);
                $contactId = $contact->id;
            }
        }

        if ($contactId) {
            $contact = Contact::find($contactId);

            if ($contact) {
                $guestList[] = [
                    'contact_id' => $contact->id,
                    'email'      => $contact->email,
                ];
                $contactIds[] = $contact->id;
            }
        }



        /**
         * Update appointment
         */
        $appointment->update([
            'first_name'        => $contact->first_name ?? $appointment->first_name,
            'last_name'         => $contact->last_name ?? $appointment->last_name,
            'email'             => $contact->email ?? $appointment->email,
            'phone'             => $contact->phone ?? $appointment->phone,
            'appointment_title' => $task->title,
            'team_member'       => $employee->id,
            'contact_id'        => $contactId,
            'start_time'        => $startTimeUTC,
            'end_time'          => $endTimeUTC,
            'additional_info'   => $task->description,
            'appointment_source'=> 'Task Update',
            'opportunity_id'    => $task->opportunity_id,
            'user_timezone'     => $timezone,
            'guest_list'        => $guestList,
        ]);

        if (!empty($contactIds)) {
            $appointment->contacts()->sync($contactIds);
        }

        /**
         * Create update notification
         */
        $creator = Employee::find($task->created_by);
        $assignee = Employee::find($employee->id);

        // ❌ Skip if creator or assignee is super admin
        if (
            optional($creator)->role !== 'super_admin' &&
            optional($assignee)->role !== 'super_admin'
        ) {
            Notification::create([
                'title'               => 'New Calendar Appointment Created from task ' . $task->title,
                'description'         => "A task was created for '{$task->title}'.",
                'related_model'       => 'CalendarAppointment',
                'related_model_id'    => $appointment->id,
                'type'                => 'in_app',
                'created_by_user_id'  => $task->created_by ?? null,
                'assigned_to_user_id' => $employee->id,
                'is_read'             => false,
                'is_email_sent'       => false,
                'is_active'           => true,
            ]);
        }

        return [
            'success' => true,
            'message' => 'Appointment updated successfully',
            'data'    => $appointment
        ];

    } catch (\Exception $e) {

        return [
            'success' => false,
            'message' => $e->getMessage(),
            'data'    => null
        ];
    }
}

function updateTaskFromCalendarAppointment(CalendarAppointment $appointment)
{
    if (!$appointment->task_id) {
        return [
            'success' => false,
            'message' => 'Appointment task does not exist'
        ];
    }

    $task = Task::find($appointment->task_id);
    if (!$task) {
        return [
            'success' => false,
            'message' => 'Task does not exist'
        ];
    }

    try {
        $timezone = $appointment->user_timezone ?: getUserOrCompanyTimezone();

        // Convert UTC times from appointment to local for task fields
        $startDateTimeUser = Carbon::parse($appointment->start_time)->setTimezone($timezone);
        $endDateTimeUser = Carbon::parse($appointment->end_time)->setTimezone($timezone);

        $task->update([
            'title'       => $appointment->appointment_title,
            'description' => $appointment->additional_info,
            'start_date'  => $startDateTimeUser->format('Y-m-d'),
            'start_time'  => $startDateTimeUser->format('H:i'),
            'due_date'    => $endDateTimeUser->format('Y-m-d'),
            'end_time'    => $endDateTimeUser->format('H:i'),
            'assigned_to' => $appointment->team_member,
            'agent_id'    => $appointment->team_member,
            'contact_id'  => $appointment->contact_id,
            'opportunity_id' => $appointment->opportunity_id,
        ]);

        return [
            'success' => true,
            'message' => 'Task updated successfully'
        ];
    } catch (\Exception $e) {
        return [
            'success' => false,
            'message' => 'Task update failed: ' . $e->getMessage()
        ];
    }
}

function getCurrentTenant()
{
    $company = Company::first();
    
    return $company?->masterCompany?->identifier;
}
use Illuminate\Support\Facades\Cache;

function translateBatch(array $texts, string $lang): array
{
    $translations = [];
    $missingTexts = [];
    foreach ($texts as $text) {
        // Skip empty / non-string values
        if (!is_string($text) || trim($text) === '') {
            continue;
        }

        $cacheKey = 'translation:' . $lang . ':' . md5($text);

        if (Cache::has($cacheKey)) {
            $translations[$text] = Cache::get($cacheKey);
        } else {
            $missingTexts[$cacheKey] = $text;
        }
    }

    // Translate only texts not found in cache
    foreach ($missingTexts as $cacheKey => $text) {
        $translated = DynamicTranslator::auto_translate($text, $lang);
        Cache::put($cacheKey, $translated, now()->addDays(300));
        $translations[$text] = $translated;
    }
    return $translations;
}

if (!function_exists('generateUniqueCalendarUrl')) {
    /**
     * Generate a unique calendar URL slug.
     *
     * @param string $identifier  Company identifier (e.g., company slug)
     * @param string $baseSlug    Base slug (e.g., vijay-kumar-calendar)
     * @return string
     */
    function generateUniqueCalendarUrl(string $identifier, string $baseSlug): string
    {
        // Base URL pattern
        $slug = "/{$identifier}/widget/booking/{$baseSlug}";
        $originalSlug = $slug;
        $counter = 1;

        // Keep appending -1, -2, etc. until a unique slug is found
        while (Calendar::where('custom_url', $slug)->exists()) {
            $slug = "{$originalSlug}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
