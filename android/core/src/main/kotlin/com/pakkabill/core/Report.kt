package com.pakkabill.core

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json as KJson

/* The P&L report as the engine gives it (facade.js). All money is integer paise. */

val json = KJson { ignoreUnknownKeys = true; isLenient = true; explicitNulls = false; encodeDefaults = true }

@Serializable data class Report(
    val empty: Boolean = false,
    val files: List<FileInfo> = emptyList(),
    val months: List<MonthRef> = emptyList(),
    val per: Period = Period(),
    val sel: Sel = Sel(),
    val health: Health = Health(),
    /** what all the files hold when one platform is shown (null: [health] is for all of them) */
    val healthAll: Health? = null,
    val sum: Summary = Summary(),
    val vs: Vs? = null,
    val lines: List<Line> = emptyList(),
    val bridge: List<Line> = emptyList(),
    val gst: Gst? = null,
    val returns: Returns? = null,
    val categories: List<Category> = emptyList(),
    val skus: List<SkuRow> = emptyList(),
    val monthly: List<MonthRow> = emptyList(),
    val costs: List<CostRow> = emptyList(),
    val catList: List<String> = emptyList(),
    val checks: Checks = Checks(),
    val gstRows: List<GstRow> = emptyList(),
    val orders: List<OrderRow> = emptyList(),
    val reconcile: Map<String, Bucket> = emptyMap(),
    val payouts: List<Payout> = emptyList(),
    val lastPd: String = "",
    val firstPd: String = "",
    /** rows of each file already in another file (counted once) */
    val dup: Map<String, Int> = emptyMap(),
    /** each expense's amount in this period, by id */
    val expIn: Map<String, Long> = emptyMap(),
    val packNote: String = "",
    /** the platform the screens name: "Meesho", "Amazon"... or [ALL] when the files have several */
    val pn: String = "Meesho",
    /** the one platform shown ("amazon"), or "" for all of them */
    val pl: String = "",
    /** every platform in the files, Meesho first */
    val plats: List<Plat> = emptyList(),
) {
    /** Several platforms together (pnl.html ONE() is false). */
    val many: Boolean get() = pn == ALL
    /** In sentences: "received from Amazon", "from your platforms" (pnl.html PF). */
    val who: String get() = if (many) "your platforms" else pn
    /** [who] at the start of a sentence (pnl.html PFc). */
    val whoCap: String get() = who.replaceFirstChar { it.uppercase() }
    /** "Amazon’s", "your platforms’" (pnl.html PFs). */
    val whos: String get() = if (many) "your platforms’" else "$pn’s"
    /** In headings and columns: "Amazon charges", "Platform charges" (pnl.html PW). */
    val pw: String get() = if (many) "Platform" else pn
    /** Only Meesho's files: every sentence reads as it always did, and the Meesho-only parts apply. */
    val meesho: Boolean get() = pn == "Meesho"

    /**
     * Text first written for Meesho, for the platform of these numbers (pnl.html platText): "Meesho
     * charges" becomes "Amazon charges" or "Platform charges", "received from Meesho" becomes "received
     * from Amazon" or "from your platforms". With Meesho's numbers every word stays as it was.
     */
    fun plat(x: String): String {
        if (meesho || !x.contains("Meesho")) return x
        val one = !many
        fun cap(w: String, str: String, off: Int) =
            if (off == 0 || Regex("[.!?:]\\s+$").containsMatchIn(str.substring(0, off))) w.replaceFirstChar { it.uppercase() } else w
        fun String.re(p: String, f: (MatchResult) -> String) = Regex(p).replace(this, f)
        var t = x
            .re("Meesho P&L (report|and reconciliation)") { if (one) "$pn P&L ${it.groupValues[1]}" else "P&L ${it.groupValues[1]}, all platforms" }
            .re("the Meesho credits") { if (one) "the $pn credits" else "the credits from your platforms" }
            .re("one Meesho credit") { if (one) "one $pn credit" else "one credit from your platforms" }
            .re("Meesho product names") { if (one) "$pn product names" else "the product names" }
            .re("Meesho(\u2019|')s monthly tax invoice") { if (one) "$pn${it.groupValues[1]}s monthly tax invoice" else "the platforms${it.groupValues[1]} monthly tax invoices" }
            .re("Meesho seller account") { if (one) "$pn seller account" else "Online seller account" }
            .re("Seller on Meesho") { if (one) "Seller on $pn" else "Online seller" }
            .re("Meesho sellers") { "online sellers" }
            .re("Meesho seller") { if (one) "$pn seller" else "Online seller" }
            .re("Your Meesho shop") { if (one) "Your $pn shop" else "Your online shop" }
            .re("your Meesho (files|reports|payment file|payment report)") { "your ${it.groupValues[1]}" }
            .re("the Meesho (payment report|payment file|orders report)") { if (one) "the $pn ${it.groupValues[1]}" else "the ${it.groupValues[1]}s" }
            .re("Meesho profit") { if (one) "$pn profit" else "Profit" }
            .re("Meesho (charges|Ads|columns|file|fee|reason|settlement)") { "$pw ${it.groupValues[1]}" }
        t = t.let { str -> Regex("Meesho(\u2019|')s").replace(str) { cap(if (one) "$pn${it.groupValues[1]}s" else "the platforms${it.groupValues[1]}", str, it.range.first) } }
        t = t.let { str -> Regex("\\bMeesho\\b").replace(str) { cap(who, str, it.range.first) } }
        // "your platforms" take the plural verb
        if (!one) t = t.re("([Yy]our platforms) (marks|shows|reverses|records|pays|takes|deducts|cuts|keeps|gives|charges|sends|holds|releases|adds|counts|lists|treats|collects|settles|recovers|says|has|does|is|was)\\b") {
            val v = it.groupValues[2]
            it.groupValues[1] + " " + (mapOf("has" to "have", "does" to "do", "is" to "are", "was" to "were")[v] ?: v.replace(Regex("(ch|sh|ss|x)es$"), "$1").replace(Regex("s$"), ""))
        }
        return t
    }

    companion object {
        /** the engine's name for several platforms together (pnl.html MANY) */
        const val ALL = "All platforms"
    }
}

