#include <iostream>
#include <string>
#include <vector>

// Small C++ demo for Folder Lens' code preview.
class Inventory {
public:
    void add(const std::string& item) { items_.push_back(item); }

    std::size_t size() const { return items_.size(); }

    void print() const {
        for (const auto& item : items_) {
            std::cout << "- " << item << "\n";
        }
    }

private:
    std::vector<std::string> items_;
};

int main() {
    Inventory inventory;
    inventory.add("keyboard");
    inventory.add("monitor");

    std::cout << "Inventory (" << inventory.size() << " items)\n";
    inventory.print();
    return 0;
}
