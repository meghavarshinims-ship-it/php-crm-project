<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Pricing\Feature;
use App\Models\Pricing\FeatureSection;
use App\Models\Pricing\Plan;
use App\Models\Pricing\PlanFeature;
use App\Models\Pricing\PlanPrice;
use App\Models\Pricing\TimePeriod;
use Illuminate\Support\Facades\DB;

class PricingSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Create Time Period
        \Illuminate\Support\Facades\Schema::disableForeignKeyConstraints();
        TimePeriod::truncate();
        PlanPrice::truncate();
        PlanFeature::truncate();
        Feature::truncate();
        FeatureSection::truncate();
        Plan::truncate();
        \Illuminate\Support\Facades\Schema::enableForeignKeyConstraints();

        $monthly = TimePeriod::firstOrCreate(
            ['slug' => 'monthly'],
            [
                'name' => 'Monthly',
                'duration_months' => 1,
                'discount_percent' => 0,
                'sort_order' => 1,
                'is_active' => true
            ]
        );

        // 2. Create Plans
        $plans_data = [
            'Basic' => [
                'name' => 'Basic',
                'description' => 'Essential tools for individuals',
                'price' => 0,
                'sort' => 1,
                'cta' => 'Get Started'
            ],
            'Starter' => [
                'name' => 'Starter',
                'description' => 'For small teams getting started',
                'price' => 15,
                'sort' => 2,
                'cta' => 'Start Free Trial'
            ],
            'Growth' => [
                'name' => 'Growth',
                'description' => 'For growing businesses',
                'price' => 29,
                'sort' => 3,
                'cta' => 'Start Free Trial'
            ],
            'Pro / Agency' => [
                'name' => 'Pro / Agency',
                'description' => 'Advanced features for agencies and pros',
                'price' => 59,
                'sort' => 4,
                'cta' => 'Contact Sales'
            ],
        ];

        $plans = [];
        foreach ($plans_data as $key => $data) {
            $plan = Plan::firstOrCreate(
                ['name' => $data['name']],
                [
                    'description' => $data['description'],
                    'sort_order' => $data['sort'],
                    'cta_text' => $data['cta'],
                    'is_active' => true
                ]
            );
            $plans[$key] = $plan;

            // Create Price
            PlanPrice::firstOrCreate(
                [
                    'plan_id' => $plan->id,
                    'time_period_id' => $monthly->id
                ],
                [
                    'price' => $data['price'],
                    'currency' => 'USD'
                ]
            );
        }

        // 3. Define Feature Sections and Features
        $sections = [
            'Core CRM' => [
                'Dashboard',
                'Contacts',
                'Opportunities',
                'Custom Fields (Contacts & Opportunities)',
            ],
            'Engagement & Communication' => [
                'Unified Inbox (Email + Chat)',
                'Email Templates',
                'Sequences (Automation)',
                'Gmail / Outlook / SMTP / IMAP',
                'WhatsApp Templates',
                'Phone (Twilio Numbers)',
            ],
            'Product & Sales Tools' => [
                'Products',
                'Assets – Files Entry',
                'Assets – Google Drive',
                'Assets – Dropbox',
                'Sites (Your Product)',
                'Survey (Your Product)',
            ],
            'Operations & Team' => [
                'Employees',
                'Roles & Permissions',
                'Calendar (Employee Calendar)',
                'Route Planner',
            ],
            'Automation, Reports & Intelligence' => [
                'Reports',
                'OpenAI / Gemini Integration',
                'Stripe Integration',
                'Google Maps Integration',
            ],
            'Support & Admin' => [
                'Company Settings',
                'Billing Management',
                'NinjaSupport Access',
            ],
        ];

        // 4. Create Sections and Features
        $features_map = [];
        $sort_sec = 1;
        foreach ($sections as $sec_name => $feat_names) {
            $section = FeatureSection::firstOrCreate(
                ['name' => $sec_name],
                ['sort_order' => $sort_sec++]
            );

            $sort_feat = 1;
            foreach ($feat_names as $fname) {
                $feature = Feature::firstOrCreate(
                    ['name' => $fname, 'feature_section_id' => $section->id],
                    ['sort_order' => $sort_feat++]
                );
                $features_map[$fname] = $feature;
            }
        }

        // 5. Assign Feature Values for Each Plan

        // Helper to set plan feature
        $set = function ($plan_key, $feature_name, $value) use ($plans, $features_map) {
            if (!isset($plans[$plan_key]) || !isset($features_map[$feature_name])) return;

            PlanFeature::updateOrCreate(
                [
                    'plan_id' => $plans[$plan_key]->id,
                    'feature_id' => $features_map[$feature_name]->id,
                ],
                ['value' => $value]
            );
        };

        // --- Core CRM ---
        // Dashboard
        $set('Basic', 'Dashboard', 'Yes');
        $set('Starter', 'Dashboard', 'Yes');
        $set('Growth', 'Dashboard', 'Yes');
        $set('Pro / Agency', 'Dashboard', 'Yes');

        // Contacts
        $set('Basic', 'Contacts', 'Up to 500 (Overall)');
        $set('Starter', 'Contacts', 'Up to 2,000 (Overall)');
        $set('Growth', 'Contacts', 'Up to 10,000 (Overall)');
        $set('Pro / Agency', 'Contacts', 'Unlimited (Overall)');

        // Opportunities
        $set('Basic', 'Opportunities', 'Yes (1 Pipeline)'); // Simplified from "1 Pipeline 1 opurtunities"
        $set('Starter', 'Opportunities', 'Yes');
        $set('Growth', 'Opportunities', 'Yes');
        $set('Pro / Agency', 'Opportunities', 'Yes');

        // Custom Fields
        $set('Basic', 'Custom Fields (Contacts & Opportunities)', 'No');
        $set('Starter', 'Custom Fields (Contacts & Opportunities)', 'Yes');
        $set('Growth', 'Custom Fields (Contacts & Opportunities)', 'Yes');
        $set('Pro / Agency', 'Custom Fields (Contacts & Opportunities)', 'Yes');

        // --- Engagement & Communication ---
        // Unified Inbox
        $set('Basic', 'Unified Inbox (Email + Chat)', 'No');
        $set('Starter', 'Unified Inbox (Email + Chat)', 'Yes');
        $set('Growth', 'Unified Inbox (Email + Chat)', 'Yes');
        $set('Pro / Agency', 'Unified Inbox (Email + Chat)', 'Yes');

        // Email Templates
        $set('Basic', 'Email Templates', 'Limited'); // Interpreting "?" as "Limited"
        $set('Starter', 'Email Templates', 'Customizable');
        $set('Growth', 'Email Templates', 'Customizable');
        $set('Pro / Agency', 'Email Templates', 'Customizable');

        // Sequences
        $set('Basic', 'Sequences (Automation)', 'No');
        $set('Starter', 'Sequences (Automation)', 'No');
        $set('Growth', 'Sequences (Automation)', 'Yes');
        $set('Pro / Agency', 'Sequences (Automation)', 'Yes');

        // Gmail ...
        $set('Basic', 'Gmail / Outlook / SMTP / IMAP', 'No');
        $set('Starter', 'Gmail / Outlook / SMTP / IMAP', 'Yes');
        $set('Growth', 'Gmail / Outlook / SMTP / IMAP', 'Yes');
        $set('Pro / Agency', 'Gmail / Outlook / SMTP / IMAP', 'Yes');

        // WhatsApp
        $set('Basic', 'WhatsApp Templates', 'No');
        $set('Starter', 'WhatsApp Templates', 'No');
        $set('Growth', 'WhatsApp Templates', 'Yes');
        $set('Pro / Agency', 'WhatsApp Templates', 'Yes');

        // Phone
        $set('Basic', 'Phone (Twilio Numbers)', 'No');
        $set('Starter', 'Phone (Twilio Numbers)', 'No');
        $set('Growth', 'Phone (Twilio Numbers)', 'Yes');
        $set('Pro / Agency', 'Phone (Twilio Numbers)', 'Yes');

        // --- Product & Sales Tools ---
        // Products
        $set('Basic', 'Products', 'No');
        $set('Starter', 'Products', 'Yes');
        $set('Growth', 'Products', 'Yes');
        $set('Pro / Agency', 'Products', 'Yes');

        // Assets - Files
        $set('Basic', 'Assets – Files Entry', 'No');
        $set('Starter', 'Assets – Files Entry', 'Yes');
        $set('Growth', 'Assets – Files Entry', 'Yes');
        $set('Pro / Agency', 'Assets – Files Entry', 'Yes');

        // Assets - Drive
        $set('Basic', 'Assets – Google Drive', 'No');
        $set('Starter', 'Assets – Google Drive', 'Yes');
        $set('Growth', 'Assets – Google Drive', 'Yes');
        $set('Pro / Agency', 'Assets – Google Drive', 'Yes');

        // Assets - Dropbox
        $set('Basic', 'Assets – Dropbox', 'No');
        $set('Starter', 'Assets – Dropbox', 'Yes');
        $set('Growth', 'Assets – Dropbox', 'Yes');
        $set('Pro / Agency', 'Assets – Dropbox', 'Yes');

        // Sites
        $set('Basic', 'Sites (Your Product)', 'No');
        $set('Starter', 'Sites (Your Product)', '1 Site');
        $set('Growth', 'Sites (Your Product)', '3 Sites');
        $set('Pro / Agency', 'Sites (Your Product)', 'Unlimited');

        // Survey
        $set('Basic', 'Survey (Your Product)', 'No');
        $set('Starter', 'Survey (Your Product)', 'No');
        $set('Growth', 'Survey (Your Product)', 'Yes');
        $set('Pro / Agency', 'Survey (Your Product)', 'Yes');

        // --- Operations & Team ---
        // Employees
        $set('Basic', 'Employees', '3');
        $set('Starter', 'Employees', 'Up to 5');
        $set('Growth', 'Employees', 'Up to 10');
        $set('Pro / Agency', 'Employees', 'Unlimited');

        // Roles
        $set('Basic', 'Roles & Permissions', 'No');
        $set('Starter', 'Roles & Permissions', 'Yes');
        $set('Growth', 'Roles & Permissions', 'Yes');
        $set('Pro / Agency', 'Roles & Permissions', 'Yes');

        // Calendar
        $set('Basic', 'Calendar (Employee Calendar)', '1');
        $set('Starter', 'Calendar (Employee Calendar)', 'Yes');
        $set('Growth', 'Calendar (Employee Calendar)', 'Yes');
        $set('Pro / Agency', 'Calendar (Employee Calendar)', 'Yes');

        // Route Planner
        $set('Basic', 'Route Planner', 'No');
        $set('Starter', 'Route Planner', 'No');
        $set('Growth', 'Route Planner', 'Yes');
        $set('Pro / Agency', 'Route Planner', 'Yes');

        // --- Automation ---
        // Reports
        $set('Basic', 'Reports', 'No');
        $set('Starter', 'Reports', 'Basic');
        $set('Growth', 'Reports', 'Advanced');
        $set('Pro / Agency', 'Reports', 'Advanced');

        // AI
        $set('Basic', 'OpenAI / Gemini Integration', 'No');
        $set('Starter', 'OpenAI / Gemini Integration', 'No');
        $set('Growth', 'OpenAI / Gemini Integration', 'Yes');
        $set('Pro / Agency', 'OpenAI / Gemini Integration', 'Yes');

        // Stripe
        $set('Basic', 'Stripe Integration', 'No');
        $set('Starter', 'Stripe Integration', 'No');
        $set('Growth', 'Stripe Integration', 'Yes');
        $set('Pro / Agency', 'Stripe Integration', 'Yes');

        // Maps
        $set('Basic', 'Google Maps Integration', 'No');
        $set('Starter', 'Google Maps Integration', 'Yes');
        $set('Growth', 'Google Maps Integration', 'Yes');
        $set('Pro / Agency', 'Google Maps Integration', 'Yes');

        // --- Support ---
        // Company Settings
        $set('Basic', 'Company Settings', 'Yes');
        $set('Starter', 'Company Settings', 'Yes');
        $set('Growth', 'Company Settings', 'Yes');
        $set('Pro / Agency', 'Company Settings', 'Yes');

        // Billing
        $set('Basic', 'Billing Management', 'No');
        $set('Starter', 'Billing Management', 'Yes');
        $set('Growth', 'Billing Management', 'Yes');
        $set('Pro / Agency', 'Billing Management', 'Yes');

        // Support
        $set('Basic', 'NinjaSupport Access', 'Community');
        $set('Starter', 'NinjaSupport Access', 'Standard');
        $set('Growth', 'NinjaSupport Access', 'Priority');
        $set('Pro / Agency', 'NinjaSupport Access', 'Priority');
    }
}
