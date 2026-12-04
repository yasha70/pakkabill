package com.pakkabill.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pakkabill.app.pnl.PnlUi
import com.pakkabill.core.FileInfo
import com.pakkabill.core.Report
import com.pakkabill.core.SheetInfo

class DataActs(val upload: () -> Unit, val remove: (FileInfo) -> Unit, val removeAll: () -> Unit)

@Composable
fun DataTab(ui: PnlUi, go: Go, acts: DataActs) {
    val h = LocalHues.current
    val r = ui.report
    val files = r?.files.orEmpty()
    val sold = r?.costs.orEmpty().filter { it.units > 0 }
    val costDone = sold.isNotEmpty() && sold.all { it.cost != null }
    // what the files hold, whichever platform the P&L is showing
    val all = r?.healthAll ?: r?.health
    val have = r?.plats.orEmpty().map { if (it.k in KNOWN) it.k else "other" }.toSet()
    if (!ui.hasData) Hero(true, null, go)
    DemoBar(ui.sample, go.endDemo)
    Sheet {
        SheetH("Add your sales reports")
        val legs = all?.legs ?: 0
        val ord = all?.ordRows ?: 0
        val hindi = LocalLang.current == "hi"
        val steps = listOf(
            Triple(legs > 0, "Payment report", null as String?),
            Triple(ord > 0, "Orders report (optional)", null),
            Triple(costDone, "Product costs", "costs"),
            Triple(ui.state.expenses.isNotEmpty(), "Other expenses", "exp"),
        )
        steps.forEachIndexed { i, (done, title, _) ->
            // the line down to the next step runs the whole height of this one, however long it is
            Row(Modifier.fillMaxWidth().drawBehind {
                if (i < steps.size - 1) drawLine(h.rule2, Offset(15.dp.toPx(), 30.dp.toPx()), Offset(15.dp.toPx(), size.height), 1.dp.toPx())
            }) {
                Box(
                    Modifier.size(30.dp).clip(CircleShape).background(if (done) h.carbon else h.sheet).border(1.5.dp, h.carbon, CircleShape),
                    contentAlignment = Alignment.Center,
                ) { Txt(if (done) "✓" else "${i + 1}", size = 15.sp, weight = FontWeight.Bold, head = true, color = if (done) h.carbonInk else h.carbon, raw = true) }
                Spacer(Modifier.width(14.dp))
                Column(Modifier.weight(1f).padding(bottom = 14.dp)) {
                    Txt(title, weight = FontWeight.SemiBold, head = true)
                    when (i) {
                        0 -> {
                            Txt("Meesho, Amazon, Flipkart, Shopify or any other platform: add the payment reports of each one you sell on. Rows that repeat across files are counted once.", size = 15.2.sp, color = h.ink2)
                            PlatHow(have, hindi)
                        }
                        1 -> Txt(
                            "Meesho: " + if (hindi) "Orders में जाकर ऑर्डर CSV डाउनलोड करें। इससे वे ऑर्डर भी जुड़ते हैं जिनका पेमेंट अभी नहीं आया, ताकि बाकी और देर वाले पेमेंट दिखें।"
                            else "From Orders, download the orders CSV. It adds orders that are not paid yet, so pending and overdue payments show up.",
                            size = 15.2.sp, color = h.ink2, raw = true,
                        )
                        2 -> { Txt("Enter what one unit of each SKU costs you.", size = 15.2.sp, color = h.ink2); Btn("Open Costs", { go.tab("costs") }, kind = BtnKind.LINK) }
                        else -> { Txt("Rent, packing help, internet, photoshoots.", size = 15.2.sp, color = h.ink2); Btn("Open Expenses", { go.tab("exp") }, kind = BtnKind.LINK) }
                    }
                }
            }
        }
        // the drop zone: tap to choose files
        Column(
            Modifier.fillMaxWidth().clip(RoundedCornerShape(8.dp)).background(h.paper)
                .drawBehind {
                    drawRoundRect(h.rule2, style = androidx.compose.ui.graphics.drawscope.Stroke(2.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(14f, 10f))),
                        cornerRadius = androidx.compose.ui.geometry.CornerRadius(8.dp.toPx()))
                }
                .clickable(onClick = acts.upload).padding(horizontal = 16.dp, vertical = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Txt("Drop your report files here", size = 17.6.sp, weight = FontWeight.SemiBold, head = true, align = TextAlign.Center)
            Small("or tap to choose. Excel (.xlsx, .xls), CSV, text (.txt) or ZIP, many at once. ZIP files are opened for you.", Modifier.fillMaxWidth())
        }
        Spacer(Modifier.height(10.dp))
        Small("Files are read on this device and kept here for next time. Costs, expenses, return marks and settings are saved on this phone.")
        if (files.isEmpty() && !ui.sample) { Spacer(Modifier.height(12.dp)); Btn("Try with sample data", go.demo) }
    }
    if (r != null && files.isNotEmpty()) {
        Sheet {
            SheetH(if (ui.sample) "Sample files" else "Uploaded files", right = if (ui.sample) null else ({ Btn("Remove all", acts.removeAll, kind = BtnKind.DANGER, small = true) }))
            files.forEachIndexed { i, f ->
                if (i > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(h.rule))
                FileRow(f, r, ui.sample, acts)
            }
        }
        val H = all ?: r.health
        val mt = files.sumOf { f -> f.sheets.filter { it.type == "pay" }.sumOf { it.matched ?: 0 } }
        val nt = files.sumOf { f -> f.sheets.filter { it.type == "pay" }.sumOf { it.n } }
        val onlyMeesho = r.plats.none { it.k != "meesho" }
        val pairs = buildList {
            if (!onlyMeesho) add(KvRow(t("Platforms"), text = r.plats.joinToString(", ") { it.name }, raw = true))
            if (H.legs > 0) {
                add(KvRow(t("Payment dates"), text = t(fd(H.pd0) + " to " + fd(H.pd1)), raw = true))
                add(KvRow(t("Settlement rows"), text = t("${H.legs} for " + pl(H.orders, "order")), raw = true))
                add(KvRow(t(if (onlyMeesho) "Rows that add up to Final Settlement" else "Rows that add up to the amount paid"), text = t("$mt of $nt"), raw = true))
            } else add(KvRow(t("Payment report"), text = t("not added yet"), raw = true))
            add(KvRow(t("Orders report"), text = if (H.ordRows > 0) t("${H.ordRows} orders, " + fd(H.od0) + " to " + fd(H.od1)) else t("not added"), raw = true))
            add(KvRow(t("Ads deductions"), text = "${H.ads}", raw = true))
            if (H.ref + H.adj > 0) add(KvRow(t(if (onlyMeesho) "Referral and compensation entries" else "Entries outside orders"), text = "${H.ref + H.adj}", raw = true))
            if (H.dups > 0) add(KvRow(t("Repeated rows skipped"), text = "${H.dups}", raw = true))
        }
        Sheet {
            H2("What your files cover", Modifier.padding(bottom = 10.dp))
            Kv(pairs)
            Spacer(Modifier.height(14.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Btn("See profit and loss", { go.tab("pl") }, kind = BtnKind.PRI)
                Btn("Enter product costs", { go.tab("costs") })
            }
        }
    }
}

/** The platforms the engine knows by name; any other is read by the columns the seller picks. */
private val KNOWN = setOf("meesho", "amazon", "flipkart", "shopify")

/** Where one platform's payment report is, in its seller panel (pnl.html platHow). */
private class How(val k: String, val name: String, val en: String, val hi: String)
private val HOW = listOf(
    How(
        "meesho", "Meesho",
        "In the Meesho Supplier Panel, open Payments and download the payment report for the dates you want. It is an Excel file with sheets such as Order Payments and Ads Cost. Add every payment file you have; rows that repeat across files are counted once.",
        "Meesho सप्लायर पैनल में Payments खोलें और जिन तारीखों की चाहिए उनकी पेमेंट रिपोर्ट डाउनलोड करें। यह Excel फ़ाइल होती है जिसमें Order Payments और Ads Cost जैसी शीट होती हैं। जितनी पेमेंट फ़ाइलें हैं सब जोड़ें; दोहराई गई लाइनें एक ही बार गिनी जाती हैं।",
    ),
    How(
        "amazon", "Amazon",
        "In Seller Central, open Payments, then All statements, and choose Download Flat File V2 for each settlement (a .txt file). The Date Range Report (Reports, Payments) and the Transaction view CSV work too. Fees, refunds, TCS, TDS and ads are all read.",
        "Seller Central में Payments, फिर All statements खोलें और हर सेटलमेंट के लिए Download Flat File V2 चुनें (.txt फ़ाइल)। Date Range Report (Reports, Payments) और Transaction view की CSV भी चलती है। फ़ीस, रिफ़ंड, TCS, TDS और विज्ञापन सब पढ़े जाते हैं।",
    ),
    How(
        "flipkart", "Flipkart",
        "In Flipkart Seller Hub, open Payments, then Reports, and download Settled transactions for your dates (an Excel file). Every sheet is read: Orders, Ads, Storage, MP Fee Rebate, TDS and TCS recovery.",
        "Flipkart Seller Hub में Payments, फिर Reports खोलें और अपनी तारीखों के लिए Settled transactions डाउनलोड करें (Excel फ़ाइल)। हर शीट पढ़ी जाती है: Orders, Ads, Storage, MP Fee Rebate, TDS और TCS recovery।",
    ),
    How(
        "shopify", "Shopify",
        "In Shopify, open Orders, choose Export, All orders, as a CSV file. With Shopify Payments, also export the payout transactions (Finances, Payouts) for the exact fees; otherwise set your gateway fee and courier cost in Settings.",
        "Shopify में Orders खोलें, Export चुनें, All orders, CSV फ़ाइल के रूप में। Shopify Payments हो तो सही फ़ीस के लिए पेआउट के लेन-देन भी एक्सपोर्ट करें (Finances, Payouts); नहीं तो Settings में अपनी गेटवे फ़ीस और कूरियर खर्च लिखें।",
    ),
    How(
        "other", "Any other platform",
        "Myntra, Ajio, JioMart, your own website: upload the settlement or payment report (Excel or CSV). PakkaBill asks once which columns hold the order number, the payment date and the amount paid, and remembers them.",
        "Myntra, Ajio, JioMart, आपकी अपनी वेबसाइट: सेटलमेंट या पेमेंट रिपोर्ट अपलोड करें (Excel या CSV)। PakkaBill एक बार पूछता है कि ऑर्डर नंबर, पेमेंट की तारीख और मिली रकम किन कॉलम में हैं, और उसे याद रखता है।",
    ),
)

/** Each platform's steps, open for the platforms in the files (Meesho when there are none yet). */
@Composable
private fun PlatHow(have: Set<String>, hindi: Boolean) {
    val h = LocalHues.current
    val shape = RoundedCornerShape(8.dp)
    Column(Modifier.fillMaxWidth().padding(top = 8.dp).clip(shape).border(1.dp, h.rule, shape)) {
        HOW.forEachIndexed { i, x ->
            // opened again as the website does when the files change
            var open by rememberSaveable(have.sorted().joinToString(","), x.k) { mutableStateOf(if (have.isNotEmpty()) x.k in have else x.k == "meesho") }
            if (i > 0) Box(Modifier.fillMaxWidth().height(1.dp).background(h.rule))
            Row(Modifier.fillMaxWidth().clickable { open = !open }.padding(horizontal = 12.dp, vertical = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                Txt(x.name, size = 15.2.sp, weight = FontWeight.SemiBold)
                if (x.k in have) Txt("  ✓", size = 15.2.sp, weight = FontWeight.Bold, color = h.pos, raw = true)
                Spacer(Modifier.weight(1f))
                Txt(if (open) "−" else "+", color = h.ink3, size = 19.sp, raw = true)
            }
            if (open) Txt(if (hindi) x.hi else x.en, Modifier.padding(start = 12.dp, end = 12.dp, bottom = 10.dp), size = 14.4.sp, color = h.ink2, raw = true)
        }
    }
}

@Composable
private fun FileRow(f: FileInfo, r: Report, sample: Boolean, acts: DataActs) {
    val h = LocalHues.current
    // a seller on Meesho alone needs no tag on each file
    val plats = f.pls.ifEmpty { if (f.sheets.any { it.n > 0 && it.type in setOf("pay", "ord", "ads", "ref", "adj") }) listOf("Meesho") else emptyList() }
        .let { if (r.plats.size < 2 && it == listOf("Meesho")) emptyList() else it }
    Column(Modifier.fillMaxWidth().padding(vertical = 12.dp)) {
        Row(verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f)) {
                Txt(f.name, weight = FontWeight.Bold, raw = true)
                if (plats.isNotEmpty()) Row(Modifier.padding(vertical = 3.dp), horizontalArrangement = Arrangement.spacedBy(6.dp)) { plats.forEach { Tag(it, raw = true) } }
                Small((if (f.size > 0) kb(f.size) + ", " else "") + "added " + addedOn(f.at))
            }
            if (!sample) Btn("Remove", { acts.remove(f) }, kind = BtnKind.DANGER, small = true)
        }
        Column(Modifier.padding(top = 6.dp)) {
            f.sheets.forEach { s ->
                val cats = s.cats ?: 0
                when {
                    (s.type == "skip" || s.n == 0) && cats > 0 -> Txt(t("${s.name}: categories for $cats SKU" + if (cats == 1) "" else "s"), size = 14.4.sp, color = h.ink2, raw = true)
                    s.type == "skip" || s.n == 0 -> Txt(s.name + ": " + t("not used"), size = 14.4.sp, color = h.ink3, raw = true)
                    else -> {
                        Txt(buildAnnotatedString { withStyle(SpanStyle(color = h.pos, fontWeight = FontWeight.Bold)) { append("✓ ") }; append(t(sheetLine(s))) }.toString(), size = 14.4.sp, color = h.ink2, raw = true)
                        val more = leftOut(s)
                        if (more.isNotEmpty()) Small(more.map { t(it) }.joinToString(" "), Modifier.padding(start = 16.dp, top = 2.dp, bottom = 2.dp), raw = true)
                    }
                }
            }
        }
        val dup = r.dup[f.id] ?: 0
        if (dup > 0) Small(pl(dup, "row") + " already in another file, counted once.", Modifier.padding(top = 4.dp))
    }
}

