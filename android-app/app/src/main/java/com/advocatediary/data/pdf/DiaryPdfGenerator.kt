package com.advocatediary.data.pdf

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.graphics.pdf.PdfDocument
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import androidx.core.content.FileProvider
import com.advocatediary.data.local.entity.CaseEntity
import java.io.File
import java.io.FileOutputStream
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

object DiaryPdfGenerator {
    private const val PAGE_WIDTH = 595 // A4 width in points
    private const val PAGE_HEIGHT = 842 // A4 height in points
    private const val MARGIN_X = 36f
    private const val CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2

    fun generateAndShareDailyDiary(
        context: Context,
        dateIso: String,
        advocateName: String,
        cases: List<CaseEntity>
    ): File {
        val pdfFile = generateDailyDiaryPdf(context, dateIso, advocateName, cases)
        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            pdfFile
        )
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/pdf")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        val chooser = Intent.createChooser(intent, "Open Court Diary PDF").apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        context.startActivity(chooser)
        return pdfFile
    }

    fun generateDailyDiaryPdf(
        context: Context,
        dateIso: String,
        advocateName: String,
        cases: List<CaseEntity>
    ): File {
        val dayCases = cases.filter { it.nextHearingDate == dateIso }
            .sortedWith(compareBy({ it.courtName }, { it.courtroomNumber }, { it.caseNumber }))

        val displayDate = runCatching {
            LocalDate.parse(dateIso).format(DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH))
        }.getOrDefault(dateIso)

        val generatedDate = LocalDate.now()
            .format(DateTimeFormatter.ofPattern("d MMMM yyyy", Locale.ENGLISH))

        val fileDate = runCatching {
            LocalDate.parse(dateIso).format(DateTimeFormatter.ofPattern("dd-MM-yyyy"))
        }.getOrDefault(dateIso)

        val cleanName = advocateName.trim().ifEmpty { "Advocate" }

        val document = PdfDocument()
        var pageNumber = 1
        var page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create())
        var canvas = page.canvas
        var y = 36f

        val borderPaint = Paint().apply {
            color = Color.parseColor("#374151")
            style = Paint.Style.STROKE
            strokeWidth = 0.8f
        }
        val fillPaint = Paint().apply { style = Paint.Style.FILL }

        fun drawBanner(text: String, bgColor: Int, textColor: Int, height: Float, textSize: Float) {
            if (y + height > PAGE_HEIGHT - 44f) {
                document.finishPage(page)
                pageNumber++
                page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create())
                canvas = page.canvas
                y = 36f
            }
            fillPaint.color = bgColor
            canvas.drawRect(MARGIN_X, y, MARGIN_X + CONTENT_WIDTH, y + height, fillPaint)
            canvas.drawRect(MARGIN_X, y, MARGIN_X + CONTENT_WIDTH, y + height, borderPaint)

            val tp = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                color = textColor
                this.textSize = textSize
                typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                textAlign = Paint.Align.CENTER
            }
            canvas.drawText(text, PAGE_WIDTH / 2f, y + height / 2f + textSize / 3f, tp)
            y += height
        }

        // Solid Orange-Amber Title Banner
        drawBanner(
            "$cleanName - My Court Diary - $displayDate",
            Color.parseColor("#F5A623"),
            Color.parseColor("#111827"),
            30f,
            12f
        )

        val colSNo = 46f
        val colCase = 190f
        val colBiz = CONTENT_WIDTH - colSNo - colCase

        val boldText = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#111827")
            textSize = 9.2f
            typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
        }
        val bodyText = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#1F2937")
            textSize = 8.8f
        }

        val grouped = dayCases.groupBy { it.courtName.ifBlank { "Court" } }
        if (grouped.isEmpty()) {
            drawBanner("Court Schedule", Color.parseColor("#1D3B9E"), Color.WHITE, 24f, 10.5f)
            val emptyH = 34f
            canvas.drawRect(MARGIN_X, y, MARGIN_X + CONTENT_WIDTH, y + emptyH, borderPaint)
            canvas.drawText("No cases scheduled for $displayDate.", MARGIN_X + 12f, y + 21f, bodyText)
            y += emptyH
        } else {
            for ((courtName, courtCases) in grouped) {
                drawBanner(courtName, Color.parseColor("#1D3B9E"), Color.WHITE, 24f, 10.5f)
                val byRoom = courtCases.groupBy { it.courtroomNumber.ifBlank { it.caseType.ifBlank { "General" } } }
                for ((roomName, list) in byRoom) {
                    drawBanner(roomName, Color.parseColor("#DCE4F7"), Color.parseColor("#111827"), 20f, 9.5f)

                    // Table header row
                    val hdrH = 20f
                    fillPaint.color = Color.parseColor("#F1F3F5")
                    canvas.drawRect(MARGIN_X, y, MARGIN_X + CONTENT_WIDTH, y + hdrH, fillPaint)
                    canvas.drawRect(MARGIN_X, y, MARGIN_X + colSNo, y + hdrH, borderPaint)
                    canvas.drawRect(MARGIN_X + colSNo, y, MARGIN_X + colSNo + colCase, y + hdrH, borderPaint)
                    canvas.drawRect(MARGIN_X + colSNo + colCase, y, MARGIN_X + CONTENT_WIDTH, y + hdrH, borderPaint)

                    val hdrText = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                        color = Color.parseColor("#111827")
                        textSize = 8.8f
                        typeface = Typeface.create(Typeface.DEFAULT, Typeface.BOLD)
                        textAlign = Paint.Align.CENTER
                    }
                    canvas.drawText("S. No.", MARGIN_X + colSNo / 2f, y + 13f, hdrText)
                    canvas.drawText("Case No. & Parties", MARGIN_X + colSNo + colCase / 2f, y + 13f, hdrText)
                    canvas.drawText("Business Details", MARGIN_X + colSNo + colCase + colBiz / 2f, y + 13f, hdrText)
                    y += hdrH

                    list.forEachIndexed { idx, c ->
                        val caseNo = if (c.caseYear.isNotBlank() && !c.caseNumber.contains(c.caseYear)) {
                            "${c.caseNumber} of ${c.caseYear}"
                        } else {
                            c.caseNumber
                        }
                        val parties = c.caseTitle.ifBlank { c.clientName }
                        val business = c.notesStrategy.ifBlank { c.caseStage.label }

                        val noLayout = StaticLayout.Builder.obtain(caseNo, 0, caseNo.length, boldText, (colCase - 12f).toInt())
                            .setAlignment(Layout.Alignment.ALIGN_NORMAL).build()
                        val partyLayout = StaticLayout.Builder.obtain(parties, 0, parties.length, bodyText, (colCase - 12f).toInt())
                            .setAlignment(Layout.Alignment.ALIGN_NORMAL).build()
                        val bizLayout = StaticLayout.Builder.obtain(business, 0, business.length, bodyText, (colBiz - 12f).toInt())
                            .setAlignment(Layout.Alignment.ALIGN_NORMAL).build()

                        val rowH = maxOf(noLayout.height + partyLayout.height + 14f, bizLayout.height + 14f, 28f)
                        if (y + rowH > PAGE_HEIGHT - 44f) {
                            document.finishPage(page)
                            pageNumber++
                            page = document.startPage(PdfDocument.PageInfo.Builder(PAGE_WIDTH, PAGE_HEIGHT, pageNumber).create())
                            canvas = page.canvas
                            y = 36f
                        }

                        canvas.drawRect(MARGIN_X, y, MARGIN_X + colSNo, y + rowH, borderPaint)
                        canvas.drawRect(MARGIN_X + colSNo, y, MARGIN_X + colSNo + colCase, y + rowH, borderPaint)
                        canvas.drawRect(MARGIN_X + colSNo + colCase, y, MARGIN_X + CONTENT_WIDTH, y + rowH, borderPaint)

                        val numPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
                            color = Color.parseColor("#1F2937")
                            textSize = 9f
                            textAlign = Paint.Align.CENTER
                        }
                        canvas.drawText("${idx + 1}", MARGIN_X + colSNo / 2f, y + rowH / 2f + 3f, numPaint)

                        canvas.save()
                        canvas.translate(MARGIN_X + colSNo + 6f, y + 7f)
                        noLayout.draw(canvas)
                        canvas.translate(0f, noLayout.height.toFloat() + 1f)
                        partyLayout.draw(canvas)
                        canvas.restore()

                        canvas.save()
                        canvas.translate(MARGIN_X + colSNo + colCase + 6f, y + (rowH - bizLayout.height) / 2f)
                        bizLayout.draw(canvas)
                        canvas.restore()

                        y += rowH
                    }
                }
                y += 10f
            }
        }

        // Footer
        val footerPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
            color = Color.parseColor("#6B7280")
            textSize = 8f
        }
        val footerY = minOf(y + 14f, PAGE_HEIGHT - 24f)
        canvas.drawText("Generated on $generatedDate", MARGIN_X, footerY, footerPaint)
        footerPaint.textAlign = Paint.Align.RIGHT
        canvas.drawText(
            "Business details auto-fetch from eCourts where available",
            MARGIN_X + CONTENT_WIDTH,
            footerY,
            footerPaint
        )

        document.finishPage(page)

        val outDir = File(context.cacheDir, "diary_pdfs").apply { mkdirs() }
        val outFile = File(outDir, "My_Court_Diary_-_${fileDate}.pdf")
        FileOutputStream(outFile).use { fos ->
            document.writeTo(fos)
        }
        document.close()
        return outFile
    }
}