/** A platform in the files: k = "meesho", "amazon", "flipkart", "shopify" or another platform's own key. */
@Serializable data class Plat(val k: String = "", val name: String = "")

@Serializable data class GstRow(val l: String = "", val v: Long = 0, val b: Boolean = false)
@Serializable data class Bucket(val n: Int = 0, val amt: Long = 0)
/** One order as on the website's Reconcile tab. f = what the platform paid, est = order value when not paid yet.
 *  oid: another platform's own order number (id then starts with the platform); plat: that platform's name. */
@Serializable data class OrderRow(
    val id: String = "", val b: String = "", val st: String = "", val label: String = "", val sku: String = "", val pn: String = "",
    val od: String = "", val pd: String = "", val legs: Int = 0, val f: Long = 0, val est: Long = 0, val cond: String = "",
    val condDef: Boolean = false, val flags: List<String> = emptyList(), val issue: Boolean = false, val hasPay: Boolean = false, val q: Int = 1,
    val oid: String = "", val plat: String = "",
) {
    /** the order number the seller knows */
    val shown: String get() = oid.ifEmpty { id }
}
@Serializable data class Payout(val d: String = "", val n: Int = 0, val f: Long = 0, val ads: Long = 0, val other: Long = 0, val net: Long = 0, val tx: List<String> = emptyList())

