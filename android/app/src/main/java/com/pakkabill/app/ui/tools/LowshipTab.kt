package com.pakkabill.app.ui.tools

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pakkabill.app.lowship.FitController
import com.pakkabill.app.lowship.FitOut
import com.pakkabill.app.lowship.FitPhotoView
import com.pakkabill.app.lowship.LowshipController
import com.pakkabill.app.lowship.Pending
import com.pakkabill.app.lowship.PhotoView
import com.pakkabill.app.lowship.VersionView
import com.pakkabill.app.platform.LocalPlatform
import com.pakkabill.app.ui.Bar
import com.pakkabill.app.ui.Btn
import com.pakkabill.app.ui.BtnKind
import com.pakkabill.app.ui.Chip
import com.pakkabill.app.ui.CtlShape
import com.pakkabill.app.ui.Details
import com.pakkabill.app.ui.Field
import com.pakkabill.app.ui.Gap
import com.pakkabill.app.ui.H2
import com.pakkabill.app.ui.Inp
import com.pakkabill.app.ui.LocalHues
import com.pakkabill.app.ui.Note
import com.pakkabill.app.ui.NoteKind
import com.pakkabill.app.ui.NoteText
import com.pakkabill.app.ui.PbIcons
import com.pakkabill.app.ui.Seg
import com.pakkabill.app.ui.Select
import com.pakkabill.app.ui.Sheet
import com.pakkabill.app.ui.SheetH
import com.pakkabill.app.ui.Small
import com.pakkabill.app.ui.Tag
import com.pakkabill.app.ui.TagKind
import com.pakkabill.app.ui.Txt
import com.pakkabill.app.ui.block
import com.pakkabill.core.lowship.FitRule
import com.pakkabill.core.lowship.ShipFit

/** Common Meesho categories (the website's list), to name the results by category. */
private val CATEGORIES = listOf(
    "Sarees", "Blouses", "Kurtis", "Kurta Sets", "Dupattas", "Lehengas", "Dress Materials", "Gowns", "Ethnic Bottomwear", "Tops & Tunics", "Dresses", "Jeans", "Leggings", "Palazzos",
    "Night Suits", "Nightdresses", "Bras", "Briefs", "Shapewear", "Jumpsuits", "Co-ord Sets", "Women T-shirts", "Shrugs", "Men T-shirts", "Men Shirts", "Men Kurtas", "Men Jeans", "Track Pants",
    "Men Shorts", "Men Innerwear", "Kids Frocks & Dresses", "Kids Clothing Sets", "Kids T-shirts", "Baby Rompers", "Earrings & Studs", "Necklaces & Chains", "Jewellery Sets", "Bangles & Bracelets",
    "Rings", "Anklets", "Mangalsutras", "Hair Accessories", "Handbags", "Clutches", "Wallets", "Watches", "Sunglasses", "Belts", "Women Flats", "Women Heels", "Sandals", "Flip Flops",
    "Men Casual Shoes", "Sports Shoes", "Bedsheets", "Curtains", "Cushion Covers", "Doormats", "Kitchen Tools", "Storage & Organisers", "Home Decor", "Wall Stickers", "Bath Towels",
    "Makeup", "Skin Care", "Hair Care", "Phone Cases", "Mobile Accessories", "Toys", "Stationery", "Fitness",
)
private val LOOKS = listOf("smart" to "Smart (product size, backgrounds, frames)", "natural" to "Natural", "mix" to "Natural and coloured frames", "stickers" to "Frames and stickers")

/**
 * Product photos (lowship.js paint): "Fit every platform" makes a version of the main photo for each
 * platform the seller sells on (size, shape, background and file weight); "Low shipping (Meesho)" makes
 * versions to find the one Meesho charges least shipping for. [openMeesho] opens Meesho's supplier
 * panel in the app, where Meesho prices every version.
 */
fun LazyListScope.lowshipTab(c: LowshipController, fit: FitController, openMeesho: () -> Unit) {
    block("lowship") { PhotosPage(c, fit, openMeesho) }
}

