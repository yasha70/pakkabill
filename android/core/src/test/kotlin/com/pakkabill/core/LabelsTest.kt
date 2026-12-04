package com.pakkabill.core

import com.pakkabill.core.labels.LabelOpts
import com.pakkabill.core.labels.LabelsEngine
import com.pakkabill.core.labels.PdfPageText
import com.pakkabill.core.labels.TextItem
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/** The Labels screen's engine calls, on labels laid out like Meesho's (as the website's test makes them). */
class LabelsTest {
    // rough Helvetica widths, as in test/labels-audit.js
    private fun w(s: String, z: Double) = s.sumOf { c -> if (c == ' ') 0.28 else if (c.isUpperCase()) 0.68 else if (c.isDigit()) 0.56 else 0.5 } * z
    private fun it(str: String, x: Double, y: Double, z: Double = 8.0) = TextItem(str, listOf(z, 0.0, 0.0, z, x, y), w(str, z))

    private fun label(courier: String, awb: String, vararg rows: List<String>): PdfPageText {
        val items = mutableListOf(
            it("Customer Address", 28.0, 805.0, 9.0), it("COD: Check the payable amount on the app", 230.0, 805.0), it("Ramesh Kumar", 28.0, 792.0),
            it("If undelivered, return to:", 28.0, 752.0), it(courier, 260.0, 760.0, 14.0), it("Pickup", 360.0, 760.0), it(awb, 270.0, 678.0, 10.0),
            it("Product Details", 28.0, 650.0, 9.0),
            it("SKU", 28.0, 636.0), it("Size", 160.0, 636.0), it("Qty", 220.0, 636.0), it("Color", 255.0, 636.0), it("Order No.", 310.0, 636.0),
        )
        rows.forEachIndexed { i, r ->
            val y = 622.0 - i * 14
            items += listOf(it(r[0], 28.0, y), it(r[1], 160.0, y), it(r[2], 224.0, y), it(r[3], 255.0, y), it(r[4], 310.0, y))
        }
        items += listOf(it("TAX INVOICE", 250.0, 435.0, 11.0), it("BILL TO / SHIP TO", 28.0, 415.0), it("Description", 28.0, 350.0))
        return PdfPageText(items, listOf(0.0, 0.0, 595.0, 842.0))
    }

    @Test fun sortsLabelsAndMakesTheChart() {
        val e = LabelsEngine()
        val f = e.addFile(
            1, "labels.pdf",
            listOf(
                label("Valmo", "VL0081234567", listOf("KURTI-RED-10", "XL", "1", "Red", "260000000000001_1")),
                label("Delhivery", "1490000000001", listOf("KURTI-RED-2", "M", "2", "Red", "260000000000002_1")),
                label("Valmo", "VL0081234568", listOf("KURTI-RED-2", "XL", "1", "Red", "260000000000003_1")),
                PdfPageText(emptyList(), listOf(0.0, 0.0, 595.0, 842.0)),
            ),
        )
        assertEquals(3, f.labels)
        assertEquals(1, f.bad)

        val v = e.view(LabelOpts(courier = false), "10 Nov 2026")
        assertEquals(listOf("Labels" to "3", "Pieces" to "4", "SKUs" to "2", "Couriers" to "2"), v.tileList)
        // SKU then size, with numbers in SKUs in number order (2 before 10)
        assertEquals(listOf("KURTI-RED-2 M", "KURTI-RED-2 XL", "KURTI-RED-10 XL"), v.order.map { it.rows[0].sku + " " + it.rows[0].size })
        assertEquals("image", v.bad.single().why)
        val ch = v.chart!!
        assertEquals("labels", ch.from)
        assertEquals(4, ch.chart.grand)
        assertEquals(listOf("M", "XL"), ch.chart.cols)
        assertTrue(ch.text.startsWith("*Packing chart*"), ch.text)

        // each courier's labels together: Valmo (2) first
        val byCourier = e.view(LabelOpts(courier = true), "10 Nov 2026")
        assertEquals(listOf("Valmo", "Valmo", "Delhivery"), byCourier.order.map { it.courier })

        val plan = e.plan(LabelOpts())
        assertEquals(3, plan.labels.size)
        assertEquals(1, plan.bad.size)
        assertTrue(plan.labels.all { it.cutY != null && it.cutY!! > 435 && it.cutY!! < 450 }, plan.labels.toString())
        assertEquals("Packing chart", plan.chart!!.title)
        assertEquals(4, plan.chart!!.main.grand)
        assertTrue(e.csv(LabelOpts())!!.text.contains("GRAND TOTAL"))

        e.removeFile(1)
        assertEquals(0, e.view(LabelOpts(), "").labels)
    }

