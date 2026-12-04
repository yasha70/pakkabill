package com.pakkabill.app.ui.tools

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.DialogProperties
import com.pakkabill.app.gstr1.G1Ask
import com.pakkabill.app.gstr1.Gstr1Controller
import com.pakkabill.app.ui.Cell
import com.pakkabill.app.ui.Col
import com.pakkabill.app.ui.Field
import com.pakkabill.app.ui.Inp
import com.pakkabill.app.ui.LocalHues
import com.pakkabill.app.ui.Note
import com.pakkabill.app.ui.NoteKind
import com.pakkabill.app.ui.NoteText
import com.pakkabill.app.ui.Select
import com.pakkabill.app.ui.Small
import com.pakkabill.app.ui.Table
import com.pakkabill.app.ui.Txt
import com.pakkabill.app.ui.t
import com.pakkabill.core.gstr1.G1Map
import com.pakkabill.core.gstr1.MapView
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.abs
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/** GST rates a whole file can have (gstr1map.js RATES). */
private val RATES = listOf(0.0, 0.25, 3.0, 5.0, 12.0, 18.0, 28.0, 40.0)
private fun rateKey(r: Double) = if (r % 1.0 == 0.0) r.toLong().toString() else r.toString()
private val KIND_LABEL = listOf("sale" to "Sale", "return" to "Return", "skip" to "Leave out")
private fun inr(v: Double) = (if (v < 0) "−₹" else "₹") + com.pakkabill.app.bill.BillPdf.amt(abs(v))
private fun rows(n: Int) = if (n == 1) "1 row" else "$n rows"
private fun platformHint(source: String) = when {
    source == "website" -> "Your own sales: no operator, never in Table 14."
    source.isNotBlank() -> "Sales through an operator that collects TCS (Table 14)."
    else -> "Where these sales were made."
}

/**
 * GSTR-1's "Read {file}" (the website's column picker, gstr1map.js pbG1Map): a sales report that is
 * none of the known ones (Myntra, AJIO, JioMart, Snapdeal, Nykaa, Shopify, the seller's own sheet...).
 * The seller names the platform and checks which column holds what (most are guessed from their
 * names), what each value of the type or status column means, and sees what will be read. The choice
 * is kept for files with the same columns. Back or Cancel leaves the file out.
 */