@Composable
private fun PhotosPage(c: LowshipController, fit: FitController, openMeesho: () -> Unit) {
    // the tab used last; the first time, low shipping for a seller who has used it, else fit
    var tab by rememberSaveable { mutableStateOf(fit.tab() ?: if (c.used) "ship" else "fit") }
    Column(verticalArrangement = Arrangement.spacedBy(Gap)) {
        Sheet {
            H2("Product photos")
            Spacer(Modifier.height(4.dp))
            Txt(
                if (tab == "fit") "Make your product photo fit Amazon, Flipkart, Meesho, Myntra, AJIO, Nykaa, your own website and more: the right size, shape, background and file weight for each."
                else "Meesho can charge a different shipping for photos that look almost the same. PakkaBill makes versions of your photo, Meesho prices each of them for you, and you keep the cheapest. Photos go only to Meesho, from your own login. (Only Meesho sets shipping from the photo; other platforms charge by weight and package size.)",
                size = 15.sp,
            )
            Spacer(Modifier.height(12.dp))
            PhotoTabs(tab) { tab = it; fit.setTab(it) }
        }
        if (tab == "fit") FitPage(fit) else LowshipPage(c, openMeesho)
    }
}

/** The two photo tools, side by side (the website's .pls-tabs). */
@Composable
private fun PhotoTabs(tab: String, pick: (String) -> Unit) {
    val h = LocalHues.current
    Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min).clip(CtlShape).border(1.dp, h.rule2, CtlShape)) {
        listOf("fit" to "Fit every platform", "ship" to "Low shipping (Meesho)").forEachIndexed { i, (k, label) ->
            if (i > 0) Box(Modifier.width(1.dp).fillMaxHeight().background(h.rule2))
            val on = k == tab
            Box(
                Modifier.weight(1f).fillMaxHeight().background(if (on) h.btnBg else h.sheet)
                    .semantics { selected = on }
                    .clickable(role = Role.Tab) { if (!on) pick(k) }
                    .heightIn(min = 44.dp).padding(horizontal = 8.dp, vertical = 8.dp),
                contentAlignment = Alignment.Center,
            ) { Txt(label, color = if (on) h.btnFg else h.ink2, weight = FontWeight.SemiBold, size = 14.4.sp, align = TextAlign.Center, lineHeight = 18.sp) }
        }
    }
}

/** Photos waiting to be made, each with a button to take it off. */
@Composable
private fun PendingThumbs(pending: List<Pending>, remove: (Int) -> Unit) {
    if (pending.isEmpty()) return
    val h = LocalHues.current
    Spacer(Modifier.height(10.dp))
    Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        pending.forEachIndexed { i, pd ->
            Column(Modifier.width(84.dp)) {
                Box {
                    val bmp = remember(pd) { android.graphics.BitmapFactory.decodeByteArray(pd.bytes, 0, pd.bytes.size, android.graphics.BitmapFactory.Options().apply { inSampleSize = 8 }) }
                    if (bmp != null) Image(bmp.asImageBitmap(), null, Modifier.size(84.dp).clip(RoundedCornerShape(8.dp)).border(1.dp, h.rule, RoundedCornerShape(8.dp)).background(Color.White), contentScale = ContentScale.Fit)
                    Box(
                        Modifier.align(Alignment.TopEnd).size(28.dp).clip(CircleShape).background(h.sheet).border(1.dp, h.rule, CircleShape)
                            .semantics { contentDescription = "Remove " + pd.name }.clickable { remove(i) },
                        contentAlignment = Alignment.Center,
                    ) { Txt("×", size = 15.sp, raw = true) }
                }
                Small(pd.name, raw = true)
            }
        }
    }
}

