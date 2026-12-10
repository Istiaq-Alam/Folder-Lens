// Kotlin demo for Folder Lens' function-graph preview.
data class Account(val owner: String, var balance: Double = 0.0)

class Bank {
    private val accounts = mutableListOf<Account>()

    fun open(owner: String): Account {
        val account = Account(owner)
        accounts.add(account)
        log("opened account for $owner")
        return account
    }

    fun deposit(account: Account, amount: Double) {
        account.balance += amount
        log("deposit $amount")
    }

    fun total(): Double = accounts.sumOf { it.balance }
}

fun log(message: String) = println("[bank] $message")

fun main() {
    val bank = Bank()
    val account = bank.open("Ada")
    bank.deposit(account, 42.0)
    log("total: ${bank.total()}")
}
