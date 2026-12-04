package com.pakkabill.core

import com.pakkabill.core.XlsxWriter.Num
import com.pakkabill.core.XlsxWriter.Percent
import com.pakkabill.core.XlsxWriter.Rupees
import com.pakkabill.core.XlsxWriter.Text

/** The P&L as an Excel file (same sheets as the website's main ones), worded for the platform of the numbers. */
object ReportExcel {
    fun build(r: Report, biz: String, expenses: List<Expense>): ByteArray {
        val x = XlsxWriter()
        val s = r.sum
        // Meesho's words for another platform, as in the website's Excel ("Amazon charges", "Paid by Amazon")
        fun T(v: String, bold: Boolean = false) = Text(r.plat(v), bold)

        val pl = mutableListOf<List<XlsxWriter.Cell?>>(
            listOf(T(if (r.many) "Profit & Loss, all platforms" else "Meesho Profit & Loss", true)),
            listOf(T("Business"), T(biz.ifBlank { "-" })),
            listOf(T("Period"), T(r.per.label)),
            listOf(T("Based on"), T(if (r.per.basis == "order") "Order date" else "Payment date")),
            listOf(T("Made with"), T("PakkaBill app")),
            emptyList(),
            listOf(T("Item", true), T("Amount", true)),
        )
        r.lines.forEach { pl += listOf(T(it.l, it.k == "NP" || it.k == "NS"), Rupees(it.v, it.k == "NP")) }
        pl += emptyList<XlsxWriter.Cell?>()
        pl += listOf(T("Net profit", true), Rupees(s.NP, true))
        pl += listOf(T("Profit margin"), Percent(s.margin))
        pl += listOf(T("Money received from Meesho"), Rupees(s.payout))
        pl += listOf(T("Orders sold"), Num(s.sales.toDouble()))
        pl += listOf(T("Delivered (no return or RTO)"), Num(s.del.toDouble()))
        pl += listOf(T("Profit per delivered order"), Rupees(s.perDel))
        x.sheet("P&L", pl, listOf(46, 18), freezeRows = 0)

        x.sheet("SKU wise", listOf(listOf<XlsxWriter.Cell?>(
            T("SKU"), T("Product"), T("Category"), T("Pieces"), T("Orders"), T("Returned / RTO"), T("Delivered"),
            T("Net sales"), T("Cost of goods"), T("Meesho charges"), T("Packaging"), T("Profit"), T("Profit per delivered order"), T("Avg price"), T("Break-even price"),
        )) + r.skus.map { k ->
            listOf(T(k.sku), T(k.pn), T(k.cat), Num(k.pcs.toDouble()), Num(k.sold.toDouble()), Num(k.retRto.toDouble()), Num(k.delivered.toDouble()),
                Rupees(k.NS), Rupees(-k.COGS), Rupees(k.MC), Rupees(-k.pack), Rupees(k.contrib), Rupees(k.perOrder), Rupees(k.avgPrice), Rupees(k.breakEven))
        } + listOf(listOf(T("Not tied to a product (ads, referral, account credits, expenses)"), null, null, null, null, null, null, null, null, null, null, Rupees(r.sum.unalloc))),
            listOf(16, 40, 18, 8, 9, 14, 10, 14, 14, 14, 12, 14, 16, 12, 15), freezeCols = 1)

        if (r.categories.isNotEmpty()) x.sheet("Category wise", listOf(listOf<XlsxWriter.Cell?>(
            T("Category"), T("SKUs"), T("Orders"), T("Delivered"), T("RTO"), T("Returns"), T("Net sales"), T("Profit"), T("Return / RTO loss"),
        )) + r.categories.map { c ->
            listOf(T(c.cat), Num(c.skus.toDouble()), Num(c.sold.toDouble()), Num(c.delivered.toDouble()), Num(c.rto.toDouble()), Num(c.ret.toDouble()),
                Rupees(c.NS), Rupees(c.profit), Rupees(c.loss))
        }, listOf(28, 8, 9, 10, 8, 9, 14, 14, 16), freezeCols = 1)

        r.returns?.let { rv ->
            x.sheet("Returns & RTO", listOf(listOf<XlsxWriter.Cell?>(
                T("SKU"), T("Product"), T("Finished orders"), T("RTO"), T("Customer returns"), T("Exchanges"), T("Lost"),
                T("RTO rate"), T("Return rate"), T("Loss"),
            )) + rv.skus.map { k ->
                listOf(T(k.sku), T(k.pn), Num(k.done.toDouble()), Num(k.rto.toDouble()), Num(k.ret.toDouble()), Num(k.exch.toDouble()), Num(k.lost.toDouble()),
                    Percent(k.rtoRate), Percent(k.retRate), Rupees(k.loss))
            }, listOf(16, 40, 14, 8, 15, 10, 8, 10, 11, 13), freezeCols = 1)
        }

        if (r.monthly.isNotEmpty()) x.sheet("Month wise", listOf(listOf<XlsxWriter.Cell?>(
            T("Month"), T("Net sales"), T("Gross profit"), T("Net profit"), T("Money received"),
        )) + r.monthly.map { m -> listOf(T(m.label), Rupees(m.NS), Rupees(m.GP), Rupees(m.NP), Rupees(m.payout)) },
            listOf(12, 14, 14, 14, 16))

        if (r.gstRows.isNotEmpty()) x.sheet("GST", listOf(listOf<XlsxWriter.Cell?>(T("Item"), T("Amount"))) +
            r.gstRows.map { g -> listOf(T(g.l, g.b), Rupees(g.v, g.b)) } +
            listOf(listOf(T("TCS deducted by Meesho"), Rupees(-r.sum.T)), listOf(T("TDS deducted by Meesho (194-O)"), Rupees(-r.sum.D))),
            listOf(48, 16))

        // the order number the seller knows (another platform's own), and whose order it is when there are several
        if (r.orders.isNotEmpty()) x.sheet("Orders", listOf(listOf<XlsxWriter.Cell?>(
            T(if (r.meesho) "Sub order" else "Order no"), T("SKU"), T("Product"), T("Status"), T("Ordered"), T("Last paid"), T("Paid by Meesho"),
            T("Order value (not paid yet)"), T("Return condition"), T("Notes"),
        ) + (if (r.many) listOf(T("Platform")) else emptyList())) + r.orders.map { o ->
            listOf(T(o.shown), T(o.sku), T(o.pn), T(o.label), T(o.od), T(o.pd), if (o.hasPay) Rupees(o.f) else null,
                if (!o.hasPay && o.est > 0) Rupees(o.est) else null,
                T(when (o.cond) { "ok" -> "Back in stock"; "loss" -> "Not resellable"; else -> "" } + if (o.condDef) " (default)" else ""),
                T(o.flags.joinToString(", "))) + (if (r.many) listOf(T(o.plat)) else emptyList())
        }, listOf(22, 14, 36, 14, 12, 12, 14, 16, 22, 26) + (if (r.many) listOf(14) else emptyList()), freezeCols = 1)

        if (r.payouts.isNotEmpty()) x.sheet("Payouts", listOf(listOf<XlsxWriter.Cell?>(
            T("Payment date"), T("Orders"), T("Settlements"), T("Ads"), T("Other"), T("Net received"), T("Transaction IDs"),
        )) + r.payouts.map { p -> listOf(T(p.d), Num(p.n.toDouble()), Rupees(p.f), Rupees(p.ads), Rupees(p.other), Rupees(p.net, true), T(p.tx.joinToString(", "))) },
            listOf(14, 9, 14, 12, 12, 15, 30))

        if (expenses.isNotEmpty()) x.sheet("Expenses", listOf(listOf<XlsxWriter.Cell?>(T("Expense"), T("When"), T("Amount"))) +
            expenses.map { e -> listOf(T(e.name), T(if (e.`when` == "monthly") "Every month" else e.`when`), Rupees(e.amt)) },
            listOf(30, 16, 14))

        return x.bytes()
    }
}
