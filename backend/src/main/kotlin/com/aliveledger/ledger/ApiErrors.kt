package com.aliveledger.ledger

import org.springframework.http.HttpStatus
import org.springframework.http.ProblemDetail
import org.springframework.web.bind.MethodArgumentNotValidException
import org.springframework.web.bind.annotation.ExceptionHandler
import org.springframework.web.bind.annotation.RestControllerAdvice
import org.springframework.web.server.ResponseStatusException

/**
 * Errors are RFC 9457 problem details (the JVM equivalent the stack
 * baseline allows) with one stable machine-readable code added, so
 * clients see the same shape on every platform in the portfolio.
 */
@RestControllerAdvice
class ApiErrors {

    @ExceptionHandler(ResponseStatusException::class)
    fun fromStatus(ex: ResponseStatusException): ProblemDetail {
        val status = HttpStatus.valueOf(ex.statusCode.value())
        val detail = ProblemDetail.forStatusAndDetail(status, ex.reason ?: status.reasonPhrase)
        detail.title = status.reasonPhrase
        detail.setProperty("code", codeFor(status))
        return detail
    }

    @ExceptionHandler(MethodArgumentNotValidException::class)
    fun fromValidation(ex: MethodArgumentNotValidException): ProblemDetail {
        val detail = ProblemDetail.forStatusAndDetail(
            HttpStatus.BAD_REQUEST,
            ex.bindingResult.fieldErrors.joinToString("; ") { "${it.field}: ${it.defaultMessage}" },
        )
        detail.title = "Bad Request"
        detail.setProperty("code", "validation_failed")
        return detail
    }

    private fun codeFor(status: HttpStatus): String = when (status) {
        HttpStatus.NOT_FOUND -> "not_found"
        HttpStatus.CONFLICT -> "conflict"
        HttpStatus.BAD_REQUEST -> "bad_request"
        else -> "error"
    }
}
