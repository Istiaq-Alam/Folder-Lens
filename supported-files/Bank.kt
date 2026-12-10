// Kotlin demo for Folder Lens' function-graph preview.
// It mixes classes, interfaces, inheritance, expression bodies and top-level helpers.

enum class AccountType { CHECKING, SAVINGS }

data class Account(
    val id: Int,
    val owner: String,
    val type: AccountType = AccountType.CHECKING,
    var balance: Double = 0.0
)

data class Transaction(val accountId: Int, val label: String, val amount: Double)

interface Logger {
    fun info(message: String)
    fun warn(message: String)
}

class ConsoleLogger(private val prefix: String = "bank") : Logger {
    override fun info(message: String) {
        println("[$prefix] $message")
        audit(message)
    }

    override fun warn(message: String) {
        println("[$prefix] WARN $message")
        audit("warning: $message")
    }

    private fun audit(message: String) {
        if (message.isNotEmpty()) {
            store(message)
        }
    }

    private fun store(message: String) {
        // In a real service this would append to an audit log.
        if (message.length > 120) {
            println("audit entry truncated")
        }
    }
}

class Bank(private val logger: Logger = ConsoleLogger()) {
    private val accounts = mutableListOf<Account>()
    private val transactions = mutableListOf<Transaction>()
    private var nextId = 1

    fun open(owner: String, type: AccountType = AccountType.CHECKING): Account {
        val account = Account(nextId, owner, type)
        nextId += 1
        accounts.add(account)
        logger.info("opened account ${account.id} for $owner")
        return account
    }

    fun close(account: Account): Boolean {
        if (!accounts.remove(account)) {
            logger.warn("account ${account.id} was not found")
            return false
        }
        logger.info("closed account ${account.id}")
        return true
    }

    fun deposit(account: Account, amount: Double): Double {
        validate(amount)
        account.balance += amount
        record(account, "deposit", amount)
        logger.info("deposit $amount to ${account.id}")
        return account.balance
    }

    fun withdraw(account: Account, amount: Double): Double {
        validate(amount)
        if (amount > account.balance) {
            logger.warn("insufficient funds on ${account.id}")
            throw IllegalArgumentException("insufficient funds")
        }
        account.balance -= amount
        record(account, "withdraw", -amount)
        logger.info("withdraw $amount from ${account.id}")
        return account.balance
    }

    fun transfer(from: Account, to: Account, amount: Double): Boolean {
        withdraw(from, amount)
        deposit(to, amount)
        logger.info("transfer $amount from ${from.id} to ${to.id}")
        return true
    }

    fun applyInterest(rate: Double): Double {
        var total = 0.0
        accounts.forEach { account ->
            if (account.type == AccountType.SAVINGS) {
                val interest = calculateInterest(account.balance, rate)
                account.balance += interest
                record(account, "interest", interest)
                total += interest
            }
        }
        logger.info("applied interest: $total")
        return total
    }

    fun find(id: Int): Account? = accounts.firstOrNull { it.id == id }

    fun total(): Double = accounts.sumOf { it.balance }

    fun statement(account: Account): String {
        val rows = transactions.filter { it.accountId == account.id }
        val movement = rows.sumOf { it.amount }
        return formatStatement(account, movement, rows.size)
    }

    private fun validate(amount: Double) {
        if (amount <= 0.0) {
            throw IllegalArgumentException("amount must be positive")
        }
    }

    private fun calculateInterest(balance: Double, rate: Double): Double {
        if (balance <= 0.0) {
            return 0.0
        }
        return balance * rate
    }

    private fun record(account: Account, label: String, amount: Double) {
        transactions.add(Transaction(account.id, label, amount))
        if (transactions.size > 500) {
            compact()
        }
    }

    private fun compact() {
        val recent = transactions.takeLast(100)
        transactions.clear()
        transactions.addAll(recent)
        logger.info("compacted transaction history")
    }
}

fun log(message: String) = println("[demo] $message")

fun formatMoney(value: Double): String = "$" + String.format("%.2f", value)

fun formatStatement(account: Account, movement: Double, rows: Int): String {
    val direction = if (movement >= 0.0) "up" else "down"
    return "account ${account.id} (${account.owner}): $rows entries, $direction ${formatMoney(movement)}, balance ${formatMoney(account.balance)}"
}

fun buildDemoBank(): Bank {
    val bank = Bank()
    val checking = bank.open("Ada", AccountType.CHECKING)
    val savings = bank.open("Grace", AccountType.SAVINGS)
    bank.deposit(checking, 120.0)
    bank.deposit(savings, 500.0)
    bank.transfer(checking, savings, 45.0)
    bank.applyInterest(0.02)
    log(bank.statement(savings))
    log("total holdings: ${formatMoney(bank.total())}")
    return bank
}

fun main() {
    val bank = buildDemoBank()
    val account = bank.find(1)
    if (account != null) {
        bank.withdraw(account, 20.0)
        log(bank.statement(account))
    }
    log("accounts: ${bank.total()}")
}
