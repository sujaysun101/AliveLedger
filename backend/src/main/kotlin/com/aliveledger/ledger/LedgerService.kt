package com.aliveledger.ledger

import org.springframework.http.HttpStatus
import org.springframework.jdbc.core.JdbcTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import org.springframework.web.server.ResponseStatusException
import java.sql.ResultSet

/**
 * The ledger core (stack audit 4.18: CQRS-lite over an append-only,
 * event-sourced ledger). Commands only ever INSERT entries. Balances
 * are projections: a fold over the entry stream, reproducible at any
 * time from the entries alone. SQL is explicit JdbcTemplate SQL so
 * every query stays auditable; jOOQ joins this layer in a later slice
 * for the reporting queries.
 */
@Service
class LedgerService(private val jdbc: JdbcTemplate) {

    private val accountRowMapper = { rs: ResultSet, _: Int ->
        Account(
            id = rs.getLong("id"),
            organisationId = rs.getLong("organisation_id"),
            name = rs.getString("name"),
            currency = rs.getString("currency"),
            createdAt = rs.getObject("created_at", java.time.OffsetDateTime::class.java),
        )
    }

    private val entryRowMapper = { rs: ResultSet, _: Int ->
        LedgerEntry(
            id = rs.getLong("id"),
            accountId = rs.getLong("account_id"),
            amountMinor = rs.getLong("amount_minor"),
            direction = Direction.valueOf(rs.getString("direction")),
            memo = rs.getString("memo"),
            reversesEntryId = rs.getObject("reverses_entry_id") as Long?,
            createdAt = rs.getObject("created_at", java.time.OffsetDateTime::class.java),
        )
    }

    @Transactional
    fun createAccount(req: CreateAccountRequest): Account {
        val orgCount = jdbc.queryForObject(
            "SELECT COUNT(*) FROM organisations WHERE id = ?", Long::class.java, req.organisationId,
        ) ?: 0L
        if (orgCount == 0L) {
            throw ResponseStatusException(HttpStatus.NOT_FOUND, "Organisation ${req.organisationId} does not exist.")
        }
        val id = jdbc.queryForObject(
            "INSERT INTO accounts(organisation_id, name, currency) VALUES (?, ?, ?) RETURNING id",
            Long::class.java, req.organisationId, req.name, req.currency,
        )!!
        return getAccount(id)
    }

    fun getAccount(id: Long): Account =
        jdbc.query("SELECT * FROM accounts WHERE id = ?", accountRowMapper, id).firstOrNull()
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "Account $id does not exist.")

    @Transactional
    fun appendEntry(accountId: Long, req: AppendEntryRequest): LedgerEntry {
        getAccount(accountId)
        val id = jdbc.queryForObject(
            """INSERT INTO ledger_entries(account_id, amount_minor, direction, memo)
               VALUES (?, ?, ?, ?) RETURNING id""",
            Long::class.java, accountId, req.amountMinor, req.direction.name, req.memo,
        )!!
        return getEntry(id)
    }

    fun getEntry(id: Long): LedgerEntry =
        jdbc.query("SELECT * FROM ledger_entries WHERE id = ?", entryRowMapper, id).firstOrNull()
            ?: throw ResponseStatusException(HttpStatus.NOT_FOUND, "Ledger entry $id does not exist.")

    /**
     * A correction is a new entry that reverses the original. The
     * original stays untouched; history is never rewritten. An entry
     * can be reversed at most once.
     */
    @Transactional
    fun reverseEntry(entryId: Long): LedgerEntry {
        val original = getEntry(entryId)
        val already = jdbc.queryForObject(
            "SELECT COUNT(*) FROM ledger_entries WHERE reverses_entry_id = ?", Long::class.java, entryId,
        ) ?: 0L
        if (already > 0L) {
            throw ResponseStatusException(HttpStatus.CONFLICT, "Entry $entryId has already been reversed.")
        }
        val opposite = if (original.direction == Direction.CREDIT) Direction.DEBIT else Direction.CREDIT
        val id = jdbc.queryForObject(
            """INSERT INTO ledger_entries(account_id, amount_minor, direction, memo, reverses_entry_id)
               VALUES (?, ?, ?, ?, ?) RETURNING id""",
            Long::class.java, original.accountId, original.amountMinor, opposite.name,
            "Reversal of entry ${original.id}", original.id,
        )!!
        return getEntry(id)
    }

    fun balance(accountId: Long): BalanceResponse {
        val account = getAccount(accountId)
        val row = jdbc.queryForMap(
            """SELECT COALESCE(SUM(CASE WHEN direction = 'CREDIT' THEN amount_minor ELSE -amount_minor END), 0) AS balance,
                      COUNT(*) AS entries
               FROM ledger_entries WHERE account_id = ?""",
            accountId,
        )
        return BalanceResponse(
            accountId = accountId,
            currency = account.currency,
            balanceMinor = (row["balance"] as Number).toLong(),
            entryCount = (row["entries"] as Number).toLong(),
        )
    }

    fun listEntries(accountId: Long, limit: Int, offset: Int): EntryPage {
        getAccount(accountId)
        val total = jdbc.queryForObject(
            "SELECT COUNT(*) FROM ledger_entries WHERE account_id = ?", Long::class.java, accountId,
        ) ?: 0L
        val items = jdbc.query(
            "SELECT * FROM ledger_entries WHERE account_id = ? ORDER BY id LIMIT ? OFFSET ?",
            entryRowMapper, accountId, limit, offset,
        )
        return EntryPage(items = items, total = total, limit = limit, offset = offset)
    }
}
