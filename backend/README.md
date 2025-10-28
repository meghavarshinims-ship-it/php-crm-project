# How to make migration file

php artisan make:migration create_users_table

# How to make migration file into particular folder

php artisan make:migration create_tenant_settings_table --path=database/migrations/tenant


# How to make model

php artisan make:model Setting

# How to make model into folder

php artisan make:model Tenant/Setting


# How to make Service Class

php artisan make:class Services/SubdomainService

# How to make controller

php artisan make:controller ProductController

# How to make controller into folder

php artisan make:controller Laravel/ProductController

# How to make request class

php artisan make:request LoginRequest

# How to make mail class

php artisan make:mail CompanyRegistrationMail

# How to create view

php artisan make:view emails/company-registration

# How to make middleware

php artisan make:middleware TenantMiddleware

# How to make seeder

php artisan make:seeder TenantSeeder

# How to create command

php artisan make:command MigrateTenants

# How to run migration for each tenant

php artisan tenants:migrate --force

# How to run migration for specific tenant 

 - (Specific tenant by ID)
php artisan tenants:migrate --tenant=3 --force
 - (Specific tenant by identifier)
 php artisan tenants:migrate --tenant=acme --force

# Roll back the last migration batch for all tenants, forcing execution:
php artisan tenants:migrate --rollback --force
# Roll back for a specific tenant, forcing execution:
php artisan tenants:migrate --tenant=your_identifier --rollback --force



# How to seed all tenants

php artisan tenants:seed --force

# How to seed specific tenant (Database\\Seeders\\Tenant\\DatabaseSeeder)

- By id
php artisan tenants:seed --tenant=3 --force

-by identifier
php artisan tenants:seed --tenant=acme --force

- Use a custom seeder class
php artisan tenants:seed --class=Database\\Seeders\\Tenant\\PermissionsSeeder --force

# remove specific folder from git cache

git rm -r --cached <folder> // git rm -r --cached dist

# rename folder in git

git rm <old directory> and git add <new directory>
ex : git rm -r database/seeders/tenant and git add database/seeders/Tenant

# Refresh tokens expiring within 2 days for all tenants
php artisan whatsapp:refresh-tokens --days=2

# Force refresh all tokens for all tenants
php artisan whatsapp:refresh-tokens --force

# Refresh tokens for specific tenant only
php artisan whatsapp:refresh-tokens --tenant=tenant_company_123






