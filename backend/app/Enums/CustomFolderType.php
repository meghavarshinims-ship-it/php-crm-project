<?php

namespace App\Enums;

enum CustomFolderType: string
{
    case CONTACT = 'contact';
    case COMPANY = 'company';
    case OPPORTUNITY = 'opportunity';
}
