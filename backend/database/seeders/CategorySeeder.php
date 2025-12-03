<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Category;

class CategorySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = [
            // Business & Finance
            ['group' => 'Business & Finance', 'name' => 'Finance & FinTech'],
            ['group' => 'Business & Finance', 'name' => 'HR & Recruitment'],
            ['group' => 'Business & Finance', 'name' => 'Marketing & Sales'],
            ['group' => 'Business & Finance', 'name' => 'Startup & Small Business'],

            // Consumer & Lifestyle
            ['group' => 'Consumer & Lifestyle', 'name' => 'Education & Learning'],
            ['group' => 'Consumer & Lifestyle', 'name' => 'Health & Wellness'],
            ['group' => 'Consumer & Lifestyle', 'name' => 'Home & Living'],
            ['group' => 'Consumer & Lifestyle', 'name' => 'Productivity'],

            // E-commerce & Retail
            ['group' => 'E-commerce & Retail', 'name' => 'E-commerce'],
            ['group' => 'E-commerce & Retail', 'name' => 'Logistics & Delivery'],
            ['group' => 'E-commerce & Retail', 'name' => 'Retail Tech'],

            // Entertainment & Creativity
            ['group' => 'Entertainment & Creativity', 'name' => 'Design & Art'],
            ['group' => 'Entertainment & Creativity', 'name' => 'Gaming'],
            ['group' => 'Entertainment & Creativity', 'name' => 'Music & Audio'],
            ['group' => 'Entertainment & Creativity', 'name' => 'Video & Content Creation'],

            // Fun & Experimental
            ['group' => 'Fun & Experimental', 'name' => 'Beta & Early Access'],
            ['group' => 'Fun & Experimental', 'name' => 'DIY & Makers'],
            ['group' => 'Fun & Experimental', 'name' => 'Side Projects & Hacks'],

            // Hardware & Gadgets
            ['group' => 'Hardware & Gadgets', 'name' => 'Consumer Electronics'],
            ['group' => 'Hardware & Gadgets', 'name' => 'IoT & Connectivity'],
            ['group' => 'Hardware & Gadgets', 'name' => 'Robotics & Automation'],

            // Industry-Specific
            ['group' => 'Industry-Specific', 'name' => 'Healthcare & MedTech'],
            ['group' => 'Industry-Specific', 'name' => 'Legal & Compliance'],
            ['group' => 'Industry-Specific', 'name' => 'Real Estate & PropTech'],

            // Social & Community
            ['group' => 'Social & Community', 'name' => 'Community & Networking'],
            ['group' => 'Social & Community', 'name' => 'Diversity & Inclusion'],
            ['group' => 'Social & Community', 'name' => 'Social Media'],

            // Sustainability & Impact
            ['group' => 'Sustainability & Impact', 'name' => 'Green Tech'],
            ['group' => 'Sustainability & Impact', 'name' => 'Nonprofit Tools'],
            ['group' => 'Sustainability & Impact', 'name' => 'Social Impact'],

            // Technology & Software
            ['group' => 'Technology & Software', 'name' => 'AI & Machine Learning'],
            ['group' => 'Technology & Software', 'name' => 'Developer Tools'],
            ['group' => 'Technology & Software', 'name' => 'SaaS & Tools'],
            ['group' => 'Technology & Software', 'name' => 'Web3 & Blockchain'],

            // Travel & Mobility
            ['group' => 'Travel & Mobility', 'name' => 'Mobility & Transportation'],
            ['group' => 'Travel & Mobility', 'name' => 'Travel & Tourism'],
        ];

        foreach ($categories as $category) {
            Category::create($category);
        }
    }
}