/** What a sheet gave, as the website's file list says it (pnl.html fileRow). */
private fun sheetLine(s: SheetInfo): String {
    val what = WHAT[s.type]
    val w = when {
        what == null -> "rows"
        what.size == 1 || s.n == 1 -> what[0]
        else -> what[1]
    }
    var line = "${s.name}: ${s.n} $w"
    if (s.type == "pay") line += ", paid ${fd(s.from)} to ${fd(s.to)}. ${s.matched ?: 0} of ${s.n}" + if (s.plat != null) " rows add up exactly to the amount paid" else " rows add up exactly to Final Settlement"
    else if (s.from != null && (s.legs ?: 0) > 0) line += ", paid ${fd(s.from)} to ${fd(s.to)}"
    if ((s.rows ?: 0) > 0 && s.type != "pay") line += ". ${s.matched ?: 0} of ${s.rows} rows add up exactly to the total"
    if (s.type == "ord" && s.from != null) line += ", ordered ${fd(s.from)} to ${fd(s.to)}"
    return line
}

private val WHAT = mapOf(
    "pay" to listOf("settlement rows"), "ads" to listOf("ads deductions"), "ref" to listOf("referral payments"), "adj" to listOf("compensation and recovery entries"), "ord" to listOf("orders"),
    "fkx" to listOf("payment outside orders", "payments outside orders"), "amzv2" to listOf("settlement line", "settlement lines"),
    "amzr" to listOf("transaction", "transactions"), "shop" to listOf("order line", "order lines"), "shoppay" to listOf("payment fee", "payment fees"),
)

