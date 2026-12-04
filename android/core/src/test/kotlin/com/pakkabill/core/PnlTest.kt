package com.pakkabill.core

import java.io.ByteArrayOutputStream
import java.nio.file.Files
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlinx.serialization.json.jsonObject

/** The sample store's files (made from the website's sample data) give the audited numbers. */
class PnlTest {
    private val engine = PnlEngine()
    private fun res(n: String) = PnlTest::class.java.getResourceAsStream("/meesho/$n")!!.readBytes()

    private fun storeWithSampleFiles(vararg picked: Pair<String, ByteArray>): PnlStore {
        val dir = Files.createTempDirectory("pnl").toFile()
        val store = PnlStore(dir, engine)
        // the sample store's costs, expenses and settings
        store.startSample()
        val st = store.sample!!.state
        store.endSample()
        store.update { st }
        val r = store.addFiles(picked.toList())
        assertEquals(picked.size, r.added, r.messages.joinToString())
        return store
    }

    @Test fun sampleReportMatchesAudit() {
        val store = PnlStore(Files.createTempDirectory("pnl").toFile(), engine)
        store.startSample()
        val (r, _) = store.report(Sel())
        assertEquals(1795139, r.sum.NP)
        assertEquals(11574100, r.sum.NS)
        assertEquals(8756110, r.sum.payout)
        assertEquals(272, r.sum.sales)
        assertEquals(239, r.sum.del)
        assertEquals(7511, r.sum.perDel)
        assertTrue(r.checks.bridge && r.checks.sku)
        val sep = store.report(Sel(mode = "month", m = "2026-09")).first
        assertEquals(775499, sep.vs!!.diff)
    }

    @Test fun excelAndCsvFilesGiveTheSameReport() {
        val store = storeWithSampleFiles("Meesho payment report.xlsx" to res("pay.xlsx"), "orders.csv" to res("orders.csv"))
        val (r, _) = store.report(Sel())
        assertEquals(1795139, r.sum.NP)
        assertEquals(11574100, r.sum.NS)
        assertEquals(8756110, r.sum.payout)
        assertEquals(239, r.sum.del)
        assertEquals(7511, r.sum.perDel)
        assertEquals(r.skus.sumOf { it.delivered }, r.sum.del)
        assertEquals(2, r.files.size)
        // the same files again are not added twice
        val again = store.addFiles(listOf("orders.csv" to res("orders.csv")))
        assertEquals(0, again.added)
    }

    @Test fun keptFilesGiveTheSameReport() {
        val dir = Files.createTempDirectory("pnl").toFile()
        val store = PnlStore(dir, engine)
        store.addFiles(listOf("Meesho payment report.xlsx" to res("pay.xlsx"), "orders.csv" to res("orders.csv")))
        val (r, unchanged) = store.report(Sel(mode = "month", m = "2026-09"))
        // the engine keeps the files between reports: after a cost, a return mark and a setting
        // change the numbers must be exactly what a fresh engine works out from the files
        store.setCost(r.costs[0].sku) { it.copy(c = 15000, b = 12) }
        store.setMark(r.orders.first { it.cond.isNotBlank() }.id, "loss")
        store.update { it.copy(settings = it.settings.copy(pack = 700, buyGst = 5)) }
        val sel = Sel(mode = "month", m = "2026-09")
        val kept = store.report(sel).second
        assertEquals(PnlStore(dir, PnlEngine()).report(sel).second, kept)
        assertTrue(kept != unchanged)
        // a removed file is noticed
        val before = store.report(Sel()).first
        store.removeFile(before.files.first { it.name == "orders.csv" }.id)
        val after = store.report(Sel()).first
        assertEquals(1, after.files.size)
        assertEquals(PnlStore(dir, PnlEngine()).report(Sel()).second, store.report(Sel()).second)
    }

