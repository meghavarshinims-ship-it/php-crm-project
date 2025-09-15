<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\FollowUp;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class FollowUpSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $followUps = [
            '1st Touch',
            '2nd Touch',
            '3rd Touch',
            '4th Touch',
            '5th Touch',
            '6th Touch',
            '7th Touch',
            '8th Touch',
            '9th Touch',
            '10th Touch',
            '11th Touch',
            '12th Touch',
            '13th Touch',
            '14th Touch',
            '15th Touch',
        ];

        foreach ($followUps as $followUp) {
            FollowUp::create([
                "name" => $followUp
            ]);
        }
    }
}
