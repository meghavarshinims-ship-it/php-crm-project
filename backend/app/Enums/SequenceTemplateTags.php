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
                self::CONTACT_NAME->value,
                self::EMAIL->value,
                self::SOURCE->value,
                self::TAG->value,
                self::PROJECT_BUDGET->value,
                self::JOB_TITLE->value,
                self::FACEBOOK_URL->value,
                self::INSTAGRAM_URL->value,
                self::LINKEDIN_URL->value,
            ],
            'Notes' => [
                self::NOTES->value,
            ],
            'Task' => [
                self::TASK_ASSIGNED_TO->value,
                self::TASK_DUE_DATE->value,
                self::TASK_START_TIME->value,
                self::TASK_DESCRIPTION->value,
                self::TASK_STATUS->value,
                self::TASK_PRIORITY->value,
            ],
            'Appointment' => [
                self::APPOINTMENT_MEETING_LINK->value,
                self::APPOINTMENT_TITLE->value,
                self::APPOINTMENT_TIME->value,
                self::APPOINTMENT_DATE->value,
                self::APPOINTMENT_DESCRIPTION->value,
                self::APPOINTMENT_LOCATION->value,
            ],
            'Company' => [
                self::COMPANY_NAME->value,
                self::SUPPORT_EMAIL->value,
                self::YEAR->value,
            ],
            'Opportunity' => [
                self::OPPORTUNITY_NAME->value,
                self::OPPORTUNITY_VALUE->value,
                self::OPPORTUNITY_STAGE->value,
                self::OPPORTUNITY_STATUS->value,
                self::OPPORTUNITY_SOURCE->value,
                self::OPPORTUNITY_BUSINESS_NAME->value,
                self::OPPORTUNITY_PIPELINE->value,
            ],
        ];
    }

    /**
     * Returns a flat list of all tag values (for dropdowns / pickers).
     */
    public static function flatList(): array
    {
        return array_map(fn($tag) => [
            'label' => $tag->value,
            'value' => $tag->value,
        ], self::cases());
    }
}
