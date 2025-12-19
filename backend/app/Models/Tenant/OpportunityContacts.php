<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class OpportunityAdditionalContact extends Model
{
    protected $connection = 'tenant';

    protected $table = 'opportunity_additional_contacts';

    protected $fillable = [
        'opportunity_id',
        'additional_contact_id',
    ];

    public $timestamps = true;

    /**
     * Parent opportunity
     */
    public function opportunity()
    {
        return $this->belongsTo(Opportunity::class);
    }

    /**
     * Related contact
     */
    public function contact()
    {
        return $this->belongsTo(Contact::class, 'additional_contact_id');
    }
}