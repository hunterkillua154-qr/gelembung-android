package id.agenda.app.core

import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.YearMonth
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.temporal.ChronoUnit
import java.util.Locale

object DateTimeUtils {

    val LOCALE_ID: Locale = Locale("id", "ID")

    private val FULL_DATE_FORMATTER: DateTimeFormatter =
        DateTimeFormatter.ofPattern("d MMMM yyyy", LOCALE_ID)

    private val SHORT_DATE_FORMATTER: DateTimeFormatter =
        DateTimeFormatter.ofPattern("d MMM", LOCALE_ID)

    private val DAY_NAME_FORMATTER: DateTimeFormatter =
        DateTimeFormatter.ofPattern("EEEE", LOCALE_ID)

    private val MONTH_YEAR_FORMATTER: DateTimeFormatter =
        DateTimeFormatter.ofPattern("MMMM yyyy", LOCALE_ID)

    private val TIME_FORMATTER: DateTimeFormatter =
        DateTimeFormatter.ofPattern("HH:mm", LOCALE_ID)

    fun dayName(dayOfWeek: Int): String = when (dayOfWeek) {
        1 -> "Senin"
        2 -> "Selasa"
        3 -> "Rabu"
        4 -> "Kamis"
        5 -> "Jumat"
        6 -> "Sabtu"
        7 -> "Minggu"
        else -> "Senin"
    }

    fun shortDayName(dayOfWeek: Int): String = when (dayOfWeek) {
        1 -> "SEN"
        2 -> "SEL"
        3 -> "RAB"
        4 -> "KAM"
        5 -> "JUM"
        6 -> "SAB"
        7 -> "MIN"
        else -> "SEN"
    }

    fun formatMinutesOfDay(minutes: Int): String {
        val safe = minutes.coerceIn(0, 1439)
        val hour = safe / 60
        val minute = safe % 60
        return String.format(LOCALE_ID, "%02d:%02d", hour, minute)
    }

    fun formatDayName(date: LocalDate): String =
        date.format(DAY_NAME_FORMATTER).replaceFirstChar {
            if (it.isLowerCase()) it.titlecase(LOCALE_ID) else it.toString()
        }

    fun formatFullDate(date: LocalDate): String = date.format(FULL_DATE_FORMATTER)

    fun formatShortDate(date: LocalDate): String = date.format(SHORT_DATE_FORMATTER)

    fun formatMonthYear(yearMonth: YearMonth): String =
        yearMonth.format(MONTH_YEAR_FORMATTER).replaceFirstChar {
            if (it.isLowerCase()) it.titlecase(LOCALE_ID) else it.toString()
        }

    fun formatEpochMillisTime(millis: Long): String {
        val time = Instant.ofEpochMilli(millis)
            .atZone(ZoneId.systemDefault())
            .toLocalTime()
        return time.format(TIME_FORMATTER)
    }

    fun formatEpochMillisDateTime(millis: Long): String {
        val dateTime = Instant.ofEpochMilli(millis)
            .atZone(ZoneId.systemDefault())
            .toLocalDateTime()
        return "${dateTime.toLocalDate().format(SHORT_DATE_FORMATTER)}, ${dateTime.toLocalTime().format(TIME_FORMATTER)}"
    }

    fun toEpochMillis(date: LocalDate, minutesOfDay: Int): Long {
        val safe = minutesOfDay.coerceIn(0, 1439)
        val localDateTime = LocalDateTime.of(
            date,
            LocalTime.of(safe / 60, safe % 60)
        )
        return localDateTime.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
    }

    fun epochDayToLocalDate(epochDay: Long): LocalDate = LocalDate.ofEpochDay(epochDay)

    fun daysUntil(targetEpochDay: Long, today: LocalDate = LocalDate.now()): Long =
        ChronoUnit.DAYS.between(today, LocalDate.ofEpochDay(targetEpochDay))

    fun countdownLabel(daysRemaining: Long): String = when {
        daysRemaining < 0L -> "Terlambat ${-daysRemaining} hari"
        daysRemaining == 0L -> "Hari ini"
        daysRemaining == 1L -> "Besok"
        else -> "$daysRemaining hari lagi"
    }

    fun reminderOffsetLabel(minutes: Int): String = when (minutes) {
        30 -> "30 menit sebelum"
        60 -> "1 jam sebelum"
        180 -> "3 jam sebelum"
        720 -> "12 jam sebelum"
        1440 -> "1 hari sebelum"
        2880 -> "2 hari sebelum"
        4320 -> "3 hari sebelum"
        7200 -> "5 hari sebelum"
        else -> {
            if (minutes >= 1440 && minutes % 1440 == 0) {
                "${minutes / 1440} hari sebelum"
            } else if (minutes >= 60 && minutes % 60 == 0) {
                "${minutes / 60} jam sebelum"
            } else {
                "$minutes menit sebelum"
            }
        }
    }
}
