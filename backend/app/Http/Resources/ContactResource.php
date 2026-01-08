<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;
class ContactResource extends JsonResource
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
        $translate = $request->get('translation', false);
        $view = $request->get('view', 'detail');
        if($view == 'contact_list'){
            return [
                "id" => $this->id,
                "first_name" => $translate
                    ? DynamicTranslator::auto_translate($this->first_name, $lang)
                    : $this->first_name,
                "last_name" => $translate && $this->last_name
                    ? DynamicTranslator::auto_translate($this->last_name, $lang) 
                    : ($this->last_name ?? ''),
                "phone_no" => $this->phone_no,
                "profile" => $this->profile, // This uses the getProfileAttribute() accessor
                "created_at" => $this->created_at,
                "updated_at" => $this->updated_at,
                "last_contacted_at" => $this->last_contacted_at,
                "agent" => $this->agent ? [
                    "id" => $this->agent->id,
                    "first_name" => $translate 
                        ? DynamicTranslator::auto_translate($this->agent->first_name, $lang)
                        : $this->agent->first_name,
                    "profile_picture" => $this->agent->profile_picture 
                        ? url($this->agent->profile_picture)
                        : null,
                ] : null,
                "owner" => $this->owner ? [
                    "id" => $this->owner->id,
                    "first_name" => $translate 
                        ? DynamicTranslator::auto_translate($this->owner->first_name, $lang)
                        : $this->owner->first_name,
                    "profile_picture" => $this->owner->profile_picture 
                        ? url($this->owner->profile_picture)
                        : null,
                ] : null,
                "tags" => $this->whenLoaded('tags', function() {
                    return $this->tags->map(fn($tag) => [
                        'id' => $tag->id,
                        'name' => $tag->name
                    ]);
                }),
            ];
        }
         if($this->view =='list'){
            $agent =new EmployeeResource($this->agent);
            $agent = !empty($agent->first_name)?$agent->first_name:'';
            $owner = new EmployeeResource($this->owner);
            $owner = !empty($owner->first_name)?$owner->first_name:'';
            return [
            "id" => $this->id,
            "first_name" => DynamicTranslator::auto_translate($this->first_name,$lang),
            "last_name" => $this->last_name!=null?DynamicTranslator::auto_translate($this->last_name,$lang) : '',
            "gender" => $this->gender,
            "nick_name" => $this->nick_name!=null?DynamicTranslator::auto_translate($this->nick_name,$lang) : '',
            "email" => $this->email,
            "phone_no" => $this->phone_no,
            "profile" => $this->profile,
            "home_phone_no" => $this->home_phone_no,
            "agent" => new EmployeeResource(
                $this->agent
            ),
            "owner" => new EmployeeResource(
                $this->owner
            ),
            'tags' => TagResource::collection(
                $this->tags
            ),
            "created_at" => $this->created_at ? DynamicTranslator::auto_translate(refactorDateTimezone($this->created_at, 'M d, Y h:i a') , $lang): null,
            "updated_at" => $this->updated_at,
            "last_contacted_at" => $this->last_contacted_at,
            "formatted_last_contacted_at" => $this->last_contacted_at 
                ? refactorDateTimezone($this->last_contacted_at, 'M d, Y h:i a') 
                : null,
            "formatted_agent_assign_date" => $this->agent_assign_date 
                ? refactorDateTimezone($this->agent_assign_date, 'M d, Y') 
                : null,

            "formatted_created_at" => $this->created_at 
                ? DynamicTranslator::auto_translate(refactorDateTimezone($this->created_at, 'M d, Y h:i a') , $lang)    
                : null,

            "formatted_updated_at" => $this->updated_at 
                ? refactorDateTimezone($this->updated_at, 'M d, Y') 
                : null,
                  "owner" => DynamicTranslator::auto_translate($owner,$lang),
                  "source_url" => $this->utm_url,
                  "latitude" => $this->latitude,
                  "longitude" => $this->longitude,
                  "geo_status" => $this->geo_status,
                  "custom_fields" => $this->custom_fields,
            ];
            
        } else {
            return [
            "id" => $this->id,
            "first_name" => $translate && $this->first_name
                                ? DynamicTranslator::auto_translate($this->first_name, $lang)
                                : ($this->first_name ?? ''),
            "last_name" => $translate && $this->last_name
                                ? DynamicTranslator::auto_translate($this->last_name, $lang)
                                : ($this->last_name ?? ''),
            "gender" => $this->gender,
            "nick_name" => $this->nick_name!=null?$this->nick_name:'',
            "email" => $this->email,
            "phone_no" => $this->phone_no,
            "home_phone_no" => $this->home_phone_no,
            "address" => $this->address,
            "office_no" => $this->office_no,
            "city_id" => $this->city_id,
            "country_id" => $this->country_id,
            "state_id" => $this->state_id,
            "timezone_id" => $this->timezone_id,
            "zip_code" => $this->zip_code,
            "price_range_id" => $this->price_range_id,
            "financial_fit" => $this->financial_fit,
            "dob" => $this->dob,
            "profile" => $this->profile,
            "status" => $this->status,
            "sell_through" => $this->sell_through,
            "lease_through" => $this->lease_through,
            "description" => $this->description,
            "home_type" => $this->home_type,
            // "social_reference_id" => $this->social_reference_id,
            "social_reference" => $this->social_reference,
            "business_name" => $this->business_name,
            "industry" => $this->industry,
            "company_size" => $this->company_size,
            "project_deadline" => $this->project_deadline,
            "bedrooms" => $this->bedrooms,
            "job_title" => $this->job_title,
            "facebook_url" => $this->facebook_url,
            "instagram_url" => $this->instagram_url,
            "linkedin_url" => $this->linkedin_url,
            "estimated_move_in" => $this->estimated_move_in,
            "additional_information" => $this->additional_information,
            "no_of_people" => $this->no_of_people,
            "business_email" => $this->business_email,
            "is_email_subscribed" => $this->is_email_subscribed,
            "is_message_subscribed" => $this->is_message_subscribed,
            "business_name" => $this->business_name,
            "first_contact_date" => $this->first_contact_date,
            "second_contact_date" => $this->second_contact_date,
            "currently_renting" => $this->currently_renting,
            "no_of_children" => $this->no_of_children,
            'documents' => $this->documents,
            "pipline_id" => $this->pipline_id, 
            "dnd_whatsapp" => (int)$this->dnd_whatsapp,
            "dnd_sms" => (int)$this->dnd_sms,
            "dnd_call" => (int)$this->dnd_call,
            "dnd_mail" => (int)$this->dnd_mail,
            "priority" => $this->priority,
            "agent_id" => $this->agent_id,
            "agent_assign_date" => $this->agent_assign_date,
            "home_budget" => $this->home_budget,
            "intend_to_buy" => $this->intend_to_buy,
            "employer_name" => $this->employer_name,
            "owner_id" => $this->owner_id,
            "special_instruction" => $this->special_instruction,
            "created_at" => $this->created_at,
            "updated_at" => $this->updated_at,
            "last_contacted_at" => $this->last_contacted_at,
            "formatted_last_contacted_at" => $this->last_contacted_at 
                ? DynamicTranslator::auto_translate(refactorDateTimezone($this->last_contacted_at, 'M d, Y h:i a'), $lang)
                : null,
            "formatted_agent_assign_date" => $this->agent_assign_date 
                ? refactorDateTimezone($this->agent_assign_date, 'M d, Y') 
                : null,

            "formatted_created_at" => $this->created_at 
                ? DynamicTranslator::auto_translate(refactorDateTimezone($this->created_at, 'M d, Y h:i a'), $lang)
                : null,

            "formatted_updated_at" => $this->updated_at 
                ? refactorDateTimezone($this->updated_at, 'M d, Y') 
                : null,
            "phone_number_country_code" => $this->phone_number_country_code,
            "home_phone_number_country_code" => $this->home_phone_number_country_code,
            "is_email_verified" => $this->is_email_verified,
            "is_business_email_verified" => $this->is_business_email_verified,
            "source" => $this->source,
            "source_detail" => $this->source_details
                ? [
                    "id" => $this->source_details?->id,
                    "name" => $this->source_details?->name,
                    "status" => $this->source_details?->status,
                ]
                : null,
                
           "agent" => new EmployeeResource(
                $this->agent
            ),
            "owner" => new EmployeeResource(
                $this->owner
            ),
            "pipline" => new PiplineResource(
                $this->pipline
            ),
            // "socialReference" => new SocialReferenceResource(
            //     $this->socialReference
            // ),
            "secondaryContact" => new SecondaryContactResource(
                $this->secondaryContact
            ),
            "realtorInfo" => new RealtorInfoResource(
                $this->realtorInfo
            ),
            "city" => new CityResource(
                $this->city
            ),
            "country" => new CountryResource(
                $this->country
            ),
            "state" => new StateResource(
                $this->state
            ),
            
            "timezone" => isset($this->timezone) ? new TimezoneResource(
                $this->timezone
            ) : null,
            "priceRange" => new PriceRangeResource(
                $this->priceRange
            ),
            'cities' => CityResource::collection(
                $this->cities_data
            ),
            'homeRequirements' => HomeRequirementResource::collection(
                $this->homeRequirements
            ),
            'tags' => TagResource::collection(
                $this->tags
            ),
            "communities" => CommunityResource::collection(
                $this->communities
            ),
            'followers' => EmployeeResource::collection(
                $this->followers
            ),
            "regions" => RegionResource::collection(
                $this->regions
            ),
            "homeDesigns" => HomeDesignResource::collection(
                $this->homeDesigns
            ),
            "source_url" => $this->utm_url,
            "latitude" => $this->latitude,
            "longitude" => $this->longitude,
            "geo_status" => $this->geo_status,
            "custom_fields" => $this->custom_fields,
        ];
        
        }
    }
}
