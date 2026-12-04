package com.pakkabill.core.lowship

import kotlin.math.abs
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min
import kotlinx.serialization.Serializable

/* "Fit every platform": the website's photo rules for each platform and its sizing (lowship.js FIT,
   fitFloor, fitScale, fitPlace, fitFrame, whiteness, fitName). The rules and the checks' sentences come
   from the website's engine (ShipEngine.fitRules, fitCheck); the sizing is the same arithmetic here,
   because the drawing needs it for every photo. */

/**
 * One platform's rules for the main photo: the biggest size PakkaBill makes ([w] x [h]); [shape] "must"
 * (refused otherwise) or "should"; the smallest accepted ([minShort] each side, [minLong] the longest
 * side, [over]: more than [minShort]); the smallest PakkaBill makes ([recLong], [recShort]); the
 * background ([white] "must", "should" or "" for any plain one); how big the product is made ([fill])
 * and asked for ([fillMin]); the file weight in KB ([kb]: least, most; 0 for no rule).
 */
@Serializable data class FitRule(
    val key: String, val name: String, val who: String? = null, val also: String? = null,
    val w: Int, val h: Int, val shape: String = "should",
    val minShort: Int? = null, val minLong: Int? = null, val recLong: Int? = null, val recShort: Int? = null, val over: Boolean = false,
    val white: String = "", val fill: Double = 0.85, val fillMin: Double = 0.6, val kb: List<Int> = listOf(0, 0), val rule: String = "",
) {
    /** "for Myntra", "on your website": the platform in a sentence. */
    val whoName: String get() = who ?: name
}

/** A made or uploaded photo, for [ShipEngine.fitCheck]: size, file weight, background (see [ShipFit.whiteness]), product share, enlargement. */
@Serializable data class FitIn(val w: Int, val h: Int, val bytes: Long, val white: String, val fill: Double?, val up: Double)

/**
 * Where a photo goes in a platform's frame: the part of the source taken ([sx], [sy], [sw], [sh]), where
 * it lands ([dx], [dy], [dw], [dh]), its scale [k], how much of the frame the product fills ([fill], when
 * it was cut out) and how it was fitted: "cut" (the product on a new background), "same" (the shapes
 * match), "trim" (a little cut off the edges) or "space" (plain space round the photo).
 */
data class FitPlace(
    val sx: Double, val sy: Double, val sw: Double, val sh: Double, val dx: Double, val dy: Double, val dw: Double, val dh: Double,
    val k: Double, val fill: Double?, val mode: String,
)

object ShipFit {
    /** The smallest PakkaBill makes for [r] (longest side): what the platform needs, and 1000 px for zoom. */
    fun floor(r: FitRule): Int {
        val long = max(r.w, r.h)
        val short = min(r.w, r.h)
        val s = max(r.minShort ?: 0, r.recShort ?: 0)
        return min(long, maxOf(1000, r.recLong ?: 0, r.minLong ?: 0, if (s > 0) ceil(s.toDouble() * long / short).toInt() else 0))
    }

    /**
     * How big to make [r]'s photo, as a share of its biggest size: no bigger than the photo allows
     * without being blown up ([up]: how much it would be enlarged at the biggest size), never under [floor].
     */
    fun scale(r: FitRule, up: Double): Double = min(1.0, max(floor(r).toDouble() / max(r.w, r.h), if (up > 0) 1 / up else 1.0))

    /** The cut-out product in a [W] x [H] photo: in the middle, as big as fits in [fill] of each side, with a little margin. */
    fun place(box: PBox, srcW: Int, srcH: Int, W: Int, H: Int, fill: Double): FitPlace {
        val pad = Math.round(max(box.w, box.h) * 0.02).toInt()
        val sx = max(0, box.x - pad)
        val sy = max(0, box.y - pad)
        val sw = min(srcW, box.x + box.w + pad) - sx
        val sh = min(srcH, box.y + box.h + pad) - sy
        val k = min(fill * W / box.w, fill * H / box.h)
        val cx = (box.x + box.w / 2.0 - sx) * k
        val cy = (box.y + box.h / 2.0 - sy) * k
        return FitPlace(sx.toDouble(), sy.toDouble(), sw.toDouble(), sh.toDouble(), W / 2.0 - cx, H / 2.0 - cy, sw * k, sh * k, k, max(box.w * k / W, box.h * k / H), "cut")
    }

