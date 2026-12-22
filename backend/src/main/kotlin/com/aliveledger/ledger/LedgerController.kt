package com.aliveledger.ledger

import jakarta.validation.Valid
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

@RestController
@RequestMapping("/api/v1")
class LedgerController(private val ledger: LedgerService) {

    @PostMapping("/accounts")
    @ResponseStatus(HttpStatus.CREATED)
    fun createAccount(@Valid @RequestBody req: CreateAccountRequest): Account = ledger.createAccount(req)

    @GetMapping("/accounts/{id}")
    fun getAccount(@PathVariable id: Long): Account = ledger.getAccount(id)

    @PostMapping("/accounts/{id}/entries")
    @ResponseStatus(HttpStatus.CREATED)
    fun appendEntry(@PathVariable id: Long, @Valid @RequestBody req: AppendEntryRequest): LedgerEntry =
        ledger.appendEntry(id, req)

    @PostMapping("/entries/{id}/reverse")
    @ResponseStatus(HttpStatus.CREATED)
    fun reverseEntry(@PathVariable id: Long): LedgerEntry = ledger.reverseEntry(id)

    @GetMapping("/accounts/{id}/balance")
    fun balance(@PathVariable id: Long): BalanceResponse = ledger.balance(id)

    @GetMapping("/accounts/{id}/entries")
    fun entries(
        @PathVariable id: Long,
        @RequestParam(defaultValue = "50") limit: Int,
        @RequestParam(defaultValue = "0") offset: Int,
    ): EntryPage = ledger.listEntries(id, limit.coerceIn(1, 200), offset.coerceAtLeast(0))
}
