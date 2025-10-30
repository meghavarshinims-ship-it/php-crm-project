<?php

namespace App\Constants;

class ApiResponseMessage
{

    public const GENERAL_ERROR = 'Something went wrong. Please try again later.';

    //Contact Messages
    public const CONTACT_CREATED = 'Contact created successfully';
    public const CONTACT_UPDATED = 'Contact updated successfully';
    public const CONTACT_DELETED = 'Contact deleted successfully';
    //Employee Messages
    public const EMPLOYEE_CREATED = 'Employee created successfully';
    public const EMPLOYEE_UPDATED = 'Employee updated successfully';
    public const EMPLOYEE_DELETED = 'Employee deleted successfully';
    public const EMPLOYEE_TERMINATED = 'Employee terminated successfully';
    public const EMPLOYEE_REACTIVATED = 'Employee reactivated successfully';
    public const SEARCH_SUCCESS = 'Employees retrieved successfully.';
    public const SEARCH_NOT_FOUND = 'No employees found matching your search criteria.';
    public const  ATTACHMENT_UPLOADED = 'Attachments uploaded successfully.';
    public const  ATTACHMENT_DELETED = 'Attachment deleted successfully.';
    public const TASK_CREATED = 'Task created successfully.';
    public const TASK_UPDATED = 'Task updated successfully.';
    public const TASK_MARKED_COMPLETED = 'Task marked as completed.';
    public const TASK_DELETED = 'Task deleted successfully.';
    public const SMS_SENT = 'SMS sent successfully.';

      public const BILLING_CREATED = 'Billing created successfully.';
    public const BILLING_UPDATED = 'Billing updated successfully.';
    public const BILLING_DELETED = 'Billing deleted successfully.';

     const RESELLER_CREATED = 'Reseller created successfully';
    const RESELLER_UPDATED = 'Reseller updated successfully';
    const RESELLER_DELETED = 'Reseller deleted successfully';
    const RESELLER_REGISTERED = 'Reseller registered successfully';

}