@Composable
private fun LowshipPage(c: LowshipController, openMeesho: () -> Unit) {
    val p = LocalPlatform.current
    val h = LocalHues.current
    val o by c.opts.collectAsState()
    val pending by c.pending.collectAsState()
    val photos by c.photos.collectAsState()
    val progress by c.progress.collectAsState()
    Column(verticalArrangement = Arrangement.spacedBy(Gap)) {
        Sheet {
            SheetH("Your photo", h3 = true)
            Field("Category (optional)") {
                var q by remember { mutableStateOf(o.category) }
                Inp(o.category, { c.setOpts(o.copy(category = it.trim())) }, placeholder = "For example Kurtis", onChange = { q = it })
                val hits = if (q.isBlank()) emptyList() else CATEGORIES.filter { it.contains(q.trim(), true) && !it.equals(o.category, true) }.take(6)
                if (hits.isNotEmpty()) Row(Modifier.horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    hits.forEach { k -> Chip(k, null, false) { c.setOpts(o.copy(category = k)); q = k } }
                }
                Small("Results are kept per category, and the cheapest versions come first next time.")
            }
            Spacer(Modifier.height(10.dp))
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).border(1.5.dp, h.rule2, RoundedCornerShape(10.dp)).background(h.carbonTint)
                    .clickable { p.pickFor("lowship", arrayOf("image/*")) }.padding(16.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(PbIcons.Image, null, tint = h.carbon, modifier = Modifier.size(26.dp))
                Spacer(Modifier.height(4.dp))
                Txt("Add your product photo", weight = FontWeight.SemiBold, color = h.carbon)
                Small("The main photo you upload on Meesho (JPG, PNG or WebP). Up to 10 at once.")
            }
            PendingThumbs(pending) { c.removePending(it) }
            Spacer(Modifier.height(12.dp))
            Field("Look") { Select(LOOKS, o.look, { c.setOpts(o.copy(look = it)) }, raw = true) }
            Spacer(Modifier.height(8.dp))
            Field("How many versions") { Seg(listOf("quick" to "12", "normal" to "24", "deep" to "40"), o.level, { c.setOpts(o.copy(level = it)) }) }
            Spacer(Modifier.height(8.dp))
            Field("Shape") { Seg(listOf("photo" to "Same as my photo", "square" to "Square"), o.shape, { c.setOpts(o.copy(shape = it)) }) }
            Spacer(Modifier.height(8.dp))
            Field("White background") {
                Select(listOf("gentle" to "Gentle (white or light products)", "normal" to "Normal", "strong" to "Strong (shadows too)", "off" to "Off (keep my background)"), o.strength, { c.setOpts(o.copy(strength = it)) }, raw = true)
            }
            Spacer(Modifier.height(12.dp))
            Btn(if (progress != null) "Making versions…" else "⚡ Make versions", { c.generate() }, Modifier.fillMaxWidth(), kind = BtnKind.PRI, enabled = pending.isNotEmpty() && progress == null)
            progress?.let { (d, n) ->
                Spacer(Modifier.height(8.dp))
                // n is 0 for a moment while the photo engine starts
                if (n > 0) Small("Made $d of $n versions…", raw = true)
                Bar(if (n > 0) d.toFloat() / n else 0f, h.pos)
            }
        }
        if (photos.isNotEmpty()) MeeshoShippingCard(c, openMeesho)
        Details("Check the shipping by hand instead", "ls-how", open = false) {
            listOf(
                "Make the versions here, then tap \"Save all to gallery\".",
                "In the Meesho Supplier app or supplier.meesho.com, open Catalog Upload → Add Single Catalog and pick your category.",
                "Upload a version as the main photo. Meesho shows the shipping charge. Type it under that version here.",
                "Do the same for a few versions. PakkaBill marks the cheapest and can make 12 more like it.",
            ).forEachIndexed { i, s -> Row(Modifier.padding(vertical = 3.dp)) { Txt("${i + 1}.", modifier = Modifier.width(24.dp), weight = FontWeight.SemiBold, raw = true); Txt(s, size = 15.sp) } }
        }
        photos.forEach { ph -> PhotoCard(ph, c) }
    }
}

