<?php
namespace App\Constants;



class ContactMapping
{
    public const STATIC_FIELDS = [
        'first_name' => 'First Name',
        'last_name'  => 'Last Name',
        'gender'     => 'Gender',
        'dob'        => 'Date Of Birth',
        'email'      => 'Email',
        'phone_no'   => 'Primary Phone Number',
      
        'country'    => 'Country',
        'state'      => 'State',
        'city'       => 'City',
        'zip_code'   => 'Zip Code',
        'address'    => 'Address',

        
        'tags'       => 'Tags',
        'source'     => 'Source',
        'followers'  => 'Followers',
       

        'business_email' =>'Secondary Email',
        'job_title' => 'Job Title',
        'industry' => 'Industry',
        'business_name' => 'Business Name',

        'facebook_url' => 'Facebook URL',
        'instagram_url' => 'Instagram URL',
        'linkedin_url' => 'Linkedin URL',
        'home_budget' => 'Project Budject',
        'first_contact_date' => 'First Contact Date',
        'second_contact_date' => 'Second Contact Date'


    ];

    public static function getDynamicFields($filterType = null)
    {
        $parentCompanyDetails = getUserParentCompanyDetails();

        $fields = self::STATIC_FIELDS;
        
        if ($filterType === 'date') {
            $fields = [
                'dob' => 'Date Of Birth',
                'first_contact_date' => 'First Contact Date',
                'second_contact_date' => 'Second Contact Date'
            ];
        } else {
            if (!empty($parentCompanyDetails) && $parentCompanyDetails->crm_type === 'homeBuilder') {
                $fields = array_merge($fields, [
                    'home_phone_no' => 'Secondary Phone Number',
                    'secondary_email' => 'Secondary Contact Email',
                    'secondary_first_name' => 'Secondary Contact First Name',
                    'secondary_last_name' => 'Secondary Contact Last Name',
                    'secondary_relationship' => 'Secondary Contact Relationship',
                    'secondary_mobile_no' => 'Secondary Contact Mobile No',
                ]);
            }
        }

        // Fetch custom folder fields from database
        try {
            $customFieldsQuery = \App\Models\Tenant\Customfields\CustomFolderField::whereHas('customFolder', function ($q) {
                $q->where('type', \App\Enums\CustomFolderType::CONTACT);
            });
            
            if ($filterType === 'date') {
                $customFieldsQuery->where('fields->input_type', 'date_picker');
            }

            $customFields = $customFieldsQuery->get();

            foreach ($customFields as $field) {
                $fields[$field->key] = $field->label;
            }
        } catch (\Exception $e) {
            // Log or ignore if table/tenant not loaded
        }

        return $fields;
    }

}