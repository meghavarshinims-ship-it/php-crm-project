<?php

namespace App\Enums;

enum SequenceTemplateTags: string
{
    // 👤 Contact Info
    case CONTACT_NAME           = '{{Contact Name}}';
    case CONTACT_NAME_ALT       = '{{Contact.name}}';
    case EMAIL                  = '{{Email}}';
    case SOURCE                 = '{{Source}}';
    case TAG                    = '{{Tag}}';
    case PROJECT_BUDGET         = '{{Project Budget}}';
    case JOB_TITLE              = '{{Job Title}}';
    case FACEBOOK_URL           = '{{Facebook Url}}';
    case INSTAGRAM_URL          = '{{Instagram Url}}';
    case LINKEDIN_URL           = '{{Linkedin Url}}';

        // 📝 Notes
    case NOTES                  = '{{Notes}}';

        // ✅ Task
    case TASK_ASSIGNED_TO       = '{{Task Assigned To}}';
    case TASK_DUE_DATE          = '{{Task Due Date}}';
    case TASK_START_TIME        = '{{Task Start Time}}';
    case TASK_DESCRIPTION       = '{{Task Description}}';
    case TASK_STATUS            = '{{Task Status}}';
    case TASK_PRIORITY          = '{{Task Priority}}';

        // 📅 Appointment
    case APPOINTMENT_MEETING_LINK   = '{{Appointment Meeting Link}}';
    case APPOINTMENT_TITLE          = '{{Appointment Title}}';
    case APPOINTMENT_TIME           = '{{Appointment Time}}';
    case APPOINTMENT_DATE           = '{{Appointment Date}}';
    case APPOINTMENT_DESCRIPTION    = '{{Appointment Description}}';
    case APPOINTMENT_LOCATION       = '{{Appointment Location}}';

        // 🏢 Company Info
    case COMPANY_NAME           = '{{Company Name}}';
    case SUPPORT_EMAIL          = '{{Support Email}}';
    case YEAR                   = '{{Year}}';

        // 💼 Opportunity
    case OPPORTUNITY_NAME           = '{{Opportunity Name}}';
    case OPPORTUNITY_VALUE          = '{{Opportunity Value}}';
    case OPPORTUNITY_STAGE          = '{{Opportunity Stage}}';
    case OPPORTUNITY_STATUS         = '{{Opportunity Status}}';
    case OPPORTUNITY_SOURCE         = '{{Opportunity Source}}';
    case OPPORTUNITY_BUSINESS_NAME  = '{{Opportunity Business Name}}';
    case OPPORTUNITY_PIPELINE       = '{{Opportunity Pipeline}}';

    /**
     * Returns all tags grouped by category for API responses.
     */
    public static function groupedForApi(): array
    {
        return [
            'Contact' => [
                'label' => str_replace('{{', '', str_replace('}}', '', self::CONTACT_NAME->value)),
                'value' => self::CONTACT_NAME->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::EMAIL->value)),
                'value' => self::EMAIL->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::SOURCE->value)),
                'value' => self::SOURCE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::TAG->value)),
                'value' => self::TAG->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::PROJECT_BUDGET->value)),
                'value' => self::PROJECT_BUDGET->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::JOB_TITLE->value)),
                'value' => self::JOB_TITLE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::FACEBOOK_URL->value)),
                'value' => self::FACEBOOK_URL->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::INSTAGRAM_URL->value)),
                'value' => self::INSTAGRAM_URL->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::LINKEDIN_URL->value)),
                'value' => self::LINKEDIN_URL->value,
            ],
            'Notes' => [
                'label' => str_replace('{{', '', str_replace('}}', '', self::NOTES->value)),
                'value' => self::NOTES->value,
            ],
            'Task' => [
                'label' => str_replace('{{', '', str_replace('}}', '', self::TASK_ASSIGNED_TO->value)),
                'value' => self::TASK_ASSIGNED_TO->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::TASK_DUE_DATE->value)),
                'value' => self::TASK_DUE_DATE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::TASK_START_TIME->value)),
                'value' => self::TASK_START_TIME->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::TASK_DESCRIPTION->value)),
                'value' => self::TASK_DESCRIPTION->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::TASK_STATUS->value)),
                'value' => self::TASK_STATUS->value,

            ],
            'Appointment' => [
                'label' => str_replace('{{', '', str_replace('}}', '', self::APPOINTMENT_MEETING_LINK->value)),
                'value' => self::APPOINTMENT_MEETING_LINK->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::APPOINTMENT_TITLE->value)),
                'value' => self::APPOINTMENT_TITLE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::APPOINTMENT_TIME->value)),
                'value' => self::APPOINTMENT_TIME->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::APPOINTMENT_DATE->value)),
                'value' => self::APPOINTMENT_DATE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::APPOINTMENT_DESCRIPTION->value)),
                'value' => self::APPOINTMENT_DESCRIPTION->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::APPOINTMENT_LOCATION->value)),
                'value' => self::APPOINTMENT_LOCATION->value,
            ],
            'Company' => [
                'label' => str_replace('{{', '', str_replace('}}', '', self::COMPANY_NAME->value)),
                'value' => self::COMPANY_NAME->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::SUPPORT_EMAIL->value)),
                'value' => self::SUPPORT_EMAIL->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::YEAR->value)),
                'value' => self::YEAR->value,
            ],
            'Opportunity' => [
                'label' => str_replace('{{', '', str_replace('}}', '', self::OPPORTUNITY_NAME->value)),
                'value' => self::OPPORTUNITY_NAME->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::OPPORTUNITY_VALUE->value)),
                'value' => self::OPPORTUNITY_VALUE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::OPPORTUNITY_STAGE->value)),
                'value' => self::OPPORTUNITY_STAGE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::OPPORTUNITY_STATUS->value)),
                'value' => self::OPPORTUNITY_STATUS->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::OPPORTUNITY_SOURCE->value)),
                'value' => self::OPPORTUNITY_SOURCE->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::OPPORTUNITY_BUSINESS_NAME->value)),
                'value' => self::OPPORTUNITY_BUSINESS_NAME->value,
                'label' => str_replace('{{', '', str_replace('}}', '', self::OPPORTUNITY_PIPELINE->value)),
                'value' => self::OPPORTUNITY_PIPELINE->value,
            ],
        ];
    }

    /**
     * Returns a flat list of all tag values (for dropdowns / pickers).
     */
    public static function flatList(): array
    {
        return array_map(fn($tag) => [
            'label' => str_replace('{{', '', str_replace('}}', '', $tag->value)),
            'value' => $tag->value,
        ], self::cases());
    }
}
