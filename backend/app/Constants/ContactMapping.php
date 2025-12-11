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

  public static function getDynamicFields()
{


    $parentCompanyDetails = getUserParentCompanyDetails();
 

    if (empty($parentCompanyDetails) || empty($parentCompanyDetails->crm_type)) {
        return self::STATIC_FIELDS;
    }

    if ($parentCompanyDetails->crm_type === 'homeBuilder') {
        return array_merge(self::STATIC_FIELDS, [
            'home_phone_no' => 'Secondary Phone Number',
             'secondary_email' => 'Secondary Contact Email',
            'secondary_first_name' => 'Secondary Contact First Name',
            'secondary_last_name' => 'Secondary Contact Last Name',
            'secondary_relationship' => 'Secondary Contact Relationship',
            'secondary_mobile_no' => 'Secondary Contact Mobile No',
           
        ]);
    }

    return self::STATIC_FIELDS;
}

}