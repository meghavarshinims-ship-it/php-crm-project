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
            [
                'custom_folder_key' => 'overview',
                'key' => 'first_name',
                'label' => 'First Name',
                'fields' => [
                    "label" => "First Name",
                    "input_type" => "text",
                    "placeholder" => "Enter first name",
                    "required" => true,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 1,
                'deletable' => false,
            ],
            // Last Name
            [
                'custom_folder_key' => 'overview',
                'key' => 'last_name',
                'label' => 'Last Name',
                'fields' => [
                    "label" => "Last Name",
                    "input_type" => "text",
                    "placeholder" => "Enter last name",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 2,
                'deletable' => false,
            ],
            // Tags
            [
                'custom_folder_key' => 'overview',
                'key' => 'tags',
                'label' => 'Tags',
                'fields' => [
                    "label" => "Tags",
                    "input_type" => "select",
                    "selection_type" => "multiple",
                    "placeholder" => "Select tags",
                    "options" => [],
                    "api_url" => "/tags",
                    "required" => false,
                    "value" => [],
                    "industry_type" => []
                ],
                'sort_order' => 3,
                'deletable' => false,
            ],
            // Phone No
            [
                'custom_folder_key' => 'overview',
                'key' => 'primary_number',
                'label' => 'Phone No',
                'fields' => [
                    "label" => "Phone No",
                    "input_type" => "phone",
                    "placeholder" => "Enter primary number",
                    "country_code" => "country_code",
                    "required" => true,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 4,
                'deletable' => false,
            ],
            // Secondary No
            [
                'custom_folder_key' => 'overview',
                'key' => 'secondary_number',
                'label' => 'Secondary No',
                'fields' => [
                    "label" => "Secondary No",
                    "input_type" => "phone",
                    "placeholder" => "Enter secondary number",
                    "country_code" => "country_code",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 5,
                'deletable' => false,
            ],
            // Primary Email
            [
                'custom_folder_key' => 'overview',
                'key' => 'email',
                'label' => 'Primary Email',
                'fields' => [
                    "label" => "Primary Email",
                    "input_type" => "email",
                    "placeholder" => "Enter email address",
                    "required" => true,
                    "value" => "",
                    "verification" => ['api_url' => '/check-email'],
                    "industry_type" => []
                ],
                'sort_order' => 6,
                'deletable' => false,
            ],
            // Source
            [
                'custom_folder_key' => 'overview',
                'key' => 'source',
                'label' => 'Source',
                'fields' => [
                    "label" => "Source",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select source",
                    "options" => [],
                    "api_url" => "/lead-sources",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 7,
                'deletable' => false,
            ],
            // Source URL
            [
                'custom_folder_key' => 'overview',
                'key' => 'source_url',
                'label' => 'Source URL',
                'fields' => [
                    "label" => "Source URL",
                    "input_type" => "url",
                    "placeholder" => "Enter source URL",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 8,
                'deletable' => false,
            ],
            // Owner
            [
                'custom_folder_key' => 'overview',
                'key' => 'owner',
                'label' => 'Owner',
                'fields' => [
                    "label" => "Owner (Assigned To)",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select owner",
                    "options" => [],
                    "api_url" => "/employees",
                    "required" => true,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 9,
                'deletable' => false,
            ],
            // Followers
            [
                'custom_folder_key' => 'overview',
                'key' => 'followers',
                'label' => 'Followers',
                'fields' => [
                    "label" => "Followers",
                    "input_type" => "select",
                    "selection_type" => "multiple",
                    "placeholder" => "Select followers",
                    "options" => [],
                    "api_url" => "/employees",
                    "required" => false,
                    "value" => [],
                    "industry_type" => []
                ],
                'sort_order' => 10,
                'deletable' => false,
            ],
            // Secondary Email (overview)
            [
                'custom_folder_key' => 'overview',
                'key' => 'secondary_email_overview',
                'label' => 'Secondary Email',
                'fields' => [
                    "label" => "Secondary Email",
                    "input_type" => "email",
                    "placeholder" => "Enter secondary email",
                    "required" => false,
                    "value" => "",
                    "verification" => ['api_url' => '/check-email'],
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 11,
                'deletable' => false,
            ],
            // Project Budget
            [
                'custom_folder_key' => 'overview',
                'key' => 'project_budget',
                'label' => 'Project Budget',
                'fields' => [
                    "label" => "Project Budget",
                    "input_type" => "text",
                    "placeholder" => "Enter project budget",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 12,
                'deletable' => false,
            ],
            // Preferred Area
            [
                'custom_folder_key' => 'overview',
                'key' => 'preferred_area',
                'label' => 'Preferred Area',
                'fields' => [
                    "label" => "Preferred Area",
                    "input_type" => "text",
                    "placeholder" => "Enter preferred area",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 13,
                'deletable' => false,
            ],
            // Home Type
            [
                'custom_folder_key' => 'overview',
                'key' => 'home_type',
                'label' => 'Home Type',
                'fields' => [
                    "label" => "Home Type",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select home type",
                    "options" => ["Apartment", "Villa", "House", "Plot"],
                    "api_url" => null,
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 14,
                'deletable' => false,
            ],
            //How did you hear about us
            [
                'custom_folder_key' => 'overview',
                'key' => 'how_did_you_hear_about_us',
                'label' => 'How did you hear about us',
                'fields' => [
                    "label" => "How did you hear about us",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select an option",
                    "options" => ["Online Search", "Social Media", "Friend/Family", "Advertisement", "Other"],
                    "api_url" => null,
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 15,
                'deletable' => false,
            ],
            // Intend to Buy
            [
                'custom_folder_key' => 'overview',
                'key' => 'intend_to_buy',
                'label' => 'Intend to Buy',
                'fields' => [
                    "label" => "Intend to Buy",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select intend to buy",
                    "options" => ["Immediately", "Within 3 months", "3-6 months", "6-12 months", "More than 1 year"],
                    "api_url" => null,
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 16,
                'deletable' => false,
            ],
            // Home Requirement
            [
                'custom_folder_key' => 'overview',
                'key' => 'home_requirement',
                'label' => 'Home Requirement',
                'fields' => [
                    "label" => "Home Requirement",
                    "input_type" => "textarea",
                    "placeholder" => "Enter home requirement",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 17,
                'deletable' => false,
            ],
            // Company Name
            [
                'custom_folder_key' => 'overview',
                'key' => 'company_name',
                'label' => 'Company Name',
                'fields' => [
                    "label" => "Company Name",
                    "input_type" => "text",
                    "placeholder" => "Enter company name",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 18,
                'deletable' => false,
            ],
            // Job Title
            [
                'custom_folder_key' => 'overview',
                'key' => 'job_title',
                'label' => 'Job Title',
                'fields' => [
                    "label" => "Job Title",
                    "input_type" => "text",
                    "placeholder" => "Enter job title",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 19,
                'deletable' => false,
            ],
             // Gender
            [
                'custom_folder_key' => 'overview',
                'key' => 'gender',
                'label' => 'Gender',
                'fields' => [
                    "label" => "Gender",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select gender",
                    "options" => ["Male", "Female", "Other"],
                    "api_url" => null,
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 20,
                'deletable' => false,
            ],
            //Business Name
            [
                'custom_folder_key' => 'overview',
                'key' => 'business_name',
                'label' => 'Business Name',
                'fields' => [
                    "label" => "Business Name",
                    "input_type" => "text",
                    "placeholder" => "Enter business name",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 21,
                'deletable' => false,
            ],
            //Industry
            [
                'custom_folder_key' => 'overview',
                'key' => 'industry',
                'label' => 'Industry',
                'fields' => [
                    "label" => "Industry",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select industry",
                    "options" => [],
                    "api_url" => "/industries",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 22,
                'deletable' => false,
            ],
           
            // LinkedIn URL
            [
                'custom_folder_key' => 'overview',
                'key' => 'linkedin_url',
                'label' => 'LinkedIn URL',
                'fields' => [
                    "label" => "LinkedIn URL",
                    "input_type" => "url",
                    "placeholder" => "Enter LinkedIn URL",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 23,
                'deletable' => false,
            ],
            // Facebook URL
            [
                'custom_folder_key' => 'overview',
                'key' => 'facebook_url',
                'label' => 'Facebook URL',
                'fields' => [
                    "label" => "Facebook URL",
                    "input_type" => "url",
                    "placeholder" => "Enter Facebook URL",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 24,
                'deletable' => false,
            ],
            // Instagram URL
            [
                'custom_folder_key' => 'overview',
                'key' => 'instagram_url',
                'label' => 'Instagram URL',
                'fields' => [
                    "label" => "Instagram URL",
                    "input_type" => "url",
                    "placeholder" => "Enter Instagram URL",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 25,
                'deletable' => false,
            ],
            // Secondary Name
            [
                'custom_folder_key' => 'secondary_contact',
                'key' => 'secondary_name',
                'label' => 'Secondary Name',
                'fields' => [
                    "label" => "Secondary Name",
                    "input_type" => "text",
                    "placeholder" => "Enter secondary name",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 26,
                'deletable' => false,
            ],
            // Secondary Contact Number
            [
                'custom_folder_key' => 'secondary_contact',
                'key' => 'secondary_contact_number',
                'label' => 'Secondary Contact Number',
                'fields' => [
                    "label" => "Secondary Contact Number",
                    "input_type" => "phone",
                    "placeholder" => "Enter secondary contact number",
                    "country_code" => "dial_code",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 27,
                'deletable' => false,
            ],
            // Secondary Email (secondary_contact)
            [
                'custom_folder_key' => 'secondary_contact',
                'key' => 'secondary_email',
                'label' => 'Secondary Email',
                'fields' => [
                    "label" => "Secondary Email",
                    "input_type" => "email",
                    "placeholder" => "Enter secondary email",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 28,
                'deletable' => false,
            ],
            // Relationship
            [
                'custom_folder_key' => 'secondary_contact',
                'key' => 'relationship',
                'label' => 'Relationship',
                'fields' => [
                    "label" => "Relationship",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select relationship",
                    "options" => [],
                    "api_url" => "/relationships",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 29,
                'deletable' => false,
            ],
            // Estimated Move-in Date
            [
                'custom_folder_key' => 'overview',
                'key' => 'estimated_move_in_date',
                'label' => 'Estimated Move-in Date',
                'fields' => [
                    "label" => "Estimated Move-in Date",
                    "input_type" => "date",
                    "placeholder" => "Select estimated move-in date",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 30,
                'deletable' => false,
            ],
            // About Client
            [
                'custom_folder_key' => 'overview',
                'key' => 'about_client',
                'label' => 'About Client',
                'fields' => [
                    "label" => "About Client",
                    "input_type" => "textarea",
                    "placeholder" => "Enter about client",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 31,
                'deletable' => false,
            ],
            // Special Instruction
            [
                'custom_folder_key' => 'overview',
                'key' => 'special_instruction',
                'label' => 'Special Instruction',
                'fields' => [
                    "label" => "Special Instruction",
                    "input_type" => "textarea",
                    "placeholder" => "Enter special instruction",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 32,
                'deletable' => false,
            ],
            // Total Family Members
            [
                'custom_folder_key' => 'overview',
                'key' => 'total_family_members',
                'label' => 'Total Family Members',
                'fields' => [
                    "label" => "Total Family Members",
                    "input_type" => "text",
                    "placeholder" => "Enter total family members",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 33,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'first_contact_date',
                'label' => 'First Contact Date',
                'fields' => [
                    "label" => "First Contact Date",
                    "input_type" => "date",
                    "placeholder" => "Select first contact date",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'second_contact_date',
                'label' => 'Second Contact Date',
                'fields' => [
                    "label" => "Second Contact Date",
                    "input_type" => "date",
                    "placeholder" => "Select second contact date",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'country',
                'label' => 'Country',
                'fields' => [
                    "label" => "Country",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select country",
                    "options" => [],
                    "api_url" => "/countries",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'state',
                'label' => 'State',
                'fields' => [
                    "label" => "State",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select state",
                    "options" => [],
                    "api_url" => "/states",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 4,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'city',
                'label' => 'City',
                'fields' => [
                    "label" => "City",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select city",
                    "options" => [],
                    "api_url" => "/cities",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 5,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'zip_code',
                'label' => 'Zip Code',
                'fields' => [
                    "label" => "Zip Code",
                    "input_type" => "text",
                    "placeholder" => "Enter zip code",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 6,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_all_channels',
                'label' => 'DND All Channels',
                'fields' => [
                    "label" => "DND All Channels",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => false,
                    "industry_type" => []
                ],
                'sort_order' => 7,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_calls_voicemails',
                'label' => 'Calls & Voicemails',
                'fields' => [
                    "label" => "Calls & Voicemails",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => false,
                    "industry_type" => []
                ],
                'sort_order' => 8,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_email',
                'label' => 'Email',
                'fields' => [
                    "label" => "Email",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => false,
                    "industry_type" => []
                ],
                'sort_order' => 9,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'general_information',
                'key' => 'dnd_text_messages',
                'label' => 'Text Messages',
                'fields' => [
                    "label" => "Text Messages",
                    "input_type" => "checkbox",
                    "placeholder" => "",
                    "required" => false,
                    "value" => false,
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
                    "value" => false,
                    "industry_type" => []
                ],
                'sort_order' => 11,
                'deletable' => false,
            ],
            // Additional Information
            [
                'custom_folder_key' => 'additional_information',
                'key' => 'currently_renting',
                'label' => 'Are You Currently Renting?',
                'fields' => [
                    "label" => "Are You Currently Renting?",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select option",
                    "options" => ["Yes", "No"],
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']                    
                ],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'additional_information',
                'key' => 'children_count',
                'label' => 'How Many Children?',
                'fields' => [
                    "label" => "How Many Children?",
                    "input_type" => "text",
                    "placeholder" => "Enter number of children",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 2,
                'deletable' => false,
            ],
            // Realtor Details
            [
                'custom_folder_key' => 'realtor_details',
                'key' => 'realtor_name',
                'label' => 'Realtor Name',
                'fields' => [
                    "label" => "Realtor Name",
                    "input_type" => "text",
                    "placeholder" => "Enter realtor name",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'realtor_details',
                'key' => 'realtor_email',
                'label' => 'Email',
                'fields' => [
                    "label" => "Email",
                    "input_type" => "email",
                    "placeholder" => "Enter email",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'realtor_details',
                'key' => 'realtor_phone',
                'label' => 'Primary No',
                'fields' => [
                    "label" => "Primary No",
                    "input_type" => "phone",
                    "placeholder" => "Enter primary number",
                    "country_code" => "country_code",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'realtor_details',
                'key' => 'realtor_comment',
                'label' => 'Comment',
                'fields' => [
                    "label" => "Comment",
                    "input_type" => "textarea",
                    "placeholder" => "Enter comment",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 4,
                'deletable' => false,
            ],
            // Opportunity Buyer Details
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'primary_contact_name',
                'label' => 'Primary Contact Name',
                'fields' => [
                    "label" => "Primary Contact Name",
                    "input_type" => "text",
                    "placeholder" => "Suresh Patel",
                    "required" => true,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'primary_email',
                'label' => 'Primary Email',
                'fields' => [
                    "label" => "Primary Email",
                    "input_type" => "email",
                    "placeholder" => "suresh.patel@example.com",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'primary_phone_no',
                'label' => 'Primary Phone No',
                'fields' => [
                    "label" => "Primary Phone No",
                    "input_type" => "phone",
                    "placeholder" => "+998 87 766 55",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_buyer_details',
                'key' => 'additional_contacts',
                'label' => 'Additional Contacts',
                'fields' => [
                    "label" => "Additional Contacts",
                    "input_type" => "text",
                    "placeholder" => "Add Additional Contacts",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 4,
                'deletable' => false,
            ],
            // Opportunity Details
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'opportunity_name',
                'label' => 'Opportunity Name',
                'fields' => [
                    "label" => "Opportunity Name",
                    "input_type" => "text",
                    "placeholder" => "Mobile App Dev",
                    "required" => true,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 1,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'pipeline_id',
                'label' => 'Pipeline',
                'fields' => [
                    "label" => "Pipeline",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select pipeline",
                    "api_url" => "/piplines",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 2,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'stage_id',
                'label' => 'Stage',
                'fields' => [
                    "label" => "Stage",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select stage",
                    "api_url" => "/opportunity-stages",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 3,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'status_id',
                'label' => 'Status',
                'fields' => [
                    "label" => "Status",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select status",
                    "api_url" => "/opportunity-statuses",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 4,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'opportunity_value',
                'label' => 'Opportunity Value',
                'fields' => [
                    "label" => "Opportunity Value",
                    "input_type" => "text",
                    "placeholder" => "30000.00",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 5,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'owner_id',
                'label' => 'Owner',
                'fields' => [
                    "label" => "Owner",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select owner",
                    "api_url" => "/employees",
                    "required" => true,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 6,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'followers',
                'label' => 'Followers',
                'fields' => [
                    "label" => "Followers",
                    "input_type" => "select",
                    "selection_type" => "multiple",
                    "placeholder" => "1 selected",
                    "api_url" => "/employees",
                    "required" => false,
                    "value" => [],
                    "industry_type" => []
                ],
                'sort_order' => 7,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'business_name',
                'label' => 'Business Name',
                'fields' => [
                    "label" => "Business Name",
                    "input_type" => "text",
                    "placeholder" => "AppWorld Pvt Ltd",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 8,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'opportunity_source_id',
                'label' => 'Opportunity Source',
                'fields' => [
                    "label" => "Opportunity Source",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select Source",
                    "api_url" => "/lead-sources",
                    "required" => false,
                    "value" => "",
                    "industry_type" => []
                ],
                'sort_order' => 9,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'tags',
                'label' => 'Tags',
                'fields' => [
                    "label" => "Tags",
                    "input_type" => "select",
                    "selection_type" => "multiple",
                    "placeholder" => "2 selected",
                    "api_url" => "/tags",
                    "required" => false,
                    "value" => [],
                    "industry_type" => []
                ],
                'sort_order' => 10,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'follow_up_id',
                'label' => 'Follow Up',
                'fields' => [
                    "label" => "Follow Up",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select Follow Up",
                    "api_url" => "/follow-ups",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 11,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'expected_closing_date',
                'label' => 'Expected Closing Date',
                'fields' => [
                    "label" => "Expected Closing Date",
                    "input_type" => "date",
                    "placeholder" => "Pick a date",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 12,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'estimated_move_in_date',
                'label' => 'Estimated Move In Date',
                'fields' => [
                    "label" => "Estimated Move In Date",
                    "input_type" => "date",
                    "placeholder" => "Pick a date",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
                'sort_order' => 13,
                'deletable' => false,
            ],
            [
                'custom_folder_key' => 'opportunity_details',
                'key' => 'industry_id',
                'label' => 'Industry',
                'fields' => [
                    "label" => "Industry",
                    "input_type" => "select",
                    "selection_type" => "single",
                    "placeholder" => "Select Industry Type",
                    "api_url" => "/industries",
                    "required" => false,
                    "value" => "",
                    "industry_type" => ['homeBuilder']
                ],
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
