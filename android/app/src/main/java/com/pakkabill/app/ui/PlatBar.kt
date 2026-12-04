package com.pakkabill.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.pakkabill.app.pnl.PnlUi
import com.pakkabill.core.Report
import com.pakkabill.core.Sel

/**
 * "All platforms" and each platform in the seller's files, above the P&L, Reconcile and Costs
 * (pnl.html platBar): one platform's numbers alone, or all of them together. Only when the files
 * have two platforms or more.
 */
fun LazyListScope.platBar(ui: PnlUi, go: Go) {
    val r = ui.report ?: return
    if (!ui.hasData || r.empty || r.plats.size < 2) return
    item("platbar") { PlatBar(r, ui.state.sel, go) }
}

@Composable
private fun PlatBar(r: Report, sel: Sel, go: Go) {
    val h = LocalHues.current
    Row(
        Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(top = 6.dp, bottom = 8.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        (listOf("" to t("All platforms")) + r.plats.map { it.k to it.name }).forEach { (k, name) ->
            val on = r.pl == k
            Box(
                Modifier.clip(CircleShape).background(if (on) h.carbon else h.sheet).border(1.5.dp, if (on) h.carbon else h.rule2, CircleShape)
                    .semantics { selected = on }
                    .clickable(role = Role.Tab) { if (!on) go.select(sel.copy(pl = k.ifEmpty { null })) }
                    .heightIn(min = 44.dp).padding(horizontal = 18.dp),
                contentAlignment = Alignment.Center,
            ) { Txt(name, size = 15.sp, weight = FontWeight.Bold, color = if (on) h.carbonInk else h.ink, raw = true, maxLines = 1) }
        }
    }
}
