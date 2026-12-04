package com.pakkabill.core

import java.io.File
import kotlinx.serialization.Serializable
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive

/** Seller's own P&L settings (same names as the website's Settings tab). */
@Serializable data class PnlSettings(
    val biz: String = "",
    val gstin: String = "",
    val gstReg: Boolean = true,
    val taxCredits: String = "claim",
    val defaultGst: Int = 5,
    /** GST rate on purchase bills for goods (0 = bought without a GST bill). */
    val buyGst: Int = 0,
    val returnDefault: String = "ok",
    val rtoDefault: String = "ok",
    val overdueDays: Int = 21,
    val pack: Long = 0,
    val packFromSku: String = "auto",
    /** Shopify: the payment gateway's fee, % of prepaid orders */
    val gwPct: Double = 0.0,
    /** Shopify: what the courier costs for each parcel, in rupees */
    val shipOwn: Double = 0.0,
    /** Another platform's report layouts: the columns the seller picked, by the layout's key (website: settings.maps) */
    val maps: Map<String, ColMap> = emptyMap(),
)

/** The columns of a layout PakkaBill did not know: field ("id", "pd", "f"...) -> column (-1 none), and their headings. */
@Serializable data class ColMap(val name: String = "", val pl: String = "", val cols: Map<String, Int> = emptyMap(), val lab: Map<String, String> = emptyMap())

/** PakkaBill's guess at an unknown file's columns: its headings, the first row under them, and the layout's key. */
@Serializable data class ColGuess(
    val sheet: String = "", val hr: Int = 0, val head: List<String> = emptyList(), val ex: List<String> = emptyList(),
    val cols: Map<String, Int> = emptyMap(), val sig: String = "",
)

/** A file to read once the seller says which columns are which. */
class ColAsk(val file: SheetFile, val guess: ColGuess)

@Serializable data class PnlState(
    val costs: Map<String, Cost> = emptyMap(),
    val marks: Map<String, String> = emptyMap(),
    val expenses: List<Expense> = emptyList(),
    val settings: PnlSettings = PnlSettings(),
    val sel: Sel = Sel(),
)

/** asks: files of a layout PakkaBill does not know yet, for "Which columns are which?" */
class AddResult(val added: Int, val messages: List<String>, val fromZip: Boolean, val asks: List<ColAsk> = emptyList())

/**
 * Everything the seller keeps for the P&L, saved on the phone in [dir]: uploaded files
 * (already read, one JSON file each), product costs, return marks, expenses and settings.
 * Nothing leaves the phone. Not thread safe: use from one worker thread.
 */
class PnlStore(private val dir: File, private val engine: PnlEngine) {
    private val filesDir = File(dir, "files").apply { mkdirs() }
    private val stateFile = File(dir, "state.json")

    var state: PnlState = load()
        private set

    /** Saved state; a part that cannot be read (from an older app) is dropped, never the rest. */
    private fun load(): PnlState {
        val text = runCatching { stateFile.readText() }.getOrNull() ?: return PnlState()
        runCatching { return json.decodeFromString<PnlState>(text) }
        val o = runCatching { json.parseToJsonElement(text).jsonObject }.getOrNull() ?: return PnlState()
        fun <T> part(key: String, d: T, f: (kotlinx.serialization.json.JsonElement) -> T): T = o[key]?.let { runCatching { f(it) }.getOrNull() } ?: d
        val costs = part("costs", emptyMap<String, Cost>()) { el ->
            el.jsonObject.mapNotNull { (k, v) -> runCatching { k to json.decodeFromJsonElement<Cost>(v) }.getOrNull() }.toMap()
        }
        return PnlState(
            costs = costs,
            marks = part("marks", emptyMap()) { json.decodeFromJsonElement(it) },
            expenses = part("expenses", emptyList()) { json.decodeFromJsonElement(it) },
            settings = part("settings", PnlSettings()) { json.decodeFromJsonElement(it) },
        )
    }

    /** Sample data shown instead of the seller's own (never saved). */
    var sample: Sample? = null
        private set

    class Sample(val files: List<String>, val state: PnlState)

    private fun fileJsons(): List<String> = filesDir.listFiles { f -> f.extension == "json" }
        ?.sortedBy { it.lastModified() }?.map { it.readText() } ?: emptyList()

    fun hasData() = sample != null || fileCount() > 0

    private fun save() { stateFile.writeText(json.encodeToString(state)) }

    /** What the screens show: the sample store's state while sample data is open. */
    val current: PnlState get() = sample?.state ?: state

    /** Changes costs, settings, expenses or the period (of the sample store while it is open). */
    fun update(change: (PnlState) -> PnlState) {
        val smp = sample
        if (smp != null) { sample = Sample(smp.files, change(smp.state)); return }
        state = change(state)
        save()
    }

