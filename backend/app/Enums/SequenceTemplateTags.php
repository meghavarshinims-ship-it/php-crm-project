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
     * Strips {{ }} braces to produce a clean human-readable label.
     */
    private static function label(self $case): string
    {
        return trim(str_replace(['{{', '}}'], '', $case->value));
    }

    /**
     * Returns a single tag entry as [label, value].
     */
    private static function tag(self $case): array
    {
        return [
            'label' => self::label($case),
            'value' => $case->value,
        ];
    }

    /**
     * Returns all tags grouped by category for API responses.
     * Each category is an array of {label, value} objects.
     */
    public static function groupedForApi(): array
    {
        return [
            'Contact' => [
                self::tag(self::CONTACT_NAME),
                self::tag(self::EMAIL),
                self::tag(self::SOURCE),
                self::tag(self::TAG),
                self::tag(self::PROJECT_BUDGET),
                self::tag(self::JOB_TITLE),
                self::tag(self::FACEBOOK_URL),
                self::tag(self::INSTAGRAM_URL),
                self::tag(self::LINKEDIN_URL),
            ],
            'Notes' => [
                self::tag(self::NOTES),
            ],
            'Task' => [
                self::tag(self::TASK_ASSIGNED_TO),
                self::tag(self::TASK_DUE_DATE),
                self::tag(self::TASK_START_TIME),
                self::tag(self::TASK_DESCRIPTION),
                self::tag(self::TASK_STATUS),
                self::tag(self::TASK_PRIORITY),
            ],
            'Appointment' => [
                self::tag(self::APPOINTMENT_MEETING_LINK),
                self::tag(self::APPOINTMENT_TITLE),
                self::tag(self::APPOINTMENT_TIME),
                self::tag(self::APPOINTMENT_DATE),
                self::tag(self::APPOINTMENT_DESCRIPTION),
                self::tag(self::APPOINTMENT_LOCATION),
            ],
            'Company' => [
                self::tag(self::COMPANY_NAME),
                self::tag(self::SUPPORT_EMAIL),
                self::tag(self::YEAR),
            ],
            'Opportunity' => [
                self::tag(self::OPPORTUNITY_NAME),
                self::tag(self::OPPORTUNITY_VALUE),
                self::tag(self::OPPORTUNITY_STAGE),
                self::tag(self::OPPORTUNITY_STATUS),
                self::tag(self::OPPORTUNITY_SOURCE),
                self::tag(self::OPPORTUNITY_BUSINESS_NAME),
                self::tag(self::OPPORTUNITY_PIPELINE),
            ],
        ];
    }

    /**
     * Returns a flat list of all tag values (for dropdowns / pickers).
     */
    public static function flatList(): array
    {
        return array_map(fn($case) => self::tag($case), self::cases());
    }
}
