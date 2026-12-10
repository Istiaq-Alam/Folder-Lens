// Dart demo for Folder Lens' function-graph preview.
class Cart {
  final List<String> items = [];

  void add(String item) {
    items.add(item);
    notify('added $item');
  }

  int count() => items.length;

  double get total => items.length * 9.99;

  String summary() {
    final label = count() == 1 ? 'item' : 'items';
    notify('summary requested');
    return '${count()} $label - \$${total.toStringAsFixed(2)}';
  }
}

void notify(String message) {
  print('[cart] $message');
}

void main() {
  final cart = Cart();
  cart.add('keyboard');
  cart.add('monitor');
  notify(cart.summary());
}
