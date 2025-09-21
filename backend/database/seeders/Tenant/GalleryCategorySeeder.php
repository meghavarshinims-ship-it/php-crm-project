<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Tenant\GalleryCategory;


class GalleryCategorySeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            // Model homes photo category
            [
                'name' => 'Elevation (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Floor Plans (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Interior Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Banner (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],

            // homes design photo category
            [
                'name' => 'Elevation (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Floor Plans (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Interior Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Banner (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],

            // community photo category
            [
                'name' => 'Fact Sheet(900x1150)',
                'image_size' => '900x1150',
                'type' => 'community',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Subdivision Map(1100x900)',
                'image_size' => '1100x900',
                'type' => 'community',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'community',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Full View(1100x900)',
                'image_size' => '1100x900',
                'type' => 'community',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Banner (900X900)',
                'image_size' => '900X900',
                'type' => 'community',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];

        GalleryCategory::insert($data);
    }
}
