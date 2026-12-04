package com.pakkabill.core

import com.pakkabill.core.labels.Crop
import kotlin.math.abs
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

/** The Label cropper's engine against the website's own checks (test/cropper-audit.js), number for number. */
class CropTest {
    private class R(val x: Int, val y: Int, val w: Int, val h: Int, val c: Int = 0)
    private fun page(w: Int, h: Int, vararg rects: R): IntArray {
        val px = IntArray(w * h) { 0xFFFFFFFF.toInt() }
        for (r in rects) for (y in r.y until r.y + r.h) for (x in r.x until r.x + r.w) px[y * w + x] = (0xFF shl 24) or (r.c shl 16) or (r.c shl 8) or r.c
        return px
    }

    @Test fun contentBox() {
        assertNull(Crop.contentBox(page(100, 200), 100, 200))
        assertEquals(Crop.PxBox(5, 95, 10, 90), Crop.contentBox(page(100, 200, R(10, 5, 80, 90)), 100, 200))
        assertEquals(Crop.PxBox(5, 95, 10, 90), Crop.contentBox(page(100, 200, R(10, 5, 80, 90), R(50, 180, 1, 1)), 100, 200), "single speck below is ignored")
        assertEquals(152, Crop.contentBox(page(100, 200, R(10, 5, 80, 90), R(20, 150, 30, 2)), 100, 200)!!.bottom, "a real line below is kept")
        assertNull(Crop.contentBox(page(100, 200, R(0, 0, 100, 200, 245)), 100, 200), "very light grey counts as white")
        assertEquals(Crop.PxBox(10, 30, 10, 30), Crop.contentBox(page(100, 200, R(10, 10, 20, 20, 200)), 100, 200), "mid grey counts as content")
    }

    @Test fun cutBox() {
        val c = Crop.Content(10.0, 400.0, 20.0, 260.0)
        assertEquals(Crop.VBox(0.0, 0.0, 288.0, 408.0), Crop.cutBox(288.0, 842.0, c, 8.0, false))
        assertEquals(Crop.VBox(12.0, 2.0, 268.0, 408.0), Crop.cutBox(288.0, 842.0, c, 8.0, true))
        assertEquals(842.0, Crop.cutBox(288.0, 842.0, Crop.Content(10.0, 838.0, 20.0, 260.0), 8.0, false).y1)
        assertEquals(Crop.VBox(92.0, 2.0, 110.0, 20.0), Crop.cutBox(288.0, 842.0, Crop.Content(2.0, 4.0, 100.0, 102.0), 0.0, true), "at least the minimum size")
    }

    private val view = listOf(15.0, 30.0, 303.0, 872.0) // offset box, 288 x 842

    @Test fun pdfRect() {
        for (rot in listOf(0, 90, 180, 270)) {
            val (vw, vh) = Crop.visualSize(view, rot)
            assertEquals(listOf(15.0, 30.0, 288.0, 842.0), Crop.pdfRect(view, rot, Crop.VBox(0.0, 0.0, vw, vh)).toList(), "full page rot $rot")
        }
        assertEquals(listOf(15.0, 451.0, 288.0, 421.0), Crop.pdfRect(view, 0, Crop.VBox(0.0, 0.0, 288.0, 421.0)).toList())
        assertEquals(listOf(15.0, 30.0, 100.0, 842.0), Crop.pdfRect(view, 90, Crop.VBox(0.0, 0.0, 842.0, 100.0)).toList())
        assertEquals(listOf(15.0, 30.0, 288.0, 421.0), Crop.pdfRect(view, 180, Crop.VBox(0.0, 0.0, 288.0, 421.0)).toList())
        assertEquals(listOf(203.0, 30.0, 100.0, 842.0), Crop.pdfRect(view, 270, Crop.VBox(0.0, 0.0, 842.0, 100.0)).toList())
    }

