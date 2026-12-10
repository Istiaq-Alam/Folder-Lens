// Swift demo for Folder Lens' syntax-highlighted source preview.
// It mixes protocols, structs, classes, enums and top-level helpers.

import Foundation

enum Genre: String, CaseIterable {
    case fiction = "Fiction"
    case science = "Science"
    case history = "History"
    case technology = "Technology"
}

protocol Describable {
    func describe() -> String
}

struct Book: Describable {
    let id: Int
    let title: String
    let author: String
    let genre: Genre
    var copies: Int

    var available: Bool {
        return copies > 0
    }

    func describe() -> String {
        let status = available ? "available" : "checked out"
        return "#\(id) \(title) by \(author) [\(genre.rawValue)] - \(status)"
    }
}

struct Member: Describable {
    let id: Int
    let name: String
    var borrowed: [Int]

    func describe() -> String {
        return "\(name) (#\(id)) with \(borrowed.count) books"
    }

    func has(_ bookId: Int) -> Bool {
        return borrowed.contains(bookId)
    }
}

struct Loan {
    let bookId: Int
    let memberId: Int
    let dueDate: Date

    func isOverdue(now: Date = Date()) -> Bool {
        return now > dueDate
    }
}

class Library {
    private var books: [Int: Book] = [:]
    private var members: [Int: Member] = [:]
    private var loans: [Loan] = []

    func add(book: Book) {
        books[book.id] = book
        log("added \(book.title)")
    }

    func register(member: Member) {
        members[member.id] = member
        log("registered \(member.name)")
    }

    func findBook(_ id: Int) -> Book? {
        return books[id]
    }

    func findMember(_ id: Int) -> Member? {
        return members[id]
    }

    func checkout(bookId: Int, memberId: Int, days: Int = 14) -> Bool {
        guard var book = findBook(bookId) else {
            warn("unknown book")
            return false
        }
        guard var member = findMember(memberId) else {
            warn("unknown member")
            return false
        }
        guard book.available else {
            warn("no copies left")
            return false
        }
        if member.borrowed.count >= 5 {
            warn("member limit reached")
            return false
        }
        book.copies -= 1
        member.borrowed.append(bookId)
        books[bookId] = book
        members[memberId] = member
        let due = Calendar.current.date(byAdding: .day, value: days, to: Date()) ?? Date()
        loans.append(Loan(bookId: bookId, memberId: memberId, dueDate: due))
        log("checked out \(book.title)")
        return true
    }

    func returnBook(bookId: Int, memberId: Int) -> Bool {
        guard var book = findBook(bookId), var member = findMember(memberId) else {
            return false
        }
        guard member.has(bookId) else {
            warn("book was not borrowed by this member")
            return false
        }
        book.copies += 1
        member.borrowed.removeAll { $0 == bookId }
        books[bookId] = book
        members[memberId] = member
        loans.removeAll { $0.bookId == bookId && $0.memberId == memberId }
        log("returned \(book.title)")
        return true
    }

    func availableBooks() -> [Book] {
        return books.values.filter { $0.available }.sorted { $0.title < $1.title }
    }

    func books(for genre: Genre) -> [Book] {
        return books.values.filter { $0.genre == genre }
    }

    func overdueLoans(now: Date = Date()) -> [Loan] {
        return loans.filter { $0.isOverdue(now: now) }
    }

    func report() -> [String] {
        var rows = books.values.map { $0.describe() }
        rows.sort()
        rows.append("members: \(members.count)")
        rows.append("active loans: \(loans.count)")
        return rows
    }
}

func log(_ message: String) {
    print("[library] \(message)")
}

func warn(_ message: String) {
    print("[library] WARN \(message)")
}

func formatDate(_ date: Date) -> String {
    let formatter = DateFormatter()
    formatter.dateFormat = "yyyy-MM-dd"
    return formatter.string(from: date)
}

func seedLibrary() -> Library {
    let library = Library()
    library.add(book: Book(id: 1, title: "The Pragmatic Programmer", author: "Hunt & Thomas", genre: .technology, copies: 3))
    library.add(book: Book(id: 2, title: "Dune", author: "Frank Herbert", genre: .fiction, copies: 2))
    library.add(book: Book(id: 3, title: "A Brief History of Time", author: "Stephen Hawking", genre: .science, copies: 0))
    library.add(book: Book(id: 4, title: "The Art of War", author: "Sun Tzu", genre: .history, copies: 1))
    library.register(member: Member(id: 10, name: "Ada", borrowed: []))
    library.register(member: Member(id: 11, name: "Grace", borrowed: []))
    return library
}

func runDemo() {
    let library = seedLibrary()
    library.checkout(bookId: 1, memberId: 10)
    library.checkout(bookId: 2, memberId: 10)
    library.checkout(bookId: 3, memberId: 11)
    library.returnBook(bookId: 1, memberId: 10)
    for row in library.report() {
        log(row)
    }
    for book in library.books(for: .fiction) {
        log("fiction: \(book.title)")
    }
    let overdue = library.overdueLoans()
    log("overdue: \(overdue.count)")
    log("available: \(library.availableBooks().count)")
    if let first = library.findBook(2) {
        log("first fiction: \(first.title)")
    }
    if let member = library.findMember(10) {
        log("\(formatDate(Date())) \(member.describe())")
    }
}

runDemo()
