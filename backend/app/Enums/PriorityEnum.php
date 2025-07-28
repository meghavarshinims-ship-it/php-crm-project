<?php

namespace App\Enums;

enum PriorityEnum: string
{
    case PRIORITY_HIGH = 'A-HIGH';
    case PRIORITY_MEDIUM = 'B-MEDIUM';
    case PRIORITY_LOW = 'C-LOW';
    case PRIORITY_HIDE = 'D-HIDE';
    case PRIORITY_TRANSFERRED = 'T-TRANSFERRED';
}