    @Test fun zipOfBothFiles() {
        val zip = ByteArrayOutputStream().also { o ->
            ZipOutputStream(o).use { z ->
                z.putNextEntry(ZipEntry("reports/pay.xlsx")); z.write(res("pay.xlsx")); z.closeEntry()
                z.putNextEntry(ZipEntry("__MACOSX/._pay.xlsx")); z.write(byteArrayOf(1, 2)); z.closeEntry()
                z.putNextEntry(ZipEntry("orders.csv")); z.write(res("orders.csv")); z.closeEntry()
            }
        }.toByteArray()
        val read = SheetReader.read("meesho.zip", zip)
        assertEquals(listOf("pay.xlsx", "orders.csv"), read.files.map { it.name })
        val dir = Files.createTempDirectory("pnl").toFile()
        val store = PnlStore(dir, engine)
        val r = store.addFiles(listOf("meesho.zip" to zip))
        assertEquals(2, r.added)
        assertTrue(r.fromZip)
        // nested ZIPs (a ZIP inside a ZIP) are read too
        assertTrue(SheetReader.read("nested.zip", res("nested.zip")).files.isNotEmpty())
    }

    @Test fun categoriesFromCatalogFile() {
        val store = storeWithSampleFiles("pay.xlsx" to res("pay.xlsx"), "catalog.csv" to res("catalog.csv"))
        val cost = store.report(Sel()).first.costs.first { it.sku == "BPYG05" }
        assertTrue(cost.autoCat.contains("saree", ignoreCase = true), cost.autoCat)
    }

    @Test fun goodsBoughtWithGstBill() {
        val store = PnlStore(Files.createTempDirectory("pnl").toFile(), engine)
        store.startSample()
        store.update { it.copy(settings = it.settings.copy(buyGst = 5)) }
        val r = store.report(Sel()).first
        // input credit only pays GST on sales: the gain is the GST no longer paid in cash, never more
        // and TCS only pays GST: with no GST left to pay, it is not profit either (TDS still is)
        assertEquals(1866808, r.sum.NP)
        assertEquals(146516, r.gst!!.unusable)
        assertEquals(55113, r.gst!!.tcsUnused)
        assertEquals(273298, r.gst!!.itcGoods)
        assertTrue(r.checks.bridge && r.checks.sku)
        assertTrue(r.gstRows.any { it.l.startsWith("GST credit carried forward") })
        // one SKU without a bill, another at 12%
        store.setCost("MN08") { it.copy(b = 12) }
        store.setCost("BG32") { it.copy(b = 0) }
        val r2 = store.report(Sel()).first
        assertEquals(1866808, r2.sum.NP)
        assertEquals(12, r2.costs.first { it.sku == "MN08" }.rate)
        assertEquals(0, r2.costs.first { it.sku == "BG32" }.rate)
        // orders and payouts for the Orders tab
        assertEquals(433, r2.orders.size)
        assertEquals(5, r2.reconcile["issues"]!!.n)
        assertTrue(r2.payouts.isNotEmpty())
    }

    @Test fun oldSavedCostsDoNotWipeEverything() {
        val dir = Files.createTempDirectory("pnl").toFile()
        dir.resolve("state.json").writeText("""{"costs":{"A1":{"c":9500,"p":2,"n":"note"},"B2":{"c":100}},"expenses":[{"id":"x","name":"Rent","amt":500000,"when":"monthly"}],"settings":{"biz":"Kavya"}}""")
        val st = PnlStore(dir, engine).state
        assertEquals("Kavya", st.settings.biz)
        assertEquals(1, st.expenses.size)
        assertEquals(100L, st.costs["B2"]!!.c)
    }

    @Test fun hindiAndGuideFromTheWebsite() {
        val hi = Hindi()
        assertEquals("मुनाफ़ा-नुकसान", hi.tr("P&L"))
        assertEquals("डिफ़ॉल्ट जैसा (5% GST बिल)", hi.tr("Same as default (5% GST bill)"))
        assertEquals("ABC-12", hi.tr("ABC-12"))
        // whole labels come straight from the dictionary, spaces kept; the rest still use the website's rules
        assertEquals("  लागत ", hi.tr("  Costs "))
        assertEquals("₹1,234", hi.tr("₹1,234"))
        assertEquals("मुनाफ़ा-नुकसान", hi.tr("P&L"))
        assertTrue(hi.tr("Cost is missing for 3 SKUs (12 pieces). Profit is overstated until you add them.").contains("3"))
        assertTrue(hi.tr("Cost is missing for 3 SKUs (12 pieces). Profit is overstated until you add them.").any { it in '\u0900'..'\u097F' })
        val g = Guide.parse(engine.guide())
        assertEquals(10, g.steps.size)
        assertTrue(g.art["welcome"]!!.startsWith("<svg"))
        assertTrue(g.terms.isNotEmpty())
        // the website's background doodles, light and dark
        assertTrue(Art.doodle(false).contains("xlink:href=\"#bag\"") || Art.doodle(false).contains("<use xlink:href="))
        assertTrue(Art.doodle(true).startsWith("<svg") && Art.doodle(true) != Art.doodle(false))
        assertTrue(g.ui["hi"]!!["title"]!!.isNotBlank())
        val r = PnlStore(Files.createTempDirectory("pnl").toFile(), engine).apply { startSample() }.report(Sel()).first
        assertTrue(r.health.pd0.isNotBlank() && r.packNote.isNotBlank() && r.returns!!.cols.isNotEmpty())
    }

