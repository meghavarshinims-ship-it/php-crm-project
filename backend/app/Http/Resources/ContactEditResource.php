<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class ContactEditResource extends JsonResource
{
    protected string $lang;

    public function __construct($resource, string $lang = 'en')
    {
        parent::__construct($resource);
        $this->lang = $lang;
    }

    public function toArray(Request $request): array
    {
        $t = fn ($value) =>
            $value && $this->lang !== 'en'
                ? DynamicTranslator::auto_translate($value, $this->lang)
                : $value;

        return [
            // ================= BASIC INFO =================
            'id' => $this->id,
            'first_name' => $t($this->first_name),
            'last_name'  => $t($this->last_name),
            'profile'    => $this->profile,

            // ================= CONTACT =================
            'phone_no' => $this->phone_no,
            'phone_number_country_code' => $this->phone_number_country_code,
            'home_phone_no' => $this->home_phone_no,
            'home_phone_number_country_code' => $this->home_phone_number_country_code,
            'email' => $this->email,
            'business_email' => $this->business_email,
            'documents' => $this->documents,
            'is_email_verified' => (int) $this->is_email_verified,
            'is_business_email_verified' => (int) $this->is_business_email_verified,

            // ================= OWNERSHIP =================
            'owner_id' => $this->owner_id,
            'followers' => $this->followers->pluck('id'),

            // ================= TAGS =================
            'tags' => $this->tags->map(fn ($tag) => [
                'id' => $tag->id,
                'name' => $t($tag->name),
            ]),

            // ================= SOURCE =================
            'source_url' => $this->utm_url,
            'source_detail' => $this->source_details
                ? [
                    'id' => $this->source_details->id,
                    'name' => $t($this->source_details->name),
                ]
                : null,

            // ================= HOME / BUYER =================
            'home_budget' => $this->home_budget,
            'home_type' => $this->home_type,
            'intend_to_buy' => $this->intend_to_buy,
            'homeRequirements' => $this->homeRequirements->pluck('id'),

            'employer_name' => $this->employer_name,
            'job_title' => $t($this->job_title),
            'industry' => $t($this->industry),
            'business_name' => $t($this->business_name),

            // ================= SOCIAL =================
            'social_reference' => $this->social_reference,
            'linkedin_url' => $this->linkedin_url,
            'facebook_url' => $this->facebook_url,
            'instagram_url' => $this->instagram_url,

            // ================= DATES =================
            'dob' => $this->dob,
            'estimated_move_in' => $this->estimated_move_in,
            'first_contact_date' => $this->first_contact_date,
            'second_contact_date' => $this->second_contact_date,

            // ================= LOCATION =================
            'country_id' => $this->country_id,
            'state_id' => $this->state_id,
            'city_id' => $this->city_id,
            'zip_code' => $this->zip_code,

            // ================= DND =================
            'dnd_call' => (int) $this->dnd_call,
            'dnd_mail' => (int) $this->dnd_mail,
            'dnd_sms' => (int) $this->dnd_sms,
            'dnd_whatsapp' => (int) $this->dnd_whatsapp,

            // ================= SECONDARY CONTACT =================
            'secondaryContact' => $this->secondaryContact
                ? [
                    'first_name' => $this->secondaryContact->first_name,
                    'last_name' => $this->secondaryContact->last_name,
                    'email' => $this->secondaryContact->email,
                    'mobile_no' => $this->secondaryContact->mobile_no,
                    'relationship' => $this->secondaryContact->relationship,
                ]
                : null,

            // ================= REALTOR =================
            'realtorInfo' => $this->realtorInfo
                ? [
                    'first_name' => $this->realtorInfo->first_name,
                    'last_name' => $this->realtorInfo->last_name,
                    'email' => $this->realtorInfo->email,
                    'phone_no' => $this->realtorInfo->phone_no,
                    'brokerage' => $this->realtorInfo->brokerage,
                    'comment' => $this->realtorInfo->comment,
                ]
                : null,

            // ================= MISC =================
            'description' => $t($this->description),
            'special_instruction' => $t($this->special_instruction),
            'no_of_people' => $this->no_of_people,
            'no_of_children' => $this->no_of_children,
            'currently_renting' => $this->currently_renting,
        ];
    }
}
