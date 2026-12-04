package com.pakkabill.core.labels

import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToLong

/**
 * The Label cropper's engine, the website's (cropper.js PBCrop) in Kotlin, line for line: a page is
 * drawn, the box that holds its content is found, and the page is cut just below it (or on all four
 * sides), or fitted on an exact 4 x 4 or 4 x 6 inch label. Only boxes and one matrix change, so text
 * and barcodes stay sharp. Plain Kotlin: tested on any computer.
 */
object Crop {
    /** a pixel darker than this in any channel is content */
    const val WHITE = 235
    /** a row or column needs this many dark pixels (ignores single specks of noise) */
    const val MIN_DOTS = 2
    /** never cut a page smaller than this many points on a side */
    const val MIN_SIZE = 18.0

    /** Pixel edges of the content (right and bottom exclusive). */
    data class PxBox(val top: Int, val bottom: Int, val left: Int, val right: Int)
    /** A box in visual points: the page as shown, origin top-left, y down. */
    data class VBox(val x0: Double, val y0: Double, val x1: Double, val y1: Double)
    /** Content in visual points. */
    data class Content(val top: Double, val bottom: Double, val left: Double, val right: Double)
    class Fit(val m: DoubleArray, val turned: Boolean, val scale: Double)

    /** Label sizes for thermal printers, in points (72 = 1 inch); "any" keeps the page's own size and only cuts. */
    val SIZES: Map<String, Pair<Double, Double>?> = linkedMapOf("4x4" to (288.0 to 288.0), "4x6" to (288.0 to 432.0), "any" to null)

    /** Scans ARGB pixels (the first [height] rows of a [width]-wide picture) for the box that holds content; null for a blank page. */
    fun contentBox(px: IntArray, width: Int, height: Int, white: Int = WHITE, minDots: Int = MIN_DOTS): PxBox? {
        val rows = IntArray(height)
        val cols = IntArray(width)
        for (y in 0 until height) {
            var i = y * width
            var n = 0
            for (x in 0 until width) {
                val c = px[i++]
                if (((c shr 16) and 255) < white || ((c shr 8) and 255) < white || (c and 255) < white) { n++; cols[x]++ }
            }
            rows[y] = n
        }
        var top = 0
        var bottom = height - 1
        var left = 0
        var right = width - 1
        while (top < height && rows[top] < minDots) top++
        if (top >= height) return null
        while (bottom > top && rows[bottom] < minDots) bottom--
        while (left < width && cols[left] < minDots) left++
        while (right > left && cols[right] < minDots) right--
        if (left >= width) { left = 0; right = width - 1 }
        return PxBox(top, bottom + 1, left, right + 1)
    }

    /** The new box in visual points: cut under the content with [gap] points kept, on all four sides when [all]. */
    fun cutBox(vw: Double, vh: Double, box: Content, gap: Double, all: Boolean): VBox {
        var x0 = 0.0
        var y0 = 0.0
        var x1 = vw
        var y1 = min(vh, box.bottom + gap)
        if (all) {
            x0 = max(0.0, box.left - gap)
            x1 = min(vw, box.right + gap)
            y0 = max(0.0, box.top - gap)
        }
        if (x1 - x0 < MIN_SIZE) { val c = (x0 + x1) / 2; x0 = max(0.0, c - MIN_SIZE / 2); x1 = min(vw, x0 + MIN_SIZE) }
        if (y1 - y0 < MIN_SIZE) { y1 = min(vh, y0 + MIN_SIZE); if (y1 - y0 < MIN_SIZE) y0 = max(0.0, y1 - MIN_SIZE) }
        return VBox(x0, y0, x1, y1)
    }

    private fun turn(rot: Int) = ((rot % 360) + 360) % 360

    /** A visual point to PDF user space, for a page whose visible box is [view] = [x0, y0, x1, y1] and whose /Rotate is [rot]. */
    fun toPdf(view: List<Double>, rot: Int, x: Double, y: Double): DoubleArray {
        val a = view[0]; val b = view[1]
        val w = view[2] - a; val h = view[3] - b
        return when (turn(rot)) {
            90 -> doubleArrayOf(a + y, b + x)
            180 -> doubleArrayOf(a + (w - x), b + y)
            270 -> doubleArrayOf(a + (w - y), b + (h - x))
            else -> doubleArrayOf(a + x, b + (h - y))
        }
    }