    @Test fun badFilesGiveClearMessages() {
        assertTrue(SheetReader.read("old.xls", byteArrayOf(0xd0.toByte(), 0xcf.toByte(), 0x11, 0xe0.toByte(), 0, 0)).problems.single().contains(".xls"))
        assertTrue(SheetReader.read("broken.zip", byteArrayOf(0x50, 0x4b, 3, 4, 9, 9)).problems.single().contains("damaged"))
        assertTrue(SheetReader.read("photo.jpg", byteArrayOf(-1, -40, -1, 0)).problems.single().contains("not an Excel"))
    }

    @Test fun csvQuotesAndSemicolons() {
        val rows = Csv.parse("a;b;c\n\"x;1\";\"say \"\"hi\"\"\";3\r\n")
        assertEquals(listOf<Any>("x;1", "say \"hi\"", "3"), rows[1])
    }

    @Test fun excelExportReadsBack() {
        val store = PnlStore(Files.createTempDirectory("pnl").toFile(), engine)
        store.startSample()
        val (r, _) = store.report(Sel())
        val bytes = ReportExcel.build(r, "Sample", store.sample!!.state.expenses)
        val sheets = Xlsx.read(SheetReader.unzip(bytes))
        assertEquals("P&L", sheets[0].name)
        assertTrue(sheets.any { it.name == "SKU wise" && it.rows.size == r.skus.size + 2 })
        assertTrue(sheets.any { it.name == "Orders" && it.rows.size == r.orders.size + 1 })
        assertTrue(sheets.any { it.name == "GST" })
        val np = sheets[0].rows.first { it[0] == "Net profit" }[1] as Double
        assertEquals(17951.39, np, 0.001)
    }

    @Test fun planHelpers() {
        // the UTR inside whatever a payment app lets you copy
        assertEquals("412345678901", Api.findUtr("UPI transaction ID: 4123 4567 8901 Paid to PakkaBill"))
        assertEquals("412345678901", Api.findUtr("UTR 412345678901, ref 99"))
        assertEquals(null, Api.findUtr("Order 12345 of Rs 999"))
        val cfg = ServerConfig(upiId = "pakkabill@upi", payeeName = "PakkaBill Store")
        assertEquals("upi://pay?pa=pakkabill@upi&pn=PakkaBill%20Store&am=999.00&cu=INR&tn=PakkaBill%20Pro%20yearly%209876543210", Api.upiLink(cfg, "yearly", 999.0, "9876543210"))
        val q = Qr.of(Api.upiLink(cfg, "monthly", 99.0, "9876543210"))
        assertTrue(q.size >= 25 && q.all { it.size == q.size } && q[0][0] && q[6][6])
        // turning the clock back does not bring time back; the server's time is trusted
        var kept = 0L
        var phone = 1_000_000L
        val clock = SafeClock({ kept }, { kept = it }, { phone })
        assertEquals(1_000_000L, clock.now())
        phone = 500_000L
        assertEquals(1_000_000L, clock.now())
        clock.server(2_000_000L)
        assertEquals(2_000_000L, clock.now())
        // a phone clock set far ahead by mistake is put right by the server
        phone = 9_000_000_000L; clock.now(); phone = 2_100_000L; clock.server(2_100_000L)
        assertEquals(2_100_000L, clock.now())
    }