/** pls: the platforms in the file other than Meesho ("Amazon"), empty for a Meesho file */
@Serializable data class FileInfo(val id: String = "", val name: String = "", val size: Long = 0, val at: Long = 0, val sheets: List<SheetInfo> = emptyList(), val cats: Int = 0, val pls: List<String> = emptyList())
/**
 * One sheet of a file and what was read from it. Another platform's sheet also says whose it is ([plat]),
 * its settlement rows ([legs]), the rows checked against their total ([rows]) and what was left out:
 * reserve money (paise), payments not released yet, transfers to the bank, unpaid and cancelled orders.
 */
@Serializable data class SheetInfo(
    val name: String = "", val type: String = "", val n: Int = 0, val from: String? = null, val to: String? = null, val cats: Int? = null, val matched: Int? = null,
    val plat: String? = null, val legs: Int? = null, val rows: Int? = null, val reserve: Long? = null, val deferred: Int? = null,
    val transfers: Int? = null, val unpaid: Int? = null, val cancelled: Int? = null,
)
@Serializable data class MonthRef(val m: String, val label: String)
@Serializable data class Period(val from: String = "", val to: String = "", val basis: String = "pay", val mode: String = "all", val label: String = "", val m: String? = null)
/** pl: one platform's key ("amazon") to see it alone, null for all of them */
@Serializable data class Sel(val mode: String = "all", val basis: String = "pay", val m: String? = null, val from: String? = null, val to: String? = null, val pl: String? = null)
@Serializable data class Health(
    val legs: Int = 0, val ordRows: Int = 0, val pd0: String = "", val pd1: String = "", val od0: String = "", val od1: String = "",
    val orders: Int = 0, val ads: Int = 0, val ref: Int = 0, val adj: Int = 0, val unexpl: Int = 0, val dups: Int = 0,
)
@Serializable data class Missing(val sku: String = "", val units: Int = 0, val pn: String = "")
@Serializable data class Summary(
    val NP: Long = 0, val NS: Long = 0, val NR: Long = 0, val margin: Double = 0.0, val payout: Long = 0, val COGS: Long = 0,
    val sales: Int = 0, val del: Int = 0, val perDel: Long = 0, val pieces: Int = 0, val rdef: Int = 0, val revPend: Int = 0,
    val revPendV: Long = 0, val unexpl: Int = 0, val O: Long = 0, val T: Long = 0, val D: Long = 0, val rlu: Int = 0, val rlv: Long = 0,
    val REGD: Boolean = true, val claim: Boolean = true, val missing: List<Missing> = emptyList(), val unalloc: Long = 0,
    val IG: Long = 0, val parcels: Int = 0, val OPEX: Long = 0, val GP: Long = 0, val adsNet: Long = 0,
)
@Serializable data class Vs(val prev: String = "", val prevLabel: String = "", val diff: Long = 0)
@Serializable data class Line(val k: String? = null, val l: String = "", val v: Long = 0)
@Serializable data class Gst(val out: Long = 0, val itcCh: Long = 0, val itcAds: Long = 0, val itcGoods: Long = 0, val itc: Long = 0, val net: Long = 0, val tcs: Long = 0, val cash: Long = 0, val unusable: Long = 0, val tcsUnused: Long = 0)
@Serializable data class Group(val n: Int = 0, val pcs: Int = 0, val retFee: Long = 0, val fwdShip: Long = 0, val fees: Long = 0, val back: Long = 0, val pack: Long = 0, val stock: Long = 0, val pending: Int = 0, val noPay: Int = 0, val loss: Long = 0)
/** One Meesho column: what it took (minus) or gave back on RTO, returns, exchanges and lost parcels. */
@Serializable data class RetCol(val key: String = "", val label: String = "", val rto: Long = 0, val ret: Long = 0, val exch: Long = 0, val lost: Long = 0)
@Serializable data class Groups(val rto: Group = Group(), val ret: Group = Group(), val exch: Group = Group(), val lost: Group = Group())
@Serializable data class RetSku(val sku: String = "", val pn: String = "", val done: Int = 0, val rto: Int = 0, val lost: Int = 0, val ret: Int = 0, val exch: Int = 0, val rtoRate: Double = 0.0, val retRate: Double = 0.0, val exchRate: Double = 0.0, val loss: Long = 0)
@Serializable data class Returns(
    val done: Int = 0, val delivered: Int = 0, val transit: Int = 0, val loss: Long = 0,
    val rtoRate: Double = 0.0, val retRate: Double = 0.0, val exchRate: Double = 0.0, val lostRate: Double = 0.0,
    val G: Groups = Groups(), val skus: List<RetSku> = emptyList(), val cols: List<RetCol> = emptyList(),
)
@Serializable data class Category(val cat: String = "", val skus: Int = 0, val sold: Int = 0, val NS: Long = 0, val profit: Long = 0, val delivered: Int = 0, val rto: Int = 0, val ret: Int = 0, val loss: Long = 0)
@Serializable data class SkuRow(
    val sku: String = "", val pn: String = "", val pcs: Int = 1, val sold: Int = 0, val units: Int = 0, val retRto: Int = 0, val delivered: Int = 0,
    val NS: Long = 0, val contrib: Long = 0, val perOrder: Long = 0, val avgPrice: Long = 0, val breakEven: Long = 0, val cat: String = "",
    val COGS: Long = 0, val MC: Long = 0, val pack: Long = 0, val perUnit: Long = 0, val ret: Int = 0, val rto: Int = 0,
)
@Serializable data class MonthRow(
    val m: String = "", val label: String = "", val NS: Long = 0, val GP: Long = 0, val NP: Long = 0, val payout: Long = 0, val MCx: Long = 0,
    val COGS: Long = 0, val ads: Long = 0, val OPEX: Long = 0, val orders: Int = 0, val parcels: Int = 0,
)
@Serializable data class CostRow(
    val sku: String = "", val pn: String = "", val orders: Int = 0, val units: Int = 0, val pcs: Int = 1, val auto: Int = 1,
    val autoCat: String = "", val cat: String = "", val price: Long = 0, val cost: Long? = null,
    /** saved pieces, packaging per parcel and GST bill rate (null = default); rate that applies; cost after GST credit */
    val n: Int? = null, val pack: Long? = null, val b: Int? = null, val rate: Int = 0, val netCost: Long? = null,
)
@Serializable data class Checks(val bridge: Boolean = true, val sku: Boolean = true)

