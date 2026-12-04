package com.pakkabill.app.lowship

import android.graphics.Bitmap
import com.pakkabill.app.data.KeyValue
import com.pakkabill.core.lowship.FitIn
import com.pakkabill.core.lowship.FitRule
import com.pakkabill.core.lowship.PhotoNote
import com.pakkabill.core.lowship.ShipEngine
import com.pakkabill.core.lowship.ShipFit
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

/** One platform's version of a photo, on the screen: its JPEG, size, how it was fitted and what its rules say. */
class FitOut(val key: String, val jpeg: ByteArray, val w: Int, val h: Int, val mode: String, val notes: List<PhotoNote>, val mine: List<PhotoNote>, val thumb: Bitmap) {
    val bad get() = notes.any { it.bad }
}

/** A photo made for the chosen platforms: what it is like, and its versions by platform. */
class FitPhotoView(
    val id: String, val name: String, val thumb: Bitmap, val w: Int, val h: Int, val bytes: Int,
    val white: String, val fill: Double?, val cutOk: Boolean, val out: Map<String, FitOut>,
)

/**
 * Product photos, "Fit every platform" (the website's photo tool, lowship.js fit*): the seller adds a
 * photo once; for each platform they sell on, PakkaBill checks it against that platform's rules and
 * makes a version that fits (size, shape, background, file weight). Photos stay on the phone.
 */
class FitController(private val scope: CoroutineScope, private val kv: KeyValue) {
    private val worker = Executors.newSingleThreadExecutor { r -> Thread(r, "fit").apply { isDaemon = true } }.asCoroutineDispatcher()
    private var engine: ShipEngine? = null
    private fun eng() = engine ?: ShipEngine().also { engine = it }

    /** Each platform's rules, in the website's order (read once, on the worker). */
    private val _rules = MutableStateFlow<List<FitRule>>(emptyList())
    val rules: StateFlow<List<FitRule>> = _rules.asStateFlow()

    private val _plats = MutableStateFlow(kv.get(PLATS)?.split(',')?.filter { it.isNotBlank() } ?: listOf("amazon", "flipkart", "meesho"))
    /** The platforms the seller sells on (kept on the phone). */
    val plats: StateFlow<List<String>> = _plats.asStateFlow()
    private val _strength = MutableStateFlow(kv.get(STRENGTH) ?: "normal")
    /** How hard the background is cut out: "gentle", "normal" or "strong". */
    val strength: StateFlow<String> = _strength.asStateFlow()
    private val _pending = MutableStateFlow<List<Pending>>(emptyList())
    val pending: StateFlow<List<Pending>> = _pending.asStateFlow()
    private val _photos = MutableStateFlow<List<FitPhotoView>>(emptyList())
    val photos: StateFlow<List<FitPhotoView>> = _photos.asStateFlow()
    /** Photos made so far and in all, while photos are being made. */
    private val _progress = MutableStateFlow<Pair<Int, Int>?>(null)
    val progress: StateFlow<Pair<Int, Int>?> = _progress.asStateFlow()
    private val _messages = MutableSharedFlow<String>(extraBufferCapacity = 4)
    val messages = _messages.asSharedFlow()

    /** A photo and what is kept to make more versions of it later (another platform chosen, another cut-out). */
    private class Work(val id: String, val p: Pending, val name: String, var view: FitPhotoView)
    private val work = mutableListOf<Work>()

    init {
        scope.launch(worker) { runCatching { eng().fitRules() }.onSuccess { r -> _rules.value = r; _plats.value = _plats.value.filter { k -> r.any { it.key == k } } } }
    }

    fun addPhotos(list: List<Pair<String, ByteArray>>) {
        val ok = list.filter { (n, b) -> Regex("\\.(jpe?g|png|webp|heic|heif)$", RegexOption.IGNORE_CASE).containsMatchIn(n) || isImage(b) }
        if (ok.isEmpty()) { _messages.tryEmit("Choose a photo (JPG, PNG or WebP)."); return }
        val room = (10 - _pending.value.size).coerceAtLeast(0)
        if (ok.size > room) _messages.tryEmit(if (room > 0) "Up to 10 photos at a time: the first $room were added." else "Up to 10 photos at a time: make these first.")
        _pending.value = _pending.value + ok.take(room).map { (n, b) -> Pending(n, b, mimeOf(n, b)) }
    }
    fun removePending(i: Int) { _pending.value = _pending.value.filterIndexed { j, _ -> j != i } }