    // Other platforms' files (the website's platform test samples, test/pnl-platforms-audit.js)
    private fun plat(n: String) = PnlTest::class.java.getResourceAsStream("/platforms/$n")!!.readBytes()
    private fun emptyStore() = PnlStore(Files.createTempDirectory("pnl").toFile(), engine)

    @Test fun amazonFileIsReadAndNamed() {
        val store = emptyStore()
        val add = store.addFiles(listOf("transactions.csv" to plat("amazon-transactions.csv")))
        assertEquals(1, add.added, add.messages.joinToString())
        val r = store.report(Sel()).first
        assertEquals("Amazon", r.pn)
        assertEquals(listOf("amazon"), r.plats.map { it.k })
        assertEquals(listOf("Amazon"), r.files[0].pls)
        assertEquals((770L - 920 - 590 + 2090 - 70) * 100, r.sum.payout)
        val o = r.orders.first { it.id == "amazon:403-5555555-5555555" }
        assertEquals("403-5555555-5555555", o.shown)
        assertEquals("Amazon", o.plat)
        assertTrue(r.checks.bridge && r.checks.sku)
    }

    @Test fun allPlatformsTogetherAndOneAtATime() {
        val store = storeWithSampleFiles(
            "Meesho payment report.xlsx" to res("pay.xlsx"), "orders.csv" to res("orders.csv"), "transactions.csv" to plat("amazon-transactions.csv"),
        )
        val all = store.report(Sel()).first
        assertEquals(Report.ALL, all.pn)
        assertTrue(all.many)
        assertEquals("your platforms", all.who)
        assertEquals(listOf("meesho", "amazon"), all.plats.map { it.k })
        assertEquals(8756110L + 128000, all.sum.payout)
        val amz = store.report(Sel(pl = "amazon")).first
        assertEquals("Amazon", amz.pn)
        assertEquals("amazon", amz.pl)
        assertEquals(128000L, amz.sum.payout)
        assertEquals(2, amz.plats.size)
        val ms = store.report(Sel(pl = "meesho")).first
        assertEquals("Meesho", ms.pn)
        assertEquals(1795139, ms.sum.NP)
        // a platform that is not in the files: all of them
        val none = store.report(Sel(pl = "nykaa")).first
        assertEquals(Report.ALL, none.pn)
        assertEquals(null, none.sel.pl)
    }

    @Test fun shopifyCostsFromSettings() {
        val store = emptyStore()
        assertEquals(1, store.addFiles(listOf("orders_export.csv" to plat("shopify-orders_export.csv"))).added)
        val before = store.report(Sel()).first
        assertEquals("Shopify", before.pn)
        store.update { it.copy(settings = it.settings.copy(gwPct = 2.0, shipOwn = 60.0)) }
        val after = store.report(Sel()).first
        // 2% gateway fee on the three prepaid orders, and 60 rupees for each of the four parcels shipped
        assertEquals(before.sum.payout - (2700 + 1000 + 600) - 4 * 6000, after.sum.payout)
        assertTrue(after.checks.bridge && after.checks.sku)
        store.update { it.copy(settings = it.settings.copy(gwPct = 0.0, shipOwn = 0.0)) }
        assertEquals(before.sum.payout, store.report(Sel()).first.sum.payout)
    }

    @Test fun unknownLayoutAsksWhichColumnsOnce() {
        val store = emptyStore()
        val add = store.addFiles(listOf("myntra-settlement.csv" to plat("myntra-settlement.csv")))
        assertEquals(0, add.added)
        assertEquals(1, add.asks.size, add.messages.joinToString())
        val ask = add.asks[0]
        val g = ask.guess
        assertEquals(listOf(0, 0, 2, 8, 3, 1, 9), listOf(g.hr, g.cols["id"], g.cols["pd"], g.cols["f"], g.cols["s"], g.cols["sku"], g.cols["st"]))
        assertEquals("Order Release ID", g.head[0])
        assertEquals("5001", g.ex[0])
        assertTrue(g.sig.isNotEmpty())
        // the website's checks
        assertEquals("Enter the platform name.", store.columnsProblem(" ", g.cols))
        assertEquals("Pick the payment date column.", store.columnsProblem("Myntra", g.cols + ("pd" to -1)))
        assertEquals("Pick the amount paid to you, or the sale amount.", store.columnsProblem("Myntra", g.cols + ("f" to -1) + ("s" to -1)))
        val done = store.addWithColumns(ask, "Myntra", g.cols)
        assertEquals(1, done.added, done.messages.joinToString())
        assertEquals("myntra", store.state.settings.maps[g.sig]?.pl)
        assertEquals("Net Settlement Amount", store.state.settings.maps[g.sig]?.lab?.get("f"))
        val r = store.report(Sel()).first
        assertEquals("Myntra", r.pn)
        assertEquals(94309L + 60539 - 108309, r.sum.payout)
        // a file with the same headings is read by itself now, and rows already added count once
        val again = store.addFiles(listOf("myntra-march.csv" to plat("myntra-settlement.csv")))
        assertEquals(1, again.added, again.messages.joinToString())
        assertTrue(again.asks.isEmpty())
        assertEquals(94309L + 60539 - 108309, store.report(Sel()).first.sum.payout)
    }

