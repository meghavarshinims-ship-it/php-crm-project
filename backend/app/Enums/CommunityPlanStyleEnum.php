<?php

namespace App\Enums;

enum CommunityPlanStyleEnum: string
{
    case PLAN_STYLE_ESTATE_HOME = 'ESTATE_HOME';
    case PLAN_STYLE_TOWNHOMES = 'TOWNHOMES';
    case PLAN_STYLE_CONDOS = 'CONDOS';
    case PLAN_STYLE_LOFTS = 'LOFTS';
    case PLAN_STYLE_VILAS = 'VILAS';
    case PLAN_STYLE_CASITAS = 'CASITAS';
    case PLAN_STYLE_COTTAGES = 'COTTAGES';
    case PLAN_STYLE_COLLECTIONS = 'COLLECTIONS';
    case PLAN_STYLE_GARDENS = 'GARDENS';
}