    /** The page's size as shown. */
    fun visualSize(view: List<Double>, rot: Int): Pair<Double, Double> {
        val w = view[2] - view[0]; val h = view[3] - view[1]
        return if (turn(rot) % 180 != 0) h to w else w to h
    }

    /** A visual cut box as a PDF rectangle [x, y, w, h], kept inside the visible box. */
    fun pdfRect(view: List<Double>, rot: Int, cut: VBox): DoubleArray {
        val p = toPdf(view, rot, cut.x0, cut.y0)
        val q = toPdf(view, rot, cut.x1, cut.y1)
        val x0 = max(view[0], min(p[0], q[0])); val x1 = min(view[2], max(p[0], q[0]))
        val y0 = max(view[1], min(p[1], q[1])); val y1 = min(view[3], max(p[1], q[1]))
        fun r(v: Double) = (v * 100).roundToLong() / 100.0
        return doubleArrayOf(r(x0), r(y0), r(x1 - x0), r(y1 - y0))
    }

    /** Matrices in PDF order [a, b, c, d, e, f]; [m2] after [m1]. */
    fun mul(m2: DoubleArray, m1: DoubleArray) = doubleArrayOf(
        m2[0] * m1[0] + m2[2] * m1[1], m2[1] * m1[0] + m2[3] * m1[1], m2[0] * m1[2] + m2[2] * m1[3],
        m2[1] * m1[2] + m2[3] * m1[3], m2[0] * m1[4] + m2[2] * m1[5] + m2[4], m2[1] * m1[4] + m2[3] * m1[5] + m2[5],
    )
    fun apply(m: DoubleArray, x: Double, y: Double) = doubleArrayOf(m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])

    /** PDF user space to visual points: the inverse of [toPdf]. */
    fun userToVisual(view: List<Double>, rot: Int): DoubleArray {
        val a = view[0]; val b = view[1]
        val w = view[2] - a; val h = view[3] - b
        return when (turn(rot)) {
            90 -> doubleArrayOf(0.0, 1.0, 1.0, 0.0, -b, -a)
            180 -> doubleArrayOf(-1.0, 0.0, 0.0, 1.0, a + w, -b)
            270 -> doubleArrayOf(0.0, -1.0, -1.0, 0.0, b + h, a + w)
            else -> doubleArrayOf(1.0, 0.0, 0.0, -1.0, -a, b + h)
        }
    }

    /**
     * Fits the visual box [cut] on an [ow] x [oh] page with [pad0] points of margin on every side,
     * centred, turned a quarter when that makes the label at least 8% bigger. The matrix takes PDF user
     * space to the new page.
     */
    fun fitMatrix(view: List<Double>, rot: Int, cut: VBox, ow: Double, oh: Double, pad0: Double): Fit {
        val w = max(1.0, cut.x1 - cut.x0)
        val h = max(1.0, cut.y1 - cut.y0)
        val pad = max(0.0, min(pad0, min(ow / 4, oh / 4)))
        val aw = ow - 2 * pad; val ah = oh - 2 * pad
        val s1 = min(aw / w, ah / h)
        val s2 = min(aw / h, ah / w)
        val turned = s2 > s1 * 1.08
        val v2o = if (!turned) {
            val ox = (ow - w * s1) / 2; val oy = (oh - h * s1) / 2
            doubleArrayOf(s1, 0.0, 0.0, -s1, ox - s1 * cut.x0, oh - oy + s1 * cut.y0)
        } else {
            val ox = (ow - h * s2) / 2; val oy = (oh - w * s2) / 2
            doubleArrayOf(0.0, -s2, -s2, 0.0, ox + s2 * (h + cut.y0), oh - oy + s2 * cut.x0)
        }
        return Fit(mul(v2o, userToVisual(view, rot)), turned, if (turned) s2 else s1)
    }

    /** Where a Meesho invoice starts under the label (the same words the label sorter stops at). */
    val STOP = Regex("tax\\s*invoice|\\binvoice\\b|bill\\s*to|ship\\s*to|sold\\s*by|original\\s*for|bill\\s*of\\s*supply", RegexOption.IGNORE_CASE)
    /** Flipkart's invoice heading (its label itself says "Sold By" and the address) */
    private val STOP_FK = Regex("^\\s*(tax\\s*invoice|bill\\s*of\\s*supply)\\b", RegexOption.IGNORE_CASE)
    /** another courier's label: an invoice heading (not a field on the label such as "Invoice No"), with invoice words under it */
    private val INV_HEAD = Regex("^\\s*(tax\\s*invoice|retail\\s*invoice|invoice|bill\\s*of\\s*supply)\\b(?!\\s*(no\\b|number\\b|date\\b|#|value\\b|amount\\b|amt\\b|id\\b|details\\b))", RegexOption.IGNORE_CASE)
    private val INV_WORDS = Regex("invoice\\s*(no|number|date|#)|taxable|\\bigst\\b|\\bcgst\\b|\\bsgst\\b|\\bhsn\\b|grand\\s*total|total\\s*amount|place\\s+of\\s+supply", RegexOption.IGNORE_CASE)
    private val AMZ_ORDER = Regex("\\b\\d{3}-\\d{7}-\\d{7}\\b")

    /**
     * Whose label page it is, from words only that platform prints (cropper.js platText, the same rule as
     * the label sorter): "flipkart", "amazon" (Amazon's label page), "amazoninv" (Amazon's invoice page),
     * "meesho", or "" for any other courier.
     */
    fun platText(txt: String): String {
        val i = RegexOption.IGNORE_CASE
        if (Regex("Tax\\s*Invoice\\s*/\\s*Bill\\s*of\\s*Supply\\s*/\\s*Cash\\s*Memo", i).containsMatchIn(txt) && AMZ_ORDER.containsMatchIn(txt)) return "amazoninv"
        if (Regex("\\bSKU\\s*ID\\s*\\|\\s*Description\\b", i).containsMatchIn(txt) ||
            (Regex("\\bHBD\\s*:").containsMatchIn(txt) && Regex("\\bCPD\\s*:").containsMatchIn(txt)) ||
            (Regex("Ordered\\s+through", i).containsMatchIn(txt) && Regex("\\bOD\\d{12,}\\b").containsMatchIn(txt))) return "flipkart"
        if (Regex("\\bOrder\\s*Id\\s*:?\\s*\\d{3}-\\d{7}-\\d{7}\\b", i).containsMatchIn(txt) || Regex("Sold\\s+on\\s*:?\\s*(www\\.)?amazon\\.in", i).containsMatchIn(txt)) return "amazon"
        if (Regex("if\\s+undelivered,?\\s+return\\s+to|\\bmeesho\\b|product\\s+details", i).containsMatchIn(txt)) return "meesho"
        return ""
    }

    /** A line of text on a page as shown: its words and its top in visual points (y down). */
    data class TextLine(val str: String, val top: Double)

    /** A piece of text as shown: from [x0] to [x1], its baseline [y] and top (visual points, y down), size [z]. */
    data class Piece(val str: String, val top: Double, val x0: Double, val x1: Double, val y: Double, val z: Double)

    /**
     * The pieces on one row with only a small gap between them become one line (cropper.js runs), so
     * "Tax" "Invoice" read one word at a time is "Tax Invoice". Pieces drawn over each other (bold made by
     * drawing twice) stay apart.
     */
    fun runs(items: List<Piece>): List<TextLine> {
        class Row(val y: Double, val z: Double) { val items = ArrayList<Piece>() }
        val rows = ArrayList<Row>()
        for (t in items.sortedWith(compareBy({ it.y }, { it.x0 }))) {
            val r = rows.lastOrNull()
            if (r != null && abs(t.y - r.y) <= 0.3 * maxOf(t.z, r.z)) r.items += t
            else rows += Row(t.y, t.z).also { it.items += t }
        }
        class Cur(var str: String, var top: Double, var x1: Double, var z: Double)
        val out = ArrayList<Cur>()
        for (r in rows) {
            var cur: Cur? = null
            for (t in r.items.sortedBy { it.x0 }) {
                val str = t.str.trim()
                if (str.isEmpty()) continue
                val c = cur
                val z = maxOf(t.z, c?.z ?: 0.0)
                val gap = if (c != null) t.x0 - c.x1 else 0.0
                if (c != null && gap <= z && gap >= -0.5 * z) {
                    c.str += (if (gap > 0.18 * z) " " else "") + str
                    c.x1 = maxOf(c.x1, t.x1); c.top = minOf(c.top, t.top); c.z = z
                } else {
                    cur = Cur(str, t.top, t.x1, t.z).also { out += it }
                }
            }
        }
        return out.map { TextLine(it.str, it.top) }
    }

    /**
     * Where the invoice under a label starts (cropper.js invoiceTop), or null. Meesho: any of its invoice
     * words, as always. Flipkart: its "Tax Invoice" heading. Amazon's label page: nowhere (its invoice is
     * a page of its own). Others: an invoice heading with invoice words under it, so a courier label's own
     * "Ship To" or "Sold By" is never taken for an invoice. Only below the top 15% (a label above it).
     */
    fun invoiceTop(lines: List<TextLine>, plat: String, height: Double): Double? {
        if (plat == "amazon" || plat == "amazoninv") return null
        var best: Double? = null
        for (l in lines) {
            if (l.top <= height * 0.15 || (best != null && l.top >= best)) continue
            val ok = when (plat) {
                "meesho" -> STOP.containsMatchIn(l.str)
                "flipkart" -> STOP_FK.containsMatchIn(l.str)
                else -> INV_HEAD.containsMatchIn(l.str) && lines.any { m -> m.top > l.top + 2 && INV_WORDS.containsMatchIn(m.str) }
            }
            if (ok) best = l.top
        }
        return best
    }

    /**
     * The top of the invoice on an upright page, in visual points: content below it is left out. [vh] when
     * the page has no invoice, or no label above it (an invoice-only page). [plat]: [platText] of the page.
     */
    fun invoiceTop(items: List<TextItem>, view: List<Double>, vh: Double, plat: String = "meesho"): Double {
        val ps = items.filter { it.str.isNotBlank() }.map { t ->
            val z = abs(t.transform[3]).takeIf { it > 0 } ?: 10.0
            val x0 = t.transform[4] - view[0]
            Piece(t.str, view[3] - (t.transform[5] + z) - 2, x0, x0 + maxOf(0.0, t.width), view[3] - t.transform[5], z)
        }
        // Meesho's words one by one, as always; other labels by lines, so a heading of two words is found
        // and a field such as "Invoice No" is not taken for one
        val lines = if (plat == "meesho") ps.map { TextLine(it.str, it.top) } else runs(ps)
        val top = invoiceTop(lines, plat, vh)
        return if (top != null && top < vh) top else vh
    }

    /**
     * A row of many short dashes across most of the width (cropper.js dashRow): Flipkart's line between
     * its label and the invoice. [px]: ARGB pixels, [width] wide.
     */
    fun dashRow(px: IntArray, width: Int, y: Int, white: Int = WHITE): Boolean {
        var segs = 0; var ink = 0; var first = -1; var last = -1; var prev = false
        var i = y * width
        for (x in 0 until width) {
            val c = px[i++]
            val k = ((c shr 16) and 255) < white || ((c shr 8) and 255) < white || (c and 255) < white
            if (k) { ink++; if (first < 0) first = x; last = x; if (!prev) segs++ }
            prev = k
        }
        return segs >= 12 && last - first >= width * 0.6 && ink.toDouble() / (last - first + 1) < 0.85
    }

    /** True when a cut rectangle is the page's own box (nothing to cut). */
    fun same(view: List<Double>, r: DoubleArray) =
        abs(r[0] - view[0]) < 0.5 && abs(r[1] - view[1]) < 0.5 && abs(r[2] - (view[2] - view[0])) < 0.5 && abs(r[3] - (view[3] - view[1])) < 0.5
}