    fun startSample() {
        val d = json.parseToJsonElement(engine.demo()).jsonObject
        val files = d["files"]!!.jsonArray.map { it.toString() }
        val st = PnlState(
            costs = json.decodeFromJsonElement(d["costs"]!!),
            expenses = json.decodeFromJsonElement(d["expenses"]!!),
            settings = json.decodeFromJsonElement<PnlSettings>(d["settings"]!!).copy(biz = "Sample blouse store"),
        )
        sample = Sample(files, st)
    }

    fun endSample() { sample = null }

    /** Seller's own files (empty while sample data is open). */
    fun fileCount() = filesDir.listFiles { f -> f.extension == "json" }?.size ?: 0

    /**
     * Reads what the seller picked (Excel, CSV, ZIP) and keeps every file with rows the P&L uses:
     * Meesho, Amazon, Flipkart and Shopify reports, and other platforms' layouts the seller picked
     * the columns of before. A report of the wrong kind says which one to download instead; a layout
     * PakkaBill does not know comes back in [AddResult.asks] (see [addWithColumns]).
     */
    fun addFiles(picked: List<Pair<String, ByteArray>>): AddResult {
        sample = null
        val messages = mutableListOf<String>()
        val asks = mutableListOf<ColAsk>()
        var added = 0
        var zip = false
        val have = haveKeys()
        for ((name, bytes) in picked) {
            val r = SheetReader.read(name, bytes)
            messages += r.problems
            if (r.files.size > 1 || (r.files.size == 1 && r.files[0].name != name.substringAfterLast('/'))) zip = true
            for (f in r.files) if (keep(f, have, messages, asks)) added++
        }
        return AddResult(added, messages, zip, asks)
    }

    private fun haveKeys(): MutableSet<String> = fileJsons().map { json.parseToJsonElement(it).jsonObject }
        .map { (it["name"]?.jsonPrimitive?.content ?: "") + "|" + (it["size"]?.jsonPrimitive?.content ?: "") }.toMutableSet()

    /** Reads one file and keeps it when it has rows; true when kept. [picked]: read with columns the seller just chose. */
    private fun keep(f: SheetFile, have: MutableSet<String>, messages: MutableList<String>, asks: MutableList<ColAsk>?, picked: Boolean = false): Boolean {
        val key = f.name + "|" + f.size
        if (key in have) { messages += "${f.name} is already added."; return false }
        val ingested = engine.ingest(f, json.encodeToString(state.settings))
        val o = json.parseToJsonElement(ingested).jsonObject
        val sheets = o["sheets"]?.jsonArray?.map { it.jsonObject }.orEmpty()
        val rows = sheets.sumOf { so -> if (so["type"]?.jsonPrimitive?.content != "skip") so["n"]?.jsonPrimitive?.int ?: 0 else 0 }
        val cats = (o["cats"] as? JsonObject)?.size ?: 0
        if (rows == 0 && cats == 0) {
            val hint = sheets.firstNotNullOfOrNull { so -> so["hint"]?.jsonPrimitive?.content?.takeIf { it.isNotEmpty() && HINTS[it] != null } }
            val unknown = sheets.all { so -> so["type"]?.jsonPrimitive?.content == "skip" }
            val g = if (hint == null && unknown && !picked && asks != null) guessOf(f) else null
            when {
                hint != null -> messages += f.name + HINTS[hint]
                g != null -> asks!! += ColAsk(f, g)
                picked -> messages += "${f.name} has no rows with an order number, a date and an amount in the columns you picked"
                else -> messages += "${f.name} was not read. PakkaBill reads the payment reports of Meesho, Amazon, Flipkart and Shopify, Meesho’s orders CSV and catalogue files; for another platform, say which columns are which when you add it"
            }
            return false
        }
        if (cats > 0) messages += "Categories for $cats SKU${if (cats == 1) "" else "s"} read from ${f.name}. Change any of them in the Costs tab"
        val id = o["id"]?.jsonPrimitive?.content ?: System.nanoTime().toString()
        File(filesDir, "$id.json").writeText(ingested)
        have += key
        return true
    }

    private fun guessOf(f: SheetFile): ColGuess? =
        engine.guess(f).takeIf { it != "null" && it.isNotBlank() }?.let { runCatching { json.decodeFromString<ColGuess>(it) }.getOrNull() }

    /** Why these columns cannot be used (the website's checks), or null when they can. */
    fun columnsProblem(name: String, cols: Map<String, Int>): String? = when {
        name.isBlank() -> "Enter the platform name."
        (cols["id"] ?: -1) < 0 -> "Pick the order number column."
        (cols["pd"] ?: -1) < 0 -> "Pick the payment date column."
        (cols["f"] ?: -1) < 0 && (cols["s"] ?: -1) < 0 -> "Pick the amount paid to you, or the sale amount."
        else -> null
    }

