<?php
 
namespace App\Http\Resources;
 
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
 
class EmployeeResource extends JsonResource
{
    protected $view;
   
    public function __construct($resource, $view = '')
    {
        parent::__construct($resource);
        $this->view = $view;
    }
   
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
       
        $lang = $request->get('lang', 'en');
        $appointmentCount = $request->get('appointment_count', false);
        $translate = $request->get('translation', false);
        $view = $request->get('view', 'detail');
        if ($view === 'dropdown') {
            return $this->transformDropdown($lang, $translate);
        }elseif($view === 'listEmailTemplate') {
            return $this->listEmailTemplate($lang, $translate);
        }

        if ($this->view == 'list') {
            // List view with translation
            return [
                "id" => $this->id,
                "username" => $translate ? DynamicTranslator::auto_translate($this->username, $lang) : $this->username,
                "first_name" => $translate ? DynamicTranslator::auto_translate($this->first_name, $lang) : $this->first_name,
                "last_name" => $translate ? DynamicTranslator::auto_translate($this->last_name, $lang) : $this->last_name,
                "work_email" => $this->work_email,
                "personal_email" => $this->personal_email,
                "mobile_no" => $this->mobile_no,
                "work_phone_no" => $this->work_phone_no,
                "country_id" => $this->country_id,
                "state_id" => $this->state_id,
                "city_id" => $this->city_id,
                "address" => $this->address != null ? DynamicTranslator::auto_translate($this->address, $lang) : '',
                "employee_id" => $this->employee_id,
                "profile_picture" => $this->profile_picture,
                "date_of_birth" => $this->date_of_birth,
                "job_title" => $this->job_title != null ? DynamicTranslator::auto_translate($this->job_title, $lang) : '',
                "role_id" => $this->role_id,
                "permissions" => $this->permissions,
                "salary_type" => $this->salary_type,
                "current_pay" => $this->current_pay,
                "salary_effective_date" => $this->salary_effective_date,
                "emergency_first_name" => $this->emergency_first_name != null ? DynamicTranslator::auto_translate($this->emergency_first_name, $lang) : '',
                "emergency_last_name" => $this->emergency_last_name != null ? DynamicTranslator::auto_translate($this->emergency_last_name, $lang) : '',
                "emergency_relationship" => $this->emergency_relationship != null ? DynamicTranslator::auto_translate($this->emergency_relationship, $lang) : '',
                "emergency_email" => $this->emergency_email,
                "emergency_mobile_no" => $this->emergency_mobile_no,
                "is_active" => $this->is_active,
               
                // Add related data with translation support
                "role_name" => $this->relationLoaded('role') && $this->role
                    ? DynamicTranslator::auto_translate($this->role->name, $lang)
                    : '',
                   
                "country_name" => $this->relationLoaded('country') && $this->country
                    ? DynamicTranslator::auto_translate($this->country->name, $lang)
                    : '',
                   
                "state_name" => $this->relationLoaded('state') && $this->state
                    ? DynamicTranslator::auto_translate($this->state->name, $lang)
                    : '',
                   
                "city_name" => $this->relationLoaded('city') && $this->city
                    ? DynamicTranslator::auto_translate($this->city->name, $lang)
                    : '',
                   
                // Formatted dates
                "formatted_date_of_birth" => $this->date_of_birth
                    ? refactorDateTimezone($this->date_of_birth, 'M d, Y')
                    : null,
                   
                "formatted_salary_effective_date" => $this->salary_effective_date
                    ? refactorDateTimezone($this->salary_effective_date, 'M d, Y')
                    : null,
                   
                "created_at" => $this->created_at ? refactorDateTimezone($this->created_at, 'M d, Y h:i a') : null,
                "updated_at" => $this->updated_at ? refactorDateTimezone($this->updated_at, 'M d, Y h:i a') : null,
               
                // Add is_sales_agent and is_supervisor if they exist
                "is_sales_agent" => property_exists($this, 'is_sales_agent') ? $this->is_sales_agent : null,
                "is_supervisor" => property_exists($this, 'is_supervisor') ? $this->is_supervisor : null,
                "opportunity_listing_settings" => $this->opportunity_listing_settings,
            ];
        } 
        elseif($this->view == 'bussinessprofilelist'){
 return [
                "id" => $this->id,
                "username" => $this->username,
                "first_name" => DynamicTranslator::auto_translate($this->first_name, $lang),
                "last_name" => $this->last_name != null ? DynamicTranslator::auto_translate($this->last_name, $lang) : '',
                "work_email" => $this->work_email,
                // "personal_email" => $this->personal_email,
                "mobile_no" => $this->mobile_no,
                // "work_phone_no" => $this->work_phone_no,
                "country_id" => $this->country_id,
                "state_id" => $this->state_id,
                "city_id" => $this->city_id,
                // "calendar_appointments_count" => $appointmentCount ? $this->appointments->count() : 0,
                // "address" => $this->address != null ? DynamicTranslator::auto_translate($this->address, $lang) : '',
                // "employee_id" => $this->employee_id,
                "profile_picture" => $this->profile_picture,
                // "date_of_birth" => $this->date_of_birth,
                "job_title" => $this->job_title != null ? DynamicTranslator::auto_translate($this->job_title, $lang) : '',
                // "role_id" => $this->role_id,
                // "calendar_appointments_count" => $appointmentCount ? $this->appointments->count() : 0,
                // "permissions" => $this->permissions,
                // "salary_type" => $this->salary_type,
                // "current_pay" => $this->current_pay,
                // "salary_effective_date" => $this->salary_effective_date,
                // "emergency_first_name" => $this->emergency_first_name != null ? DynamicTranslator::auto_translate($this->emergency_first_name, $lang) : '',
                // "emergency_last_name" => $this->emergency_last_name != null ? DynamicTranslator::auto_translate($this->emergency_last_name, $lang) : '',
                // "emergency_relationship" => $this->emergency_relationship != null ? DynamicTranslator::auto_translate($this->emergency_relationship, $lang) : '',
                // "emergency_email" => $this->emergency_email,
                // "emergency_mobile_no" => $this->emergency_mobile_no,
                // "is_active" => $this->is_active,
               
                // Formatted dates
                // "formatted_date_of_birth" => $this->date_of_birth
                //     ? refactorDateTimezone($this->date_of_birth, 'M d, Y')
                //     : null,
                   
                // "formatted_salary_effective_date" => $this->salary_effective_date
                //     ? refactorDateTimezone($this->salary_effective_date, 'M d, Y')
                //     : null,
                   
                // "created_at" => $this->created_at,
                // "updated_at" => $this->updated_at,
               
                // // Add is_sales_agent and is_supervisor if they exist
                // "is_sales_agent" => property_exists($this, 'is_sales_agent') ? $this->is_sales_agent : null,
                // "is_supervisor" => property_exists($this, 'is_supervisor') ? $this->is_supervisor : null,
               
                // Related resources with conditional loading and translation
                // "role" => $this->whenLoaded('role', function () use ($lang) {
                //     return $this->role ? [
                //         'id' => $this->role->id,
                //         'name' => DynamicTranslator::auto_translate($this->role->name, $lang),
                //         'slug' => $this->role->slug,
                //     ] : null;
                // }),
               
                // "country" => $this->whenLoaded('country', function () use ($lang) {
                //     return $this->country ? [
                //         'id' => $this->country->id,
                //         'name' => DynamicTranslator::auto_translate($this->country->name, $lang),
                //         'code' => $this->country->code,
                //     ] : null;
                // }),
               
                // "state" => $this->whenLoaded('state', function () use ($lang) {
                //     return $this->state ? [
                //         'id' => $this->state->id,
                //         'name' => DynamicTranslator::auto_translate($this->state->name, $lang),
                //         'code' => $this->state->code,
                //     ] : null;
                // }),
               
                // "city" => $this->whenLoaded('city', function () use ($lang) {
                //     return $this->city ? [
                //         'id' => $this->city->id,
                //         'name' => DynamicTranslator::auto_translate($this->city->name, $lang),
                //     ] : null;
                // }),
               
                // "calendar" => $this->whenLoaded('calendar', function () {
                //     return $this->calendar ? new CalendarResource($this->calendar) : null;
                // }),
               
                // "language" => $this->whenLoaded('language', function () use ($lang) {
                //     return $this->language ? [
                //         'id' => $this->language->id,
                //         'name' => DynamicTranslator::auto_translate($this->language->name, $lang),
                //         'code' => $this->language->code,
                //     ] : null;
                // }),
            ];
        }
            else {
            // Detailed view with translation
            return [
                "id" => $this->id,
                "username" => $this->username,
                "first_name" => DynamicTranslator::auto_translate($this->first_name, $lang),
                "last_name" => $this->last_name != null ? DynamicTranslator::auto_translate($this->last_name, $lang) : '',
                "work_email" => $this->work_email,
                "personal_email" => $this->personal_email,
                "mobile_no" => $this->mobile_no,
                "work_phone_no" => $this->work_phone_no,
                "country_id" => $this->country_id,
                "state_id" => $this->state_id,
                "city_id" => $this->city_id,
                "calendar_appointments_count" => $appointmentCount ? $this->appointments->count() : 0,
                "address" => $this->address != null ? DynamicTranslator::auto_translate($this->address, $lang) : '',
                "employee_id" => $this->employee_id,
                "profile_picture" => $this->profile_picture,
                "date_of_birth" => $this->date_of_birth,
                "job_title" => $this->job_title != null ? DynamicTranslator::auto_translate($this->job_title, $lang) : '',
                "role_id" => $this->role_id,
                "calendar_appointments_count" => $appointmentCount ? $this->appointments->count() : 0,
                "permissions" => $this->permissions,
                "salary_type" => $this->salary_type,
                "current_pay" => $this->current_pay,
                "salary_effective_date" => $this->salary_effective_date,
                "emergency_first_name" => $this->emergency_first_name != null ? DynamicTranslator::auto_translate($this->emergency_first_name, $lang) : '',
                "emergency_last_name" => $this->emergency_last_name != null ? DynamicTranslator::auto_translate($this->emergency_last_name, $lang) : '',
                "emergency_relationship" => $this->emergency_relationship != null ? DynamicTranslator::auto_translate($this->emergency_relationship, $lang) : '',
                "emergency_email" => $this->emergency_email,
                "emergency_mobile_no" => $this->emergency_mobile_no,
                "is_active" => $this->is_active,
               
                // Formatted dates
                "formatted_date_of_birth" => $this->date_of_birth
                    ? refactorDateTimezone($this->date_of_birth, 'M d, Y')
                    : null,
                   
                "formatted_salary_effective_date" => $this->salary_effective_date
                    ? refactorDateTimezone($this->salary_effective_date, 'M d, Y')
                    : null,
                   
                "created_at" => $this->created_at,
                "updated_at" => $this->updated_at,
               
                // Add is_sales_agent and is_supervisor if they exist
                "is_sales_agent" => property_exists($this, 'is_sales_agent') ? $this->is_sales_agent : null,
                "is_supervisor" => property_exists($this, 'is_supervisor') ? $this->is_supervisor : null,
               
                // Related resources with conditional loading and translation
                "role" => $this->whenLoaded('role', function () use ($lang) {
                    return $this->role ? [
                        'id' => $this->role->id,
                        'name' => DynamicTranslator::auto_translate($this->role->name, $lang),
                        'slug' => $this->role->slug,
                    ] : null;
                }),
               
                "country" => $this->whenLoaded('country', function () use ($lang) {
                    return $this->country ? [
                        'id' => $this->country->id,
                        'name' => DynamicTranslator::auto_translate($this->country->name, $lang),
                        'code' => $this->country->code,
                    ] : null;
                }),
               
                "state" => $this->whenLoaded('state', function () use ($lang) {
                    return $this->state ? [
                        'id' => $this->state->id,
                        'name' => DynamicTranslator::auto_translate($this->state->name, $lang),
                        'code' => $this->state->code,
                    ] : null;
                }),
               
                "city" => $this->whenLoaded('city', function () use ($lang) {
                    return $this->city ? [
                        'id' => $this->city->id,
                        'name' => DynamicTranslator::auto_translate($this->city->name, $lang),
                    ] : null;
                }),
               
                "calendar" => $this->whenLoaded('calendar', function () {
                    return $this->calendar ? new CalendarResource($this->calendar) : null;
                }),
               
                "language" => $this->whenLoaded('language', function () use ($lang) {
                    return $this->language ? [
                        'id' => $this->language->id,
                        'name' => DynamicTranslator::auto_translate($this->language->name, $lang),
                        'code' => $this->language->code,
                    ] : null;
                }),
            ];
        }
    }

    private function transformDropdown(string $lang, bool $translate): array
    {
        $firstName = $this->first_name ?? '';
        $lastName = $this->last_name ?? '';

        // Build full name
        $fullName = trim("{$firstName} {$lastName}");

        // Translate if needed
        if ($translate && $fullName && $lang !== 'en') {
            $fullName = DynamicTranslator::auto_translate($fullName, $lang);
        }

        return [
            'id' => $this->id,
            'name' => $fullName,
        ];
    }
    private function listEmailTemplate(string $lang, bool $translate): array
    {
        $firstName = $this->first_name ?? '';
        $lastName = $this->last_name ?? '';

        // Build full name
        $fullName = trim("{$firstName} {$lastName}");

        // Translate if needed
        if ($translate && $fullName && $lang !== 'en') {
            $fullName = DynamicTranslator::auto_translate($fullName, $lang);
        }

        return [
            'id' => $this->id,
            'first_name' => $fullName,
            // 'email' => $this->work_email,
        ];
    }
}