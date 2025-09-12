<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\OpportunityStatus;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class OpportunityStatusSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $opportunityStatuses = [
            ["name" => "Open"],
            ["name" => "Lost"],
            ["name" => "Won"],
            ["name" => "Abandon"], 
        ];

        foreach ($opportunityStatuses as $opportunityStatus) {
            OpportunityStatus::create($opportunityStatus);
        }
    }
}
