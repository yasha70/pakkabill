package com.pakkabill.core

import com.pakkabill.core.lowship.FitIn
import com.pakkabill.core.lowship.PBox
import com.pakkabill.core.lowship.ShipEngine
import com.pakkabill.core.lowship.ShipFit
import com.pakkabill.core.lowship.ShipPixels
import com.pakkabill.core.lowship.Tweak
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertTrue
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.double
import kotlinx.serialization.json.int
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.boolean

/** The app's pixel work for Low shipping image gives what the website's lowship.js gives, pixel for pixel. */
class ShipTest {
    private val e = ShipEngine()

    private fun argb(r: Int, g: Int, b: Int) = (0xff shl 24) or (r.coerceIn(0, 255) shl 16) or (g.coerceIn(0, 255) shl 8) or b.coerceIn(0, 255)
    private fun rgba(px: IntArray) = px.joinToString(",") { c -> "${(c shr 16) and 255},${(c shr 8) and 255},${c and 255},255" }

    /** A product (a dark rounded blob) on a light studio background with a gentle gradient, noise and specks. */
    private fun studio(w: Int, h: Int, seed: Int): IntArray {
        val rnd = Random(seed)
        return IntArray(w * h) { i ->
            val x = i % w; val y = i / w
            val inBlob = ((x - w * 0.5) / (w * 0.22)).let { it * it } + ((y - h * 0.55) / (h * 0.3)).let { it * it } < 1
            val speck = rnd.nextInt(400) == 0
            when {
                inBlob -> argb(120 + rnd.nextInt(40), 30 + rnd.nextInt(20), 60 + rnd.nextInt(30))
                speck -> argb(90, 90, 90)
                else -> { val v = 246 - y * 10 / h + rnd.nextInt(3); argb(v, v, v - 2) }
            }
        }
    }

    private fun compareAnalyze(w: Int, h: Int, px: IntArray, strength: String) {
        val k = ShipPixels.analyze(w, h, px.copyOf(), strength)
        val j = Json.parseToJsonElement(
            e.jsEval("(function(){ var a = PBShip.analyze({ width: $w, height: $h, data: new Uint8ClampedArray([${rgba(px)}]) }, { strength: '$strength' });" +
                " return JSON.stringify({ bg: a.bg, uniform: a.uniform, plain: a.plain, box: a.box, mask: a.mask ? Array.prototype.slice.call(a.mask) : null }); })()"),
        ).jsonObject
        assertEquals(j["bg"]!!.jsonArray.map { it.jsonPrimitive.int }, k.bg.toList(), "background colour")
        assertEquals(j["uniform"]!!.jsonPrimitive.double, k.uniform, 1e-9, "uniform")
        assertEquals(j["plain"]!!.jsonPrimitive.boolean, k.plain, "plain")
        val b = j["box"]!!.jsonObject
        assertEquals(listOf("x", "y", "w", "h").map { b[it]!!.jsonPrimitive.int }, listOf(k.box.x, k.box.y, k.box.w, k.box.h), "product box")
        val jm = j["mask"]
        if (k.mask == null) assertTrue(jm == null || jm.toString() == "null")
        else assertContentEquals(jm!!.jsonArray.map { it.jsonPrimitive.int.toByte() }.toByteArray(), k.mask, "mask")
    }

    @Test fun findsTheProductLikeTheWebsite() {
        compareAnalyze(80, 60, studio(80, 60, 1), "normal")
        compareAnalyze(64, 90, studio(64, 90, 2), "gentle")
        compareAnalyze(90, 64, studio(90, 64, 3), "strong")
        // a busy photo: no plain background
        val rnd = Random(9)
        compareAnalyze(50, 40, IntArray(50 * 40) { argb(rnd.nextInt(256), rnd.nextInt(256), rnd.nextInt(256)) }, "normal")
    }

