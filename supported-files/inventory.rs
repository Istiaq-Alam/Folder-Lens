// Rust demo for Folder Lens' function-graph preview.
// It mixes structs, enums, traits, impl blocks and top-level helpers.

use std::collections::HashMap;
use std::fmt;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
enum Category {
    Keyboard,
    Monitor,
    Cable,
    Storage,
}

#[derive(Debug, Clone)]
struct Product {
    sku: String,
    name: String,
    category: Category,
    price: f64,
    stock: u32,
}

impl Product {
    fn new(sku: &str, name: &str, category: Category, price: f64, stock: u32) -> Self {
        Self {
            sku: sku.to_string(),
            name: name.to_string(),
            category,
            price,
            stock,
        }
    }

    fn available(&self) -> bool {
        self.stock > 0
    }

    fn value(&self) -> f64 {
        self.price * self.stock as f64
    }
}

#[derive(Debug)]
struct Inventory {
    products: HashMap<String, Product>,
}

impl Inventory {
    fn new() -> Self {
        Self {
            products: HashMap::new(),
        }
    }

    fn add(&mut self, product: Product) {
        self.products.insert(product.sku.clone(), product);
        log("product added");
    }

    fn find(&self, sku: &str) -> Option<&Product> {
        self.products.get(sku)
    }

    fn restock(&mut self, sku: &str, quantity: u32) -> bool {
        match self.products.get_mut(sku) {
            Some(product) => {
                product.stock += quantity;
                log("restocked");
                true
            }
            None => {
                warn("unknown sku");
                false
            }
        }
    }

    fn take(&mut self, sku: &str, quantity: u32) -> bool {
        match self.products.get_mut(sku) {
            Some(product) if product.stock >= quantity => {
                product.stock -= quantity;
                true
            }
            Some(_) => {
                warn("not enough stock");
                false
            }
            None => {
                warn("missing product");
                false
            }
        }
    }

    fn low_stock(&self, threshold: u32) -> Vec<&Product> {
        let mut items: Vec<&Product> = self
            .products
            .values()
            .filter(|product| product.stock <= threshold)
            .collect();
        items.sort_by_key(|product| product.stock);
        items
    }

    fn total_value(&self) -> f64 {
        self.products
            .values()
            .map(|product| product.value())
            .sum()
    }

    fn by_category(&self, category: Category) -> Vec<&Product> {
        self.products
            .values()
            .filter(|product| product.category == category)
            .collect()
    }

    fn report(&self) -> Vec<String> {
        let mut rows: Vec<String> = self
            .products
            .values()
            .map(|product| format_row(product))
            .collect();
        rows.sort();
        rows.push(format!("total value: {}", format_money(self.total_value())));
        rows
    }
}

trait Summary {
    fn summarize(&self) -> String;
}

impl Summary for Inventory {
    fn summarize(&self) -> String {
        let available = self
            .products
            .values()
            .filter(|product| product.available())
            .count();
        format!("{} products, {} available", self.products.len(), available)
    }
}

#[derive(Debug)]
struct OrderLine {
    sku: String,
    quantity: u32,
    price: f64,
}

#[derive(Debug)]
struct Order {
    id: u32,
    lines: Vec<OrderLine>,
}

impl Order {
    fn new(id: u32) -> Self {
        Self {
            id,
            lines: Vec::new(),
        }
    }

    fn add_line(&mut self, inventory: &Inventory, sku: &str, quantity: u32) -> bool {
        let product = match inventory.find(sku) {
            Some(product) => product,
            None => {
                warn("cannot add unknown product");
                return false;
            }
        };
        if !product.available() {
            warn("product unavailable");
            return false;
        }
        self.lines.push(OrderLine {
            sku: sku.to_string(),
            quantity,
            price: product.price,
        });
        log("line added");
        true
    }

    fn total(&self) -> f64 {
        self.lines
            .iter()
            .map(|line| line.price * line.quantity as f64)
            .sum()
    }

    fn summarize(&self) -> String {
        let units: u32 = self.lines.iter().map(|line| line.quantity).sum();
        format!("order {}: {} lines, {} units", self.id, self.lines.len(), units)
    }

    fn finalize(&mut self, inventory: &mut Inventory) -> bool {
        for line in &self.lines {
            if !inventory.take(&line.sku, line.quantity) {
                return false;
            }
        }
        log("order finalized");
        true
    }
}

impl Summary for Order {
    fn summarize(&self) -> String {
        let units: u32 = self.lines.iter().map(|line| line.quantity).sum();
        format!("order {} with {} units", self.id, units)
    }
}

fn format_money(value: f64) -> String {
    format!("${:.2}", value)
}

fn format_row(product: &Product) -> String {
    let status = if product.available() { "in stock" } else { "sold out" };
    format!("{} - {} ({})", product.name, format_money(product.price), status)
}

fn log(message: &str) {
    println!("[inventory] {}", message);
}

fn warn(message: &str) {
    println!("[inventory] WARN {}", message);
}

fn seed() -> Inventory {
    let mut inventory = Inventory::new();
    inventory.add(Product::new("KB-1", "Keyboard", Category::Keyboard, 49.0, 12));
    inventory.add(Product::new("MN-2", "Monitor", Category::Monitor, 189.5, 4));
    inventory.add(Product::new("CB-3", "Cable", Category::Cable, 9.99, 0));
    inventory.add(Product::new("SS-4", "SSD", Category::Storage, 119.0, 8));
    inventory.restock("CB-3", 25);
    inventory
}

fn checkout(inventory: &mut Inventory) {
    let mut order = Order::new(1001);
    order.add_line(inventory, "KB-1", 2);
    order.add_line(inventory, "MN-2", 1);
    order.add_line(inventory, "CB-3", 3);
    log(&order.summarize());
    if order.finalize(inventory) {
        log(&format!("paid {}", format_money(order.total())));
    }
}

fn print_report(inventory: &Inventory) {
    log(&inventory.summarize());
    for row in inventory.report() {
        println!("{}", row);
    }
}

fn main() {
    let mut inventory = seed();
    checkout(&mut inventory);
    print_report(&inventory);
    for product in inventory.low_stock(6) {
        log(&format!("low stock: {}", product.name));
    }
}
