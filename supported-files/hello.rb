# Ruby demo for Folder Lens' generic code preview.
class Basket
  attr_reader :items

  def initialize
    @items = []
  end

  def add(name, price)
    @items << { name: name, price: price }
  end

  def total
    @items.sum { |item| item[:price] }
  end
end

basket = Basket.new
basket.add('keyboard', 49.0)
basket.add('monitor', 189.5)

puts "Items: #{basket.items.length}"
puts format('Total: $%.2f', basket.total)
