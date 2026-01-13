<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\Customfields\CustomFolder;
use App\Enums\CustomFolderType;
use App\Models\Tenant\Customfields\CustomFolderField;
use Illuminate\Support\Facades\Schema;

class CustomFolderSeeder extends Seeder
{
    public function run(): void
    {
        Schema::disableForeignKeyConstraints();
        CustomFolderField::truncate();
        CustomFolder::truncate();
        Schema::enableForeignKeyConstraints();

        $folders = [
            [
                'key' => 'overview',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'collapsed' => false,
                    'industry_type' => [],
                    'labels' => [
                        'homeBuilder' => 'Buyer Overview',
                        'default' => 'Contact Overview',
                    ],
                ],
            ],
            [
                'key' => 'general_information',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'label' => 'General Information',
                    'collapsed' => true,
                    'industry_type' => [],
                ],
            ],
            [
                'key' => 'additional_information',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'label' => 'Additional Information',
                    'collapsed' => true,
                    'industry_type' => ['homeBuilder'],
                    'condition' => [
                        'industry' => ['homeBuilder'],
                    ],
                ],
            ],
            [
                'key' => 'realtor_details',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'label' => 'Realtor Details',
                    'collapsed' => true,
                    'industry_type' => ['homeBuilder'],
                ],
            ],
            [
                'key' => 'opportunity_buyer_details',
                'type' => CustomFolderType::OPPORTUNITY,
                'deletable' => false,
                'fields' => [
                    'collapsed' => false,
                    'industry_type' => [],
                    'labels' => [
                        'homeBuilder' => 'Buyer Details',
                        'default' => 'Contact Details',
                    ],
                ],
            ],
            [
                'key' => 'opportunity_details',
                'type' => CustomFolderType::OPPORTUNITY,
                'deletable' => false,
                'fields' => [
                    'label' => 'Opportunity Details',
                    'collapsed' => false,
                    'industry_type' => [],
                ],
            ],
        ];

        foreach ($folders as $folder) {
            CustomFolder::updateOrCreate(
                ['key' => $folder['key'], 'type' => $folder['type']],
                $folder
            );
        }

        $overviewkey = [
            // --- OVERVIEW FOLDER ---
            [
                'custom_folder_key' => 'overview',
                'key' => 'first_name',
                'label' => 'First Name',
                'fields' => ["label" => "First Name", "input_type" => "text", "placeholder" => "Enter first name", "required" => true, "value" => "", "industry_type" => []],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'last_name',
                'label' => 'Last Name',
                'fields' => ["label" => "Last Name", "input_type" => "text", "placeholder" => "Enter last name", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'tags',
                'label' => 'Tags',
                'fields' => ["label" => "Tags", "input_type" => "select", "selection_type" => "multiple", "placeholder" => "Select tags", "options" => [], "api_url" => "/tags", "required" => false, "value" => [], "industry_type" => []],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'phone_no',
                'label' => 'Phone No',
                'fields' => ["label" => "Phone No", "input_type" => "phone", "placeholder" => "Enter primary number", "country_code" => "country_code", "required" => ["required_without"=>"email"], "value" => "", "industry_type" => []],
                'sort_order' => 4,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'home_phone_no',
                'label' => 'Secondary No',
                'fields' => ["label" => "Secondary No", "input_type" => "phone", "placeholder" => "Enter secondary number", "country_code" => "country_code", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 5,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'email',
                'label' => 'Primary Email',
                'fields' => ["label" => "Primary Email", "input_type" => "email", "placeholder" => "Enter email address", "required" => ["required_without"=>"phone_no"], "value" => "", "verification" => ['api_url' => '/check-email'], "industry_type" => []],
                'sort_order' => 6,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'source_id',
                'label' => 'Source',
                'fields' => ["label" => "Source", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select source", "options" => [], "api_url" => "/lead-sources", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 7,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'source_url',
                'label' => 'Source URL',
                'fields' => ["label" => "Source URL", "input_type" => "url", "placeholder" => "Enter source URL", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 8,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'address',
                'label' => 'Address',
                'fields' => ["label" => "Address", "input_type" => "text", "placeholder" => "enter valid address", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 9,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'owner_id',
                'label' => 'Owner',
                'fields' => ["label" => "Owner (Assigned To)", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select owner", "options" => [], "api_url" => "/employees", "required" => true, "value" => "", "industry_type" => []],
                'sort_order' => 10,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'followers',
                'label' => 'Followers',
                'fields' => ["label" => "Followers", "input_type" => "select", "selection_type" => "multiple", "placeholder" => "Select followers", "options" => [], "api_url" => "/employees", "required" => false, "value" => [], "industry_type" => []],
                'sort_order' => 11,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'business_email',
                'label' => 'Secondary Email',
                'fields' => ["label" => "Secondary Email", "input_type" => "email", "placeholder" => "Enter secondary email", "required" => false, "value" => "", "verification" => ['api_url' => '/check-email'], "industry_type" => []],
                'sort_order' => 12,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'home_budget',
                'label' => 'Project Budget',
                'fields' => ["label" => "Project Budget", "input_type" => "text", "placeholder" => "Enter project budget", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 13,
                'deletable' => false,
            ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'preferredArea',
            //     'label' => 'Preferred Area',
            //     'fields' => ["label" => "Preferred Area", "input_type" => "text", "placeholder" => "Enter preferred area", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 14,
            //     'deletable' => false,
            // ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'home_type',
                'label' => 'Home Type',
                'fields' => ["label" => "Home Type", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select home type", "options" => [], "api_url" => '/custom-folders/home-types', "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 15,
                'deletable' => false,
            ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'knowAboutUs',
            //     'label' => 'How did you hear about us',
            //     'fields' => ["label" => "How did you hear about us", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select an option", "options" => ["Online Search", "Social Media", "Friend/Family", "Advertisement", "Other"], "api_url" => null, "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 16,
            //     'deletable' => false,
            // ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'intend_to_buy',
                'label' => 'Intend to Buy',
                'fields' => ["label" => "Intend to Buy", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select intend to buy", "options" => ["Immediately", "Within 3 months", "3-6 months", "6-12 months", "More than 1 year"], "api_url" => null, "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 17,
                'deletable' => false,
            ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'homeRequirement',
            //     'label' => 'Home Requirement',
            //     'fields' => ["label" => "Home Requirement", "input_type" => "textarea", "placeholder" => "Enter home requirement", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 18,
            //     'deletable' => false,
            // ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'employer_name',
                'label' => 'Company Name',
                'fields' => ["label" => "Company Name", "input_type" => "text", "placeholder" => "Enter company name", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 19,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'job_title',
                'label' => 'Job Title',
                'fields' => ["label" => "Job Title", "input_type" => "text", "placeholder" => "Enter job title", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 20,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'gender',
                'label' => 'Gender',
                'fields' => ["label" => "Gender", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select gender", "options" => ["Male", "Female", "Other"], "api_url" => null, "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 21,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'business_name',
                'label' => 'Business Name',
                'fields' => ["label" => "Business Name", "input_type" => "text", "placeholder" => "Enter business name", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 22,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'industry',
                'label' => 'Industry',
                'fields' => ["label" => "Industry", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select industry", "options" => [], "api_url" => "/industries", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 23,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'linkedin_url',
                'label' => 'LinkedIn URL',
                'fields' => ["label" => "LinkedIn URL", "input_type" => "url", "placeholder" => "Enter LinkedIn URL", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 24,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'facebook_url',
                'label' => 'Facebook URL',
                'fields' => ["label" => "Facebook URL", "input_type" => "url", "placeholder" => "Enter Facebook URL", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 25,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'instagram_url',
                'label' => 'Instagram URL',
                'fields' => ["label" => "Instagram URL", "input_type" => "url", "placeholder" => "Enter Instagram URL", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 26,
                'deletable' => false,
            ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'secondaryName',
            //     'label' => 'Secondary Name',
            //     'fields' => ["label" => "Secondary Name", "input_type" => "text", "placeholder" => "Enter secondary name", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 27,
            //     'deletable' => false,
            // ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'secondaryContactNo',
            //     'label' => 'Secondary Contact No',
            //     'fields' => ["label" => "Secondary Contact No", "input_type" => "text", "placeholder" => "Enter secondary contact number", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 28,
            //     'deletable' => false,
            // ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'secondaryEmail',
            //     'label' => 'Secondary Email',
            //     'fields' => ["label" => "Secondary Email", "input_type" => "email", "placeholder" => "Enter secondary email", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 29,
            //     'deletable' => false,
            // ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'relationship',
            //     'label' => 'Relationship',
            //     'fields' => ["label" => "Relationship", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select relationship", "options" => [], "api_url" => "/relationships", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 30,
            //     'deletable' => false,
            // ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'estimated_move_in',
                'label' => 'Estimated Move in Date',
                'fields' => ["label" => "Estimated Move in Date", "input_type" => "date", "placeholder" => "Select estimated move-in date", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 31,
                'deletable' => false,
            ],
            // [
            //     'custom_folder_key' => 'overview',
            //     'key' => 'aboutClient',
            //     'label' => 'About Client',
            //     'fields' => ["label" => "About Client", "input_type" => "textarea", "placeholder" => "Enter about client", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 32,
            //     'deletable' => false,
            // ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'special_instruction',
                'label' => 'Special Instruction',
                'fields' => ["label" => "Special Instruction", "input_type" => "textarea", "placeholder" => "Enter special instruction", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 33,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'overview',
                'key' => 'no_of_people',
                'label' => 'Total Family Members',
                'fields' => ["label" => "Total Family Members", "input_type" => "text", "placeholder" => "Enter total family members", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 34,
                'deletable' => false,
            ],

            // --- GENERAL INFORMATION FOLDER ---
            [
                'custom_folder_key' => 'general_information',
                'key' => 'first_contact_date',
                'label' => 'First Contact Date',
                'fields' => ["label" => "First Contact Date", "input_type" => "date", "placeholder" => "Select first contact date", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'second_contact_date',
                'label' => 'Second Contact Date',
                'fields' => ["label" => "Second Contact Date", "input_type" => "date", "placeholder" => "Select second contact date", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'country_id',
                'label' => 'Country',
                'fields' => ["label" => "Country", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select country", "options" => [], "api_url" => "/countries", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'state_id',
                'label' => 'State',
                'fields' => ["label" => "State", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select state", "options" => [], "api_url" => "/states", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 4,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'city_id',
                'label' => 'City',
                'fields' => ["label" => "City", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select city", "options" => [], "api_url" => "/cities", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 5,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'zip_code',
                'label' => 'Zip Code',
                'fields' => ["label" => "Zip Code", "input_type" => "text", "placeholder" => "Enter zip code", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 6,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_all',
                'label' => 'DND All Channels',
                'fields' => ["label" => "DND All Channels", "input_type" => "checkbox", "placeholder" => "", "required" => false, "value" => 0, "industry_type" => []],
                'sort_order' => 7,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_call',
                'label' => 'Calls & Voicemails',
                'fields' => [
                    "label" => "Calls & Voicemails",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => 0,
                    "industry_type" => []
                ],
                'sort_order' => 8,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_mail',
                'label' => 'Email',
                'fields' => [
                    "label" => "Email",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => 0,
                    "industry_type" => []
                ],
                'sort_order' => 9,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_sms',
                'label' => 'Text Messages',
                'fields' => [
                    "label" => "Text Messages",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => 0,
                    "industry_type" => []
                ],
                'sort_order' => 10,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_whatsapp',
                'label' => 'WhatsApp',
                'fields' => [
                    "label" => "WhatsApp",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => 0,
                    "industry_type" => []
                ],
                'sort_order' => 11,
                'deletable' => false,
            ],

            // [
            //     'custom_folder_key' => 'general_information',
            //     'key' => 'documentUpload',
            //     'label' => 'Document Upload',
            //     'fields' => ["label" => "Document Upload", "input_type" => "file", "placeholder" => "Upload documents", "required" => false, "value" => "", "industry_type" => []],
            //     'sort_order' => 8,
            //     'deletable' => false,
            // ],

            // --- ADDITIONAL INFORMATION FOLDER ---
            // [
            //     'custom_folder_key' => 'additional_information',
            //     'key' => 'currentlyRenting',
            //     'label' => 'Are You Currently Renting?',
            //     'fields' => ["label" => "Are You Currently Renting?", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select option", "options" => ["Yes", "No"], "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 1,
            //     'deletable' => false,
            // ],
            [
                'custom_folder_key' => 'additional_information',
                'key' => 'no_of_children',
                'label' => 'How Many Children?',
                'fields' => ["label" => "How Many Children?", "input_type" => "text", "placeholder" => "Enter number of children", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 2,
                'deletable' => false,
            ],

            // --- REALTOR DETAILS FOLDER ---
            // [
            //     'custom_folder_key' => 'realtor_details',
            //     'key' => 'realtorName',
            //     'label' => 'Realtor Name',
            //     'fields' => ["label" => "Realtor Name", "input_type" => "text", "placeholder" => "Enter realtor name", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 1,
            //     'deletable' => false,
            // ],
            // [
            //     'custom_folder_key' => 'realtor_details',
            //     'key' => 'realtorEmail',
            //     'label' => 'Email',
            //     'fields' => ["label" => "Email", "input_type" => "email", "placeholder" => "Enter email", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 2,
            //     'deletable' => false,
            // ],
            // [
            //     'custom_folder_key' => 'realtor_details',
            //     'key' => 'realtorPhoneNo',
            //     'label' => 'Primary No',
            //     'fields' => ["label" => "Primary No", "input_type" => "phone", "placeholder" => "Enter primary number", "country_code" => "country_code", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 3,
            //     'deletable' => false,
            // ],
            // [
            //     'custom_folder_key' => 'realtor_details',
            //     'key' => 'brokerage',
            //     'label' => 'Brokerage',
            //     'fields' => ["label" => "Brokerage", "input_type" => "text", "placeholder" => "Enter brokerage", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 4,
            //     'deletable' => false,
            // ],
            // [
            //     'custom_folder_key' => 'realtor_details',
            //     'key' => 'comment',
            //     'label' => 'Comment',
            //     'fields' => ["label" => "Comment", "input_type" => "textarea", "placeholder" => "Enter comment", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
            //     'sort_order' => 5,
            //     'deletable' => false,
            // ],

            // --- OPPORTUNITY FOLDERS (Defaults) ---
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'primaryContactName',
                'label' => 'Primary Contact Name',
                'fields' => ["label" => "Primary Contact Name", "input_type" => "text", "placeholder" => "Enter Primary Contact Name", "required" => true, "value" => "", "industry_type" => []],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'email',
                'label' => 'Primary Email',
                'fields' => ["label" => "Primary Email", "input_type" => "email", "placeholder" => "Enter Primary Email", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'phone_no',
                'label' => 'Primary Phone No',
                'fields' => ["label" => "Primary Phone No", "input_type" => "phone", "placeholder" => "Enter Primary Phone No", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'additional_contact_ids',
                'label' => 'Additional Contacts',
                'fields' => ["label" => "Additional Contacts",  "input_type" => "select", "selection_type" => "multiple", "api_url" => "/contacts", "placeholder" => "Add Additional Contacts", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 4,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'opportunity_name',
                'label' => 'Opportunity Name',
                'fields' => ["label" => "Opportunity Name", "input_type" => "text", "placeholder" => "Enter opportunity name", "required" => true, "value" => "", "industry_type" => []],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'pipline_id',
                'label' => 'Pipeline',
                'fields' => ["label" => "Pipeline", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select pipeline", "api_url" => "/piplines", "required" => true, "value" => "", "industry_type" => []],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'stage_id',
                'label' => 'Stage',
                'fields' => ["label" => "Stage", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select stage", "api_url" => "/opportunity-stages", "required" => true, "value" => "", "industry_type" => []],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'status_id',
                'label' => 'Status',
                'fields' => ["label" => "Status", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select Status", "api_url" => "/opportunity-statuses", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 4,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'opportunity_value',
                'label' => 'Opportunity Amount',
                'fields' => ["label" => "Opportunity Amount", "input_type" => "text", "placeholder" => "Enter Opportunity Amount", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 5,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'owner_id',
                'label' => 'Opportunity Owner',
                'fields' => ["label" => "Opportunity Owner", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select Opportunity Owner", "api_url" => "/employees", "required" => true, "value" => "", "industry_type" => []],
                'sort_order' => 6,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'followers',
                'label' => 'Followers',
                'fields' => ["label" => "Followers", "input_type" => "select", "selection_type" => "multiple", "placeholder" => "Select Followers", "api_url" => "/employees", "required" => false, "value" => [], "industry_type" => []],
                'sort_order' => 7,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'business_name',
                'label' => 'Business Name',
                'fields' => ["label" => "Business Name", "input_type" => "text", "placeholder" => "Enter Business Name", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 8,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'opportunity_source',
                'label' => 'Opportunity Source',
                'fields' => ["label" => "Opportunity Source", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select Source", "api_url" => "/lead-sources", "required" => false, "value" => "", "industry_type" => []],
                'sort_order' => 9,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'tags',
                'label' => 'Tags',
                'fields' => ["label" => "Tags", "input_type" => "select", "selection_type" => "multiple", "placeholder" => "Select Tags", "api_url" => "/tags", "required" => false, "value" => [], "industry_type" => []],
                'sort_order' => 10,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'follow_up_id',
                'label' => 'Follow Up',
                'fields' => ["label" => "Follow Up", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select Follow Up", "api_url" => "/follow-ups", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 11,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'expected_closing_date',
                'label' => 'Expected Closing Date',
                'fields' => ["label" => "Expected Closing Date", "input_type" => "date", "placeholder" => "Pick a date", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 12,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'estimated_move_in',
                'label' => 'Estimated Move In Date',
                'fields' => ["label" => "Estimated Move In Date", "input_type" => "date", "placeholder" => "Pick a date", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 13,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'industry_type_id',
                'label' => 'Industry',
                'fields' => ["label" => "Industry", "input_type" => "select", "selection_type" => "single", "placeholder" => "Select Industry Type", "api_url" => "/industries", "required" => false, "value" => "", "industry_type" => ['homeBuilder']],
                'sort_order' => 14,
                'deletable' => false,
            ],
        ];

        foreach ($overviewkey as $field) {
            $folder = CustomFolder::where('key', $field['custom_folder_key'])->first();
            if ($folder) {
                unset($field['custom_folder_key']);
                $field['custom_folder_id'] = $folder->id;
                CustomFolderField::updateOrCreate(
                    [
                        'key' => $field['key'],
                        'custom_folder_id' => $folder->id,
                    ],
                    $field
                );
            }
        }
    }
}