@Composable
private fun PhotoCard(ph: PhotoView, c: LowshipController) {
    val p = LocalPlatform.current
    val h = LocalHues.current
    Sheet {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Image(ph.thumb.asImageBitmap(), null, Modifier.size(56.dp).clip(RoundedCornerShape(8.dp)).background(Color.White), contentScale = ContentScale.Fit)
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) {
                Txt(ph.name, weight = FontWeight.SemiBold, raw = true, maxLines = 1)
                Small(
                    "${ph.versions.size} versions. " + if (ph.plain) "Plain background found: product sizes and studio backgrounds are included." + (ph.fill?.let { " Your product fills ${Math.round(it * 100)}% of the photo." } ?: "")
                    else "Busy background: versions keep your background.",
                    raw = true,
                )
            }
            Box(Modifier.size(34.dp).clip(CircleShape).clickable { c.remove(ph.id) }, contentAlignment = Alignment.Center) { Icon(PbIcons.Close, "Remove", tint = h.ink3, modifier = Modifier.size(18.dp)) }
        }
        ph.sum?.let { s ->
            Spacer(Modifier.height(10.dp))
            Note(NoteKind.INFO) {
                Txt("Cheapest ₹${fmt(s.low)} · " + ph.versions.filter { it.key in s.best }.joinToString(", ") { it.label }, weight = FontWeight.SemiBold, raw = true)
                val own = s.own
                if (own != null) Small("Your photo ₹${fmt(own)}" + if ((s.save ?: 0.0) > 0) " · you save ₹${fmt(s.save!!)} on every order" else "", raw = true)
                Btn("✨ Try 12 more like the cheapest", { c.more(ph.id) }, small = true)
            }
        }
        Spacer(Modifier.height(10.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Btn("Save all to gallery", { p.saveImages(c.files(ph.id)) }, Modifier.weight(1f), small = true)
            ph.sum?.let { s -> Btn("Save cheapest", { c.file(ph.id, s.best.first())?.let { p.saveImages(listOf(it)) } }, Modifier.weight(1f), small = true, kind = BtnKind.PRI) }
        }
        Spacer(Modifier.height(10.dp))
        // cheapest first once shipping is typed, the seller's own photo first before that
        val order = ph.versions.sortedWith(compareBy<VersionView> { ph.ship[it.key] ?: Double.MAX_VALUE }.thenBy { if (it.key == "orig") 0 else 1 })
        order.chunked(2).forEach { pair ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
                pair.forEach { v -> VersionCard(ph, v, c, Modifier.weight(1f)) }
                if (pair.size == 1) Spacer(Modifier.weight(1f))
            }
        }
    }
}

private fun fmt(v: Double) = if (v == Math.rint(v)) v.toLong().toString() else String.format(java.util.Locale.ENGLISH, "%.2f", v)

@Composable
private fun VersionCard(ph: PhotoView, v: VersionView, c: LowshipController, modifier: Modifier) {
    val p = LocalPlatform.current
    val h = LocalHues.current
    val cheapest = ph.sum?.best?.contains(v.key) == true
    Column(
        modifier.clip(RoundedCornerShape(10.dp)).border(if (cheapest) 2.dp else 1.dp, if (cheapest) h.pos else h.rule, RoundedCornerShape(10.dp)).background(h.sheet).padding(8.dp),
    ) {
        Box {
            Image(v.thumb.asImageBitmap(), v.label, Modifier.fillMaxWidth().aspectRatio(1f).clip(RoundedCornerShape(10.dp)).background(Color.White), contentScale = ContentScale.Fit)
            val tag = when { cheapest -> "Cheapest ✓"; v.key == "orig" -> "Your photo"; v.round > 0 -> "New · round ${v.round + 1}"; else -> null }
            if (tag != null) Box(Modifier.padding(4.dp)) { Tag(tag, if (cheapest) TagKind.GOOD else TagKind.PLAIN, raw = true) }
        }
        Spacer(Modifier.height(6.dp))
        Txt(v.label, size = 13.sp, weight = FontWeight.SemiBold, maxLines = 2, raw = true, lineHeight = 16.sp)
        val kb = if (v.bytes >= 1024 * 1024) String.format(java.util.Locale.ENGLISH, "%.1f MB", v.bytes / 1048576.0) else "${v.bytes / 1024} KB"
        Small("${v.w}×${v.h} · $kb" + (v.fillNow?.let { " · fills ${Math.round(it * 100)}%" } ?: ""), raw = true)
        v.notes.forEach { n -> Small(n.text, color = if (n.bad) h.neg else h.ink3, raw = true) }
        Spacer(Modifier.height(4.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Txt("₹", modifier = Modifier.padding(end = 4.dp), raw = true)
            Box(Modifier.weight(1f)) {
                Inp(ph.ship[v.key]?.let { fmt(it) } ?: "", { t -> c.setShip(ph.id, v.key, t.trim().toDoubleOrNull()) }, placeholder = "Shipping", keyboard = KeyboardType.Number, small = true, money = true)
            }
        }
        if (v.key in ph.live) Small("✓ Meesho's own price", color = h.pos)
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Btn("Save", { c.file(ph.id, v.key)?.let { p.saveImages(listOf(it)) } }, Modifier.weight(1f), small = true)
            Btn("Share", { c.file(ph.id, v.key)?.let { (n, b) -> p.shareFile(n, "image/jpeg", b) } }, Modifier.weight(1f), small = true)
        }
    }
}

