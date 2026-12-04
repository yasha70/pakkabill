package com.pakkabill.app.gstr1

import com.pakkabill.app.data.KeyValue
import com.pakkabill.app.labels.Made
import com.pakkabill.core.SheetReader
import com.pakkabill.core.bill.BillData
import com.pakkabill.core.bill.Invoice
import com.pakkabill.core.gstr1.CheckResult
import com.pakkabill.core.gstr1.G1Map
import com.pakkabill.core.gstr1.G1Settings
import com.pakkabill.core.gstr1.G1View
import com.pakkabill.core.gstr1.Gstr1Engine
import com.pakkabill.core.gstr1.MapView
import java.util.concurrent.Executors
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import kotlinx.serialization.builtins.ListSerializer
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.longOrNull

/** A GSTR-1 JSON from any tool, checked. */
class Checked(val name: String, val text: String, val result: CheckResult)

/** A report none of the known ones (any other platform's sales report), waiting for its columns; [sig]: its layout. */
data class G1Ask(val id: String, val name: String, val sig: String)

/**
 * GSTR-1 for the screen: the marketplace reports are read on one worker (Excel, CSV or the ZIP as
 * downloaded), and the website's GSTR-1 code makes the return. Any other platform's sales report waits
 * in [asks] until the seller says which column holds what (the website's column picker); the choice is
 * kept for files with the same columns. The GSTIN, month and operator GSTINs fill in from the reports as
 * on the website; the seller's own choices and the returns carried to the next return are kept on the phone.
 */
class Gstr1Controller(private val scope: CoroutineScope, private val kv: KeyValue, private val bills: () -> BillData) {
    private val worker = Executors.newSingleThreadExecutor { r -> Thread(r, "gstr1").apply { isDaemon = true } }.asCoroutineDispatcher()
    private var engine: Gstr1Engine? = null
    private var seq = 0

    private val _settings = MutableStateFlow(load())
    val settings: StateFlow<G1Settings> = _settings.asStateFlow()
    private val _view = MutableStateFlow<G1View?>(null)
    val view: StateFlow<G1View?> = _view.asStateFlow()
    private val _own = MutableStateFlow<CheckResult?>(null)
    /** The checker on the app's own JSON (when the return is ready). */
    val own: StateFlow<CheckResult?> = _own.asStateFlow()
    private val _checked = MutableStateFlow<List<Checked>>(emptyList())
    val checked: StateFlow<List<Checked>> = _checked.asStateFlow()
    private val _busy = MutableStateFlow<String?>(null)
    val busy: StateFlow<String?> = _busy.asStateFlow()
    private val _asks = MutableStateFlow<List<G1Ask>>(emptyList())
    /** Files waiting for the seller to choose their columns, oldest first. */
    val asks: StateFlow<List<G1Ask>> = _asks.asStateFlow()
    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val messages = _messages.asSharedFlow()

    private fun load(): G1Settings = runCatching { Gstr1Engine.J.decodeFromString(G1Settings.serializer(), kv.get(KEY) ?: "") }.getOrNull()
        ?: G1Settings(gstin = bills().business.gstin)

    private fun carry(): JsonElement = runCatching { Gstr1Engine.J.parseToJsonElement(kv.get(CARRY) ?: "{}") }.getOrDefault(JsonObject(emptyMap()))

    private fun eng() = engine ?: Gstr1Engine().also { engine = it }

    private fun recompute() {
        val s = _settings.value
        if (s.period.isBlank()) { _view.value = null; _own.value = null; return }
        val b = bills()
        val inv = Gstr1Engine.J.encodeToString(ListSerializer(Invoice.serializer()), b.invoices)
        val v = eng().compute(s, carry(), b.business.gstin, inv)
        _view.value = v
        _own.value = if (v.ready) eng().ownCheck() else null
    }

    private fun save(s: G1Settings) = kv.put(KEY, Gstr1Engine.J.encodeToString(G1Settings.serializer(), s))

    /** Adds sales and GST reports (name, bytes); a ZIP can hold several. Files of an unknown layout wait in [asks]. */
    fun add(list: List<Pair<String, ByteArray>>) {
        if (list.isEmpty()) return
        scope.launch {
            withContext(worker) {
                _busy.value = "Reading reports…"
                var read = 0
                for ((name, bytes) in list) {
                    val r = SheetReader.read(name, bytes)
                    r.problems.forEach { _messages.tryEmit(it) }
                    for (f in r.files) {
                        val id = ++seq
                        val a = runCatching { eng().addFile(id, f.name, f.sheets) }.getOrNull()
                        when {
                            a == null -> _messages.tryEmit("${f.name}: could not be read.")
                            a.ask -> _asks.value = _asks.value + G1Ask(id.toString(), f.name, a.sig)
                            !a.ok -> _messages.tryEmit("${f.name}: " + a.message)
                            else -> read++
                        }
                    }
                }
                done(read)
                _busy.value = null
            }
        }
    }

    // after reports are read: the page fills in the GSTIN, the newest month, operator GSTINs and HSN words, then works out the return
    private fun done(read: Int) {
        if (read > 0) {
            val s = _settings.value
            runCatching { eng().defaults(s.gstin, s.etinBySource) }.getOrNull()?.let { d ->
                val n = s.copy(
                    gstin = d.gstin.ifBlank { s.gstin }, period = d.period.ifBlank { s.period }, etinBySource = d.etinBySource,
                    hsnDesc = d.hsnDesc + s.hsnDesc.filterValues { it.isNotBlank() },
                )
                _settings.value = n; save(n)
            }
            _messages.tryEmit(if (read == 1) "Read 1 report" else "Read $read reports")
        }
        runCatching { recompute() }.onFailure { _messages.tryEmit("Could not work out the return: " + (it.message ?: "")) }
    }