    @Test fun lightColourAndSharpeningLikeTheWebsite() {
        val w = 30; val h = 20
        val rnd = Random(5)
        val px = IntArray(w * h) { argb(rnd.nextInt(256), rnd.nextInt(256), rnd.nextInt(256)) }
        for (t in listOf(Tweak("a", light = 0.05), Tweak("b", contrast = 1.08, sat = 1.1), Tweak("c", warm = -0.6, light = -0.04), Tweak("d", sat = 0.92, contrast = 0.94, warm = 0.5))) {
            val k = px.copyOf().also { ShipPixels.adjust(it, t) }
            val js = e.jsEval("(function(){ var d = new Uint8ClampedArray([${rgba(px)}]); PBShip.adjustPixels(d, ${ShipEngine.J.encodeToString(Tweak.serializer(), t)}); return Array.prototype.slice.call(d).join(','); })()")
            assertEquals(js, rgba(k), "adjust ${t.key}")
        }
        val k = px.copyOf().also { ShipPixels.sharpen(it, w, h, 0.45) }
        val js = e.jsEval("(function(){ var d = new Uint8ClampedArray([${rgba(px)}]); PBShip.sharpen(d, $w, $h, 0.45); return Array.prototype.slice.call(d).join(','); })()")
        assertEquals(js, rgba(k), "sharpen")
    }

    @Test fun versionsAndResultsComeFromTheWebsite() {
        val v = e.versions("smart", 24, true, emptyList())
        assertEquals(24, v.size)
        assertEquals("orig", v[0].key)
        assertTrue(v.any { it.fill != null }, "product size versions on a plain background")
        val busy = e.versions("smart", 24, false, emptyList())
        assertEquals(24, busy.size)
        assertTrue(busy.none { ShipPixels.needsCut(it) }, "no cut-out versions on a busy photo")
        val more = e.around(v[3], 12, v.map { it.key })
        assertTrue(more.isNotEmpty() && more.all { it.key.startsWith("x-") })
        val s = e.summary(mapOf("orig" to 92.0, v[2].key to 74.0, v[3].key to 81.0))!!
        assertEquals(74.0, s.low); assertEquals(18.0, s.save)
        assertTrue("smart" in e.looks() && "natural" in e.looks())
        assertEquals(24, e.levels()["normal"])
        for ((w, h, shape) in listOf(Triple(500, 400, "photo"), Triple(2400, 1801, "photo"), Triple(1234, 777, "square"))) {
            val (kw, kh) = ShipPixels.outSize(w, h, shape)
            assertEquals(e.jsEval("JSON.stringify(PBShip.outSize($w, $h, '$shape'))"), "{\"w\":$kw,\"h\":$kh}")
        }
    }