// Meesho prices every version itself: the website's shipping check, in Meesho's page in the app
@Composable
private fun MeeshoShippingCard(c: LowshipController, openMeesho: () -> Unit) {
    val h = LocalHues.current
    val live by c.live.collectAsState()
    val o by c.opts.collectAsState()
    Sheet {
        SheetH("Meesho's real shipping", h3 = true)
        Txt("Meesho prices every version for you: PakkaBill opens Meesho's catalogue upload here, with your own login. Pick ${if (o.category.isBlank()) "your category" else "\"" + o.category + "\""} in Add Single Catalog and upload your own photo once; Meesho's shipping for every version then fills in below by itself.", size = 15.sp, color = h.ink2)
        Spacer(Modifier.height(10.dp))
        Btn("Get Meesho's real shipping", openMeesho, Modifier.fillMaxWidth(), kind = BtnKind.PRI)
        live?.let { l ->
            Spacer(Modifier.height(8.dp))
            val lens = l.lens
            Small(
                (if (lens?.learned == true) "Learned: Meesho priced your photo at ₹" + (lens.ship?.let { fmt(it) } ?: "") + ". " else "") +
                    "Meesho priced ${l.priced} of ${l.sent} versions.",
                raw = true, color = if (l.sent > 0 && l.priced >= l.sent) h.pos else h.ink3,
            )
        }
        Small("Like the website's shipping bookmark, it watches Meesho's own requests in that page to learn how Meesho prices your photo, then asks Meesho the same way for each version. It never submits a catalogue.", Modifier.padding(top = 6.dp))
    }
}

/* ---------------- Fit every platform ---------------- */

private val STRENGTHS = listOf("gentle" to "Gentle (white or light products)", "normal" to "Normal", "strong" to "Strong (shadows, uneven light)")

/** What the photo's background is like, in a few words (lowship.js bgText). */
private fun bgText(ph: FitPhotoView) = when {
    ph.white == "pure" -> "pure white background"
    ph.white == "near" -> "almost white background"
    ph.cutOk -> "plain background"
    else -> "busy background"
}