    /** Blouse sizes as L / XL / XXL for the labels, and one size only in the PDF (labels.html labelSize, picked). */
    @Test fun blouseSizesAndOneSizeOnly() {
        val e = LabelsEngine()
        e.addFile(
            1, "blouses.pdf",
            listOf(
                label("Valmo", "VL0081234501", listOf("BLOUSE-RED", "34", "1", "Red", "260000000000011_1")),
                label("Valmo", "VL0081234502", listOf("BLOUSE-RED", "28", "1", "Red", "260000000000012_1")),
                label("Valmo", "VL0081234503", listOf("BLOUSE-BLUE-26-30", "Free Size", "1", "Blue", "260000000000013_1")),
                label("Valmo", "VL0081234504", listOf("BLOUSE-RED", "38", "1", "Red", "260000000000014_1")),
                PdfPageText(emptyList(), listOf(0.0, 0.0, 595.0, 842.0)),
            ),
        )
        val v = e.view(LabelOpts(), "16 Nov 2026")
        assertTrue(v.labBlouse)
        assertEquals(listOf("L" to 2, "XL" to 1, "XXL" to 1), v.sizes.map { it.size to it.labels })
        assertEquals("all", v.only)
        assertEquals(4, v.picked)

        val onlyL = LabelOpts(only = "L")
        assertEquals(2, e.view(onlyL, "16 Nov 2026").picked)
        val plan = e.plan(onlyL)
        assertEquals("L", plan.only)
        assertEquals(2, plan.labels.size)
        // pages that could not be read have no size, so they stay out of a one-size PDF
        assertEquals(0, plan.bad.size)
        assertEquals(2, plan.chart!!.main.grand)
        assertTrue(plan.chart!!.forLine.contains("(size L only)"), plan.chart!!.forLine)

        // a size no label has falls back to every label
        assertEquals("all", e.plan(LabelOpts(only = "5XL")).only)
        // blouse sizes switched off: the sizes as written
        assertEquals(listOf("28", "34", "38", "Free Size"), e.view(LabelOpts(blouse = false), "").sizes.map { it.size })
    }
    // Amazon: the label page, then its invoice page (test/labels-platforms-audit.js lays them out the same way)
    private fun a(str: String, x: Double, y: Double, z: Double = 7.0) = it(str, x, y, z)
    private fun amazonLabel(order: String) = PdfPageText(
        listOf(
            a("AWB 987654321098", 205.0, 790.0, 8.0), a("SUR", 398.0, 805.0, 12.0), a("0.25 kgs", 393.0, 787.0, 8.0), a("30/06", 395.0, 750.0, 10.0), a("PREPAID", 388.0, 730.0, 9.0),
            a("Ship To:", 150.0, 770.0, 8.0), a("Atul Uzumaki", 150.0, 757.0), a("74, Konoha Road, Hidden Leaf Village,", 150.0, 746.0), a("Konoha 821115, IN-BH", 150.0, 735.0),
            a("BOX 1 of 1", 437.0, 708.0, 6.0), a("Order Id: $order", 150.0, 690.0), a("Ship Date: 28/06/2024", 150.0, 680.0),
            a("DELIVERY STATION", 352.0, 690.0, 4.0), a("KNHA", 360.0, 680.0, 10.0), a("SECTOR", 430.0, 690.0, 4.0), a("A", 438.0, 680.0, 10.0), a("SORTZONE", 495.0, 690.0, 4.0), a("A1", 500.0, 680.0, 10.0),
            a("Ship From: Rohit Kumo Traders", 150.0, 595.0, 6.0), a("Customer Self Declaration : The goods sold are intended for end user consumption. Not for resale.", 150.0, 560.0, 6.0),
            a("#", 152.0, 545.0, 6.0), a("SELLER", 180.0, 545.0, 6.0), a("GSTIN", 270.0, 545.0, 6.0), a("INVOICE", 350.0, 545.0, 6.0), a("DATE", 420.0, 545.0, 6.0), a("ITEM TYPE", 480.0, 545.0, 6.0),
            a("1", 152.0, 532.0, 6.0), a("Rohit Kumo Traders", 165.0, 532.0, 6.0), a("29KUMO1234A1Z5", 255.0, 532.0, 6.0), a("INV-2024-0777", 345.0, 532.0, 6.0), a("28-06-2024", 415.0, 532.0, 6.0), a("NINJA BAND", 480.0, 532.0, 6.0),
            a("Sold on: www.amazon.in", 150.0, 470.0, 6.0), a("ATSPL", 490.0, 470.0, 10.0),
        ),
        listOf(0.0, 0.0, 595.0, 842.0),
    )
    private fun amazonInvoice(order: String): PdfPageText {
        val l = mutableListOf(
            a("Tax Invoice/Bill of Supply/Cash Memo", 384.0, 805.0), a("(Triplicate for Supplier)", 444.0, 797.0),
            a("Sold By :", 150.0, 780.0, 6.0), a("Rohit Kumo Traders", 150.0, 772.0, 6.0), a("Billing Address :", 500.0, 780.0, 6.0), a("Atul Uzumaki", 520.0, 772.0, 6.0),
            a("PAN No: AABFK1234K", 150.0, 730.0, 6.0), a("GST Registration No: 29KUMO1234A1Z5", 150.0, 722.0, 6.0),
            a("Order Number: $order", 150.0, 690.0, 6.0), a("Order Date: 28.06.2024", 150.0, 682.0, 6.0), a("Invoice Number : INV-2024-0777", 440.0, 690.0, 6.0),
            a("Sl.", 150.0, 655.0, 5.0), a("No.", 150.0, 649.0, 5.0), a("Description", 170.0, 652.0, 5.5), a("Unit Price", 328.0, 652.0, 5.5), a("Qty", 367.0, 652.0, 5.5),
            a("Net Amount", 386.0, 652.0, 5.5), a("Tax", 420.0, 655.0, 5.0), a("Rate", 420.0, 649.0, 5.0), a("Tax", 445.0, 655.0, 5.0), a("Type", 445.0, 649.0, 5.0),
            a("Tax Amount", 470.0, 652.0, 5.5), a("Total", 508.0, 655.0, 5.0), a("Amount", 508.0, 649.0, 5.0),
            a("1", 153.0, 640.0, 5.5), a("₹499.00", 330.0, 640.0, 5.5), a("1", 373.0, 640.0, 5.5), a("₹499.00", 388.0, 640.0, 5.5), a("18%", 428.0, 640.0, 5.5),
            a("IGST", 450.0, 640.0, 5.5), a("₹89.82", 478.0, 640.0, 5.5), a("₹588.82", 510.0, 640.0, 5.5),
            a("Hidden Leaf Ninja Headband (Metal Plate) |", 170.0, 640.0, 5.5), a("B0CXYZ1234 ( NINJA-BAND-01 )", 170.0, 633.0, 5.5), a("HSN:7117", 170.0, 626.0, 5.5),
            a("TOTAL:", 150.0, 615.0, 5.5), a("₹89.82", 478.0, 615.0, 5.5), a("₹588.82", 510.0, 615.0, 5.5), a("Amount in Words:", 150.0, 605.0, 5.5),
        )
        return PdfPageText(l, listOf(0.0, 0.0, 595.0, 842.0))
    }

