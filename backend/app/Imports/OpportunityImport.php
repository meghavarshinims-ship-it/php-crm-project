<?php

namespace App\Imports;

use App\Models\Tenant\Opportunity;
use App\Models\Tenant\OpportunityStage;
use App\Models\Tenant\OpportunityStatus;
use App\Models\Tenant\Employee;
use App\Models\Tenant\Contact;
use App\Models\Tenant\Tag;
use App\Models\Tenant\Role;
use App\Models\Tenant\Pipline;
use App\Models\Tenant\IndustryType;
use App\Models\Tenant\LeadSource;
use App\Models\Tenant\Calendar;
use App\Models\Tenant\Company;
use App\Notifications\SendEmployeeSetPasswordNotification;
use App\Services\MasterEmployeeSyncService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Carbon\Carbon;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;
use Maatwebsite\Excel\Concerns\WithValidation;
use Maatwebsite\Excel\Concerns\SkipsOnFailure;
use Maatwebsite\Excel\Concerns\SkipsFailures;
use Maatwebsite\Excel\Concerns\Importable;

class OpportunityImport implements ToCollection, WithHeadingRow, WithValidation, SkipsOnFailure
{
    use Importable, SkipsFailures;

    protected $job;
    protected $company;

    public function __construct($job, $company)
    {
        $this->job = $job;
        $this->company = $company;
    }