/**
 * "Fit every platform" (lowship.js fitHtml): the platforms the seller sells on, their photos, and a
 * version of each photo for each platform, checked against its rules.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun FitPage(f: FitController) {
    val p = LocalPlatform.current
    val h = LocalHues.current
    val rules by f.rules.collectAsState()
    val plats by f.plats.collectAsState()
    val strength by f.strength.collectAsState()
    val pending by f.pending.collectAsState()
    val photos by f.photos.collectAsState()
    val progress by f.progress.collectAsState()
    Column(verticalArrangement = Arrangement.spacedBy(Gap)) {
        Sheet {
            SheetH("Photos that fit every platform", h3 = true)
            Txt("Every platform has its own rules for the main photo: size, shape, background and file weight. Add your photo once: PakkaBill checks it against each platform you sell on and makes a version that fits each one, on your phone.", size = 15.sp, color = h.ink2)
            Spacer(Modifier.height(12.dp))
            Row(verticalAlignment = Alignment.Bottom) {
                Txt("Where you sell", Modifier.weight(1f), size = 15.sp, weight = FontWeight.SemiBold)
                Small("Choose one or more")
            }
            Spacer(Modifier.height(6.dp))
            FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                rules.forEach { r -> PlatPick(r, r.key in plats) { f.toggle(r.key) } }
            }
            Spacer(Modifier.height(12.dp))
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp)).border(1.5.dp, h.rule2, RoundedCornerShape(10.dp)).background(h.carbonTint)
                    .clickable { p.pickFor("fit", arrayOf("image/*")) }.padding(16.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(PbIcons.Image, null, tint = h.carbon, modifier = Modifier.size(26.dp))
                Spacer(Modifier.height(4.dp))
                Txt("Upload photos", weight = FontWeight.SemiBold, color = h.carbon)
                Txt("Up to 10 product photos. On a plain, light background PakkaBill can cut the product out and make the background pure white.", size = 14.sp, color = h.ink3, align = TextAlign.Center)
            }
            PendingThumbs(pending) { f.removePending(it) }
            Spacer(Modifier.height(12.dp))
            Field("Background cut-out") { Select(STRENGTHS, strength, { f.setStrength(it) }) }
            Spacer(Modifier.height(12.dp))
            val busy = progress
            Btn(
                if (busy != null) "Making photos… ${minOf(busy.first + 1, busy.second)} of ${busy.second}" else "✨ Make photos", { f.make() }, Modifier.fillMaxWidth(),
                kind = BtnKind.PRI, enabled = pending.isNotEmpty() && plats.isNotEmpty() && busy == null, raw = busy != null,
            )
            if (plats.isEmpty()) Small("Choose at least one platform above.", Modifier.padding(top = 6.dp))
            busy?.let { (d, n) ->
                Spacer(Modifier.height(8.dp))
                Bar(if (n > 0) d.toFloat() / n else 0f, h.pos)
            }
        }
        if (photos.isNotEmpty()) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                H2("Your photos", Modifier.weight(1f))
                Btn("Save all", { p.saveImages(f.files()) }, small = true)
                Spacer(Modifier.width(8.dp))
                Btn("Clear", { f.clear() }, small = true)
            }
            photos.forEach { ph -> FitCard(ph, rules, plats, f) }
        }
        Details("Each platform's photo rules", "fit-rules", open = false) {
            rules.forEach { r ->
                Column(Modifier.padding(vertical = 8.dp)) {
                    Txt(r.name + (r.also?.let { " ($it)" } ?: ""), weight = FontWeight.Bold, raw = true)
                    Txt(r.rule, size = 15.sp, color = h.ink2, raw = true)
                    Small(ShipFit.makes(r), raw = true)
                }
            }
            Small("From each platform's public seller guides and seller-tool documentation, checked December 2026. Rules change and can differ by category: if a platform refuses a photo, its message says why. This is for the main photo; the other photos of a listing (back, details, in use) can show more.", Modifier.padding(top = 6.dp))
        }
    }
}

/** A platform to make photos for: its name, and its shape and background under it. */
@Composable
private fun PlatPick(r: FitRule, on: Boolean, onClick: () -> Unit) {
    val h = LocalHues.current
    Column(
        Modifier.clip(CtlShape).background(if (on) h.carbonSoft else h.sheet).border(if (on) 2.dp else 1.dp, if (on) h.carbon else h.rule2, CtlShape)
            .toggleable(value = on, role = Role.Checkbox, onValueChange = { onClick() })
            .heightIn(min = 48.dp).padding(horizontal = 12.dp, vertical = 7.dp),
    ) {
        Txt((if (on) "✓ " else "") + r.name, size = 15.sp, weight = FontWeight.Bold, color = if (on) h.ink else h.ink2, raw = true, maxLines = 1)
        Txt(ShipFit.brief(r), size = 12.5.sp, color = h.ink3, raw = true, maxLines = 1)
    }
}

