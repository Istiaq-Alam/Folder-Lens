// Dart demo for Folder Lens' function-graph preview.
// It mixes classes, getters, async work and top-level helpers.

class Product {
  Product(this.id, this.name, this.price, {this.stock = 0});

  final int id;
  final String name;
  final double price;
  int stock;

  bool get available => stock > 0;

  double lineTotal(int quantity) {
    return price * quantity;
  }

  String describe() {
    final status = available ? 'in stock' : 'sold out';
    return '$name (#$id) at \$${price.toStringAsFixed(2)} - $status';
  }
}

class CartItem {
  CartItem(this.product, this.quantity);

  final Product product;
  int quantity;

  double get subtotal => product.lineTotal(quantity);

  String receiptLine() {
    final label = product.describe();
    return '$label x$quantity = \$${subtotal.toStringAsFixed(2)}';
  }
}

class Discount {
  Discount(this.code, this.percent);

  final String code;
  final double percent;

  double apply(double amount) {
    if (percent <= 0) {
      return amount;
    }
    return amount - (amount * percent / 100);
  }

  String label() => '$code (${percent.toStringAsFixed(0)}% off)';
}

class Cart {
  final List<CartItem> items = [];
  Discount? discount;

  void add(Product product, int quantity) {
    if (!product.available) {
      notify('${product.name} is sold out');
      return;
    }
    final existing = findItem(product.id);
    if (existing != null) {
      existing.quantity += quantity;
      notify('updated ${product.name}');
      return;
    }
    items.add(CartItem(product, quantity));
    notify('added ${product.name}');
  }

  CartItem? findItem(int productId) {
    for (final item in items) {
      if (item.product.id == productId) {
        return item;
      }
    }
    return null;
  }

  bool remove(int productId) {
    final before = items.length;
    items.removeWhere((item) => item.product.id == productId);
    if (items.length != before) {
      notify('removed product $productId');
      return true;
    }
    return false;
  }

  double get total {
    var sum = 0.0;
    for (final item in items) {
      sum += item.subtotal;
    }
    return sum;
  }

  double get payable {
    final current = total;
    if (discount == null) {
      return current;
    }
    return discount!.apply(current);
  }

  void applyCode(String code, double percent) {
    discount = Discount(code, percent);
    notify('applied ${discount!.label()}');
  }

  List<String> receiptLines() {
    final lines = items.map((item) => item.receiptLine()).toList();
    lines.add('Subtotal: \$${total.toStringAsFixed(2)}');
    lines.add('Payable: \$${payable.toStringAsFixed(2)}');
    return lines;
  }

  void clear() {
    items.clear();
    discount = null;
    notify('cart cleared');
  }
}

class Inventory {
  final Map<int, Product> products = {};

  void seed() {
    add(Product(1, 'Keyboard', 49.0, stock: 12));
    add(Product(2, 'Monitor', 189.5, stock: 4));
    add(Product(3, 'Cable', 9.99, stock: 0));
    add(Product(4, 'Mouse', 29.0, stock: 20));
  }

  void add(Product product) {
    products[product.id] = product;
  }

  Product? lookup(int id) => products[id];

  bool take(int id, int quantity) {
    final product = lookup(id);
    if (product == null || product.stock < quantity) {
      notify('not enough stock for product $id');
      return false;
    }
    product.stock -= quantity;
    return true;
  }

  List<String> report() {
    final rows = <String>[];
    for (final product in products.values) {
      rows.add(product.describe());
    }
    return rows;
  }
}

class CheckoutService {
  CheckoutService(this.inventory, this.cart);

  final Inventory inventory;
  final Cart cart;

  Future<String> checkout() async {
    if (cart.items.isEmpty) {
      notify('checkout skipped: empty cart');
      return 'empty';
    }
    for (final item in cart.items) {
      final ok = inventory.take(item.product.id, item.quantity);
      if (!ok) {
        return 'failed';
      }
    }
    notify('checkout complete');
    return 'paid \$${cart.payable.toStringAsFixed(2)}';
  }
}

void notify(String message) {
  print('[shop] $message');
}

void printReceipt(Cart cart) {
  for (final line in cart.receiptLines()) {
    notify(line);
  }
}

void fillCart(Cart cart, Inventory inventory) {
  final keyboard = inventory.lookup(1);
  final monitor = inventory.lookup(2);
  final cable = inventory.lookup(3);
  if (keyboard != null) {
    cart.add(keyboard, 2);
  }
  if (monitor != null) {
    cart.add(monitor, 1);
  }
  if (cable != null) {
    cart.add(cable, 3);
  }
  cart.applyCode('SAVE10', 10);
}

Future<void> main() async {
  final inventory = Inventory();
  inventory.seed();
  final cart = Cart();
  fillCart(cart, inventory);
  cart.remove(2);
  printReceipt(cart);
  final service = CheckoutService(inventory, cart);
  final result = await service.checkout();
  notify(result);
  notify(inventory.report().join(' | '));
}