    @Test fun wrongReportSaysWhichToDownload() {
        val store = emptyStore()
        val fk = "Order Item ID,Order Id,SKU,Quantity,Order Date\n12345678901,OD123456789012345,SKU1,1,2025-03-01\n".toByteArray()
        val add = store.addFiles(listOf("Orders.csv" to fk))
        assertEquals(0, add.added)
        assertTrue(add.asks.isEmpty())
        assertTrue(add.messages.any { it.startsWith("Orders.csv is Flipkart’s orders report") }, add.messages.joinToString())
    }

    @Test fun moneyAndAccess() {
        assertEquals("₹1,15,741", Money.rs(11574100))
        assertEquals("−₹5.50", Money.rs(-550, true))
        assertEquals("9876543210", Api.normPhone("+91 98765 43210"))
        assertEquals(null, Api.normPhone("12345"))
        val cfgOn = ServerConfig(enabled = true, enforce = true)
        val u = User(phone = "9876543210", paidUntil = 0)
        assertEquals(false, Access.of(null, null).full)
        assertEquals(true, Access.of(Session("t", u), ServerConfig()).full)
        assertEquals(false, Access.of(Session("t", u), cfgOn).full)
        assertEquals(true, Access.of(Session("t", u.copy(paidUntil = System.currentTimeMillis() + 1000_000)), cfgOn).full)
    }
    // Meesho's words for another platform, the same as the website's platText (pnl.html)
    @Test fun meeshoWordsForOtherPlatforms() {
        val s = listOf(
            "Meesho Profit & Loss",
            "Money received from Meesho",
            "Meesho charges",
            "TCS deducted by Meesho",
            "Paid by Meesho",
            "It should match the Meesho credits in your bank for the same payment dates.",
            "Meesho has not reversed the sale yet. Meesho pays every week.",
            "Check it against Meesho’s monthly tax invoice before you file.",
            "Meesho’s columns",
            "PakkaBill · Meesho P&L report",
            "Received from Meesho: ₹5",
        )
        assertEquals(
            listOf(
                "Amazon Profit & Loss",
                "Money received from Amazon",
                "Amazon charges",
                "TCS deducted by Amazon",
                "Paid by Amazon",
                "It should match the Amazon credits in your bank for the same payment dates.",
                "Amazon has not reversed the sale yet. Amazon pays every week.",
                "Check it against Amazon’s monthly tax invoice before you file.",
                "Amazon’s columns",
                "PakkaBill · Amazon P&L report",
                "Received from Amazon: ₹5",
            ), s.map(Report(pn = "Amazon")::plat),
        )
        assertEquals(
            listOf(
                "Your platforms Profit & Loss",
                "Money received from your platforms",
                "Platform charges",
                "TCS deducted by your platforms",
                "Paid by your platforms",
                "It should match the credits from your platforms in your bank for the same payment dates.",
                "Your platforms have not reversed the sale yet. Your platforms pay every week.",
                "Check it against the platforms’ monthly tax invoices before you file.",
                "The platforms’ columns",
                "PakkaBill · P&L report, all platforms",
                "Received from your platforms: ₹5",
            ), s.map(Report(pn = Report.ALL)::plat),
        )
        assertEquals(s, s.map(Report()::plat), "Meesho's numbers keep every word")
    }
}
