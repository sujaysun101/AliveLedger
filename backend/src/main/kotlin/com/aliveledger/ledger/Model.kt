package com.aliveledger.ledger

import jakarta.validation.constraints.Min
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import java.time.OffsetDateTime

enum class Direction { DEBIT, CREDIT }

data class Account(
    val id: Long,
    val organisationId: Long,
    val name: String,
    val currency: String,
    val createdAt: OffsetDateTime,
)

data class LedgerEntry(
    val id: Long,
    val accountId: Long,
    val amountMinor: Long,
    val direction: Direction,
    val memo: String,
    val reversesEntryId: Long?,
    val createdAt: OffsetDateTime,
)

data class CreateAccountRequest(
    @field:Min(1) val organisationId: Long,
    @field:NotBlank val name: String,
    @field:Pattern(regexp = "[A-Z]{3}", message = "currency must be a 3-letter ISO code") val currency: String,
)

data class AppendEntryRequest(
    @field:Min(1) val amountMinor: Long,
    val direction: Direction,
    val memo: String = "",
)

data class BalanceResponse(
    val accountId: Long,
    val currency: String,
    val balanceMinor: Long,
    val entryCount: Long,
)

data class EntryPage(
    val items: List<LedgerEntry>,
    val total: Long,
    val limit: Int,
    val offset: Int,
)