    /** Turns a platform on or off; versions for a platform turned on are made for the photos already made. */
    fun toggle(key: String) {
        val on = key in _plats.value
        val order = _rules.value.map { it.key }.ifEmpty { listOf("amazon", "flipkart", "meesho", "myntra", "ajio", "nykaa", "shopify", "other") }
        _plats.value = order.filter { if (it == key) !on else it in _plats.value }
        kv.put(PLATS, _plats.value.joinToString(","))
        if (!on) more(redo = false) else publish()
    }

    /** The cut-out strength: every version is made again with it. */
    fun setStrength(s: String) {
        if (s == _strength.value) return
        _strength.value = s
        kv.put(STRENGTH, s)
        more(redo = true)
    }

    /** Makes the photos waiting, for every platform chosen. */
    fun make() {
        if (_plats.value.isEmpty()) { _messages.tryEmit("Choose where you sell first."); return }
        val list = _pending.value
        if (list.isEmpty()) { _messages.tryEmit("Add your product photo first."); return }
        _pending.value = emptyList()
        scope.launch {
            withContext(worker) {
                _progress.value = 0 to list.size
                list.forEachIndexed { i, p ->
                    runCatching { photo(p) }.onFailure { _messages.tryEmit(it.message ?: "Could not open this photo.") }
                    _progress.value = i + 1 to list.size
                }
                _progress.value = null
            }
        }
    }

    private fun photo(p: Pending) {
        val name = p.name.substringBeforeLast('.').ifBlank { "photo" }
        val ph = ShipRender.open(name, p.bytes, p.mime, _strength.value) ?: throw IllegalStateException("${p.name} is not a photo PakkaBill can open (use JPG, PNG or WebP).")
        try {
            val v = FitPhotoView(
                java.util.UUID.randomUUID().toString().take(8), name, ShipRender.thumb(ph.src), ph.origW, ph.origH, p.bytes.size,
                ShipFit.whiteness(ph.bg, ph.uniform), ph.fill, ph.cut != null, emptyMap(),
            )
            val w = Work(v.id, p, name, v)
            synchronized(work) { work.add(0, w) }
            versions(w, ph)
        } finally {
            ph.recycle()
        }
        publish()
    }

    /** Makes the versions of [w] for the chosen platforms it does not have yet. */
    private fun versions(w: Work, ph: ShipPhoto) {
        val scale = ph.src.width.toDouble() / ph.origW.coerceAtLeast(1)
        val out = w.view.out.toMutableMap()
        for (key in _plats.value) {
            if (key in out) continue
            val r = _rules.value.firstOrNull { it.key == key } ?: continue
            val d = ShipRender.fit(ph, r, scale)
            try {
                val jpeg = ShipRender.jpegFit(d.bitmap, r)
                val white = if (d.mode == "cut") (if (r.white.isNotEmpty()) "pure" else ShipFit.whiteness(ph.bg, 1.0)) else w.view.white
                val notes = eng().fitCheck(key, FitIn(d.bitmap.width, d.bitmap.height, jpeg.size.toLong(), white, d.fill, d.up))
                // the seller's own photo against the same rules
                val mine = eng().fitCheck(key, FitIn(w.view.w, w.view.h, w.view.bytes.toLong(), w.view.white, if (w.view.cutOk) w.view.fill else null, 0.0))
                out[key] = FitOut(key, jpeg, d.bitmap.width, d.bitmap.height, d.mode, notes, mine, ShipRender.thumb(d.bitmap))
            } finally {
                d.bitmap.recycle()
            }
            w.view = FitPhotoView(w.view.id, w.view.name, w.view.thumb, w.view.w, w.view.h, w.view.bytes, w.view.white, w.view.fill, w.view.cutOk, out.toMap())
            publish()
        }
    }

