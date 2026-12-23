<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreOrderRequest;
use App\Http\Resources\OrderResource;
use App\Models\Order;
use App\Services\OrderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Route;

/*
 * Demo controller for the Folder Lens PHP visualizer.
 * Routes, FormRequest, controller actions, a try/catch, a loop and a Resource
 * all live in this one file so Class Map and Data Flow have a complete chain.
 */

Route::get('/orders', [OrderController::class, 'index']);
Route::post('/orders', [OrderController::class, 'store']);
Route::get('/orders/{order}', [OrderController::class, 'show']);
Route::put('/orders/{order}', [OrderController::class, 'update']);
Route::delete('/orders/{order}', [OrderController::class, 'destroy']);

abstract class Controller
{
    protected function ok(mixed $data, int $status = 200): mixed
    {
        return response()->json($data, $status);
    }
}

class StoreOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_id' => ['required', 'integer', 'exists:customers,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.sku' => ['required', 'string', 'max:64'],
            'items.*.qty' => ['required', 'integer', 'min:1'],
            'coupon_code' => ['nullable', 'string', 'max:32'],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderService $orders,
    ) {
    }

    public function index(Request $request): JsonResponse
    {
        $status = $request->query('status');
        $orders = $this->orders->listAll();

        if ($status !== null) {
            return response()->json(OrderResource::collection($this->orders->listByStatus($status)));
        }

        return response()->json(OrderResource::collection($orders));
    }

    public function store(StoreOrderRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['ip_address'] = request()->ip();
        $data['note'] = trim((string) ($data['note'] ?? ''));
        unset($data['coupon_code']);

        try {
            $order = $this->orders->place($data);
        } catch (\Throwable $e) {
            report($e);
            return response()->json(['error' => 'Could not place order'], 500);
        }

        return (new OrderResource($order))->response()->setStatusCode(201);
    }

    public function show(Order $order): JsonResponse
    {
        return response()->json(new OrderResource($order));
    }

    public function update(StoreOrderRequest $request, Order $order): JsonResponse
    {
        $data = $request->validated();
        $order = $this->orders->amend($order, $data);

        return response()->json(new OrderResource($order));
    }

    public function destroy(Order $order): JsonResponse
    {
        $this->orders->cancel($order);

        return response()->json(null, 204);
    }
}

class OrderResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'order_number' => $this->order_number,
            'status' => $this->status->value ?? $this->status,
            'total_cents' => $this->total_cents,
            'note' => $this->note,
            'items' => OrderItemResource::collection($this->whenLoaded('items')),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
