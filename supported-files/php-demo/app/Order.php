<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Eloquent models, a trait, a backed enum, a migration and PHP 8.4 style syntax.

trait Auditable
{
    public function touchAudit(string $event): void
    {
        if (! $this->exists) {
            return;
        }

        $this->forceFill(['audited_at' => now(), 'audit_event' => $event])->save();
    }
}

enum OrderStatus: string
{
    case Pending = 'pending';
    case Paid = 'paid';
    case Shipped = 'shipped';
    case Cancelled = 'cancelled';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'Awaiting payment',
            self::Paid => 'Payment received',
            self::Shipped => 'On the way',
            self::Cancelled => 'Cancelled',
        };
    }

    public function isFinal(): bool
    {
        return $this === self::Cancelled || $this === self::Shipped;
    }
}

class Order extends Model
{
    use Auditable;

    protected $table = 'orders';

    protected $fillable = [
        'customer_id',
        'order_number',
        'status',
        'total_cents',
        'note',
        'ip_address',
        'metadata',
    ];

    protected $hidden = [
        'ip_address',
        'updated_by',
    ];

    protected $casts = [
        'customer_id' => 'integer',
        'total_cents' => 'integer',
        'status' => OrderStatus::class,
        'metadata' => 'array',
        'cancelled_at' => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }
}

class OrderItem extends Model
{
    protected $fillable = ['order_id', 'sku', 'qty', 'price_cents'];

    protected $casts = [
        'qty' => 'integer',
        'price_cents' => 'integer',
    ];

    public function order(): BelongsTo
    {
        return $this->belongsTo(Order::class);
    }
}

class Customer extends Model
{
    protected $fillable = ['name', 'email', 'phone'];

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class);
    }
}

class CreateOrdersTable extends Migration
{
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('customer_id');
            $table->string('order_number', 32)->unique();
            $table->string('status', 16)->default('pending');
            $table->unsignedInteger('total_cents')->default(0);
            $table->text('note')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->json('metadata')->nullable();
            $table->timestamp('cancelled_at')->nullable();
            $table->timestamp('audited_at')->nullable();
            $table->string('updated_by', 64)->nullable();
            $table->timestamps();

            $table->foreign('customer_id')->references('id')->on('customers');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
}
