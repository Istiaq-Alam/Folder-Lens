<?php

namespace App\Services;

use App\Enums\OrderStatus;
use App\Models\Order;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;

class OrderService
{
    public function __construct(
        private readonly OrderRepositoryInterface $repository,
    ) {
    }

    public function listAll(): array
    {
        return $this->repository->all()->all();
    }

    public function listByStatus(string $status): array
    {
        $state = OrderStatus::tryFrom($status) ?? OrderStatus::Pending;

        return $this->repository->findByStatus($state)->all();
    }

    public function place(array $data): Order
    {
        $data['order_number'] = 'ORD-' . strtoupper(Str::random(8));
        $data['status'] = OrderStatus::Pending->value;
        $data['total_cents'] = (int) ($data['total_cents'] ?? 0);
        $data['metadata'] = json_encode(['source' => 'api']);

        return DB::transaction(function () use ($data) {
            /** @var Order $order */
            $order = Order::create($data);
            $order->items()->createMany($data['items'] ?? []);
            $order->save();

            return $order;
        });
    }

    public function amend(Order $order, array $data): Order
    {
        $changes = array_filter($data, fn ($value) => $value !== null);
        $changes['updated_by'] = 'api';

        $order->fill($changes);
        $order->save();

        return $order;
    }

    public function cancel(Order $order): void
    {
        $order->status = OrderStatus::Cancelled->value;
        $order->cancelled_at = now();
        $order->save();
    }
}

interface OrderRepositoryInterface
{
    public function all(): Collection;

    public function findByStatus(OrderStatus $status): Collection;

    public function find(int $id): ?Order;

    public function store(array $attributes): Order;
}

class OrderRepository implements OrderRepositoryInterface
{
    public function all(): Collection
    {
        return Order::query()->latest()->get();
    }

    public function findByStatus(OrderStatus $status): Collection
    {
        return Order::query()->where('status', $status->value)->get();
    }

    public function find(int $id): ?Order
    {
        return Order::query()->find($id);
    }

    public function store(array $attributes): Order
    {
        return Order::create($attributes);
    }
}

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->bind(OrderRepositoryInterface::class, OrderRepository::class);
        $this->app->singleton(OrderService::class, OrderService::class);
    }
}