    public function collection(Collection $rows)
    {
        $agent = Employee::on('tenant')->find($this->job->user_id);

        foreach ($rows as $row) {
            /** -----------------------------
             * CONTACT CREATION
             * ----------------------------- */
            $contact = Contact::on('tenant')->where('email', $row['contact_email'])->first();

            if (!$contact) {
                $contact = Contact::on('tenant')->create([
                    'first_name'     => trim($row['contact_first_name']),
                    'last_name'      => $row['contact_last_name'] ?? null,
                    'full_name'      => trim(trim($row['contact_first_name']) . ' ' . ($row['contact_last_name'] ?? '')),
                    'email'          => trim($row['contact_email']),
                    'phone_no'       => $this->formatPhone($row['contact_primary_number'] ?? null),
                    'business_name'  => $row['contact_business_name'] ?? null,
                    'business_email' => $row['contact_additional_email'] ?? null,
                    'home_phone_no'  => $this->formatPhone($row['contact_additional_phone'] ?? null),
                    'home_budget'    => $row['contact_project_budget'] ?? null,
                    'job_title'      => $row['contact_job_title'] ?? null,
                    'gender'         => $row['contact_gender'] ?? null,
                    'agent_id'       => $agent->id,
                    'owner_id'       => $agent->id,
                    'agent_assign_date' => now(),
                ]);

                // Attach contact tags
                if (!empty($row['tags']) && $row['tags'] !== '-') {
                    $tagIds = [];
                    foreach (explode(',', $row['tags']) as $tagName) {
                        $tagName = trim($tagName);
                        if (!empty($tagName)) {
                            $tag = Tag::on('tenant')->firstOrCreate(['name' => $tagName]);
                            $tagIds[] = $tag->id;
                        }
                    }
                    if (!empty($tagIds)) {
                        $contact->tags()->sync($tagIds);
                    }
                }
            }

            /** -----------------------------
             * OWNER
             * ----------------------------- */
            $owner = $agent;

            /** -----------------------------
             * FOLLOWER CREATION
             * ----------------------------- */
            $followerIds = [];

            if (!empty($row['follower_primary_email']) && $row['follower_primary_email'] !== '-') {
                $emails = array_map('trim', explode(',', $row['follower_primary_email']));

                foreach ($emails as $email) {
                    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                        Log::warning('Invalid follower email format', ['email' => $email]);
                        continue;
                    }

                    $follower = Employee::on('tenant')->where('work_email', $email)->first();

                    if (!$follower) {
                        $role = Role::on('tenant')->where('slug', 'general_user')->first();
                        if (!$role) {
                            $role = DB::connection('tenant')->table('roles')->where('name', 'General User')->first();
                        }

                        if (!$role) {
                            Log::error('General user role not found for follower creation', ['email' => $email]);
                            continue;
                        }

                        try {
                            $tempPassword = Str::random(12);
                            $token = Str::random(64);
                            $hashedToken = Hash::make($token);

                            $lastEmployee = Employee::on('tenant')->lockForUpdate()->orderByDesc('id')->first();
                            $nextId = ($lastEmployee ? $lastEmployee->id + 1 : 1);

                            $follower = Employee::on('tenant')->create([
                                'employee_id'          => 'EMP' . str_pad($nextId, 4, '0', STR_PAD_LEFT),
                                'username'             => $row['follower_user_name'] ?? $email,
                                'first_name'           => $row['follower_first_name'] ?? 'User',
                                'last_name'            => $row['follower_last_name'] ?? null,
                                'work_email'           => $email,
                                'mobile_no'            => $row['follower_primary_number'] ?? null,
                                'role_id'              => $role->id,
                                'password'             => Hash::make($tempPassword),
                                'password_setup_token' => $token,
                                'job_title'            => $row['follower_job_title'] ?? null,
                            ]);

                            // Password reset token
                            $frontendUrl = config('app.frontend_url');
                            DB::table('password_reset_tokens')->updateOrInsert(
                                ['email' => $email],
                                [
                                    'token'      => $hashedToken,
                                    'created_at' => Carbon::now(),
                                ]
                            );

                            // Default calendar
                            $this->createDefaultCalendar(
                                $follower,
                                $this->company->identifier,
                                $this->company->timezone_id
                            );

                            // Send set-password email
                            try {
                                $resetUrl = "{$frontendUrl}/reset-password?token={$token}&email=" . urlencode($follower->work_email);
                                Notification::route('mail', $follower->work_email)
                                    ->notify(new SendEmployeeSetPasswordNotification($resetUrl, $follower->first_name));
                            } catch (\Exception $e) {
                                Log::error('Failed to send employee notification', [
                                    'employee_id' => $follower->id,
                                    'email' => $email,
                                    'error' => $e->getMessage(),
                                ]);
                            }

                            // Sync with master
                            try {
                                app(MasterEmployeeSyncService::class)->syncEmployeeToMaster($follower, 'create');
                            } catch (\Exception $e) {
                                Log::error('Failed to sync employee to master', [
                                    'employee_id' => $follower->id,
                                    'error' => $e->getMessage(),
                                ]);
                            }
                        } catch (\Exception $e) {
                            Log::error('Failed to create follower employee', [
                                'email' => $email,
                                'error' => $e->getMessage(),
                            ]);
                            continue;
                        }
                    }

                    if ($follower && $follower->id) {
                        $followerIds[] = $follower->id;
                    }
                }
            }

            /** -----------------------------
             * PIPELINE / STAGE / STATUS / SOURCE
             * ----------------------------- */
            $pipeline = Pipline::on('tenant')->firstOrCreate(
                ['name' => $row['pipeline']],
                ['company_id' => $this->company->id]
            );

            $stage = OpportunityStage::on('tenant')->firstOrCreate(
                ['pipline_id' => $pipeline->id, 'name' => $row['stage']],
                ['is_contact_stage' => 0]
            );

            $status = OpportunityStatus::on('tenant')->firstOrCreate(['status' => $row['status']]);
            
            $source = null;
            if (!empty($row['source'])) {
                $source = LeadSource::on('tenant')->firstOrCreate(['name' => $row['source']]);
            }
            /** -----------------------------
             * INDUSTRY TYPE
             * ----------------------------- */
            $industryType = null;
            if (!empty($row['industry_type']) && $row['industry_type'] !== '-') {
                $industryType = IndustryType::on('tenant')->firstOrCreate(['name' => $row['industry_type']]);
            }

            /** -----------------------------
             * TAGS
             * ----------------------------- */
            $tagIds = [];
            if (!empty($row['tags']) && $row['tags'] !== '-') {
                foreach (explode(',', $row['tags']) as $tagName) {
                    $tag = Tag::on('tenant')->firstOrCreate(['name' => trim($tagName)]);
                    $tagIds[] = $tag->id;
                }
            }

            /** -----------------------------
             * OPPORTUNITY CREATION
             * ----------------------------- */
            $opportunity = Opportunity::on('tenant')->create([
                'contact_id'              => $contact->id,
                'email'                   => $contact->email,
                'phone_no'                => $this->formatPhone($row['contact_primary_number']),
                'opportunity_name'        => $row['opportunity_name'],
                'opportunity_stage_id'    => $stage->id,
                'opportunity_status_id'   => $status->id,
                'opportunity_value'       => $row['value'] ?? 0,
                'owner_id'                => $owner->id,
                'employee_id'             => null,
                'business_name'           => $row['business_name'] ?? null,
                'opportunity_source'      => $source ? $source->name : null,
                'source_id'               => $source ? $source->id : null,
                'order'                   => $row['order'] ?? 0,
                'pipline_id'              => $pipeline->id,
                'industry_type_id'        => $industryType?->id,
            ]);

            if (!empty($tagIds)) {
                $opportunity->tags()->sync($tagIds);
            }
            if (!empty($followerIds)) {
                $opportunity->followers()->sync($followerIds);
            }
        }
    }

    private function formatPhone($value)
    {
        return is_numeric($value)
            ? number_format($value, 0, '', '')
            : trim((string)$value);
    }

    public function rules(): array
    {
        return [
            '*.opportunity_name' => ['required', 'string', 'max:100'],
            '*.contact_email' => ['required', 'email', 'max:255'],
            '*.pipeline' => ['required', 'string', 'max:100'],
            '*.stage' => ['required', 'string', 'max:100'],
            '*.status' => ['required', 'string', 'max:100'],
            '*.source' => ['nullable', 'string', 'max:100'],
            '*.follower_primary_email' => ['nullable', 'email', 'max:255'],
            '*.value' => ['nullable', 'numeric', 'min:0'],
        ];
    }

    private function createDefaultCalendar($employee, $identifier, $timezone_id)
    {
        $timezone = $employee->timezone_id ?: $timezone_id;

        $firstName = strtolower(trim($employee->first_name ?? ''));
        $lastName  = strtolower(trim($employee->last_name ?? ''));
        $slug = $lastName ? "{$firstName}-{$lastName}" : $firstName;

        $customUrl = generateUniqueCalendarUrl($identifier, $slug);
        $calendarData = [
            'name' => trim(ucfirst(strtolower($employee->first_name ?? '')) . ' ' . ucfirst(strtolower($employee->last_name ?? ''))),
            'description' => "This is {$employee->first_name}" .
                (!empty($employee->last_name) ? " {$employee->last_name}" : '') . " default calendar",
            'team_member_id' => $employee->id,
            'custom_url' => $customUrl,
            'timezone_id' => $timezone,
            'meeting_duration' => '00:30:00',
            'slot_interval' => '00:30:00',
            'is_employee_default_calendar' => true,
            'weekly_availability' => [
                'Mon' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Tue' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Wed' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Thu' => [['start_time' => '10:00', 'end_time' => '20:00']],
                'Fri' => [['start_time' => '10:00', 'end_time' => '20:00']],
            ],
            'type' => 'personal',
        ];

        try {
            Calendar::on('tenant')->create($calendarData);
        } catch (\Exception $e) {
            Log::error('Failed to create default calendar during employee import', [
                'employee_id' => $employee->id,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
