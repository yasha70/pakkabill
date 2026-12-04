package com.pakkabill.app.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.DialogProperties
import com.pakkabill.core.ColAsk

/** The columns "Which columns are which?" asks for, in the website's order (pnl.html MAP_FIELDS): key, label, needed. */
private val FIELDS = listOf(
    Triple("id", "Order number", true), Triple("pd", "Payment date", true), Triple("f", "Amount paid to you", false),
    Triple("s", "Sale amount", false), Triple("r", "Refund or return amount", false), Triple("sku", "SKU", false),
    Triple("pn", "Product name", false), Triple("q", "Quantity", false), Triple("od", "Order date", false),
    Triple("st", "Order status", false), Triple("g", "GST rate (%)", false),
)

/** Platforms a file's name often gives away (pnl.html KNOWN). */
private val NAMES = listOf(
    "myntra" to "Myntra", "ajio" to "Ajio", "jiomart" to "JioMart", "nykaa" to "Nykaa", "snapdeal" to "Snapdeal", "glowroad" to "GlowRoad",
    "limeroad" to "LimeRoad", "tatacliq" to "Tata CLiQ", "woocommerce" to "WooCommerce", "dukaan" to "Dukaan", "instamojo" to "Instamojo",
    "citymall" to "CityMall", "firstcry" to "FirstCry", "pepperfry" to "Pepperfry", "shopsy" to "Shopsy", "blinkit" to "Blinkit",
    "zepto" to "Zepto", "bigbasket" to "BigBasket", "indiamart" to "IndiaMART", "ondc" to "ONDC",
)

/** The platform a file's name gives away ("Myntra_settlement_Sep.xlsx": Myntra), or "". */
fun platformFromFileName(file: String): String {
    val low = file.lowercase().replace(Regex("[^a-z]"), "")
    return NAMES.firstOrNull { low.contains(it.first) }?.second ?: ""
}

/**
 * "Which columns are which?" (pnl.html pickColumns): a report of a layout PakkaBill does not know yet
 * (Myntra, Ajio, JioMart, the seller's own website...). The seller names the platform and picks the
 * columns once; files with the same headings are then read by themselves. [onRead] gives what is
 * wrong with the answer (the dialog stays open) or null; [onSkip] leaves the file out.
 */
@Composable
fun ColumnPicker(ask: ColAsk, onRead: (String, Map<String, Int>) -> String?, onSkip: () -> Unit) {
    val h = LocalHues.current
    val g = ask.guess
    var name by remember(ask) { mutableStateOf(platformFromFileName(ask.file.name)) }
    val cols = remember(ask) { mutableStateMapOf<String, Int>().apply { FIELDS.forEach { (k) -> put(k, g.cols[k]?.takeIf { it >= 0 } ?: -1) } } }
    var err by remember(ask) { mutableStateOf<String?>(null) }
    val none = t("(none)")
    // each heading with the first value under it, so the seller sees which is which
    val opts = remember(ask, none) {
        listOf("-1" to none) + g.head.mapIndexedNotNull { j, x ->
            if (x.isBlank()) null else {
                val e = g.ex.getOrElse(j) { "" }.trim().let { if (it.length > 18) it.take(17) + "…" else it }
                "$j" to (x + if (e.isNotEmpty()) " ($e)" else "")
            }
        }
    }
    AlertDialog(
        // the back key is "Not now"; a tap beside the box does nothing (the picks would be lost)
        onDismissRequest = onSkip,
        properties = DialogProperties(dismissOnClickOutside = false),
        title = { H2("Which columns are which?") },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Small(t("PakkaBill does not know this layout yet:") + " " + ask.file.name + t(". Pick the columns once; files with the same headings are then read by themselves."), raw = true)
                Field("Platform name") {
                    Inp(name, { name = it }, onChange = { name = it.take(30) }, placeholder = "For example Myntra, Ajio or my website")
                }
                FIELDS.forEach { (k, label, need) ->
                    Field(if (need) "$label *" else label) { Select(opts, "${cols[k] ?: -1}", { v -> cols[k] = v.toIntOrNull() ?: -1; err = null }, raw = true) }
                }
                Small("Pick the amount paid to you when the file has it: fees, TCS and TDS are then found in the other columns. Without it, the sale amount less refunds is taken as paid; add the platform’s charges in Expenses.")
                err?.let { Txt(it, size = 14.sp, color = h.neg, weight = FontWeight.SemiBold) }
            }
        },
        confirmButton = { TextButton(onClick = { err = onRead(name, cols.toMap()) }) { Txt("Read the file", weight = FontWeight.SemiBold) } },
        dismissButton = { TextButton(onClick = onSkip) { Txt("Not now") } },
    )
}