    @Test fun amazonInvoicePagesGoWithTheirLabel() {
        val e = LabelsEngine()
        val order = "402-9876543-1111111"
        val f = e.addFile(1, "amazon.pdf", listOf(amazonLabel(order), amazonInvoice(order)))
        assertEquals(1, f.labels, "the label page is the label")
        assertEquals(1, f.att, "its invoice page goes with it")
        assertEquals(0, f.bad)
        assertEquals(listOf("Amazon"), f.pls)
        val v = e.view(LabelOpts(), "10 Nov 2026")
        assertTrue(v.other)
        assertEquals(0, v.meesho, "no Meesho label to check against a manifest")
        assertEquals("NINJA-BAND-01", v.order.single().rows.single().sku)
        assertEquals("Amazon", v.order.single().courier, "Amazon Shipping (ATSPL) is shown as Amazon once paired, as on the website")
        val plan = e.plan(LabelOpts(pick = true))
        assertTrue(plan.other)
        assertEquals(listOf(1), plan.labels.single().att.map { it.pi }, "the invoice page is printed after its label")
        assertEquals("Packing chart for your sorted labels", plan.chart?.tagline)
        // the label alone: it waits for its invoice, and says so
        val e2 = LabelsEngine()
        e2.addFile(2, "label-only.pdf", listOf(amazonLabel(order)))
        assertEquals("amz", e2.view(LabelOpts(), "10 Nov 2026").bad.single().why)
    }
}