    /**
     * The seller's answer to "Which columns are which?": the columns are saved in Settings for every
     * file with the same headings (as on the website), and the file is read with them.
     */
    fun addWithColumns(ask: ColAsk, name: String, cols: Map<String, Int>): AddResult {
        val nm = name.trim().take(30)
        columnsProblem(nm, cols)?.let { return AddResult(0, listOf(it), false) }
        val all = MAP_FIELDS.associateWith { cols[it] ?: -1 }
        val lab = all.filterValues { it >= 0 }.mapValues { (_, i) -> ask.guess.head.getOrElse(i) { "" } }
        sample = null
        state = state.copy(settings = state.settings.copy(maps = state.settings.maps + (ask.guess.sig to ColMap(nm, engine.slug(nm), all, lab))))
        save()
        val messages = mutableListOf<String>()
        val ok = keep(ask.file, haveKeys(), messages, null, picked = true)
        return AddResult(if (ok) 1 else 0, messages, false)
    }

    fun removeFile(id: String) { File(filesDir, "$id.json").delete() }
    fun removeAllFiles() { filesDir.listFiles()?.forEach { it.delete() } }
    fun eraseEverything() { removeAllFiles(); state = PnlState(); stateFile.delete() }

    fun setCost(sku: String, change: (Cost) -> Cost?) = update { s ->
        val next = change(s.costs[sku] ?: Cost())?.let { c -> c.copy(k = c.k?.ifBlank { null }) }
        val costs = s.costs.toMutableMap()
        if (next == null || next.isEmpty) costs.remove(sku) else costs[sku] = next
        s.copy(costs = costs)
    }

    /** Changes many SKUs at once (fill costs, GST bill for a category ...). */
    fun setCosts(change: Map<String, (Cost) -> Cost?>) = update { s ->
        val costs = s.costs.toMutableMap()
        for ((sku, f) in change) {
            val next = f(costs[sku] ?: Cost())?.let { c -> c.copy(k = c.k?.ifBlank { null }) }
            if (next == null || next.isEmpty) costs.remove(sku) else costs[sku] = next
        }
        s.copy(costs = costs)
    }

    /** A return or RTO parcel came back fine ("ok") or not resellable ("loss"); null = use the default. */
    fun setMark(orderId: String, cond: String?) = update { s ->
        val m = s.marks.toMutableMap()
        if (cond == null) m.remove(orderId) else m[orderId] = cond
        s.copy(marks = m)
    }

    /** The report for the chosen period, plus the raw JSON (used for the Excel file). */
    fun report(sel: Sel = (sample?.state ?: state).sel): Pair<Report, String> {
        val smp = sample
        val st = smp?.state ?: state
        // the engine keeps the files from the last report; send them only when they changed
        val key = if (smp != null) "sample:" + System.identityHashCode(smp.files) else ownFilesKey()
        val sb = StringBuilder()
        sb.append("{\"filesKey\":").append(json.encodeToString(key)).append(',')
        if (engine.filesKey() != key) sb.append("\"files\":[").append((smp?.files ?: fileJsons()).joinToString(",")).append("],")
        sb.append("\"costs\":").append(json.encodeToString(st.costs)).append(',')
        sb.append("\"marks\":").append(json.encodeToString(st.marks)).append(',')
        sb.append("\"expenses\":").append(json.encodeToString(st.expenses)).append(',')
        sb.append("\"settings\":").append(json.encodeToString(st.settings)).append(',')
        sb.append("\"sel\":").append(json.encodeToString(sel)).append('}')
        val raw = engine.report(sb.toString())
        return json.decodeFromString<Report>(raw) to raw
    }

    /** Names, sizes and times of the seller's files: changes whenever a file is added or removed. */
    private fun ownFilesKey(): String =
        "own:" + (filesDir.listFiles { f -> f.extension == "json" } ?: emptyArray()).sortedBy { it.name }.joinToString("|") { it.name + "," + it.length() + "," + it.lastModified() }

    companion object {
        /** The columns "Which columns are which?" asks for, in its order (website MAP_FIELDS); id and pd are needed. */
        val MAP_FIELDS = listOf("id", "pd", "f", "s", "r", "sku", "pn", "q", "od", "st", "g")
        /** A report that is not a payment report: which one to download instead (website HINTS, after the file name). */
        val HINTS = mapOf(
            "flipkart-orders" to " is Flipkart’s orders report, which has no payments. For profit, download Settled transactions from Payments, Reports in Flipkart Seller Hub (an Excel file)",
            "amazon-mtr" to " is Amazon’s tax report (MTR), which has no fees or payments. For profit, open Payments, All statements in Seller Central and choose Download Flat File V2",
            "meesho-gst" to " is Meesho’s GST report, which has no payments. For profit, download the payment report from Payments in the Meesho Supplier Panel",
            "shopify-products" to " is Shopify’s products export. For profit, export your orders: Orders, Export, All orders, as a CSV file",
        )
    }

    /** Costs, expenses and settings as one file (same idea as the website's backup). */
    fun backup(): String = json.encodeToString(state)
    fun restore(text: String) { state = json.decodeFromString(text); save() }
}