/** What a sheet's rows had that is not income or cost, or not yet: each said in one sentence. */
private fun leftOut(s: SheetInfo): List<String> = buildList {
    val reserve = s.reserve ?: 0L
    if (reserve != 0L) add("Reserve held back or released (" + rs(reserve) + ") is left out: it is neither income nor cost.")
    s.deferred?.takeIf { it > 0 }?.let { add(pl(it, "transaction") + " not released by Amazon yet " + (if (it == 1) "is" else "are") + " left out.") }
    s.transfers?.takeIf { it > 0 }?.let { add(pl(it, "transfer") + " to your bank " + (if (it == 1) "is" else "are") + " left out: " + (if (it == 1) "it is" else "they are") + " not income.") }
    s.unpaid?.takeIf { it > 0 }?.let { add(pl(it, "unpaid order") + " " + (if (it == 1) "waits" else "wait") + " in Reconcile until paid.") }
    s.cancelled?.takeIf { it > 0 }?.let { add(pl(it, "cancelled order") + " " + (if (it == 1) "is" else "are") + " not counted as sales.") }
}

private fun kb(n: Long) = if (n > 1048576) String.format(java.util.Locale.ENGLISH, "%.1f MB", n / 1048576.0) else "${maxOf(1, Math.round(n / 1024.0))} KB"
private fun addedOn(at: Long): String = if (at <= 0) "" else java.text.SimpleDateFormat("d MMM yyyy", java.util.Locale.ENGLISH).format(java.util.Date(at))