    /** "Fit every platform": the same rules, sizes and checks as the website's photo tool. */
    @Test fun photosFitEveryPlatformLikeTheWebsite() {
        val rules = e.fitRules()
        assertEquals(listOf("amazon", "flipkart", "meesho", "myntra", "ajio", "nykaa", "shopify", "other"), rules.map { it.key })
        val amz = rules.first { it.key == "amazon" }
        assertEquals("must", amz.white); assertEquals(2000, amz.w); assertEquals(listOf(0, 10240), amz.kb)
        val ajio = rules.first { it.key == "ajio" }
        assertTrue(ajio.over); assertEquals(1000, ajio.minShort)
        fun num(js: String) = Json.parseToJsonElement(e.jsEval(js)).jsonPrimitive.double
        fun close(a: Double, b: Double, what: String) = assertTrue(kotlin.math.abs(a - b) < 1e-9, "$what: $a, website $b")
        for (r in rules) {
            val rule = "PBShip.fitRule('${r.key}')"
            assertEquals(num("PBShip.fitFloor($rule)").toInt(), ShipFit.floor(r), "floor ${r.key}")
            for (up in listOf(0.0, 0.4, 1.0, 1.7, 3.2)) close(ShipFit.scale(r, up), num("PBShip.fitScale($rule, $up)"), "scale ${r.key} $up")
        }
        // the cut-out product placed in each frame, and whole photos framed: every number the website gives
        for ((box, src, frame) in listOf(
            Triple(PBox(310, 120, 640, 980), 1200 to 1300, 2000 to 2000), Triple(PBox(0, 0, 400, 300), 400 to 300, 1500 to 2000),
            Triple(PBox(55, 830, 1900, 410), 2000 to 1500, 1200 to 1500),
        )) {
            for (fill in listOf(0.8, 0.86, 0.88)) {
                val k = ShipFit.place(box, src.first, src.second, frame.first, frame.second, fill)
                val o = Json.parseToJsonElement(e.jsEval("JSON.stringify(PBShip.fitPlace({x:${box.x},y:${box.y},w:${box.w},h:${box.h}}, ${src.first}, ${src.second}, ${frame.first}, ${frame.second}, $fill))")).jsonObject
                listOf("sx" to k.sx, "sy" to k.sy, "sw" to k.sw, "sh" to k.sh, "dx" to k.dx, "dy" to k.dy, "dw" to k.dw, "dh" to k.dh, "k" to k.k, "fill" to k.fill!!)
                    .forEach { (n, v) -> close(v, o[n]!!.jsonPrimitive.double, "place $n") }
            }
        }
        for ((src, frame) in listOf(1000 to 1000 to (2000 to 2000), 1200 to 1600 to (1500 to 2000), 1300 to 1600 to (1200 to 1500), 3000 to 1000 to (1000 to 1000), 1000 to 1100 to (1000 to 1000))) {
            val k = ShipFit.frame(src.first, src.second, frame.first, frame.second)
            val o = Json.parseToJsonElement(e.jsEval("JSON.stringify(PBShip.fitFrame(${src.first}, ${src.second}, ${frame.first}, ${frame.second}))")).jsonObject
            assertEquals(o["mode"]!!.jsonPrimitive.content, k.mode, "frame mode $src $frame")
            listOf("sx" to k.sx, "sy" to k.sy, "sw" to k.sw, "sh" to k.sh, "dx" to k.dx, "dy" to k.dy, "dw" to k.dw, "dh" to k.dh, "k" to k.k)
                .forEach { (n, v) -> close(v, o[n]!!.jsonPrimitive.double, "frame $n $src $frame") }
        }
        for ((bg, u) in listOf(intArrayOf(255, 255, 255) to 0.95, intArrayOf(254, 253, 255) to 0.85, intArrayOf(240, 238, 236) to 0.7, intArrayOf(120, 130, 140) to 0.9, intArrayOf(255, 255, 255) to 0.5)) {
            assertEquals(Json.parseToJsonElement(e.jsEval("JSON.stringify(PBShip.whiteness([${bg.joinToString(",")}], $u))")).jsonPrimitive.content, ShipFit.whiteness(bg, u), "whiteness ${bg.toList()} $u")
        }
        for ((n, k) in listOf("Red kurti.JPG" to "amazon", "  ##.png" to "ajio", "Saree (blue) final.webp" to "all-platforms")) {
            assertEquals(Json.parseToJsonElement(e.jsEval("JSON.stringify(PBShip.fitName(${Json.encodeToString(kotlinx.serialization.serializer<String>(), n)}, '$k'))")).jsonPrimitive.content, ShipFit.name(n, k))
        }
        for (b in listOf(800L, 512_000L, 1_048_576L, 1_300_000L, 10_485_760L)) {
            assertEquals(Json.parseToJsonElement(e.jsEval("JSON.stringify(PBShip.sizeText($b))")).jsonPrimitive.content, ShipFit.sizeText(b), "sizeText $b")
        }
        // the checks are the website's own sentences
        val small = e.fitCheck("myntra", FitIn(800, 800, 300_000, "near", null, 0.0))
        assertTrue(small.any { it.bad && it.text.startsWith("Small (800×800): 1080 px or more on each side for Myntra") }, small.toString())
        assertTrue(small.any { it.bad && it.text.startsWith("Shape 800×800: portrait 3:4 needed for Myntra") }, small.toString())
        val amzNotes = e.fitCheck("amazon", FitIn(2000, 2000, 900_000, "near", 0.7, 0.0))
        assertTrue(amzNotes.any { it.bad && it.text.contains("pure white (255, 255, 255) needed for Amazon") }, amzNotes.toString())
        assertTrue(amzNotes.any { !it.bad && it.text.startsWith("Product fills 70%: 85% or more asked for on Amazon") }, amzNotes.toString())
        assertTrue(e.fitCheck("amazon", FitIn(2000, 2000, 900_000, "pure", 0.88, 1.0)).isEmpty())
        assertTrue(e.fitCheck("nope", FitIn(10, 10, 10, "no", null, 0.0)).isEmpty())
        assertEquals("1000 × 1000 to 2000 × 2000 px (as big as your photo allows)", ShipFit.range(amz))
        assertEquals("1500 × 2000 px", ShipFit.range(rules.first { it.key == "nykaa" }))
        assertEquals("1080 × 1440 to 1500 × 2000 px (as big as your photo allows)", ShipFit.range(rules.first { it.key == "myntra" }))
        assertEquals("PakkaBill makes 1000 × 1000 to 2000 × 2000 px (as big as your photo allows) on white, the product 88% of the photo, under 2 MB.", ShipFit.makes(amz))
        assertEquals("portrait 4:5 · your background", ShipFit.brief(ajio))
    }
}
