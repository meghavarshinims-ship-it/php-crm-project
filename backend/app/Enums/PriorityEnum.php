<?php

namespace App\Enums;

enum PriorityEnum: string
{
    case PRIORITY_HIGH = 'A - High';
    case PRIORITY_MEDIUM = 'B - Medium';
    case PRIORITY_LOW = 'C - Low';
    case PRIORITY_HIDE = 'D - Hide';
    case PRIORITY_TRANSFERRED = 'T - Transferred';
}