    /* ---------------- any other platform's report, by its columns ---------------- */

    // choices kept by layout (sig -> the choice and when it was made), the 30 newest, as on the website
    private fun maps(): JsonObject = runCatching { Gstr1Engine.J.parseToJsonElement(kv.get(MAPS) ?: "{}").jsonObject }.getOrDefault(JsonObject(emptyMap()))

    private fun keepMap(sig: String, saved: JsonElement) {
        val all = maps().toMutableMap()
        all[sig] = JsonObject(((saved as? JsonObject) ?: JsonObject(emptyMap())) + ("at" to JsonPrimitive(System.currentTimeMillis())))
        val at = { e: JsonElement -> runCatching { e.jsonObject["at"]?.jsonPrimitive?.longOrNull }.getOrNull() ?: 0L }
        kv.put(MAPS, JsonObject(all.entries.sortedByDescending { at(it.value) }.take(30).associate { it.key to it.value }).toString())
    }

    /**
     * What the column picker shows for waiting file [id] on its sheet [sheet] with the choice [m]; null [m]
     * starts from the choice kept for files with the same columns, else from a guess.
     */
    suspend fun mapView(id: String, sheet: Int, m: G1Map?): MapView? = withContext(worker) {
        runCatching { eng().mapView(id, sheet, m, maps()) }.getOrNull()
    }

    /**
     * Reads waiting file [id] with the seller's columns: null when it is read, else what is wrong. The
     * choice is kept for files with the same columns, and the files waiting with them are read the same way.
     */
    suspend fun readMapped(id: String, sheet: Int, m: G1Map): String? = withContext(worker) {
        val ask = _asks.value.firstOrNull { it.id == id } ?: return@withContext null
        val r = runCatching { eng().readMapped(id, sheet, m) }.getOrElse { return@withContext "Could not read it: " + (it.message ?: "") }
        if (!r.ok) return@withContext r.message
        var read = 1
        val saved = r.saved
        // the files waiting with the same columns are read the same way, without asking again
        val same = if (saved == null) emptyList() else _asks.value.filter { it.id != id && it.sig == r.sig }
        if (saved != null) {
            keepMap(r.sig, saved)
            same.forEach { o ->
                val a = runCatching { eng().readSaved(o.id, saved, ask.name) }.getOrNull()
                if (a?.ok == true) read++ else _messages.tryEmit("${o.name}: " + (a?.message ?: "could not be read."))
            }
        }
        done(read)
        // one change, so the next question shows only once these are done
        _asks.value = _asks.value.filterNot { it.id == id || it in same }
        null
    }

    /** Leaves waiting file [id] out, and the files waiting with the same columns ([sig]: the layout shown). */
    fun skipAsk(id: String, sig: String) = scope.launch {
        withContext(worker) {
            val gone = _asks.value.filter { it.id == id || it.sig == sig }
            gone.forEach { runCatching { eng().dropJob(it.id) }; _messages.tryEmit("${it.name}: Not added: its columns were not chosen. Add the file again to choose them.") }
            _asks.value = _asks.value - gone.toSet()
        }
    }

    fun remove(id: String) = scope.launch { withContext(worker) { eng().removeFile(id.toIntOrNull() ?: -1); runCatching { recompute() } } }
    fun clear() = scope.launch { withContext(worker) { engine?.clear(); _asks.value = emptyList(); runCatching { recompute() } } }

    fun set(s: G1Settings) {
        _settings.value = s
        save(s)
        scope.launch { withContext(worker) { runCatching { recompute() } } }
    }

    /** The JSON for the GST portal. Saving it also keeps the returns carried to the next return. */
    suspend fun json(): Made? = withContext(worker) {
        val v = _view.value ?: return@withContext null
        val text = eng().jsonText() ?: return@withContext null
        kv.put(CARRY, eng().carrySave(carry(), System.currentTimeMillis()).toString())
        Made(v.fileName, "application/json", text.toByteArray())
    }

    suspend fun workbook(): Made? = withContext(worker) {
        val v = _view.value ?: return@withContext null
        runCatching { Made("GSTR1_${v.gstin}_${v.fp}_workings.xlsx", XLSX, eng().workbook()) }.getOrNull()
    }

    suspend fun offline(): Made? = withContext(worker) {
        val v = _view.value ?: return@withContext null
        runCatching { Made("GSTR1_${v.gstin}_${v.fp}_offline-tool.xlsx", XLSX, eng().offline()) }.getOrNull()
    }

    /** Checks GSTR-1 JSON files from any tool. */
    fun check(list: List<Pair<String, ByteArray>>) = scope.launch {
        withContext(worker) {
            val more = list.map { (n, b) -> val t = b.toString(Charsets.UTF_8); Checked(n, t, eng().check(t)) }
            _checked.value = _checked.value.filterNot { c -> more.any { it.name == c.name } } + more
        }
    }

    fun forget(name: String) { _checked.value = _checked.value.filterNot { it.name == name } }

    suspend fun cleaned(c: Checked): Made? = withContext(worker) {
        val r = eng().cleaned(c.text)
        if (r.changes.isEmpty()) { _messages.tryEmit("Nothing to clean in ${c.name}."); null }
        else Made(c.name.removeSuffix(".json") + "-cleaned.json", "application/json", r.text.toByteArray())
    }

    suspend fun workbookOf(c: Checked): Made? = withContext(worker) {
        runCatching { Made(c.name.removeSuffix(".json") + "-workings.xlsx", XLSX, eng().workbookOf(c.text)) }.getOrNull()
    }

    private companion object {
        const val KEY = "settings"
        const val CARRY = "carry"
        const val MAPS = "g1map"
        const val XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    }
}
