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
            ["status" => "Open"],
            ["status" => "Lost"],
            ["status" => "Won"],
            ["status" => "Abandon"], 
        ];

        foreach ($opportunityStatuses as $opportunityStatus) {
            OpportunityStatus::create($opportunityStatus);
        }
    }
}
