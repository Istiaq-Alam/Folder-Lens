<?php
// Procedural PHP demo: top-level functions + mixed inline HTML + heredoc/nowdoc.
declare(strict_types=1);

$title = 'Order Summary';
$orders = [
    ['number' => 'ORD-1001', 'total' => 2499, 'status' => 'paid'],
    ['number' => 'ORD-1002', 'total' => 8900, 'status' => 'pending'],
];

function money(int $cents): string
{
    return '$' . number_format($cents / 100, 2);
}

function summarize(array $orders): array
{
    $totals = ['paid' => 0, 'pending' => 0, 'count' => 0];

    foreach ($orders as $order) {
        if (! isset($order['status'], $order['total'])) {
            continue;
        }

        $totals[$order['status']] = ($totals[$order['status']] ?? 0) + $order['total'];
        $totals['count']++;

        switch ($order['status']) {
            case 'paid':
                $totals['last_paid'] = $order['number'];
                break;
            default:
                break;
        }
    }

    return $totals;
}

function renderRows(array $orders): string
{
    $html = '';

    foreach ($orders as $order) {
        $html .= '<tr><td>' . htmlspecialchars($order['number']) . '</td><td>' . money($order['total']) . '</td></tr>';
    }

    return $html;
}

$totals = summarize($orders);
$summary = <<<HTML
<h1>{$title}</h1>
<p>Orders: {$totals['count']} · Paid: {money($totals['paid'])}</p>
HTML;

$note = <<<'NOTE'
Procedural demo — braces { } and words like class or if inside strings stay text.
NOTE;
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title><?= htmlspecialchars($title) ?> — PHP demo</title>
</head>
<body>
  <section class="summary">
    <?= $summary ?>
    <table>
      <thead><tr><th>Order</th><th>Total</th></tr></thead>
      <tbody><?= renderRows($orders) ?></tbody>
    </table>
    <p><?= htmlspecialchars($note) ?></p>
  </section>
</body>
</html>