    /** Versions missing for the photos made (a platform turned on), or all of them again ([redo]: another cut-out strength). */
    private fun more(redo: Boolean) {
        scope.launch {
            withContext(worker) {
                val list = synchronized(work) { work.toList() }.filter { w -> redo || _plats.value.any { it !in w.view.out } }
                if (list.isEmpty()) { publish(); return@withContext }
                _progress.value = 0 to list.size
                list.forEachIndexed { i, w ->
                    runCatching {
                        val ph = ShipRender.open(w.name, w.p.bytes, w.p.mime, _strength.value) ?: return@runCatching
                        try {
                            val v = w.view
                            w.view = FitPhotoView(v.id, v.name, v.thumb, v.w, v.h, v.bytes, ShipFit.whiteness(ph.bg, ph.uniform), ph.fill, ph.cut != null, if (redo) emptyMap() else v.out)
                            versions(w, ph)
                        } finally {
                            ph.recycle()
                        }
                    }.onFailure { _messages.tryEmit(it.message ?: "Could not open this photo.") }
                    _progress.value = i + 1 to list.size
                }
                _progress.value = null
                publish()
            }
        }
    }

    // shown in the order the photos were made; set while the list is held, so a list made earlier never replaces a newer one
    private fun publish() = synchronized(work) {
        val chosen = _plats.value
        _photos.value = work.map { w -> w.view.let { v -> FitPhotoView(v.id, v.name, v.thumb, v.w, v.h, v.bytes, v.white, v.fill, v.cutOk, v.out.filterKeys { it in chosen }) } }
    }

    /** Takes a photo off the list at once, even while photos are being made (a version being made for it is dropped). */
    fun remove(id: String) {
        synchronized(work) { work.removeAll { it.id == id } }
        publish()
    }

    fun clear() {
        synchronized(work) { work.clear() }
        publish()
    }

    /** The photo tab the seller had open last ("fit" or "ship"), or null the first time. */
    fun tab(): String? = kv.get(TAB)?.takeIf { it == "fit" || it == "ship" }
    fun setTab(t: String) = kv.put(TAB, t)

    /** One platform's version as a file: its name ("Red-kurti-amazon.jpg") and JPEG. */
    fun file(id: String, key: String): Pair<String, ByteArray>? {
        val v = _photos.value.firstOrNull { it.id == id } ?: return null
        val o = v.out[key] ?: return null
        return ShipFit.name(v.name, key) to o.jpeg
    }

    /** Every version of one photo ([id]) or of all photos, named; two photos with the same name are numbered. */
    fun files(id: String? = null): List<Pair<String, ByteArray>> {
        val seen = HashMap<String, Int>()
        return _photos.value.filter { id == null || it.id == id }.flatMap { v ->
            _plats.value.mapNotNull { k -> v.out[k]?.let { ShipFit.name(v.name, k) to it.jpeg } }
        }.map { (n, b) ->
            val c = (seen[n] ?: 0) + 1
            seen[n] = c
            (if (c > 1) n.removeSuffix(".jpg") + "-$c.jpg" else n) to b
        }
    }

    private fun isImage(b: ByteArray) = b.size > 12 && ((b[0] == 0xff.toByte() && b[1] == 0xd8.toByte()) || (b[0] == 0x89.toByte() && b[1] == 'P'.code.toByte()) || (b[8] == 'W'.code.toByte() && b[9] == 'E'.code.toByte()))
    private fun mimeOf(n: String, b: ByteArray) = when {
        b.size > 2 && b[0] == 0xff.toByte() && b[1] == 0xd8.toByte() -> "image/jpeg"
        b.size > 2 && b[0] == 0x89.toByte() -> "image/png"
        n.endsWith(".webp", true) -> "image/webp"
        else -> "image/other"
    }

    private companion object {
        const val PLATS = "plats"
        const val STRENGTH = "strength"
        const val TAB = "tab"
    }
}
