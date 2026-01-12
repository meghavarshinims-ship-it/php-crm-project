<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class SavedRouteStop extends Model
{
    protected $connection = 'tenant';

    protected $fillable = [
        'saved_route_id',
        'appointment_id',
        'contact_id',
        'stop_order',
        'latitude',
        'longitude',
    ];

    public function route()
    {
        return $this->belongsTo(SavedRoute::class, 'saved_route_id');
    }

    public function appointment()
    {
        return $this->belongsTo(CalendarAppointment::class, 'appointment_id');
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class, 'contact_id');
    }
}
