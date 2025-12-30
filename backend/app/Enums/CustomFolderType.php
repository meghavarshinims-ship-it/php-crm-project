<?php

namespace App\Enums;

enum CustomFolderType: string
{
    case CONTACT = 'contact';
    case BUYER   = 'buyer';
    case REALTOR = 'realtor';
}
