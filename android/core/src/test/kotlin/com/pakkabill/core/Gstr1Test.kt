package com.pakkabill.core

import com.pakkabill.core.gstr1.G1Settings
import com.pakkabill.core.gstr1.Gstr1Engine
import com.pakkabill.core.gstr1.MapSum
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.double
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/**
 * The GSTR-1 the app makes is the website's: random but realistic Meesho and Amazon reports
 * (resources/gstr1, made by make_reports.py) give exactly the JSON the website's GSTR-1 page made
 * from the same files (website-GSTR1.json), as CSV and as Excel.
 */
class Gstr1Test {
    private fun res(n: String) = Gstr1Test::class.java.getResourceAsStream("/gstr1/$n")!!.readBytes()
    private val names = listOf("tcs_sales", "tcs_sales_return", "Tax_invoice_details", "MTR_B2C-MAR-2025", "MTR_B2B-MAR-2025")

    private fun run(ext: String): Pair<Gstr1Engine, String> {
        val e = Gstr1Engine()
        names.forEachIndexed { i, n ->
            val f = SheetReader.read("$n.$ext", res("$n.$ext")).files.single()
            val r = e.addFile(i + 1, f.name, f.sheets)
            assertTrue(r.ok, "$n.$ext: ${r.message}")
        }
        val d = e.defaults("")
        val v = e.compute(G1Settings(gstin = d.gstin, period = d.period, etinBySource = d.etinBySource, hsnDesc = d.hsnDesc))
        assertTrue(v.ready, v.notes.toString())
        assertEquals("March 2025", v.label)
        return e to e.jsonText()!!
    }

    @Test fun csvReportsMakeTheWebsitesReturn() {
        val want = Json.parseToJsonElement(res("website-GSTR1.json").toString(Charsets.UTF_8))
        val (e, got) = run("csv")
        assertEquals(want, Json.parseToJsonElement(got))
        // the files and checks
        assertTrue(e.workbook().let { it.size > 1000 && it[0] == 'P'.code.toByte() && it[1] == 'K'.code.toByte() })
        assertTrue(e.offline().let { it.size > 1000 && it[0] == 'P'.code.toByte() })
        // the checker finds the same in the app's file as in the website's (this random data has negative HSN lines)
        val c = e.ownCheck()!!
        val w = e.check(want.toString())
        assertEquals(w.issues.map { it.msg }, c.issues.map { it.msg })
    }

    @Test fun excelReportsMakeTheWebsitesReturn() {
        val want = Json.parseToJsonElement(res("website-GSTR1.json").toString(Charsets.UTF_8))
        assertEquals(want, Json.parseToJsonElement(run("xlsx").second))
    }

