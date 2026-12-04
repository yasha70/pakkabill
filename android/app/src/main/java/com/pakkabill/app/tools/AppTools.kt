package com.pakkabill.app.tools

import android.content.Context
import com.pakkabill.app.autolist.AutoListController
import com.pakkabill.app.data.PrefsKeyValue
import com.pakkabill.app.gstr1.Gstr1Controller
import com.pakkabill.app.labels.CropController
import com.pakkabill.app.labels.LabelsController
import com.pakkabill.app.lens.LensController
import com.pakkabill.app.listing.ListingController
import com.pakkabill.app.lowship.FitController
import com.pakkabill.app.lowship.LowshipController
import com.pakkabill.core.bill.BillData
import java.io.File
import kotlinx.coroutines.CoroutineScope

/**
 * The website's other tools in the app, each made the first time it is opened (so the app starts as
 * fast as before): Labels & packing chart, the Label cropper, GSTR-1, Product photos (fit every platform, low shipping
 * on Meesho), Meesho listing, Meesho Lens and Auto listing.
 */
class AppTools(context: Context, scope: CoroutineScope, bills: () -> BillData) {
    private val app = context.applicationContext
    val labels by lazy { LabelsController(app, scope, PrefsKeyValue(app, "labels")) }
    val cropper by lazy { CropController(app, scope, PrefsKeyValue(app, "crop")) }
    val gstr1 by lazy { Gstr1Controller(scope, PrefsKeyValue(app, "gstr1"), bills) }
    val lowship by lazy { LowshipController(scope, PrefsKeyValue(app, "lowship")) }
    val fit by lazy { FitController(scope, PrefsKeyValue(app, "fit")) }
    val lens by lazy { LensController(scope, PrefsKeyValue(app, "lens")) }
    val autolist by lazy { AutoListController(File(app.filesDir, "autolist"), scope, PrefsKeyValue(app, "autolist")) }
    val listing by lazy { ListingController(File(app.filesDir, "listing"), scope, PrefsKeyValue(app, "listing")) { shopLine(bills()) } }

    /** Files picked for a tool ([com.pakkabill.app.platform.Platform.pickFor]). */
    fun onFiles(tool: String, files: List<Pair<String, ByteArray>>) {
        when (tool) {
            "labels" -> labels.add(files)
            "crop" -> cropper.add(files)
            "gstr1" -> gstr1.add(files)
            "g1check" -> gstr1.check(files)
            "lowship" -> lowship.addPhotos(files)
            "fit" -> fit.addPhotos(files)
            "listing-template" -> files.firstOrNull()?.let { (n, b) -> listing.setTemplate(n, b) }
            "listing-photos" -> listing.addPhotos(files)
            "listing-links" -> files.firstOrNull()?.let { (n, b) -> listing.linksFile(n, b) }
            "autolist-photos" -> autolist.addPhotos(files)
            else -> if (tool.startsWith("autolist-photos:")) autolist.addPhotos(files, toProduct = tool.substringAfter(':'))
        }
    }

    /** The shop's name and address on one line, for Meesho's manufacturer field (listing.js readShop). */
    private fun shopLine(b: BillData): String {
        val biz = b.business
        if (biz.name.isBlank()) return ""
        val addr = biz.address.split(Regex("\\s*\n\\s*")).map { it.trim() }.filter { it.isNotEmpty() }.joinToString(", ")
        return listOf(biz.name.trim(), addr).filter { it.isNotEmpty() }.joinToString(", ")
    }
}