@Composable
fun G1ColumnPicker(c: Gstr1Controller, ask: G1Ask) {
    val h = LocalHues.current
    val scope = rememberCoroutineScope()
    var sheet by remember(ask) { mutableIntStateOf(0) }
    // the seller's choice so far; null: the one kept for these columns, else the guess
    var m by remember(ask) { mutableStateOf<G1Map?>(null) }
    var ver by remember(ask) { mutableIntStateOf(0) }
    var shown by remember(ask) { mutableIntStateOf(-1) }
    var v by remember(ask) { mutableStateOf<MapView?>(null) }
    var err by remember(ask) { mutableStateOf<String?>(null) }
    var reading by remember(ask) { mutableStateOf(false) }
    LaunchedEffect(ask, ver) {
        val k = ver
        v = c.mapView(ask.id, sheet, m)
        shown = k
    }
    // a change starts from the choice as last shown (with the type values' meanings filled in), or from
    // one made since that is not shown yet, so quick changes in a row all count
    fun change(f: (G1Map) -> G1Map) { val base = if (shown == ver) v?.map else m; m = f(base ?: return); ver++; err = null }
    fun setHsn(s: String) {
        val want = s.filter(Char::isDigit).take(8).ifBlank { null }
        if (want != (if (shown == ver) v?.map else m)?.fixed?.hsn) change { it.copy(fixed = it.fixed.copy(hsn = want)) }
    }
    // the HSN as it is typed: used once the seller stops typing (the preview then shows it); "Read" waits for it
    var hsnTyped by remember(ask) { mutableStateOf<String?>(null) }
    LaunchedEffect(hsnTyped) {
        val s = hsnTyped ?: return@LaunchedEffect
        delay(400)
        setHsn(s)
        hsnTyped = null
    }
    fun pickCol(k: String, i: Int) = change { mm ->
        // a column holds one thing: choosing it here takes it away from another field
        val cols = mm.cols.mapValues { (x, j) -> if (x != k && i >= 0 && j == i) -1 else j } + (k to i)
        mm.copy(cols = cols, kinds = if (k == "type") emptyMap() else mm.kinds)
    }
    val cancel = { c.skipAsk(ask.id, v?.sig ?: ask.sig) }
    val cur = v
    val ready = cur != null && shown == ver && cur.problems.isEmpty() && !reading && hsnTyped == null

    AlertDialog(
        // the back key cancels; a tap beside the box does nothing (the choices would be lost)
        onDismissRequest = { cancel() },
        properties = DialogProperties(dismissOnClickOutside = false),
        title = { Txt(t("Read") + " " + ask.name, size = 20.sp, weight = FontWeight.Bold, head = true, raw = true, maxLines = 3) },
        text = {
            Column(Modifier.verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Small("This is not a Meesho, Amazon or Flipkart GST report, so tell PakkaBill once which column holds what. Most are already picked from their names; check them. Files with the same columns are read the same way next time.")
                if (cur == null) {
                    if (shown >= 0) Note(NoteKind.BAD) { NoteText("This file is no longer waiting. Add it again.") } else Small("Reading the columns…")
                    return@Column
                }
                Field("Platform *") {
                    Select(listOf("" to t("Choose…")) + cur.platforms.map { it.key to it.name }, cur.map.source, { s -> change { it.copy(source = s) } }, raw = true)
                    Small(platformHint(cur.map.source))
                }
                if (cur.sheets.size > 1) {
                    Field("Sheet") {
                        Select(cur.sheets.mapIndexed { i, s -> "$i" to "${s.name} (${rows(s.rows)})" }, "${cur.sheet}", { s -> sheet = s.toIntOrNull() ?: 0; m = null; ver++; err = null }, raw = true)
                    }
                } else {
                    cur.sheets.firstOrNull()?.let { s -> Small("${rows(s.rows)} " + t("on") + " \"${s.name}\", " + t("column names on row") + " ${cur.hi}", raw = true) }
                }

                Section("Columns")
                val named = cur.headers.mapIndexedNotNull { i, x -> if (x.isBlank()) null else "$i" to x }
                cur.fields.forEach { f ->
                    Field(t(f.label) + if (f.need) " *" else "") {
                        Select(listOf("-1" to t(if (f.need) "Choose a column" else "Not in this file")) + named, "${cur.map.cols[f.k] ?: -1}", { s -> pickCol(f.k, s.toIntOrNull() ?: -1) }, raw = true)
                        when (f.k) {
                            "rate" -> Select(
                                listOf("" to t("or every row is…")) + RATES.map { rateKey(it) to "${rateKey(it)}%" },
                                cur.map.fixed.rate?.let { r -> RATES.firstOrNull { abs(it - r) < 1e-9 }?.let(::rateKey) } ?: "",
                                { s -> change { it.copy(fixed = it.fixed.copy(rate = s.toDoubleOrNull())) } }, raw = true, small = true,
                            )
                            "hsn" -> Inp(
                                cur.map.fixed.hsn.orEmpty(), { s -> hsnTyped = null; setHsn(s) }, onChange = { hsnTyped = it },
                                placeholder = "or one HSN for all", keyboard = KeyboardType.Number, small = true,
                            )
                            "date" -> {
                                val now = YearMonth.now()
                                val months = (0..23).map { now.minusMonths(it.toLong()).toString() }
                                Select(
                                    listOf("" to t("or the month every row is for")) + months.map { it to monthName(it) },
                                    cur.map.fixed.month.orEmpty(), { s -> change { it.copy(fixed = it.fixed.copy(month = s.ifBlank { null })) } }, raw = true, small = true,
                                )
                            }
                        }
                    }
                }

                if (cur.kindsNote.isNotBlank()) Note(NoteKind.BAD) { NoteText(cur.kindsNote, raw = true) }
                else if (cur.kinds.isNotEmpty()) {
                    Section(t("What each") + " " + cur.typeName + " " + t("means"), raw = true)
                    cur.kinds.forEach { k ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Txt(k.label, size = 15.sp, weight = FontWeight.SemiBold, raw = true, maxLines = 2)
                                Small(rows(k.n) + if (k.neg > 0) ", ${k.neg} " + t("with minus amounts") else "", raw = true)
                            }
                            Spacer(Modifier.width(8.dp))
                            Select(KIND_LABEL.map { (x, l) -> x to t(l) }, k.kind, { s -> change { it.copy(kinds = it.kinds + (k.v to s)) } }, Modifier.width(132.dp), raw = true, small = true)
                        }
                    }
                }

                Section("What will be read")
                val p = cur.preview
                when {
                    cur.problems.isNotEmpty() -> Note(NoteKind.BAD) { cur.problems.forEach { NoteText("• $it", raw = true) } }
                    p == null || p.empty -> Note(NoteKind.BAD) { NoteText("No row has an amount with these columns. Check the amount columns.") }
                    else -> {
                        Note(NoteKind.INFO) {
                            NoteText(
                                (if (p.sales.n == 1) "1 sale" else "${p.sales.n} sales") + " ${inr(p.sales.taxable)} taxable, GST ${inr(p.sales.tax)} · " +
                                    (if (p.returns.n == 1) "1 return" else "${p.returns.n} returns") + " ${inr(p.returns.taxable)}" +
                                    (if (p.b2b > 0) " · ${p.b2b} to businesses (B2B)" else ""),
                                raw = true,
                            )
                            Small(p.months.joinToString(", ") + (if (p.left > 0) " · ${rows(p.left)} left out" else ""), raw = true)
                            if (p.noState > 0) Small("${p.noState} with a state that could not be read", color = h.neg, raw = true)
                        }
                        Table(
                            listOf(Col("Date", 92.dp, false), Col("State", 116.dp, false), Col("Taxable", 92.dp), Col("Rate", 54.dp), Col("GST", 84.dp), Col("HSN", 64.dp, false), Col("Counts as", 84.dp, false)),
                            p.sample.map { r ->
                                listOf(
                                    Cell(r.date), Cell(r.state + if (r.ok) "" else " ⚠", color = if (r.ok) androidx.compose.ui.graphics.Color.Unspecified else h.neg),
                                    Cell(inr(r.taxable)), Cell("${rateKey(r.rate)}%"), Cell(inr(r.tax)), Cell(r.hsn.ifBlank { "—" }), Cell(if (r.ret) "Return" else "Sale"),
                                )
                            },
                        )
                    }
                }
                err?.let { Txt(it, size = 14.sp, color = h.neg, weight = FontWeight.SemiBold, raw = true) }
                Spacer(Modifier.height(2.dp))
            }
        },
        confirmButton = {
            TextButton(
                enabled = ready,
                onClick = {
                    cur?.let { now ->
                        reading = true
                        scope.launch { err = c.readMapped(ask.id, now.sheet, now.map); reading = false }
                    }
                },
            ) { Txt(if (reading) "Reading…" else "Read this file", weight = FontWeight.SemiBold, color = if (ready) h.carbon else h.ink3) }
        },
        dismissButton = { TextButton(onClick = { cancel() }) { Txt("Cancel") } },
    )
}

private fun monthName(m: String) = runCatching { YearMonth.parse(m).format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.ENGLISH)) }.getOrDefault(m)

@Composable
private fun Section(s: String, raw: Boolean = false) =
    Txt(s, Modifier.fillMaxWidth().padding(top = 6.dp), size = 13.sp, weight = FontWeight.Bold, color = LocalHues.current.ink2, upper = true, raw = raw)
