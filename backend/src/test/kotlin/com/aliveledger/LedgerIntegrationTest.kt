package com.aliveledger

import com.aliveledger.ledger.AppendEntryRequest
import com.aliveledger.ledger.CreateAccountRequest
import com.aliveledger.ledger.Direction
import com.aliveledger.ledger.LedgerService
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertThrows
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.test.context.SpringBootTest
import org.springframework.dao.DataAccessException
import org.springframework.http.HttpStatus
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.test.context.ActiveProfiles
import org.springframework.web.server.ResponseStatusException
import kotlin.random.Random

/**
 * Integration tests against a real Postgres (the aliveledger_test
 * database). The audit's default is Testcontainers; this environment
 * has no Docker, so the tests run against a local Postgres 16 instead.
 * The database under test is the real thing either way: same Flyway
 * migrations, same triggers, same SQL.
 */
@SpringBootTest
@ActiveProfiles("test")
class LedgerIntegrationTest @Autowired constructor(
    private val ledger: LedgerService,
    private val jdbc: JdbcTemplate,
) {
    private var orgId: Long = 0

    @BeforeEach
    fun setUp() {
        jdbc.execute("TRUNCATE ledger_entries, accounts, organisations RESTART IDENTITY CASCADE")
        orgId = jdbc.queryForObject(
            "INSERT INTO organisations(name) VALUES ('Test Startup') RETURNING id", Long::class.java,
        )!!
    }

    private fun account(): Long =
        ledger.createAccount(CreateAccountRequest(orgId, "Operating", "USD")).id

    @Test
    fun `balance is the fold of appended entries`() {
        val accountId = account()
        ledger.appendEntry(accountId, AppendEntryRequest(100_00, Direction.CREDIT, "seed round"))
        ledger.appendEntry(accountId, AppendEntryRequest(25_50, Direction.DEBIT, "hosting"))
        val balance = ledger.balance(accountId)
        assertEquals(74_50L, balance.balanceMinor)
        assertEquals(2L, balance.entryCount)
        assertEquals("USD", balance.currency)
    }

    @Test
    fun `reversal restores the balance and cannot be repeated`() {
        val accountId = account()
        ledger.appendEntry(accountId, AppendEntryRequest(100_00, Direction.CREDIT, "seed round"))
        val debit = ledger.appendEntry(accountId, AppendEntryRequest(40_00, Direction.DEBIT, "mistake"))
        val reversal = ledger.reverseEntry(debit.id)
        assertEquals(Direction.CREDIT, reversal.direction)
        assertEquals(debit.id, reversal.reversesEntryId)
        assertEquals(100_00L, ledger.balance(accountId).balanceMinor)
        val ex = assertThrows(ResponseStatusException::class.java) { ledger.reverseEntry(debit.id) }
        assertEquals(HttpStatus.CONFLICT, ex.statusCode)
    }

    @Test
    fun `the database itself refuses to update or delete a ledger entry`() {
        val accountId = account()
        val entry = ledger.appendEntry(accountId, AppendEntryRequest(10_00, Direction.CREDIT, "in"))
        assertThrows(DataAccessException::class.java) {
            jdbc.update("UPDATE ledger_entries SET amount_minor = 999 WHERE id = ?", entry.id)
        }
        assertThrows(DataAccessException::class.java) {
            jdbc.update("DELETE FROM ledger_entries WHERE id = ?", entry.id)
        }
        // And the entry is still exactly as written.
        assertEquals(10_00L, ledger.getEntry(entry.id).amountMinor)
    }

    @Test
    fun `balance invariant holds over a random entry sequence`() {
        val accountId = account()
        val random = Random(42)
        var expected = 0L
        repeat(200) {
            val amount = random.nextLong(1, 50_000)
            val direction = if (random.nextBoolean()) Direction.CREDIT else Direction.DEBIT
            ledger.appendEntry(accountId, AppendEntryRequest(amount, direction, "fuzz"))
            expected += if (direction == Direction.CREDIT) amount else -amount
        }
        assertEquals(expected, ledger.balance(accountId).balanceMinor)
    }

    @Test
    fun `unknown account is a clean not-found, not a stack trace`() {
        val ex = assertThrows(ResponseStatusException::class.java) { ledger.balance(999_999) }
        assertEquals(HttpStatus.NOT_FOUND, ex.statusCode)
        assertTrue(ex.reason!!.contains("does not exist"))
    }
}