    /**
     * A whole photo (busy background, nothing to cut out) in a [W] x [H] frame: when the shapes are
     * close, a little is trimmed off the edges (at most [maxCut] of the photo); otherwise all of it,
     * with plain space round it.
     */
    fun frame(srcW: Int, srcH: Int, W: Int, H: Int, maxCut: Double = 0.1): FitPlace {
        val s = srcW.toDouble() / srcH
        val t = W.toDouble() / H
        if (1 - min(s, t) / max(s, t) <= maxCut) {
            val sw = if (s > t) srcH * t else srcW.toDouble()
            val sh = if (s > t) srcH.toDouble() else srcW / t
            return FitPlace((srcW - sw) / 2, (srcH - sh) / 2, sw, sh, 0.0, 0.0, W.toDouble(), H.toDouble(), W / sw, null, if (abs(s - t) < 1e-9) "same" else "trim")
        }
        val k = min(W.toDouble() / srcW, H.toDouble() / srcH)
        val dw = srcW * k
        val dh = srcH * k
        return FitPlace(0.0, 0.0, srcW.toDouble(), srcH.toDouble(), (W - dw) / 2, (H - dh) / 2, dw, dh, k, null, "space")
    }

    /** How white a background is: "pure" (255, what Amazon asks for), "near" (plain and light) or "no". */
    fun whiteness(bg: IntArray?, uniform: Double): String {
        if (bg == null || bg.isEmpty() || !(uniform >= 0.6)) return "no"
        val lo = bg.min()
        return if (lo >= 253 && uniform >= 0.9) "pure" else if (lo >= 225) "near" else "no"
    }

    fun shapeName(r: Double): String = when {
        abs(r - 1) < 0.01 -> "square"
        abs(r - 0.75) < 0.01 -> "portrait 3:4"
        abs(r - 0.8) < 0.01 -> "portrait 4:5"
        r < 1 -> "portrait"
        else -> "landscape"
    }

    /** "850 KB", "1.2 MB", "2 MB". */
    fun sizeText(bytes: Long): String =
        if (bytes >= 1024 * 1024) String.format(java.util.Locale.ENGLISH, "%.1f", bytes / 1048576.0).removeSuffix(".0") + " MB"
        else "${max(1L, Math.round(bytes / 1024.0))} KB"

    /** The file name of a platform's version: "Red kurti.jpg" for Amazon is "Red-kurti-amazon.jpg". */
    fun name(name: String, key: String): String {
        val base = name.replace(Regex("\\.(jpe?g|png|webp|heic|gif|bmp|tiff?)$", RegexOption.IGNORE_CASE), "").replace(Regex("[^\\w\\- ]+"), "").trim().replace(Regex("\\s+"), "-")
        return "${base.ifEmpty { "photo" }}-$key.jpg"
    }

    /** "1000 × 1000 to 2000 × 2000 px (as big as your photo allows)" or "1500 × 2000 px". */
    fun range(r: FitRule): String {
        val t = floor(r).toDouble() / max(r.w, r.h)
        return if (t >= 1) "${r.w} × ${r.h} px" else "${Math.round(r.w * t)} × ${Math.round(r.h * t)} to ${r.w} × ${r.h} px (as big as your photo allows)"
    }

    /** What PakkaBill makes for a platform, said in one sentence (the website's rules card). */
    fun makes(r: FitRule): String =
        "PakkaBill makes ${range(r)}${if (r.white.isNotEmpty()) " on white" else ""}, the product ${Math.round(r.fill * 100)}% of the photo, under ${sizeText(min(r.kb.getOrElse(1) { 0 }.takeIf { it > 0 } ?: 2048, 2048) * 1024L)}."

    /** The platform's shape and background in a few words ("square · pure white"), under its name. */
    fun brief(r: FitRule): String = shapeName(r.w.toDouble() / r.h) + " · " + when (r.white) { "must" -> "pure white"; "" -> "your background"; else -> "white" }

    /** The most a version may weigh for [r] (and at most 2 MB, so uploads stay quick), and the least. */
    fun weight(r: FitRule): Pair<Long, Long> = (r.kb.getOrElse(0) { 0 }.toLong() * 1024) to (min(r.kb.getOrElse(1) { 0 }.takeIf { it > 0 } ?: 2048, 2048).toLong() * 1024)
}