    /**
     * A report none of the known ones (here a Myntra-style tax report) waits for its columns, as on the
     * website: most are guessed from their names, the choice is checked and previewed, the file is read,
     * and a second file with the same columns is read the same way.
     */
    @Test fun anyPlatformsReportIsReadByItsColumns() {
        val head = "Seller GSTIN,Order Release Id,Invoice Number,Invoice Date,HSN Code,Product Description,Quantity,Taxable Value,IGST Rate,IGST Amount," +
            "CGST Rate,CGST Amount,SGST Rate,SGST Amount,Total Invoice Value,Customer State,Buyer GSTIN,Transaction Type"
        val me = "24ABCDE1234F1Z5"
        val one = listOf(
            head,
            "$me,R1,INV-1,2026-11-03,6204,\"Women Rayon Kurta (Blue, XL)\",1,1000,5,50,0,0,0,0,1050,Karnataka,,Sale",
            "$me,R2,INV-2,2026-11-04,6204,\"Women Rayon Kurta (Red, M)\",2,2000,0,0,2.5,50,2.5,50,2100,Gujarat,,Sale",
            "$me,R3,CN-1,2026-11-09,6204,\"Women Rayon Kurta (Blue, XL)\",1,500,5,25,0,0,0,0,525,Karnataka,,Return",
        ).joinToString("\n")
        val two = listOf(head, "$me,R9,INV-9,2026-11-20,6109,Cotton T-shirt,1,800,5,40,0,0,0,0,840,Delhi,,Sale").joinToString("\n")
        val e = Gstr1Engine()
        fun add(id: Int, name: String, text: String) = SheetReader.read(name, text.toByteArray()).files.single().let { e.addFile(id, it.name, it.sheets) }
        val a1 = add(1, "myntra_tax_report.csv", one)
        val a2 = add(2, "second.csv", two)
        assertTrue(a1.ask && a2.ask && !a1.ok && a1.sig.isNotEmpty(), a1.message)
        assertEquals(a1.sig, a2.sig)

        val v = e.mapView("1", 0, null)!!
        assertEquals("myntra", v.map.source)
        assertEquals(
            mapOf("date" to "Invoice Date", "state" to "Customer State", "taxable" to "Taxable Value", "gross" to "Total Invoice Value", "igst" to "IGST Amount", "type" to "Transaction Type"),
            listOf("date", "state", "taxable", "gross", "igst", "type").associateWith { v.headers[v.map.cols.getValue(it)] },
        )
        assertNull(v.map.cols["rate"], "\"IGST Rate\" is not the GST rate")
        assertEquals(listOf("Sale" to "sale", "Return" to "return"), v.kinds.map { it.label to it.kind })
        assertTrue(v.problems.isEmpty(), v.problems.toString())
        assertEquals(17, v.fields.size)
        assertTrue(v.platforms.any { it.key == "website" })
        val p = v.preview!!
        assertEquals(MapSum(2, 3000.0, 150.0), p.sales)
        assertEquals(MapSum(1, 500.0, 25.0), p.returns)
        assertEquals(listOf("Nov 2026"), p.months)
        assertEquals(listOf(true, true, true), p.sample.map { it.ok })
        // a choice that misses something needed says what, and reads nothing
        val noDate = v.map.copy(cols = v.map.cols + ("date" to -1))
        assertEquals(listOf("Choose the date column, or the month every row is for."), e.mapView("1", 0, noDate)!!.problems)
        assertTrue(!e.readMapped("1", 0, noDate).ok)
        // ...or one month for every row
        assertTrue(e.mapView("1", 0, noDate.copy(fixed = noDate.fixed.copy(month = "2026-11")))!!.problems.isEmpty())
        // a return counted as a sale
        val asSale = e.mapView("1", 0, v.map.copy(kinds = v.map.kinds + ("return" to "sale")))!!.preview!!
        assertEquals(MapSum(3, 3500.0, 175.0), asSale.sales)

        val r = e.readMapped("1", 0, v.map)
        assertTrue(r.ok, r.message)
        assertEquals("mixed", r.file!!.kind)
        assertEquals("Read by its columns as Myntra.", r.file!!.note)
        assertEquals(a1.sig, r.sig)
        assertTrue(r.saved is JsonObject)
        val s = e.readSaved("2", r.saved!!, "myntra_tax_report.csv")
        assertTrue(s.ok, s.message)
        assertEquals("Read by its columns as Myntra (the same columns as myntra_tax_report.csv).", s.file!!.note)
        // a file with the same columns added later starts from the choice kept for them
        add(3, "third.csv", two)
        val again = e.mapView("3", 0, null, buildJsonObjectOf(r.sig to r.saved!!))!!
        assertEquals(v.map.cols, again.map.cols)
        e.dropJob("3")
        assertNull(e.mapView("3", 0, null))

        val d = e.defaults("")
        assertEquals(me, d.gstin)
        assertEquals("2026-11", d.period)
        val out = e.compute(G1Settings(gstin = d.gstin, period = d.period, etinBySource = d.etinBySource, hsnDesc = d.hsnDesc))
        assertTrue(out.ready, out.notes.toString())
        assertEquals("November 2026", out.label)
        assertTrue(out.notes.any { it.text.startsWith("Myntra's report carries no operator GSTIN.") }, out.notes.toString())
        val j = Json.parseToJsonElement(e.jsonText()!!).jsonObject
        val b2cs = j["b2cs"]!!.jsonArray.associate { it.jsonObject["pos"]!!.jsonPrimitive.content to it.jsonObject["txval"]!!.jsonPrimitive.double }
        assertEquals(mapOf("07" to 800.0, "24" to 2000.0, "29" to 500.0), b2cs)
    }

    private fun buildJsonObjectOf(vararg p: Pair<String, kotlinx.serialization.json.JsonElement>) = JsonObject(p.toMap())

    @Test fun checkerReadsAnyJson() {
        val e = Gstr1Engine()
        val r = e.check(res("website-GSTR1.json").toString(Charsets.UTF_8))
        assertEquals("032025", r.fp)
        assertTrue(r.threeB != null)
        assertTrue(!e.check("not json").ok)
    }
}
