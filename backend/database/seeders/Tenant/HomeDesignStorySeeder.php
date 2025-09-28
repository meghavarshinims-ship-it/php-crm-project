<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\HomeDesignStory;
class HomeDesignStorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $stories = [
            'One Story',
            'Two Story',
            'Multi Story',
        ];

        foreach ($stories as $title) {
            HomeDesignStory::updateOrCreate([
                'title' => $title,
            ]);
        }
    }
}
