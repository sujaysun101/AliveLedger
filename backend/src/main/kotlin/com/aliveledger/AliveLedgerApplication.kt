package com.aliveledger

import org.springframework.boot.autoconfigure.SpringBootApplication
import org.springframework.boot.runApplication

@SpringBootApplication
class AliveLedgerApplication

fun main(args: Array<String>) {
    runApplication<AliveLedgerApplication>(*args)
}