    @Test fun exactSizes() {
        fun close(a: Double, b: Double) = abs(a - b) < 1e-6
        for (rot in listOf(0, 90, 180, 270)) {
            val (vw, _) = Crop.visualSize(view, rot)
            val cut = Crop.VBox(10.0, 12.0, minOf(vw, 270.0), 392.0)
            for ((ow, oh) in listOf(288.0 to 288.0, 288.0 to 432.0)) {
                val f = Crop.fitMatrix(view, rot, cut, ow, oh, 6.0)
                val pts = listOf(cut.x0 to cut.y0, cut.x1 to cut.y0, cut.x0 to cut.y1, cut.x1 to cut.y1).map { (x, y) -> val u = Crop.toPdf(view, rot, x, y); Crop.apply(f.m, u[0], u[1]) }
                assertTrue(pts.all { it[0] > 6 - 1e-6 && it[0] < ow - 6 + 1e-6 && it[1] > 6 - 1e-6 && it[1] < oh - 6 + 1e-6 }, "rot $rot: inside the margin")
                val xs = pts.map { it[0] }; val ys = pts.map { it[1] }
                assertTrue(close((xs.min() + xs.max()) / 2, ow / 2) && close((ys.min() + ys.max()) / 2, oh / 2), "rot $rot: centred")
                assertTrue(close(xs.max() - xs.min(), ow - 12) || close(ys.max() - ys.min(), oh - 12), "rot $rot: as big as fits")
                assertEquals(false, f.turned, "rot $rot: tall label is not turned")
                assertTrue(pts[0][0] < pts[3][0] && pts[0][1] > pts[3][1], "rot $rot: upright")
                assertTrue(f.m[0] * f.m[3] - f.m[1] * f.m[2] > 0, "rot $rot: not mirrored")
            }
            val wide = Crop.VBox(0.0, 0.0, minOf(vw, 280.0), 120.0)
            val fw = Crop.fitMatrix(view, rot, wide, 288.0, 432.0, 0.0)
            assertEquals(true, fw.turned, "rot $rot: wide label turned on 4x6")
            assertTrue(fw.m[0] * fw.m[3] - fw.m[1] * fw.m[2] > 0, "rot $rot: turned label not mirrored")
            val c = listOf(wide.x0 to wide.y0, wide.x1 to wide.y1).map { (x, y) -> val u = Crop.toPdf(view, rot, x, y); Crop.apply(fw.m, u[0], u[1]) }
            assertTrue(c.all { it[0] > -1e-6 && it[0] < 288 + 1e-6 && it[1] > -1e-6 && it[1] < 432 + 1e-6 }, "rot $rot: turned label inside the page")
        }
    }
    // whose label it is, and where its invoice starts (test/cropper-audit.js, the same cases)
    @Test fun platformsAndInvoices() {
        assertEquals("meesho", Crop.platText("If undelivered, return to: Kavya Fashions Product Details SKU Size Qty"))
        assertEquals("flipkart", Crop.platText("E-Kart Logistics Ordered through Flipkart OD432187650912345678 SKU ID | Description QTY HBD: 12-11 CPD: 14-11"))
        assertEquals("amazon", Crop.platText("Ship To: Asha Order Id: 402-1234567-1234567 ATSPL Sold on: www.amazon.in"))
        assertEquals("amazoninv", Crop.platText("Tax Invoice/Bill of Supply/Cash Memo (Original for Recipient) Order Number: 402-1234567-1234567"))
        assertEquals("", Crop.platText("Shiprocket Ship To: Asha AWB 1234"))
        fun L(s: String, top: Double) = Crop.TextLine(s, top)
        assertEquals(420.0, Crop.invoiceTop(listOf(L("If undelivered, return to:", 20.0), L("Product Details", 200.0), L("BILL TO / SHIP TO", 430.0), L("TAX INVOICE", 420.0)), "meesho", 842.0))
        assertEquals(470.0, Crop.invoiceTop(listOf(L("Sold By: Kavya Fashions", 300.0), L("SKU ID | Description", 250.0), L("Tax Invoice", 470.0), L("Sold By: Kavya", 500.0)), "flipkart", 842.0))
        assertEquals(null, Crop.invoiceTop(listOf(L("Sold By: Kavya Fashions", 300.0)), "flipkart", 842.0))
        assertEquals(null, Crop.invoiceTop(listOf(L("Ship To:", 200.0), L("Tax Invoice", 500.0)), "amazon", 842.0))
        assertEquals(null, Crop.invoiceTop(listOf(L("Ship To:", 200.0), L("Sold By: X", 300.0)), "", 842.0))
        assertEquals(500.0, Crop.invoiceTop(listOf(L("Ship To:", 200.0), L("Tax Invoice", 500.0), L("Invoice No: 77", 520.0), L("HSN 6204", 560.0)), "", 842.0))
        assertEquals(null, Crop.invoiceTop(listOf(L("Ship To:", 200.0), L("Tax Invoice", 500.0)), "", 842.0))
        assertEquals(null, Crop.invoiceTop(listOf(L("Tax Invoice", 50.0), L("Invoice No: 77", 70.0)), "", 842.0))
        assertEquals(null, Crop.invoiceTop(listOf(L("Ship To:", 200.0), L("Invoice No: SR77", 300.0), L("Invoice Value: 499", 320.0), L("IGST 18%", 340.0)), "", 842.0), "label fields are not an invoice")
        // words one at a time, joined into lines
        fun W(s: String, x0: Double, y: Double, z: Double = 10.0) = Crop.Piece(s, y - z - 2, x0, x0 + s.length * z * 0.5, y, z)
        val r = Crop.runs(listOf(W("Invoice", 58.0, 510.0), W("Tax", 40.0, 510.0), W("Order", 300.0, 510.0), W("Ship", 40.0, 200.0), W("To:", 64.0, 200.2), W("Invoice", 40.0, 530.0), W("No:", 78.0, 530.0), W("77", 98.0, 530.0)))
        assertEquals("Ship To: | Tax Invoice | Order | Invoice No: 77", r.joinToString(" | ") { it.str })
        assertEquals(498.0, Crop.invoiceTop(r, "flipkart", 842.0))
        assertEquals(498.0, Crop.invoiceTop(r, "", 842.0))
        assertEquals("Tax Invoice | Tax Invoice", Crop.runs(listOf(W("Tax Invoice", 40.0, 500.0), W("Tax Invoice", 40.5, 500.0))).joinToString(" | ") { it.str })
        assertEquals("Tax", Crop.runs(listOf(W("T", 40.0, 500.0), W("ax", 45.5, 500.0))).joinToString(" | ") { it.str })
    }

    @Test fun flipkartDashedLine() {
        fun row(w: Int, segs: List<Pair<Int, Int>>) = IntArray(w) { 0xFFFFFFFF.toInt() }.also { r -> for ((a, b) in segs) for (x in a until b) r[x] = 0xFF000000.toInt() }
        val dashes = (20 until 380 step 12).map { it to it + 6 }
        assertTrue(Crop.dashRow(row(400, dashes), 400, 0), "dashed line across the page")
        assertTrue(!Crop.dashRow(row(400, listOf(20 to 380)), 400, 0), "a solid line is not dashed")
        assertTrue(!Crop.dashRow(row(400, dashes.take(10)), 400, 0), "a short dashed piece is not the line")
        assertTrue(!Crop.dashRow(row(400, emptyList()), 400, 0), "a white row is not the line")
    }
}