/** One photo made: what it is like, and its version for each platform chosen (lowship.js fitPhotoHtml). */
@Composable
private fun FitCard(ph: FitPhotoView, rules: List<FitRule>, plats: List<String>, f: FitController) {
    val p = LocalPlatform.current
    val h = LocalHues.current
    val keys = plats.filter { it in ph.out }
    Sheet {
        Row(verticalAlignment = Alignment.Top) {
            Image(ph.thumb.asImageBitmap(), null, Modifier.size(56.dp).clip(RoundedCornerShape(8.dp)).background(Color.White), contentScale = ContentScale.Fit)
            Spacer(Modifier.width(10.dp))
            Column(Modifier.weight(1f)) {
                Txt(ph.name, weight = FontWeight.SemiBold, raw = true, maxLines = 1)
                Small(
                    "Your photo: ${ph.w}×${ph.h} · ${ShipFit.sizeText(ph.bytes.toLong())} · ${bgText(ph)}" +
                        (ph.fill?.takeIf { ph.cutOk }?.let { " · product fills ${Math.round(it * 100)}%" } ?: ""),
                    raw = true,
                )
                if (!ph.cutOk) Small("The background is not plain, so it stays as it is. For a pure white background, take the photo on a plain, light background.", color = h.warn)
            }
            Box(Modifier.size(40.dp).clip(CircleShape).clickable { f.remove(ph.id) }, contentAlignment = Alignment.Center) { Icon(PbIcons.Close, "Remove", tint = h.ink3, modifier = Modifier.size(18.dp)) }
        }
        Spacer(Modifier.height(10.dp))
        if (keys.isEmpty()) Small("Choose where you sell above to make this photo for it.")
        keys.chunked(2).forEach { pair ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(bottom = 8.dp)) {
                pair.forEach { k ->
                    val r = rules.firstOrNull { it.key == k }
                    val o = ph.out[k]
                    if (r != null && o != null) FitTile(ph, r, o, f, Modifier.weight(1f)) else Spacer(Modifier.weight(1f))
                }
                if (pair.size == 1) Spacer(Modifier.weight(1f))
            }
        }
        if (keys.size > 1) Btn("Save all ${keys.size} to gallery", { p.saveImages(f.files(ph.id)) }, Modifier.fillMaxWidth(), small = true, raw = true)
    }
}

/** A few words under a version, smaller than [Small] so the tiles stay short. */
@Composable
private fun Tiny(s: String, color: Color, raw: Boolean = true) = Txt(s, size = 13.sp, color = color, raw = raw, lineHeight = 17.sp)

/** One platform's version of a photo: the picture, its size and weight, and what its rules say (lowship.js fitTile). */
@Composable
private fun FitTile(ph: FitPhotoView, r: FitRule, o: FitOut, f: FitController, modifier: Modifier) {
    val p = LocalPlatform.current
    val h = LocalHues.current
    val bad = o.bad
    Column(
        modifier.clip(RoundedCornerShape(10.dp)).border(if (bad) 2.dp else 1.dp, if (bad) h.neg else h.rule, RoundedCornerShape(10.dp)).background(h.sheet).padding(8.dp),
    ) {
        Image(
            o.thumb.asImageBitmap(), ph.name + ", made for " + r.name,
            Modifier.fillMaxWidth().aspectRatio(r.w.toFloat() / r.h).clip(RoundedCornerShape(8.dp)).background(Color.White), contentScale = ContentScale.Fit,
        )
        Spacer(Modifier.height(6.dp))
        Txt(r.name, size = 14.sp, weight = FontWeight.Bold, raw = true, maxLines = 2, lineHeight = 17.sp)
        Tiny("${o.w}×${o.h} · ${ShipFit.sizeText(o.jpeg.size.toLong())} " + if (bad) "⚠" else "✓", if (bad) h.neg else h.ink3)
        if (o.notes.isEmpty()) Tiny("✓ Fits the rules for " + r.whoName, h.pos)
        else o.notes.forEach { n -> Tiny((if (n.bad) "⚠ " else "ⓘ ") + n.text, if (n.bad) h.neg else h.ink3) }
        when (o.mode) {
            "trim" -> Tiny("Edges trimmed a little to fit the shape.", h.ink3, raw = false)
            "space" -> Tiny("Plain space added round your photo to fit the shape.", h.ink3, raw = false)
        }
        if (o.mine.isEmpty()) Tiny("Your photo as it is fits too.", h.ink3, raw = false)
        else Tiny("Your photo as it is: " + o.mine.joinToString("; ") { (if (it.bad) "⚠ " else "") + it.text }, h.ink3)
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            Btn("Save", { f.file(ph.id, r.key)?.let { p.saveImages(listOf(it)) } }, Modifier.weight(1f), small = true)
            Btn("Share", { f.file(ph.id, r.key)?.let { (n, b) -> p.shareFile(n, "image/jpeg", b) } }, Modifier.weight(1f), small = true)
        }
    }
}
