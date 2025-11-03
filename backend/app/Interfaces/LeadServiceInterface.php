<?php

namespace App\Interfaces;

interface LeadServiceInterface
{
    public function fetchLeads();
    public function processLead(array $leadData);

}