/**
 * What the seller keeps per SKU (same fields as the website): c = cost of one piece as paid, in
 * paise; n = pieces in one order (combo); p = packaging per parcel, in paise; k = category;
 * b = GST rate on the purchase bill (0 = no GST bill, null = the default in settings).
 */
@Serializable data class Cost(val c: Long? = null, val n: Int? = null, val p: Long? = null, val k: String? = null, val b: Int? = null) {
    val isEmpty get() = c == null && n == null && p == null && k.isNullOrEmpty() && b == null
}

/** An expense outside Meesho: amount in paise, when = "monthly" or a month like "2026-08" (one time). */
@Serializable data class Expense(val id: String = "", val name: String = "", val amt: Long = 0, val `when`: String = "monthly")

/** Money in rupees for display: ₹1,15,741 (Indian grouping), paise dropped unless asked. */
object Money {
    fun rs(paise: Long, withPaise: Boolean = false): String {
        val neg = paise < 0
        val a = kotlin.math.abs(paise)
        val rupees = a / 100
        val s = indian(rupees) + if (withPaise) "." + (a % 100).toString().padStart(2, '0') else ""
        return (if (neg) "−₹" else "₹") + s
    }

    fun indian(n: Long): String {
        val s = n.toString()
        if (s.length <= 3) return s
        val last3 = s.takeLast(3)
        val rest = s.dropLast(3)
        return rest.reversed().chunked(2).joinToString(",").reversed() + "," + last3
    }

    fun pct(x: Double) = String.format("%.1f%%", x * 100)
}
