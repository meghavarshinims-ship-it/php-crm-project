<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Carbon\Carbon;

class EmailVerification extends Model
{
    protected $fillable = [
        'company_id',
        'token',
        'expires_at',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
    ];

    /**
     * Get the company that owns the verification token
     */
    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    /**
     * Generate a new verification token
     */
    public static function generateToken(): string
    {
        return Str::random(64);
    }

    /**
     * Create a new verification token for a company
     */
    public static function createForCompany(int $companyId, int $expiryHours = 48): self
    {
        // Delete any existing tokens for this company
        self::where('company_id', $companyId)->delete();

        return self::create([
            'company_id' => $companyId,
            'token' => self::generateToken(),
            'expires_at' => Carbon::now()->addHours($expiryHours),
        ]);
    }

    /**
     * Check if the token is expired
     */
    public function isExpired(): bool
    {
        return Carbon::now()->isAfter($this->expires_at);
    }

    /**
     * Check if the token is valid (exists and not expired)
     */
    public function isValid(): bool
    {
        return !$this->isExpired();
    }

    /**
     * Find a valid token
     */
    public static function findValidToken(string $token): ?self
    {
        $verification = self::where('token', $token)->first();

        if (!$verification || $verification->isExpired()) {
            return null;
        }

        return $verification;
    }
}
