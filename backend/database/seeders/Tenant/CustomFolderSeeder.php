<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\Customfields\CustomFolder;
use App\Enums\CustomFolderType;

class CustomFolderSeeder extends Seeder
{
    public function run(): void
    {
        $folders = [
            [
                'key' => 'overview',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'collapsed' => false,
                    'industry_type' => [],
                    'labels' => [
                        'homeBuilder' => 'Buyer Overview',
                        'default' => 'Contact Overview',
                    ],
                ],
            ],
            [
                'key' => 'general_information',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'label' => 'General Information',
                    'collapsed' => true,
                    'industry_type' => [],
                ],
            ],
            [
                'key' => 'additional_information',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'label' => 'Additional Information',
                    'collapsed' => true,
                    'industry_type' => ['homeBuilder'],
                    'condition' => [
                        'industry' => ['homeBuilder'],
                    ],
                ],
            ],
            [
                'key' => 'realtor_details',
                'type' => CustomFolderType::CONTACT,
                'deletable' => false,
                'fields' => [
                    'label' => 'Realtor Details',
                    'collapsed' => true,
                    'industry_type' => ['homeBuilder'],
                ],
            ],
        ];

        foreach ($folders as $folder) {
            CustomFolder::updateOrCreate(
                ['key' => $folder['key'], 'type' => $folder['type']],
                $folder
            );
        }
    }
}
