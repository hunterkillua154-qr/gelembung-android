import { AndroidFileItem } from '../types/posTypes';

export const PART5_COMPOSE_SCREENS_AND_GUIDE: AndroidFileItem[] = [
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/screens/KasirScreen.kt',
    category: 'Layar Aplikasi',
    description: 'Layar Kasir rapi persis pratinjau: pencarian, grid produk 2 kolom, keranjang & pembayaran lengkap, scan barcode offline, Hold Order, struk teks/PNG/PDF & thermal 58mm',
    content: `package id.kasirzamrud.offline.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import coil.compose.AsyncImage
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import id.kasirzamrud.offline.data.local.entity.CategoryEntity
import id.kasirzamrud.offline.data.local.entity.ProductEntity
import id.kasirzamrud.offline.data.local.entity.StoreSettingsEntity
import id.kasirzamrud.offline.data.local.entity.TransactionWithItems
import id.kasirzamrud.offline.ui.components.AppIcons
import id.kasirzamrud.offline.ui.components.BentoCard
import id.kasirzamrud.offline.ui.components.EmptyStateBento
import id.kasirzamrud.offline.ui.theme.AlertAmber
import id.kasirzamrud.offline.ui.theme.AlertAmberDark
import id.kasirzamrud.offline.ui.theme.ChampagneGold
import id.kasirzamrud.offline.ui.theme.EmeraldPrimary
import id.kasirzamrud.offline.ui.theme.LocalIsDarkTheme
import id.kasirzamrud.offline.ui.theme.MintSoft
import id.kasirzamrud.offline.ui.viewmodel.PosMainState
import id.kasirzamrud.offline.ui.viewmodel.PosViewModel
import id.kasirzamrud.offline.util.ExportAndPrinterHelper
import id.kasirzamrud.offline.util.buildReceiptText
import id.kasirzamrud.offline.util.formatRupiah
import kotlinx.coroutines.launch
import java.util.concurrent.Executors

@Composable
fun KasirScreen(
    viewModel: PosViewModel,
    state: PosMainState,
    bottomPadding: Dp = 112.dp,
    onOpenProduk: () -> Unit = {}
) {
    val cartQtyMap by viewModel.cartQtyMap.collectAsState()
    val context = LocalContext.current
    val isDark = LocalIsDarkTheme.current
    val primaryAccent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error
    val amberColor = if (isDark) AlertAmberDark else AlertAmber
    val isTablet = LocalConfiguration.current.screenWidthDp >= 720
    val listState = rememberLazyListState()
    val scope = rememberCoroutineScope()
    val categoryNameMap = remember(state.categories) {
        state.categories.associate { it.id to it.name }
    }

    var searchQuery by remember { mutableStateOf("") }
    var selectedCategoryId by remember { mutableStateOf("semua") }
    var showScanner by remember { mutableStateOf(false) }
    var manualBarcode by remember { mutableStateOf("") }
    var showHoldDialog by remember { mutableStateOf(false) }

    val cameraLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) showScanner = true
        else viewModel.showMessage("Izin kamera ditolak. Gunakan input barcode manual.")
    }

    val filteredProducts = remember(state.products, searchQuery, selectedCategoryId) {
        val q = searchQuery.trim().lowercase()
        state.products.filter { p ->
            val matchCat = selectedCategoryId == "semua" || p.categoryId == selectedCategoryId
            val matchQuery = q.isEmpty() || p.name.lowercase().contains(q) || p.barcode.lowercase().contains(q)
            matchCat && matchQuery
        }
    }

    val onOpenScanner: () -> Unit = {
        val granted = ContextCompat.checkSelfPermission(
            context, Manifest.permission.CAMERA
        ) == PackageManager.PERMISSION_GRANTED
        if (granted) showScanner = true else cameraLauncher.launch(Manifest.permission.CAMERA)
    }

    if (isTablet) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(start = 16.dp, end = 16.dp, top = 12.dp, bottom = bottomPadding),
            horizontalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Column(
                modifier = Modifier.weight(1.25f).fillMaxSize(),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                KasirHeaderSection(
                    holdCount = state.holdOrders.size,
                    onOpenScanner = onOpenScanner,
                    onOpenHold = { showHoldDialog = true }
                )
                KasirSearchAndCategoryCard(
                    searchQuery = searchQuery,
                    onSearchQueryChange = { searchQuery = it },
                    totalProducts = state.products.size,
                    categories = state.categories,
                    selectedCategoryId = selectedCategoryId,
                    onSelectCategory = { selectedCategoryId = it }
                )
                if (state.products.isEmpty()) {
                    EmptyStateBento(
                        title = "Katalog Produk Masih Kosong",
                        subtitle = "Tambahkan produk terlebih dahulu di menu Produk.",
                        actionLabel = "Tambah Produk Pertama",
                        onAction = onOpenProduk
                    )
                } else {
                    LazyVerticalGrid(
                        columns = GridCells.Adaptive(minSize = 152.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        items(filteredProducts, key = { it.id }) { p ->
                            val catName = categoryNameMap[p.categoryId] ?: "Umum"
                            KasirProductGridCard(
                                product = p,
                                categoryName = catName,
                                inCartQty = cartQtyMap[p.id] ?: 0,
                                primaryAccent = primaryAccent,
                                errorColor = errorColor,
                                amberColor = amberColor,
                                onTap = { viewModel.addToCart(p) }
                            )
                        }
                    }
                }
            }
            Column(
                modifier = Modifier
                    .weight(0.9f)
                    .verticalScroll(rememberScrollState())
            ) {
                KasirCartCard(
                    viewModel = viewModel,
                    settings = state.settings
                )
            }
        }
    } else {
        val productRows = remember(filteredProducts) { filteredProducts.chunked(2) }
        val hasCartItems = cartQtyMap.isNotEmpty()
        val cartItemIndex = 2 + (if (hasCartItems) 1 else 0) + maxOf(1, productRows.size)

        LazyColumn(
            state = listState,
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 12.dp, bottom = bottomPadding),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                KasirHeaderSection(
                    holdCount = state.holdOrders.size,
                    onOpenScanner = onOpenScanner,
                    onOpenHold = { showHoldDialog = true }
                )
            }

            if (state.products.isEmpty()) {
                item {
                    EmptyStateBento(
                        title = "Katalog Produk Masih Kosong",
                        subtitle = "Tambahkan produk jualan Anda di menu Produk sebelum mencatat transaksi.",
                        actionLabel = "Tambah Produk Pertama",
                        onAction = onOpenProduk
                    )
                }
            } else {
                item {
                    KasirSearchAndCategoryCard(
                        searchQuery = searchQuery,
                        onSearchQueryChange = { searchQuery = it },
                        totalProducts = state.products.size,
                        categories = state.categories,
                        selectedCategoryId = selectedCategoryId,
                        onSelectCategory = { selectedCategoryId = it }
                    )
                }

                if (hasCartItems) {
                    item {
                        KasirQuickCartBar(
                            viewModel = viewModel,
                            settings = state.settings,
                            onScrollToCart = {
                                scope.launch { listState.animateScrollToItem(cartItemIndex) }
                            }
                        )
                    }
                }

                if (filteredProducts.isEmpty()) {
                    item {
                        BentoCard(modifier = Modifier.fillMaxWidth()) {
                            Text(
                                "Tidak ada produk yang cocok dengan pencarian Anda.",
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }
                    }
                } else {
                    items(
                        items = productRows,
                        key = { pair -> pair.first().id },
                        contentType = { "productRow" }
                    ) { pair ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            val first = pair[0]
                            val cat1 = categoryNameMap[first.categoryId] ?: "Umum"
                            Box(modifier = Modifier.weight(1f)) {
                                KasirProductGridCard(
                                    product = first,
                                    categoryName = cat1,
                                    inCartQty = cartQtyMap[first.id] ?: 0,
                                    primaryAccent = primaryAccent,
                                    errorColor = errorColor,
                                    amberColor = amberColor,
                                    onTap = { viewModel.addToCart(first) }
                                )
                            }
                            if (pair.size > 1) {
                                val second = pair[1]
                                val cat2 = categoryNameMap[second.categoryId] ?: "Umum"
                                Box(modifier = Modifier.weight(1f)) {
                                    KasirProductGridCard(
                                        product = second,
                                        categoryName = cat2,
                                        inCartQty = cartQtyMap[second.id] ?: 0,
                                        primaryAccent = primaryAccent,
                                        errorColor = errorColor,
                                        amberColor = amberColor,
                                        onTap = { viewModel.addToCart(second) }
                                    )
                                }
                            } else {
                                Spacer(modifier = Modifier.weight(1f))
                            }
                        }
                    }
                }

                item {
                    KasirCartCard(
                        viewModel = viewModel,
                        settings = state.settings
                    )
                }
            }
        }
    }

    // Dialog Kamera Barcode Offline + Input Manual
    if (showScanner) {
        AlertDialog(
            onDismissRequest = { showScanner = false },
            shape = RoundedCornerShape(24.dp),
            title = { Text("Scan Barcode Produk (Offline)") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    OfflineBarcodeCameraView(
                        onDetected = { code ->
                            showScanner = false
                            viewModel.scanBarcodeAndAdd(code)
                        }
                    )
                    Text(
                        "Arahkan kamera ke barcode atau ketik kode barcode di bawah:",
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant
                    )
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        OutlinedTextField(
                            value = manualBarcode,
                            onValueChange = { manualBarcode = it },
                            placeholder = { Text("Kode barcode") },
                            singleLine = true,
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.weight(1f)
                        )
                        Button(
                            onClick = {
                                if (manualBarcode.isNotBlank()) {
                                    viewModel.scanBarcodeAndAdd(manualBarcode)
                                    manualBarcode = ""
                                    showScanner = false
                                }
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                            shape = RoundedCornerShape(14.dp)
                        ) {
                            Text("Cari", color = Color.White)
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showScanner = false }) { Text("Tutup") }
            }
        )
    }

    // Dialog Hold Order
    if (showHoldDialog) {
        AlertDialog(
            onDismissRequest = { showHoldDialog = false },
            shape = RoundedCornerShape(24.dp),
            title = { Text("Pesanan Disimpan Sementara") },
            text = {
                if (state.holdOrders.isEmpty()) {
                    Text("Belum ada pesanan yang ditahan.")
                } else {
                    LazyColumn(
                        modifier = Modifier.heightIn(max = 320.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        items(state.holdOrders, key = { it.id }) { order ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Text(order.label, modifier = Modifier.weight(1f), fontWeight = FontWeight.SemiBold)
                                TextButton(onClick = {
                                    viewModel.resumeHoldOrder(order)
                                    showHoldDialog = false
                                }) { Text("Lanjutkan") }
                                IconButton(onClick = { viewModel.deleteHoldOrder(order.id) }) {
                                    Icon(Icons.Rounded.Delete, contentDescription = "Hapus", tint = errorColor)
                                }
                            }
                        }
                    }
                }
            },
            confirmButton = { TextButton(onClick = { showHoldDialog = false }) { Text("Tutup") } }
        )
    }

    // Modal Struk Digital terisolasi agar tidak memicu rekomposisi seluruh KasirScreen
    KasirReceiptModalHost(viewModel = viewModel, state = state)
}

@Composable
private fun KasirHeaderSection(
    holdCount: Int,
    onOpenScanner: () -> Unit,
    onOpenHold: () -> Unit
) {
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text("Kasir Penjualan", style = MaterialTheme.typography.headlineMedium)
            Text(
                "Ketuk produk untuk menambahkan ke keranjang belanja",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
        }
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            OutlinedButton(
                onClick = onOpenScanner,
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.5f)),
                modifier = Modifier.weight(1f).height(44.dp)
            ) {
                Icon(AppIcons.QrCodeScanner, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Scan Barcode", maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            OutlinedButton(
                onClick = onOpenHold,
                shape = RoundedCornerShape(16.dp),
                border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.5f)),
                modifier = Modifier.weight(1f).height(44.dp)
            ) {
                Icon(AppIcons.AccessTime, contentDescription = null, tint = ChampagneGold, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(6.dp))
                Text("Tertahan ($holdCount)", maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
        }
    }
}

@Composable
private fun KasirSearchAndCategoryCard(
    searchQuery: String,
    onSearchQueryChange: (String) -> Unit,
    totalProducts: Int,
    categories: List<CategoryEntity>,
    selectedCategoryId: String,
    onSelectCategory: (String) -> Unit
) {
    BentoCard(modifier = Modifier.fillMaxWidth()) {
        OutlinedTextField(
            value = searchQuery,
            onValueChange = onSearchQueryChange,
            placeholder = { Text("Cari nama produk atau ketik barcode...") },
            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
            trailingIcon = {
                if (searchQuery.isNotEmpty()) {
                    IconButton(onClick = { onSearchQueryChange("") }) {
                        Icon(Icons.Rounded.Close, contentDescription = "Hapus")
                    }
                }
            },
            singleLine = true,
            shape = RoundedCornerShape(16.dp),
            modifier = Modifier.fillMaxWidth()
        )
        Spacer(modifier = Modifier.height(10.dp))
        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            item {
                FilterChip(
                    selected = selectedCategoryId == "semua",
                    onClick = { onSelectCategory("semua") },
                    label = { Text("Semua ($totalProducts)") },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = EmeraldPrimary,
                        selectedLabelColor = Color.White
                    )
                )
            }
            items(categories, key = { it.id }) { cat ->
                FilterChip(
                    selected = selectedCategoryId == cat.id,
                    onClick = { onSelectCategory(cat.id) },
                    label = { Text(cat.name) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = EmeraldPrimary,
                        selectedLabelColor = Color.White
                    )
                )
            }
        }
    }
}

@Composable
private fun KasirQuickCartBar(
    viewModel: PosViewModel,
    settings: StoreSettingsEntity,
    onScrollToCart: () -> Unit
) {
    val kasir by viewModel.kasir.collectAsState()
    val totalCartItems = remember(kasir.cart) { kasir.cart.sumOf { it.quantity } }
    val subtotal = remember(kasir.cart) { kasir.cart.sumOf { it.sellPrice * it.quantity } }
    val discInput = kasir.discountInput.toLongOrNull() ?: 0L
    val discountAmount = remember(subtotal, kasir.discountType, discInput) {
        if (subtotal <= 0) 0L
        else if (kasir.discountType == "persen") (subtotal * discInput.coerceIn(0L, 100L)) / 100L
        else discInput.coerceIn(0L, subtotal)
    }
    val afterDiscount = (subtotal - discountAmount).coerceAtLeast(0L)
    val taxAmount = if (settings.taxEnabled) {
        kotlin.math.round(afterDiscount * settings.taxPercent / 100.0).toLong()
    } else 0L
    val totalAmount = afterDiscount + taxAmount

    Button(
        onClick = onScrollToCart,
        shape = RoundedCornerShape(16.dp),
        colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
        modifier = Modifier.fillMaxWidth().height(44.dp)
    ) {
        Text(
            "Lihat Keranjang ($totalCartItems item · \${formatRupiah(totalAmount)}) ↓",
            color = Color.White,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun KasirCartCard(
    viewModel: PosViewModel,
    settings: StoreSettingsEntity
) {
    val kasir by viewModel.kasir.collectAsState()
    val primaryAccent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error
    var expandedNoteProductId by remember { mutableStateOf<String?>(null) }

    val totalCartItems = remember(kasir.cart) { kasir.cart.sumOf { it.quantity } }
    val subtotal = remember(kasir.cart) { kasir.cart.sumOf { it.sellPrice * it.quantity } }
    val discInput = kasir.discountInput.toLongOrNull() ?: 0L
    val discountAmount = remember(subtotal, kasir.discountType, discInput) {
        if (subtotal <= 0) 0L
        else if (kasir.discountType == "persen") (subtotal * discInput.coerceIn(0L, 100L)) / 100L
        else discInput.coerceIn(0L, subtotal)
    }
    val afterDiscount = (subtotal - discountAmount).coerceAtLeast(0L)
    val taxAmount = if (settings.taxEnabled) {
        kotlin.math.round(afterDiscount * settings.taxPercent / 100.0).toLong()
    } else 0L
    val totalAmount = afterDiscount + taxAmount
    val cashNum = if (kasir.paymentMethod == "Tunai") (kasir.cashInput.toLongOrNull() ?: 0L) else totalAmount
    val changeAmount = cashNum - totalAmount

    BentoCard(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column {
                Text("Keranjang Belanja", style = MaterialTheme.typography.titleLarge)
                Text(
                    "$totalCartItems item dipilih",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            if (kasir.cart.isNotEmpty()) {
                OutlinedButton(
                    onClick = { viewModel.holdCurrentOrder() },
                    shape = RoundedCornerShape(14.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(AppIcons.PauseCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Tahan")
                }
            }
        }

        HorizontalDivider(
            modifier = Modifier.padding(vertical = 10.dp),
            color = ChampagneGold.copy(alpha = 0.3f)
        )

        if (kasir.cart.isEmpty()) {
            Column(
                modifier = Modifier.fillMaxWidth().padding(vertical = 18.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(6.dp)
            ) {
                Icon(
                    AppIcons.Receipt,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(32.dp)
                )
                Text("Keranjang masih kosong", fontWeight = FontWeight.SemiBold)
                Text(
                    "Ketuk produk di atas untuk mulai melayani pembeli.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                kasir.cart.forEachIndexed { idx, item ->
                    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.Top
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(item.name, fontWeight = FontWeight.SemiBold)
                                Text(
                                    "\${formatRupiah(item.sellPrice)} / \${item.unit}",
                                    style = MaterialTheme.typography.bodyMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            Text(
                                formatRupiah(item.sellPrice * item.quantity),
                                fontWeight = FontWeight.Bold,
                                color = primaryAccent
                            )
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = MaterialTheme.colorScheme.background,
                                border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.35f))
                            ) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    IconButton(
                                        onClick = { viewModel.updateCartQty(item.productId, -1) },
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Icon(AppIcons.Remove, contentDescription = "Kurangi", modifier = Modifier.size(18.dp))
                                    }
                                    Text(
                                        "\${item.quantity}",
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.padding(horizontal = 8.dp)
                                    )
                                    IconButton(
                                        onClick = { viewModel.updateCartQty(item.productId, 1) },
                                        modifier = Modifier.size(36.dp)
                                    ) {
                                        Icon(Icons.Rounded.Add, contentDescription = "Tambah", modifier = Modifier.size(18.dp))
                                    }
                                }
                            }

                            Row(verticalAlignment = Alignment.CenterVertically) {
                                TextButton(
                                    onClick = {
                                        expandedNoteProductId = if (expandedNoteProductId == item.productId) null else item.productId
                                    }
                                ) {
                                    Text(if (item.note.isNotBlank()) "Ubah Catatan" else "+ Catatan")
                                }
                                IconButton(
                                    onClick = { viewModel.updateCartQty(item.productId, -item.quantity) },
                                    modifier = Modifier.size(36.dp)
                                ) {
                                    Icon(Icons.Rounded.Delete, contentDescription = "Hapus Item", tint = errorColor, modifier = Modifier.size(18.dp))
                                }
                            }
                        }

                        if (item.note.isNotBlank() && expandedNoteProductId != item.productId) {
                            Text(
                                "Catatan: \${item.note}",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                        }

                        if (expandedNoteProductId == item.productId) {
                            OutlinedTextField(
                                value = item.note,
                                onValueChange = { viewModel.updateCartItemNote(item.productId, it) },
                                placeholder = { Text("Misal: tanpa gula, bungkus kado...") },
                                singleLine = true,
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.fillMaxWidth()
                            )
                        }
                    }
                    if (idx < kasir.cart.lastIndex) {
                        HorizontalDivider(color = ChampagneGold.copy(alpha = 0.2f))
                    }
                }

                HorizontalDivider(color = ChampagneGold.copy(alpha = 0.35f))

                OutlinedTextField(
                    value = kasir.buyerName,
                    onValueChange = { viewModel.updateKasirFields(buyerName = it) },
                    placeholder = { Text("Nama pembeli (opsional)") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    FilterChip(
                        selected = kasir.discountType == "nominal",
                        onClick = { viewModel.updateKasirFields(discountType = "nominal") },
                        label = { Text("Diskon Rp") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = EmeraldPrimary,
                            selectedLabelColor = Color.White
                        )
                    )
                    FilterChip(
                        selected = kasir.discountType == "persen",
                        onClick = { viewModel.updateKasirFields(discountType = "persen") },
                        label = { Text("%") },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = EmeraldPrimary,
                            selectedLabelColor = Color.White
                        )
                    )
                    OutlinedTextField(
                        value = kasir.discountInput,
                        onValueChange = { viewModel.updateKasirFields(discountInput = it.filter { ch -> ch.isDigit() }) },
                        placeholder = { Text(if (kasir.discountType == "persen") "0-100%" else "Nominal") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.weight(1f)
                    )
                }

                // Ringkasan Subtotal, Diskon, Pajak & Total Bayar
                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = MaterialTheme.colorScheme.background,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Subtotal", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(formatRupiah(subtotal), style = MaterialTheme.typography.bodyMedium)
                        }
                        if (discountAmount > 0) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("Diskon", style = MaterialTheme.typography.bodyMedium, color = errorColor)
                                Text("-\${formatRupiah(discountAmount)}", style = MaterialTheme.typography.bodyMedium, color = errorColor)
                            }
                        }
                        if (taxAmount > 0) {
                            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text("\${settings.taxLabel} (\${settings.taxPercent.toInt()}%)", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                Text(formatRupiah(taxAmount), style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                        HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp), color = ChampagneGold.copy(alpha = 0.25f))
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Total Bayar", style = MaterialTheme.typography.titleLarge, color = primaryAccent)
                            Text(formatRupiah(totalAmount), style = MaterialTheme.typography.titleLarge, color = primaryAccent)
                        }
                    }
                }

                // Metode Pembayaran dalam Grid 2x2 agar semua teks tampil penuh
                Text("Metode Pembayaran", fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyMedium)
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf("Tunai" to "QRIS", "Transfer" to "Lainnya").forEach { (m1, m2) ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)
                        ) {
                            listOf(m1, m2).forEach { method ->
                                val selected = kasir.paymentMethod == method
                                OutlinedButton(
                                    onClick = { viewModel.updateKasirFields(paymentMethod = method) },
                                    shape = RoundedCornerShape(14.dp),
                                    colors = ButtonDefaults.outlinedButtonColors(
                                        containerColor = if (selected) EmeraldPrimary else MaterialTheme.colorScheme.background,
                                        contentColor = if (selected) Color.White else MaterialTheme.colorScheme.onSurface
                                    ),
                                    border = BorderStroke(1.dp, if (selected) ChampagneGold else ChampagneGold.copy(alpha = 0.35f)),
                                    modifier = Modifier.weight(1f).height(42.dp)
                                ) {
                                    Text(method, fontWeight = FontWeight.SemiBold, maxLines = 1)
                                }
                            }
                        }
                    }
                }

                if (kasir.paymentMethod == "Tunai") {
                    OutlinedTextField(
                        value = kasir.cashInput,
                        onValueChange = { viewModel.updateKasirFields(cashInput = it.filter { ch -> ch.isDigit() }) },
                        label = { Text("Uang Diterima (Rp)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        listOf("Pas" to totalAmount, "20rb" to 20_000L, "50rb" to 50_000L, "100rb" to 100_000L).forEach { (lbl, amt) ->
                            OutlinedButton(
                                onClick = { viewModel.updateKasirFields(cashInput = amt.toString()) },
                                modifier = Modifier.weight(1f).height(38.dp),
                                contentPadding = PaddingValues(horizontal = 4.dp),
                                shape = RoundedCornerShape(12.dp)
                            ) {
                                Text(lbl, fontSize = 12.sp, maxLines = 1)
                            }
                        }
                    }
                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text("Kembalian", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Text(
                            text = if (changeAmount >= 0) formatRupiah(changeAmount) else "Kurang \${formatRupiah(-changeAmount)}",
                            fontWeight = FontWeight.Bold,
                            color = if (changeAmount >= 0) primaryAccent else errorColor
                        )
                    }
                }

                OutlinedTextField(
                    value = kasir.note,
                    onValueChange = { viewModel.updateKasirFields(note = it) },
                    placeholder = { Text("Catatan transaksi (opsional)") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                Button(
                    onClick = { viewModel.checkout() },
                    enabled = kasir.cart.isNotEmpty() && (kasir.paymentMethod != "Tunai" || cashNum >= totalAmount),
                    modifier = Modifier.fillMaxWidth().height(50.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                ) {
                    Text(
                        "Selesaikan Pembayaran · \${formatRupiah(totalAmount)}",
                        color = Color.White,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }
        }
    }
}

@Composable
private fun KasirReceiptModalHost(
    viewModel: PosViewModel,
    state: PosMainState
) {
    val kasir by viewModel.kasir.collectAsState()
    kasir.lastCompletedTx?.let { completed ->
        ReceiptPreviewDialog(
            txWithItems = completed,
            state = state,
            viewModel = viewModel,
            onDismiss = { viewModel.dismissReceiptModal() }
        )
    }
}

@Composable
private fun KasirProductGridCard(
    product: ProductEntity,
    categoryName: String,
    inCartQty: Int,
    primaryAccent: Color,
    errorColor: Color,
    amberColor: Color,
    onTap: () -> Unit
) {
    val isDark = LocalIsDarkTheme.current
    val outOfStock = product.stock <= 0
    val lowStock = product.stock > 0 && product.stock <= product.minStock
    val placeholderBrush = remember(isDark) {
        Brush.linearGradient(
            if (isDark) listOf(Color(0xFF1B3728), Color(0xFF13261C))
            else listOf(MintSoft, Color(0xFFFAF7F0))
        )
    }

    BentoCard(
        modifier = Modifier
            .fillMaxWidth()
            .alpha(if (outOfStock) 0.58f else 1f),
        onClick = if (!outOfStock) onTap else null
    ) {
        if (!product.photoUri.isNullOrBlank()) {
            AsyncImage(
                model = product.photoUri,
                contentDescription = product.name,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(86.dp)
                    .clip(RoundedCornerShape(14.dp))
            )
        } else {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(86.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(placeholderBrush),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = AppIcons.ShoppingBag,
                    contentDescription = null,
                    tint = primaryAccent.copy(alpha = 0.7f),
                    modifier = Modifier.size(28.dp)
                )
            }
        }
        Spacer(modifier = Modifier.height(8.dp))
        Text(
            text = categoryName,
            fontSize = 11.sp,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
        Text(
            text = product.name,
            fontWeight = FontWeight.SemiBold,
            fontSize = 14.sp,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis
        )
        Spacer(modifier = Modifier.height(6.dp))
        HorizontalDivider(color = ChampagneGold.copy(alpha = 0.25f))
        Spacer(modifier = Modifier.height(6.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Bottom
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = formatRupiah(product.sellPrice),
                    color = primaryAccent,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Text(
                    text = if (outOfStock) "Habis" else "Stok \${product.stock} \${product.unit}",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium,
                    color = when {
                        outOfStock -> errorColor
                        lowStock -> amberColor
                        else -> MaterialTheme.colorScheme.onSurfaceVariant
                    },
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }
            if (inCartQty > 0) {
                Text(
                    text = "\${inCartQty}x",
                    fontWeight = FontWeight.Bold,
                    color = ChampagneGold,
                    fontSize = 13.sp
                )
            }
        }
    }
}

@Composable
fun ReceiptPreviewDialog(
    txWithItems: TransactionWithItems,
    state: PosMainState,
    viewModel: PosViewModel,
    onDismiss: () -> Unit
) {
    val context = LocalContext.current
    var showBluetoothPicker by remember { mutableStateOf(false) }

    val btPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            if (ExportAndPrinterHelper.isBluetoothEnabled(context)) {
                showBluetoothPicker = true
            } else {
                viewModel.showMessage("Aktifkan Bluetooth HP terlebih dahulu.")
            }
        } else {
            viewModel.showMessage("Izin Bluetooth diperlukan untuk mencetak ke printer 58mm.")
        }
    }

    val receiptText = remember(txWithItems, state.settings) {
        buildReceiptText(txWithItems, state.settings)
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(24.dp),
        title = { Text("Struk \${txWithItems.transaction.invoiceNumber}") },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = MaterialTheme.colorScheme.background,
                    border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.35f))
                ) {
                    Text(
                        text = receiptText,
                        fontFamily = FontFamily.Monospace,
                        fontSize = 12.sp,
                        modifier = Modifier.padding(12.dp)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    OutlinedButton(
                        onClick = {
                            ExportAndPrinterHelper.shareText(
                                context,
                                "Struk \${txWithItems.transaction.invoiceNumber}",
                                receiptText
                            )
                        },
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(horizontal = 6.dp)
                    ) {
                        Icon(Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                        Text(" Teks", fontSize = 12.sp)
                    }
                    OutlinedButton(
                        onClick = {
                            ExportAndPrinterHelper.exportReceiptAsImageAndShare(
                                context,
                                txWithItems.transaction.invoiceNumber,
                                receiptText
                            )
                        },
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(horizontal = 6.dp)
                    ) {
                        Icon(AppIcons.Image, contentDescription = null, modifier = Modifier.size(16.dp))
                        Text(" PNG", fontSize = 12.sp)
                    }
                    OutlinedButton(
                        onClick = {
                            ExportAndPrinterHelper.exportTextAsPdfAndShare(
                                context,
                                txWithItems.transaction.invoiceNumber,
                                "Struk \${state.settings.storeName}",
                                receiptText.lines()
                            )
                        },
                        modifier = Modifier.weight(1f),
                        contentPadding = PaddingValues(horizontal = 6.dp)
                    ) {
                        Text("PDF", fontSize = 12.sp)
                    }
                }
                Button(
                    onClick = {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                            val ok = ContextCompat.checkSelfPermission(
                                context, Manifest.permission.BLUETOOTH_CONNECT
                            ) == PackageManager.PERMISSION_GRANTED
                            if (ok) {
                                if (ExportAndPrinterHelper.isBluetoothEnabled(context)) showBluetoothPicker = true
                                else viewModel.showMessage("Aktifkan Bluetooth HP terlebih dahulu.")
                            } else {
                                btPermissionLauncher.launch(Manifest.permission.BLUETOOTH_CONNECT)
                            }
                        } else {
                            if (ExportAndPrinterHelper.isBluetoothEnabled(context)) showBluetoothPicker = true
                            else viewModel.showMessage("Aktifkan Bluetooth HP terlebih dahulu.")
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                ) {
                    Icon(AppIcons.Print, contentDescription = null, tint = Color.White)
                    Text(" Cetak Printer Thermal 58mm", color = Color.White)
                }
            }
        },
        confirmButton = {
            TextButton(onClick = onDismiss) { Text("Selesai") }
        }
    )

    if (showBluetoothPicker) {
        val devices = remember { ExportAndPrinterHelper.getPairedDevices(context) }
        AlertDialog(
            onDismissRequest = { showBluetoothPicker = false },
            shape = RoundedCornerShape(24.dp),
            title = { Text("Pilih Printer Bluetooth 58mm") },
            text = {
                if (devices.isEmpty()) {
                    Text("Belum ada printer Bluetooth yang dipasangkan di Pengaturan Bluetooth HP.")
                } else {
                    Column {
                        devices.forEach { dev ->
                            TextButton(onClick = {
                                showBluetoothPicker = false
                                viewModel.printToThermalBluetooth(dev, txWithItems)
                            }) {
                                Text(dev.name ?: dev.address)
                            }
                        }
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = { showBluetoothPicker = false }) { Text("Tutup") }
            }
        )
    }
}

@androidx.annotation.OptIn(androidx.camera.core.ExperimentalGetImage::class)
@Composable
fun OfflineBarcodeCameraView(onDetected: (String) -> Unit) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    var handled by remember { mutableStateOf(false) }
    val executor = remember { Executors.newSingleThreadExecutor() }
    val scanner = remember { BarcodeScanning.getClient() }

    DisposableEffect(Unit) {
        onDispose {
            runCatching { scanner.close() }
            runCatching { executor.shutdown() }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(220.dp)
            .clip(RoundedCornerShape(16.dp))
            .border(1.dp, ChampagneGold.copy(alpha = 0.5f), RoundedCornerShape(16.dp))
    ) {
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                val previewView = PreviewView(ctx)
                val cameraProviderFuture = ProcessCameraProvider.getInstance(ctx)

                cameraProviderFuture.addListener({
                    runCatching {
                        val cameraProvider = cameraProviderFuture.get()
                        val preview = Preview.Builder().build().also {
                            it.surfaceProvider = previewView.surfaceProvider
                        }
                        val analyzer = ImageAnalysis.Builder()
                            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                            .build()
                            .also { analysis ->
                                analysis.setAnalyzer(executor) { imageProxy ->
                                    val mediaImage = imageProxy.image
                                    if (mediaImage != null && !handled) {
                                        val img = InputImage.fromMediaImage(
                                            mediaImage,
                                            imageProxy.imageInfo.rotationDegrees
                                        )
                                        scanner.process(img)
                                            .addOnSuccessListener { barcodes ->
                                                val raw = barcodes.firstOrNull()?.rawValue
                                                if (!raw.isNullOrBlank() && !handled) {
                                                    handled = true
                                                    onDetected(raw)
                                                }
                                            }
                                            .addOnCompleteListener { imageProxy.close() }
                                    } else {
                                        imageProxy.close()
                                    }
                                }
                            }
                        cameraProvider.unbindAll()
                        cameraProvider.bindToLifecycle(
                            lifecycleOwner,
                            CameraSelector.DEFAULT_BACK_CAMERA,
                            preview,
                            analyzer
                        )
                    }
                }, ContextCompat.getMainExecutor(context))
                previewView
            }
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/screens/ProdukStokScreen.kt',
    category: 'Layar Aplikasi',
    description: 'Layar CRUD Produk (foto disimpan lokal permanen, kartu rapi), Kategori, penyesuaian stok manual, dan filter riwayat stok per produk',
    content: `package id.kasirzamrud.offline.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import kotlin.math.roundToLong
import id.kasirzamrud.offline.data.local.entity.CategoryEntity
import id.kasirzamrud.offline.data.local.entity.ProductEntity
import id.kasirzamrud.offline.ui.components.AppIcons
import id.kasirzamrud.offline.ui.components.BentoCard
import id.kasirzamrud.offline.ui.components.ConfirmDeleteDialog
import id.kasirzamrud.offline.ui.components.EmptyStateBento
import id.kasirzamrud.offline.ui.theme.AlertAmber
import id.kasirzamrud.offline.ui.theme.AlertAmberDark
import id.kasirzamrud.offline.ui.theme.ChampagneGold
import id.kasirzamrud.offline.ui.theme.EmeraldPrimary
import id.kasirzamrud.offline.ui.theme.LocalIsDarkTheme
import id.kasirzamrud.offline.ui.viewmodel.PosMainState
import id.kasirzamrud.offline.ui.viewmodel.PosViewModel
import id.kasirzamrud.offline.util.ExportAndPrinterHelper
import id.kasirzamrud.offline.util.formatDateTimeId
import id.kasirzamrud.offline.util.formatRupiah
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.UUID

@Composable
fun ProdukStokScreen(
    viewModel: PosViewModel,
    state: PosMainState,
    bottomPadding: Dp = 112.dp
) {
    val isDark = LocalIsDarkTheme.current
    val primaryAccent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error
    val amberColor = if (isDark) AlertAmberDark else AlertAmber

    var tabIndex by remember { mutableIntStateOf(0) }
    var search by remember { mutableStateOf("") }
    var filterCatId by remember { mutableStateOf("semua") }
    var historyProductId by remember { mutableStateOf("semua") }

    var editingProduct by remember { mutableStateOf<ProductEntity?>(null) }
    var showProductForm by remember { mutableStateOf(false) }
    var prefillName by remember { mutableStateOf<String?>(null) }
    var prefillCostPrice by remember { mutableStateOf<Long?>(null) }
    var prefillSellPrice by remember { mutableStateOf<Long?>(null) }
    var showHppCalculator by remember { mutableStateOf(false) }
    var stockAdjustTarget by remember { mutableStateOf<ProductEntity?>(null) }
    var deletingProduct by remember { mutableStateOf<ProductEntity?>(null) }

    var showCategoryForm by remember { mutableStateOf(false) }
    var editingCategory by remember { mutableStateOf<CategoryEntity?>(null) }
    var deletingCategory by remember { mutableStateOf<CategoryEntity?>(null) }

    val categoryNameMap = remember(state.categories) {
        state.categories.associate { it.id to it.name }
    }
    val prodListState = rememberLazyListState()
    val catListState = rememberLazyListState()
    val moveListState = rememberLazyListState()

    val filteredProducts = remember(state.products, search, filterCatId) {
        val q = search.trim()
        state.products.filter { p ->
            val matchCat = filterCatId == "semua" || p.categoryId == filterCatId
            val matchSearch = q.isEmpty() || p.name.contains(q, ignoreCase = true) || p.barcode.contains(q, ignoreCase = true)
            matchCat && matchSearch
        }
    }

    val filteredMoves = remember(state.stockMovements, historyProductId) {
        if (historyProductId == "semua") state.stockMovements
        else state.stockMovements.filter { it.productId == historyProductId }
    }

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = tabIndex) {
            Tab(selected = tabIndex == 0, onClick = { tabIndex = 0 }, text = { Text("Produk") })
            Tab(selected = tabIndex == 1, onClick = { tabIndex = 1 }, text = { Text("Kategori") })
            Tab(selected = tabIndex == 2, onClick = { tabIndex = 2 }, text = { Text("Riwayat Stok") })
        }

        when (tabIndex) {
            0 -> {
                LazyColumn(
                        state = prodListState,
                        contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, bottomPadding),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Button(
                                    onClick = {
                                        editingProduct = null
                                        prefillName = null
                                        prefillCostPrice = null
                                        prefillSellPrice = null
                                        showProductForm = true
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                                    shape = RoundedCornerShape(16.dp),
                                    modifier = Modifier.weight(1f).height(48.dp)
                                ) {
                                    Icon(Icons.Rounded.Add, contentDescription = null, tint = Color.White, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(4.dp))
                                    Text("Produk", color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                                OutlinedButton(
                                    onClick = { showHppCalculator = true },
                                    shape = RoundedCornerShape(16.dp),
                                    border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.65f)),
                                    modifier = Modifier.weight(1f).height(48.dp)
                                ) {
                                    Icon(AppIcons.Calculate, contentDescription = null, tint = primaryAccent, modifier = Modifier.size(18.dp))
                                    Spacer(Modifier.width(6.dp))
                                    Text("Hitung HPP", maxLines = 1, overflow = TextOverflow.Ellipsis)
                                }
                            }
                            OutlinedTextField(
                                value = search,
                                onValueChange = { search = it },
                                placeholder = { Text("Cari produk atau barcode...") },
                                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                                trailingIcon = {
                                    if (search.isNotEmpty()) {
                                        IconButton(onClick = { search = "" }) {
                                            Icon(Icons.Rounded.Close, contentDescription = "Hapus")
                                        }
                                    }
                                },
                                modifier = Modifier.fillMaxWidth(),
                                shape = RoundedCornerShape(16.dp),
                                singleLine = true
                            )
                        }
                    }

                    item {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            item {
                                FilterChip(
                                    selected = filterCatId == "semua",
                                    onClick = { filterCatId = "semua" },
                                    label = { Text("Semua") },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = EmeraldPrimary,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                            items(state.categories, key = { it.id }) { cat ->
                                FilterChip(
                                    selected = filterCatId == cat.id,
                                    onClick = { filterCatId = cat.id },
                                    label = { Text(cat.name) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = EmeraldPrimary,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                        }
                    }

                    if (filteredProducts.isEmpty()) {
                        item {
                            EmptyStateBento(
                                title = "Belum Ada Produk",
                                subtitle = "Tambahkan produk pertama Anda beserta harga jual, HPP, dan stok awal.",
                                actionLabel = "Tambah Produk",
                                onAction = {
                                    editingProduct = null
                                    prefillCostPrice = null
                                    prefillSellPrice = null
                                    showProductForm = true
                                }
                            )
                        }
                    } else {
                        items(filteredProducts, key = { it.id }) { p ->
                            val catName = categoryNameMap[p.categoryId] ?: "Umum"
                            BentoCard(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    if (!p.photoUri.isNullOrBlank()) {
                                        AsyncImage(
                                            model = p.photoUri,
                                            contentDescription = p.name,
                                            contentScale = ContentScale.Crop,
                                            modifier = Modifier
                                                .size(64.dp)
                                                .clip(RoundedCornerShape(14.dp))
                                        )
                                    } else {
                                        Box(
                                            modifier = Modifier
                                                .size(64.dp)
                                                .clip(RoundedCornerShape(14.dp))
                                                .background(MaterialTheme.colorScheme.surfaceVariant),
                                            contentAlignment = Alignment.Center
                                        ) {
                                            Icon(AppIcons.ShoppingBag, contentDescription = null, tint = primaryAccent)
                                        }
                                    }
                                    Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                        Text(catName, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Text(p.name, style = MaterialTheme.typography.titleLarge)
                                        Text(
                                            "Jual: \${formatRupiah(p.sellPrice)} · HPP: \${formatRupiah(p.costPrice)}",
                                            style = MaterialTheme.typography.bodyMedium
                                        )
                                        Text(
                                            text = if (p.stock == 0) "Habis (0 \${p.unit})" else "Stok: \${p.stock} \${p.unit}",
                                            fontWeight = FontWeight.SemiBold,
                                            color = when {
                                                p.stock == 0 -> errorColor
                                                p.stock <= p.minStock -> amberColor
                                                else -> primaryAccent
                                            }
                                        )
                                    }
                                }
                                HorizontalDivider(
                                    modifier = Modifier.padding(vertical = 10.dp),
                                    color = ChampagneGold.copy(alpha = 0.25f)
                                )
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                                ) {
                                    OutlinedButton(
                                        onClick = { stockAdjustTarget = p },
                                        shape = RoundedCornerShape(12.dp),
                                        modifier = Modifier.weight(1f)
                                    ) {
                                        Text("Atur Stok")
                                    }
                                    OutlinedButton(
                                        onClick = {
                                            editingProduct = p
                                            prefillCostPrice = null
                                            prefillSellPrice = null
                                            showProductForm = true
                                        },
                                        shape = RoundedCornerShape(12.dp)
                                    ) {
                                        Icon(Icons.Rounded.Edit, contentDescription = "Ubah", modifier = Modifier.size(16.dp))
                                        Text(" Ubah")
                                    }
                                    OutlinedButton(
                                        onClick = { deletingProduct = p },
                                        shape = RoundedCornerShape(12.dp)
                                    ) {
                                        Icon(Icons.Rounded.Delete, contentDescription = "Hapus", tint = errorColor, modifier = Modifier.size(16.dp))
                                    }
                                }
                            }
                        }
                    }
                }
            }
                1 -> {
                    LazyColumn(
                        state = catListState,
                        contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, bottomPadding),
                        verticalArrangement = Arrangement.spacedBy(12.dp)
                    ) {
                    item {
                        Button(
                            onClick = {
                                editingCategory = null
                                showCategoryForm = true
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                            shape = RoundedCornerShape(16.dp)
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, tint = Color.White)
                            Text(" Tambah Kategori", color = Color.White)
                        }
                    }
                    if (state.categories.isEmpty()) {
                        item {
                            EmptyStateBento(
                                title = "Belum Ada Kategori",
                                subtitle = "Kelompokkan produk agar lebih mudah ditemukan di layar kasir.",
                                actionLabel = "Tambah Kategori",
                                onAction = {
                                    editingCategory = null
                                    showCategoryForm = true
                                }
                            )
                        }
                    } else {
                        items(state.categories, key = { it.id }) { c ->
                            BentoCard(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(c.name, style = MaterialTheme.typography.titleLarge)
                                        if (c.description.isNotBlank()) {
                                            Text(
                                                c.description,
                                                style = MaterialTheme.typography.bodyMedium,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant
                                            )
                                        }
                                    }
                                    Row {
                                        IconButton(onClick = {
                                            editingCategory = c
                                            showCategoryForm = true
                                        }) { Icon(Icons.Rounded.Edit, contentDescription = "Ubah") }
                                        IconButton(onClick = { deletingCategory = c }) {
                                            Icon(Icons.Rounded.Delete, contentDescription = "Hapus", tint = errorColor)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
                else -> {
                    LazyColumn(
                        state = moveListState,
                        contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, bottomPadding),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                    item {
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            item {
                                FilterChip(
                                    selected = historyProductId == "semua",
                                    onClick = { historyProductId = "semua" },
                                    label = { Text("Semua Produk") },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = EmeraldPrimary,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                            items(state.products, key = { it.id }) { prod ->
                                FilterChip(
                                    selected = historyProductId == prod.id,
                                    onClick = { historyProductId = prod.id },
                                    label = { Text(prod.name) },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = EmeraldPrimary,
                                        selectedLabelColor = Color.White
                                    )
                                )
                            }
                        }
                    }
                    if (filteredMoves.isEmpty()) {
                        item {
                            EmptyStateBento(
                                title = "Belum Ada Riwayat Stok",
                                subtitle = "Setiap penjualan, restock, atau pembatalan transaksi akan tercatat di sini."
                            )
                        }
                    } else {
                        items(filteredMoves, key = { it.id }) { m ->
                            BentoCard(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(m.productName, fontWeight = FontWeight.SemiBold)
                                        Text(
                                            "\${formatDateTimeId(m.createdAt)} · \${m.note}",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = MaterialTheme.colorScheme.onSurfaceVariant
                                        )
                                    }
                                    Column(horizontalAlignment = Alignment.End) {
                                        Text(
                                            text = if (m.delta >= 0) "+\${m.delta}" else "\${m.delta}",
                                            fontWeight = FontWeight.Bold,
                                            color = if (m.delta >= 0) primaryAccent else errorColor
                                        )
                                        Text("Sisa: \${m.stockAfter}", style = MaterialTheme.typography.bodyMedium)
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    if (showProductForm) {
        ProductFormDialog(
            existing = editingProduct,
            categories = state.categories,
            initialName = prefillName,
            initialCostPrice = prefillCostPrice,
            initialSellPrice = prefillSellPrice,
            onDismiss = {
                showProductForm = false
                prefillName = null
                prefillCostPrice = null
                prefillSellPrice = null
            },
            onSave = {
                viewModel.saveProduct(it)
                showProductForm = false
                prefillName = null
                prefillCostPrice = null
                prefillSellPrice = null
            }
        )
    }

    if (showHppCalculator) {
        HppCalculatorDialog(
            onDismiss = { showHppCalculator = false },
            onUseForProduct = { simName, hppPerUnit, suggestedSellPrice ->
                showHppCalculator = false
                editingProduct = null
                prefillName = simName.trim().ifBlank { null }
                prefillCostPrice = hppPerUnit
                prefillSellPrice = suggestedSellPrice
                showProductForm = true
            }
        )
    }

    stockAdjustTarget?.let { target ->
        var isRestock by remember { mutableStateOf(true) }
        var qtyText by remember { mutableStateOf("") }
        var noteText by remember { mutableStateOf("") }
        var err by remember { mutableStateOf<String?>(null) }

        AlertDialog(
            onDismissRequest = { stockAdjustTarget = null },
            shape = RoundedCornerShape(24.dp),
            title = { Text("Atur Stok: \${target.name}") },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text("Stok saat ini: \${target.stock} \${target.unit}", style = MaterialTheme.typography.bodyMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FilterChip(selected = isRestock, onClick = { isRestock = true }, label = { Text("Restock (+)") })
                        FilterChip(selected = !isRestock, onClick = { isRestock = false }, label = { Text("Stok Akhir") })
                    }
                    OutlinedTextField(
                        value = qtyText,
                        onValueChange = { qtyText = it.filter { ch -> ch.isDigit() }; err = null },
                        label = { Text("Jumlah (\${target.unit})") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = noteText,
                        onValueChange = { noteText = it },
                        label = { Text("Catatan") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    err?.let { Text(it, color = errorColor, style = MaterialTheme.typography.bodyMedium) }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val qty = qtyText.toIntOrNull()
                        if (qty == null || qty < 0) {
                            err = "Masukkan jumlah stok yang valid (0 atau lebih)."
                        } else {
                            viewModel.adjustStock(target, isRestock, qty, noteText)
                            stockAdjustTarget = null
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                ) { Text("Simpan", color = Color.White) }
            },
            dismissButton = { TextButton(onClick = { stockAdjustTarget = null }) { Text("Batal") } }
        )
    }

    if (showCategoryForm) {
        var name by remember { mutableStateOf(editingCategory?.name ?: "") }
        var desc by remember { mutableStateOf(editingCategory?.description ?: "") }
        var err by remember { mutableStateOf<String?>(null) }

        AlertDialog(
            onDismissRequest = { showCategoryForm = false },
            shape = RoundedCornerShape(24.dp),
            title = { Text(if (editingCategory == null) "Tambah Kategori" else "Ubah Kategori") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = name,
                        onValueChange = { name = it; err = null },
                        label = { Text("Nama Kategori") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = desc,
                        onValueChange = { desc = it },
                        label = { Text("Keterangan") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    err?.let { Text(it, color = errorColor, style = MaterialTheme.typography.bodyMedium) }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        if (name.isBlank()) {
                            err = "Nama kategori wajib diisi."
                        } else {
                            viewModel.saveCategory(name, desc, editingCategory?.id)
                            showCategoryForm = false
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                ) { Text("Simpan", color = Color.White) }
            },
            dismissButton = { TextButton(onClick = { showCategoryForm = false }) { Text("Batal") } }
        )
    }

    deletingProduct?.let { p ->
        ConfirmDeleteDialog(
            title = "Hapus Produk?",
            message = "Anda yakin ingin menghapus \${p.name}?",
            onConfirm = {
                viewModel.deleteProduct(p)
                deletingProduct = null
            },
            onDismiss = { deletingProduct = null }
        )
    }

    deletingCategory?.let { c ->
        ConfirmDeleteDialog(
            title = "Hapus Kategori?",
            message = "Kategori \${c.name} akan dihapus.",
            onConfirm = {
                viewModel.deleteCategory(c)
                deletingCategory = null
            },
            onDismiss = { deletingCategory = null }
        )
    }
}

@Composable
private fun ProductFormDialog(
    existing: ProductEntity?,
    categories: List<CategoryEntity>,
    initialName: String? = null,
    initialCostPrice: Long? = null,
    initialSellPrice: Long? = null,
    onDismiss: () -> Unit,
    onSave: (ProductEntity) -> Unit
) {
    val context = LocalContext.current
    val errorColor = MaterialTheme.colorScheme.error
    val scope = rememberCoroutineScope()

    var name by remember { mutableStateOf(existing?.name ?: initialName ?: "") }
    var categoryId by remember { mutableStateOf(existing?.categoryId ?: categories.firstOrNull()?.id.orEmpty()) }
    var sellPrice by remember { mutableStateOf(existing?.sellPrice?.toString() ?: initialSellPrice?.toString() ?: "") }
    var costPrice by remember { mutableStateOf(existing?.costPrice?.toString() ?: initialCostPrice?.toString() ?: "") }
    var stock by remember { mutableStateOf(existing?.stock?.toString() ?: "10") }
    var minStock by remember { mutableStateOf(existing?.minStock?.toString() ?: "5") }
    var unit by remember { mutableStateOf(existing?.unit ?: "pcs") }
    var barcode by remember { mutableStateOf(existing?.barcode ?: "") }
    var photoUri by remember { mutableStateOf(existing?.photoUri) }
    var errorMsg by remember { mutableStateOf<String?>(null) }

    val galleryLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            scope.launch(Dispatchers.IO) {
                val savedPath = ExportAndPrinterHelper.copyUriToInternalFile(context, uri, "prod")
                withContext(Dispatchers.Main) {
                    photoUri = savedPath ?: uri.toString()
                }
            }
        }
    }

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(24.dp),
        title = { Text(if (existing == null) "Tambah Produk" else "Ubah Produk") },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (!photoUri.isNullOrBlank()) {
                        AsyncImage(
                            model = photoUri,
                            contentDescription = "Pratinjau Foto",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(52.dp)
                                .clip(RoundedCornerShape(12.dp))
                        )
                    }
                    OutlinedButton(
                        onClick = {
                            galleryLauncher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        }
                    ) {
                        Text(if (photoUri == null) "Pilih Foto Galeri" else "Ganti Foto")
                    }
                }
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it; errorMsg = null },
                    label = { Text("Nama Produk") },
                    modifier = Modifier.fillMaxWidth()
                )
                if (categories.isNotEmpty()) {
                    Text("Kategori", style = MaterialTheme.typography.bodyMedium)
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(categories, key = { it.id }) { cat ->
                            FilterChip(
                                selected = categoryId == cat.id,
                                onClick = { categoryId = cat.id },
                                label = { Text(cat.name) }
                            )
                        }
                    }
                }
                OutlinedTextField(
                    value = sellPrice,
                    onValueChange = { sellPrice = it.filter { ch -> ch.isDigit() }; errorMsg = null },
                    label = { Text("Harga Jual (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = costPrice,
                    onValueChange = { costPrice = it.filter { ch -> ch.isDigit() }; errorMsg = null },
                    label = { Text("Harga Modal HPP (Rp)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth()
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = stock,
                        onValueChange = { stock = it.filter { ch -> ch.isDigit() }; errorMsg = null },
                        label = { Text("Stok") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = minStock,
                        onValueChange = { minStock = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Min. Stok") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.weight(1f)
                    )
                }
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = unit, onValueChange = { unit = it }, label = { Text("Satuan") }, modifier = Modifier.weight(1f))
                    OutlinedTextField(value = barcode, onValueChange = { barcode = it }, label = { Text("Barcode") }, modifier = Modifier.weight(1f))
                }
                errorMsg?.let { Text(it, color = errorColor) }
            }
        },
        confirmButton = {
            Button(
                onClick = {
                    val sell = sellPrice.toLongOrNull() ?: -1L
                    val cost = costPrice.toLongOrNull() ?: 0L
                    val st = stock.toIntOrNull() ?: -1
                    val minSt = minStock.toIntOrNull() ?: 0
                    when {
                        name.isBlank() -> errorMsg = "Nama produk wajib diisi"
                        sell < 0 -> errorMsg = "Harga jual wajib diisi dan tidak negatif"
                        cost < 0 -> errorMsg = "Harga modal tidak boleh negatif"
                        st < 0 -> errorMsg = "Stok tidak boleh minus"
                        else -> onSave(
                            ProductEntity(
                                id = existing?.id ?: UUID.randomUUID().toString(),
                                name = name.trim(),
                                categoryId = categoryId.ifBlank { "umum" },
                                sellPrice = sell,
                                costPrice = cost,
                                stock = st,
                                minStock = minSt.coerceAtLeast(0),
                                unit = unit.ifBlank { "pcs" },
                                barcode = barcode.trim(),
                                photoUri = photoUri
                            )
                        )
                    }
                },
                colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
            ) { Text("Simpan", color = Color.White) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("Batal") } }
    )
}

private data class HppIngredientDraft(
    val id: String = UUID.randomUUID().toString(),
    val name: String = "",
    val buyPrice: String = "",
    val packQty: String = "1",
    val usedQty: String = "1"
)

@Composable
private fun HppCalculatorDialog(
    onDismiss: () -> Unit,
    onUseForProduct: (name: String, hppPerUnit: Long, sellPrice: Long) -> Unit
) {
    val primaryAccent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error

    var productLabel by remember { mutableStateOf("") }
    var ingredients by remember {
        mutableStateOf(
            listOf(HppIngredientDraft(name = "Bahan 1"))
        )
    }
    var packagingCost by remember { mutableStateOf("") }
    var operationalCost by remember { mutableStateOf("") }
    var yieldCount by remember { mutableStateOf("1") }
    var marginPercent by remember { mutableStateOf("40") }
    var customSellInput by remember { mutableStateOf("") }

    val ingredientCosts = remember(ingredients) {
        ingredients.map { item ->
            val price = item.buyPrice.toDoubleOrNull() ?: 0.0
            val pack = (item.packQty.replace(',', '.').toDoubleOrNull() ?: 1.0).coerceAtLeast(0.0001)
            val used = (item.usedQty.replace(',', '.').toDoubleOrNull() ?: 0.0).coerceAtLeast(0.0)
            ((price / pack) * used).roundToLong().coerceAtLeast(0L)
        }
    }
    val totalIngredients = ingredientCosts.sum()
    val pkgLong = packagingCost.toLongOrNull() ?: 0L
    val opsLong = operationalCost.toLongOrNull() ?: 0L
    val totalBatchModal = totalIngredients + pkgLong + opsLong
    val yieldQty = (yieldCount.toIntOrNull() ?: 1).coerceAtLeast(1)
    val hppPerUnit = (totalBatchModal.toDouble() / yieldQty).roundToLong()

    val marginPct = (marginPercent.replace(',', '.').toDoubleOrNull() ?: 0.0).coerceAtLeast(0.0)
    val recommendedSell = (hppPerUnit * (1.0 + marginPct / 100.0)).roundToLong()
    val effectiveSell = customSellInput.toLongOrNull() ?: recommendedSell
    val profitPerUnit = effectiveSell - hppPerUnit
    val actualMarginPct = if (hppPerUnit > 0) (profitPerUnit.toDouble() / hppPerUnit * 100.0) else 0.0

    AlertDialog(
        onDismissRequest = onDismiss,
        shape = RoundedCornerShape(24.dp),
        title = {
            Column {
                Text("Kalkulator Simulasi HPP", style = MaterialTheme.typography.titleLarge)
                Text(
                    "Hitung modal bahan, biaya lain, dan tentukan harga jual.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        },
        text = {
            Column(
                modifier = Modifier.verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                OutlinedTextField(
                    value = productLabel,
                    onValueChange = { productLabel = it },
                    label = { Text("Nama Produk (Simulasi)") },
                    placeholder = { Text("Misal: Es Teh Jumbo / Mie Chili Oil") },
                    singleLine = true,
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                Text("1. Rincian Bahan Baku", fontWeight = FontWeight.SemiBold, color = primaryAccent)

                ingredients.forEachIndexed { idx, item ->
                    val itemCost = ingredientCosts.getOrElse(idx) { 0L }
                    Surface(
                        shape = RoundedCornerShape(16.dp),
                        color = MaterialTheme.colorScheme.background,
                        border = BorderStroke(1.dp, ChampagneGold.copy(alpha = 0.35f)),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Column(
                            modifier = Modifier.padding(10.dp),
                            verticalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                OutlinedTextField(
                                    value = item.name,
                                    onValueChange = { v ->
                                        ingredients = ingredients.toMutableList().also { list ->
                                            list[idx] = item.copy(name = v)
                                        }
                                    },
                                    label = { Text("Nama Bahan") },
                                    singleLine = true,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f)
                                )
                                if (ingredients.size > 1) {
                                    IconButton(
                                        onClick = {
                                            ingredients = ingredients.filterIndexed { i, _ -> i != idx }
                                        }
                                    ) {
                                        Icon(Icons.Rounded.Delete, contentDescription = "Hapus Bahan", tint = errorColor)
                                    }
                                }
                            }
                            OutlinedTextField(
                                value = item.buyPrice,
                                onValueChange = { v ->
                                    ingredients = ingredients.toMutableList().also { list ->
                                        list[idx] = item.copy(buyPrice = v.filter { ch -> ch.isDigit() })
                                    }
                                },
                                label = { Text("Harga Beli Total (Rp)") },
                                placeholder = { Text("Misal: 15000") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                singleLine = true,
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.fillMaxWidth()
                            )
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                OutlinedTextField(
                                    value = item.packQty,
                                    onValueChange = { v ->
                                        ingredients = ingredients.toMutableList().also { list ->
                                            list[idx] = item.copy(packQty = v)
                                        }
                                    },
                                    label = { Text("Isi Beli") },
                                    placeholder = { Text("1000") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                    singleLine = true,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f)
                                )
                                OutlinedTextField(
                                    value = item.usedQty,
                                    onValueChange = { v ->
                                        ingredients = ingredients.toMutableList().also { list ->
                                            list[idx] = item.copy(usedQty = v)
                                        }
                                    },
                                    label = { Text("Terpakai") },
                                    placeholder = { Text("50") },
                                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                    singleLine = true,
                                    shape = RoundedCornerShape(12.dp),
                                    modifier = Modifier.weight(1f)
                                )
                            }
                            Text(
                                "Biaya bahan: \${formatRupiah(itemCost)}",
                                style = MaterialTheme.typography.bodyMedium,
                                fontWeight = FontWeight.SemiBold,
                                color = primaryAccent
                            )
                        }
                    }
                }

                OutlinedButton(
                    onClick = {
                        ingredients = ingredients + HppIngredientDraft(name = "Bahan \${ingredients.size + 1}")
                    },
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Tambah Bahan")
                }

                HorizontalDivider(color = ChampagneGold.copy(alpha = 0.25f))
                Text("2. Biaya Lainnya & Hasil Produksi", fontWeight = FontWeight.SemiBold, color = primaryAccent)

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = packagingCost,
                        onValueChange = { packagingCost = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Kemasan (Rp)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = operationalCost,
                        onValueChange = { operationalCost = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Gas/Listrik/Lain") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = yieldCount,
                        onValueChange = { yieldCount = it.filter { ch -> ch.isDigit() } },
                        label = { Text("Jadi (Porsi/Unit)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    )
                    OutlinedTextField(
                        value = marginPercent,
                        onValueChange = {
                            marginPercent = it
                            customSellInput = ""
                        },
                        label = { Text("Target Untung (%)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                        singleLine = true,
                        shape = RoundedCornerShape(12.dp),
                        modifier = Modifier.weight(1f)
                    )
                }

                LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    listOf("25", "40", "50", "75", "100").forEach { pct ->
                        item {
                            FilterChip(
                                selected = marginPercent == pct && customSellInput.isEmpty(),
                                onClick = {
                                    marginPercent = pct
                                    customSellInput = ""
                                },
                                label = { Text("+\$pct%") },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = EmeraldPrimary,
                                    selectedLabelColor = Color.White
                                )
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = customSellInput,
                    onValueChange = { customSellInput = it.filter { ch -> ch.isDigit() } },
                    label = { Text("Harga Jual Uji Coba (Rp, opsional)") },
                    placeholder = { Text("Otomatis: \${formatRupiah(recommendedSell)}") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )

                Surface(
                    shape = RoundedCornerShape(16.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Total Bahan + Biaya Lain")
                            Text(formatRupiah(totalBatchModal), fontWeight = FontWeight.SemiBold)
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("HPP per Unit (\$yieldQty unit)")
                            Text(formatRupiah(hppPerUnit), fontWeight = FontWeight.Bold, color = primaryAccent)
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Harga Jual Disarankan")
                            Text(formatRupiah(effectiveSell), fontWeight = FontWeight.Bold)
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Estimasi Laba / Unit")
                            Text(
                                "\${formatRupiah(profitPerUnit)} (\${actualMarginPct.toInt()}%)",
                                fontWeight = FontWeight.Bold,
                                color = if (profitPerUnit >= 0) primaryAccent else errorColor
                            )
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { onUseForProduct(productLabel, hppPerUnit, effectiveSell) },
                colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                shape = RoundedCornerShape(14.dp)
            ) {
                Text("Pakai ke + Produk", color = Color.White)
            }
        },
        dismissButton = {
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                TextButton(
                    onClick = {
                        productLabel = ""
                        ingredients = listOf(HppIngredientDraft(name = "Bahan 1"))
                        packagingCost = ""
                        operationalCost = ""
                        yieldCount = "1"
                        marginPercent = "40"
                        customSellInput = ""
                    }
                ) { Text("Reset") }
                TextButton(onClick = onDismiss) { Text("Tutup") }
            }
        }
    )
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/screens/LaporanPengeluaranScreen.kt',
    category: 'Layar Aplikasi',
    description: 'Layar Laporan harian/mingguan/bulanan/kustom, rincian metode bayar & produk terlaris, ekspor CSV/PDF, pratinjau struk/koreksi/pembatalan transaksi, dan CRUD pengeluaran',
    content: `package id.kasirzamrud.offline.ui.screens

import android.app.DatePickerDialog
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import id.kasirzamrud.offline.data.local.entity.ExpenseEntity
import id.kasirzamrud.offline.data.local.entity.TransactionWithItems
import id.kasirzamrud.offline.ui.components.AppIcons
import id.kasirzamrud.offline.ui.components.BentoCard
import id.kasirzamrud.offline.ui.components.ConfirmDeleteDialog
import id.kasirzamrud.offline.ui.components.EmptyStateBento
import id.kasirzamrud.offline.ui.theme.EmeraldPrimary
import id.kasirzamrud.offline.ui.viewmodel.PosMainState
import id.kasirzamrud.offline.ui.viewmodel.PosViewModel
import id.kasirzamrud.offline.util.ExportAndPrinterHelper
import id.kasirzamrud.offline.util.formatDateId
import id.kasirzamrud.offline.util.formatDateTimeId
import id.kasirzamrud.offline.util.formatRupiah
import java.util.Calendar
import java.util.UUID

@Composable
fun LaporanPengeluaranScreen(
    viewModel: PosViewModel,
    state: PosMainState,
    bottomPadding: Dp = 112.dp
) {
    val context = LocalContext.current
    val primaryAccent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error

    var tabIndex by remember { mutableIntStateOf(0) }
    var period by remember { mutableStateOf("minggu") }
    var customStartMillis by remember { mutableLongStateOf(System.currentTimeMillis() - 6 * 86_400_000L) }
    var customEndMillis by remember { mutableLongStateOf(System.currentTimeMillis()) }

    var previewReceiptTx by remember { mutableStateOf<TransactionWithItems?>(null) }
    var editingTx by remember { mutableStateOf<TransactionWithItems?>(null) }
    var cancelTxTarget by remember { mutableStateOf<TransactionWithItems?>(null) }
    var deleteExpTarget by remember { mutableStateOf<ExpenseEntity?>(null) }
    var showExpenseDialog by remember { mutableStateOf(false) }
    var editingExpense by remember { mutableStateOf<ExpenseEntity?>(null) }

    val range = remember(period, customStartMillis, customEndMillis) {
        val cal = Calendar.getInstance()
        cal.set(Calendar.HOUR_OF_DAY, 23)
        cal.set(Calendar.MINUTE, 59)
        cal.set(Calendar.SECOND, 59)
        val todayEnd = cal.timeInMillis
        cal.set(Calendar.HOUR_OF_DAY, 0)
        cal.set(Calendar.MINUTE, 0)
        cal.set(Calendar.SECOND, 0)
        cal.set(Calendar.MILLISECOND, 0)

        when (period) {
            "hari" -> cal.timeInMillis to todayEnd
            "minggu" -> {
                cal.add(Calendar.DAY_OF_YEAR, -6)
                cal.timeInMillis to todayEnd
            }
            "bulan" -> {
                cal.set(Calendar.DAY_OF_MONTH, 1)
                cal.timeInMillis to todayEnd
            }
            else -> {
                val s = minOf(customStartMillis, customEndMillis)
                val e = maxOf(customStartMillis, customEndMillis) + 86_399_999L
                s to e
            }
        }
    }

    val filteredTx = remember(state.transactions, range) {
        state.transactions.filter { it.transaction.createdAt in range.first..range.second }
    }
    val filteredExp = remember(state.expenses, range) {
        state.expenses.filter { it.dateMillis in range.first..range.second }
    }

    val omzet = remember(filteredTx) { filteredTx.sumOf { it.transaction.totalAmount } }
    val hpp = remember(filteredTx) { filteredTx.sumOf { it.transaction.totalCost } }
    val labaKotor = remember(filteredTx) { filteredTx.sumOf { it.transaction.grossProfit } }
    val totalPengeluaran = remember(filteredExp) { filteredExp.sumOf { it.amount } }
    val labaBersih = labaKotor - totalPengeluaran

    val paymentBreakdown = remember(filteredTx) {
        listOf("Tunai", "QRIS", "Transfer", "Lainnya").map { method ->
            val list = filteredTx.filter { it.transaction.paymentMethod == method }
            Triple(method, list.size, list.sumOf { it.transaction.totalAmount })
        }
    }

    val topProducts = remember(filteredTx) {
        val map = mutableMapOf<String, Pair<String, Int>>()
        filteredTx.forEach { full ->
            full.items.forEach { item ->
                val cur = map[item.productId]
                map[item.productId] = item.productName to ((cur?.second ?: 0) + item.quantity)
            }
        }
        map.values.sortedByDescending { it.second }.take(5)
    }

    val summaryListState = rememberLazyListState()
    val txListState = rememberLazyListState()
    val expListState = rememberLazyListState()

    Column(modifier = Modifier.fillMaxSize()) {
        TabRow(selectedTabIndex = tabIndex) {
            Tab(selected = tabIndex == 0, onClick = { tabIndex = 0 }, text = { Text("Ringkasan") })
            Tab(selected = tabIndex == 1, onClick = { tabIndex = 1 }, text = { Text("Transaksi") })
            Tab(selected = tabIndex == 2, onClick = { tabIndex = 2 }, text = { Text("Pengeluaran") })
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(start = 16.dp, end = 16.dp, top = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(listOf("hari" to "Hari Ini", "minggu" to "7 Hari", "bulan" to "Bulan Ini", "kustom" to "Kustom")) { (id, lbl) ->
                    FilterChip(
                        selected = period == id,
                        onClick = { period = id },
                        label = { Text(lbl) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = EmeraldPrimary,
                            selectedLabelColor = Color.White
                        )
                    )
                }
            }
            if (period == "kustom") {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = {
                            val cal = Calendar.getInstance().apply { timeInMillis = customStartMillis }
                            DatePickerDialog(context, { _, y, m, d ->
                                cal.set(y, m, d, 0, 0, 0)
                                customStartMillis = cal.timeInMillis
                            }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH)).show()
                        },
                        modifier = Modifier.weight(1f)
                    ) { Text("Dari: \${formatDateId(customStartMillis)}", maxLines = 1, overflow = TextOverflow.Ellipsis) }
                    OutlinedButton(
                        onClick = {
                            val cal = Calendar.getInstance().apply { timeInMillis = customEndMillis }
                            DatePickerDialog(context, { _, y, m, d ->
                                cal.set(y, m, d, 0, 0, 0)
                                customEndMillis = cal.timeInMillis
                            }, cal.get(Calendar.YEAR), cal.get(Calendar.MONTH), cal.get(Calendar.DAY_OF_MONTH)).show()
                        },
                        modifier = Modifier.weight(1f)
                    ) { Text("Sampai: \${formatDateId(customEndMillis)}", maxLines = 1, overflow = TextOverflow.Ellipsis) }
                }
            }
        }

        when (tabIndex) {
            0 -> LazyColumn(
                    state = summaryListState,
                    contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, bottomPadding),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        BentoCard(modifier = Modifier.fillMaxWidth()) {
                            Text("Laba Bersih", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Spacer(Modifier.height(4.dp))
                            Text(
                                formatRupiah(labaBersih),
                                style = MaterialTheme.typography.displaySmall,
                                color = if (labaBersih >= 0) primaryAccent else errorColor
                            )
                            Spacer(Modifier.height(6.dp))
                            Text("Omzet: \${formatRupiah(omzet)} · HPP: \${formatRupiah(hpp)}")
                            Text("Laba Kotor: \${formatRupiah(labaKotor)} · Pengeluaran: \${formatRupiah(totalPengeluaran)}")
                        }
                    }
                    item {
                        BentoCard(modifier = Modifier.fillMaxWidth()) {
                            Text("Rincian per Metode Pembayaran", style = MaterialTheme.typography.titleLarge)
                            Spacer(Modifier.height(8.dp))
                            paymentBreakdown.forEach { (method, count, total) ->
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                    Text("$method (\${count}x)")
                                    Text(formatRupiah(total), fontWeight = FontWeight.SemiBold)
                                }
                            }
                        }
                    }
                    item {
                        BentoCard(modifier = Modifier.fillMaxWidth()) {
                            Text("Produk Terlaris", style = MaterialTheme.typography.titleLarge)
                            Spacer(Modifier.height(8.dp))
                            if (topProducts.isEmpty()) {
                                Text("Belum ada penjualan pada rentang ini.", color = MaterialTheme.colorScheme.onSurfaceVariant)
                            } else {
                                topProducts.forEach { (name, qty) ->
                                    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text(name, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                        Text("\${qty}x", fontWeight = FontWeight.SemiBold, color = primaryAccent)
                                    }
                                }
                            }
                        }
                    }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                            OutlinedButton(
                                onClick = {
                                    ExportAndPrinterHelper.exportReportCsvAndShare(
                                        context, state.settings, period, filteredTx, filteredExp
                                    )
                                },
                                modifier = Modifier.weight(1f)
                            ) { Text("Ekspor CSV") }
                            Button(
                                onClick = {
                                    val pdfLines = mutableListOf(
                                        "Periode: $period (\${formatDateId(range.first)} - \${formatDateId(range.second)})",
                                        "Omzet         : \${formatRupiah(omzet)}",
                                        "HPP           : \${formatRupiah(hpp)}",
                                        "Laba Kotor    : \${formatRupiah(labaKotor)}",
                                        "Pengeluaran   : \${formatRupiah(totalPengeluaran)}",
                                        "Laba Bersih   : \${formatRupiah(labaBersih)}",
                                        "",
                                        "--- Metode Pembayaran ---"
                                    )
                                    paymentBreakdown.forEach { (m, c, t) ->
                                        pdfLines.add("$m (\${c}x) : \${formatRupiah(t)}")
                                    }
                                    pdfLines.add("")
                                    pdfLines.add("--- Produk Terlaris ---")
                                    if (topProducts.isEmpty()) pdfLines.add("(Belum ada penjualan)")
                                    else topProducts.forEach { (n, q) -> pdfLines.add("$n : \${q}x") }

                                    ExportAndPrinterHelper.exportTextAsPdfAndShare(
                                        context,
                                        "Laporan-\${System.currentTimeMillis()}",
                                        "Laporan \${state.settings.storeName}",
                                        pdfLines
                                    )
                                },
                                modifier = Modifier.weight(1f),
                                colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                            ) { Text("Ekspor PDF", color = Color.White) }
                        }
                    }
                }
                1 -> LazyColumn(
                    state = txListState,
                    contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, bottomPadding),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    if (filteredTx.isEmpty()) {
                        item {
                            EmptyStateBento(
                                title = "Belum Ada Transaksi",
                                subtitle = "Belum ada penjualan tercatat pada periode ini."
                            )
                        }
                    } else {
                        items(filteredTx, key = { it.transaction.id }) { full ->
                            BentoCard(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(full.transaction.invoiceNumber, fontWeight = FontWeight.Bold, color = primaryAccent)
                                        Text("\${formatDateTimeId(full.transaction.createdAt)} · \${full.transaction.paymentMethod}")
                                        if (full.transaction.buyerName.isNotBlank()) {
                                            Text("Pembeli: \${full.transaction.buyerName}", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        }
                                        Text("Total: \${formatRupiah(full.transaction.totalAmount)}", fontWeight = FontWeight.SemiBold)
                                    }
                                    Row(verticalAlignment = Alignment.CenterVertically) {
                                        IconButton(onClick = { previewReceiptTx = full }) {
                                            Icon(AppIcons.Receipt, contentDescription = "Lihat Struk", tint = primaryAccent)
                                        }
                                        IconButton(onClick = { editingTx = full }) {
                                            Icon(Icons.Rounded.Edit, contentDescription = "Koreksi")
                                        }
                                        IconButton(onClick = { cancelTxTarget = full }) {
                                            Icon(Icons.Rounded.Delete, contentDescription = "Batalkan", tint = errorColor)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
                else -> LazyColumn(
                    state = expListState,
                    contentPadding = PaddingValues(16.dp, 12.dp, 16.dp, bottomPadding),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    item {
                        Button(
                            onClick = {
                                editingExpense = null
                                showExpenseDialog = true
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                            shape = RoundedCornerShape(16.dp)
                        ) {
                            Icon(Icons.Rounded.Add, contentDescription = null, tint = Color.White)
                            Text(" Catat Pengeluaran", color = Color.White)
                        }
                    }
                    if (filteredExp.isEmpty()) {
                        item {
                            EmptyStateBento(
                                title = "Belum Ada Pengeluaran",
                                subtitle = "Catat belanja bahan, listrik, atau biaya operasional lain pada periode ini."
                            )
                        }
                    } else {
                        items(filteredExp, key = { it.id }) { exp ->
                            BentoCard(modifier = Modifier.fillMaxWidth()) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(exp.title, fontWeight = FontWeight.SemiBold)
                                        Text("\${exp.category} · \${formatDateId(exp.dateMillis)}", color = MaterialTheme.colorScheme.onSurfaceVariant)
                                        Text("-\${formatRupiah(exp.amount)}", color = errorColor, fontWeight = FontWeight.Bold)
                                    }
                                    Row {
                                        IconButton(onClick = {
                                            editingExpense = exp
                                            showExpenseDialog = true
                                        }) { Icon(Icons.Rounded.Edit, contentDescription = "Ubah") }
                                        IconButton(onClick = { deleteExpTarget = exp }) {
                                            Icon(Icons.Rounded.Delete, contentDescription = "Hapus", tint = errorColor)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

    previewReceiptTx?.let { full ->
        ReceiptPreviewDialog(
            txWithItems = full,
            state = state,
            viewModel = viewModel,
            onDismiss = { previewReceiptTx = null }
        )
    }

    // Dialog Koreksi Transaksi
    editingTx?.let { full ->
        var buyer by remember(full) { mutableStateOf(full.transaction.buyerName) }
        var paymentMethod by remember(full) { mutableStateOf(full.transaction.paymentMethod) }
        var discountType by remember(full) { mutableStateOf(full.transaction.discountType) }
        var discountInput by remember(full) {
            mutableStateOf(if (full.transaction.discountValue > 0) full.transaction.discountValue.toString() else "")
        }
        var note by remember(full) { mutableStateOf(full.transaction.note) }
        var items by remember(full) { mutableStateOf(full.items) }

        AlertDialog(
            onDismissRequest = { editingTx = null },
            shape = RoundedCornerShape(24.dp),
            title = { Text("Koreksi \${full.transaction.invoiceNumber}") },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedTextField(
                        value = buyer,
                        onValueChange = { buyer = it },
                        label = { Text("Nama Pembeli") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(listOf("Tunai", "QRIS", "Transfer", "Lainnya")) { method ->
                            FilterChip(
                                selected = paymentMethod == method,
                                onClick = { paymentMethod = method },
                                label = { Text(method) }
                            )
                        }
                    }
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        FilterChip(
                            selected = discountType == "nominal",
                            onClick = { discountType = "nominal" },
                            label = { Text("Rp") }
                        )
                        FilterChip(
                            selected = discountType == "persen",
                            onClick = { discountType = "persen" },
                            label = { Text("%") }
                        )
                        OutlinedTextField(
                            value = discountInput,
                            onValueChange = { discountInput = it.filter { ch -> ch.isDigit() } },
                            label = { Text("Diskon") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            modifier = Modifier.weight(1f)
                        )
                    }
                    items.forEach { item ->
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text(item.productName, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                IconButton(onClick = {
                                    if (item.quantity > 1) {
                                        items = items.map { if (it.id == item.id) it.copy(quantity = it.quantity - 1) else it }
                                    }
                                }) { Icon(AppIcons.Remove, contentDescription = null) }
                                Text("\${item.quantity}")
                                IconButton(onClick = {
                                    items = items.map { if (it.id == item.id) it.copy(quantity = it.quantity + 1) else it }
                                }) { Icon(Icons.Rounded.Add, contentDescription = null) }
                                if (items.size > 1) {
                                    IconButton(onClick = {
                                        items = items.filter { it.id != item.id }
                                    }) { Icon(Icons.Rounded.Delete, contentDescription = "Hapus Item", tint = errorColor) }
                                }
                            }
                        }
                    }
                    OutlinedTextField(
                        value = note,
                        onValueChange = { note = it },
                        label = { Text("Catatan") },
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val updatedItems = items.map { it.copy(subtotal = it.sellPrice * it.quantity) }
                        val sub = updatedItems.sumOf { it.subtotal }
                        val cost = updatedItems.sumOf { it.costPrice * it.quantity }
                        val discVal = discountInput.toLongOrNull() ?: 0L
                        val disc = if (discountType == "persen") {
                            (sub * discVal.coerceIn(0L, 100L)) / 100L
                        } else {
                            discVal.coerceIn(0L, sub)
                        }
                        val afterDisc = (sub - disc).coerceAtLeast(0L)
                        val tax = kotlin.math.round(afterDisc * full.transaction.taxPercent / 100.0).toLong()
                        val tot = afterDisc + tax
                        val cash = if (paymentMethod == "Tunai") maxOf(full.transaction.cashReceived, tot) else tot
                        val change = if (paymentMethod == "Tunai") (cash - tot).coerceAtLeast(0L) else 0L
                        viewModel.updateSaleCorrection(
                            full.transaction.copy(
                                buyerName = buyer.trim(),
                                paymentMethod = paymentMethod,
                                note = note.trim(),
                                discountType = discountType,
                                discountValue = discVal,
                                subtotal = sub,
                                discountAmount = disc,
                                taxAmount = tax,
                                totalAmount = tot,
                                totalCost = cost,
                                grossProfit = afterDisc - cost,
                                cashReceived = cash,
                                changeAmount = change
                            ),
                            updatedItems
                        )
                        editingTx = null
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                ) { Text("Simpan Koreksi", color = Color.White) }
            },
            dismissButton = { TextButton(onClick = { editingTx = null }) { Text("Batal") } }
        )
    }

    if (showExpenseDialog) {
        var title by remember { mutableStateOf(editingExpense?.title ?: "") }
        var category by remember { mutableStateOf(editingExpense?.category ?: "Bahan Baku") }
        var amount by remember { mutableStateOf(editingExpense?.amount?.toString() ?: "") }
        var note by remember { mutableStateOf(editingExpense?.note ?: "") }
        var err by remember { mutableStateOf<String?>(null) }

        AlertDialog(
            onDismissRequest = { showExpenseDialog = false },
            shape = RoundedCornerShape(24.dp),
            title = { Text(if (editingExpense == null) "Catat Pengeluaran Usaha" else "Ubah Pengeluaran") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = title,
                        onValueChange = { title = it; err = null },
                        label = { Text("Nama Pengeluaran") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = category,
                        onValueChange = { category = it },
                        label = { Text("Kategori") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = amount,
                        onValueChange = { amount = it.filter { ch -> ch.isDigit() }; err = null },
                        label = { Text("Nominal (Rp)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = note,
                        onValueChange = { note = it },
                        label = { Text("Catatan") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    err?.let { Text(it, color = errorColor, style = MaterialTheme.typography.bodyMedium) }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val amt = amount.toLongOrNull() ?: 0L
                        when {
                            title.isBlank() -> err = "Nama pengeluaran wajib diisi."
                            amt <= 0 -> err = "Nominal pengeluaran harus lebih dari 0."
                            else -> {
                                viewModel.saveExpense(
                                    ExpenseEntity(
                                        id = editingExpense?.id ?: UUID.randomUUID().toString(),
                                        title = title.trim(),
                                        category = category.trim().ifBlank { "Operasional" },
                                        amount = amt,
                                        dateMillis = editingExpense?.dateMillis ?: System.currentTimeMillis(),
                                        note = note.trim()
                                    )
                                )
                                showExpenseDialog = false
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary)
                ) { Text("Simpan", color = Color.White) }
            },
            dismissButton = { TextButton(onClick = { showExpenseDialog = false }) { Text("Batal") } }
        )
    }

    cancelTxTarget?.let { target ->
        ConfirmDeleteDialog(
            title = "Batalkan Transaksi?",
            message = "Transaksi \${target.transaction.invoiceNumber} dihapus dan stok produk dikembalikan otomatis.",
            confirmText = "Ya, Batalkan",
            onConfirm = {
                viewModel.cancelSale(target.transaction.id)
                cancelTxTarget = null
            },
            onDismiss = { cancelTxTarget = null }
        )
    }

    deleteExpTarget?.let { exp ->
        ConfirmDeleteDialog(
            title = "Hapus Pengeluaran?",
            message = "Hapus catatan \${exp.title}?",
            onConfirm = {
                viewModel.deleteExpense(exp)
                deleteExpTarget = null
            },
            onDismiss = { deleteExpTarget = null }
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/ui/screens/PengaturanAndPinScreens.kt',
    category: 'Layar Aplikasi',
    description: 'Layar Pengaturan (Profil Usaha, Logo Galeri lokal, Pajak, Mode Gelap instan, PIN Opsional, Backup/Restore DB lokal, Kosongkan/Demo, Panduan Fitur) + Layar Kunci PIN',
    content: `package id.kasirzamrud.offline.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material.icons.rounded.KeyboardArrowUp
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import id.kasirzamrud.offline.ui.components.AppIcons
import id.kasirzamrud.offline.ui.components.BentoCard
import id.kasirzamrud.offline.ui.components.ConfirmDeleteDialog
import id.kasirzamrud.offline.ui.theme.ChampagneGold
import id.kasirzamrud.offline.ui.theme.EmeraldPrimary
import id.kasirzamrud.offline.ui.theme.LocalIsDarkTheme
import id.kasirzamrud.offline.ui.viewmodel.PosMainState
import id.kasirzamrud.offline.ui.viewmodel.PosViewModel
import id.kasirzamrud.offline.util.ExportAndPrinterHelper
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun PengaturanScreen(
    viewModel: PosViewModel,
    state: PosMainState,
    bottomPadding: Dp = 112.dp
) {
    val isDark = LocalIsDarkTheme.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val primaryAccent = MaterialTheme.colorScheme.primary
    val errorColor = MaterialTheme.colorScheme.error

    var form by remember { mutableStateOf(state.settings) }
    var taxPercentInput by remember { mutableStateOf(state.settings.taxPercent.toString()) }
    var confirmClearAction by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(state.settings) {
        form = state.settings
        taxPercentInput = state.settings.taxPercent.let {
            if (it % 1.0 == 0.0) it.toInt().toString() else it.toString()
        }
    }

    val logoLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            scope.launch(Dispatchers.IO) {
                val savedPath = ExportAndPrinterHelper.copyUriToInternalFile(context, uri, "logo")
                withContext(Dispatchers.Main) {
                    form = form.copy(logoUri = savedPath ?: uri.toString())
                }
            }
        }
    }

    val backupLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.CreateDocument("application/octet-stream")
    ) { uri ->
        if (uri != null) viewModel.backupDatabase(uri)
    }

    val restoreLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            viewModel.restoreDatabase(uri) {
                ExportAndPrinterHelper.relaunchApp(context)
            }
        }
    }

    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(16.dp, 16.dp, 16.dp, bottomPadding),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text("Pengaturan & Keamanan", style = MaterialTheme.typography.headlineMedium)
                }
                OutlinedButton(
                    onClick = {
                        val nextDark = !isDark
                        form = form.copy(darkMode = nextDark)
                        viewModel.toggleDarkMode(nextDark, form)
                    },
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Icon(
                        imageVector = if (isDark) AppIcons.LightMode else AppIcons.DarkMode,
                        contentDescription = null,
                        modifier = Modifier.size(18.dp)
                    )
                    Text(if (isDark) " Terang" else " Gelap")
                }
            }
        }

        item {
            BentoCard(modifier = Modifier.fillMaxWidth()) {
                Text("Profil Usaha & Struk", style = MaterialTheme.typography.titleLarge)
                Row(
                    modifier = Modifier.padding(vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    if (!form.logoUri.isNullOrBlank()) {
                        AsyncImage(
                            model = form.logoUri,
                            contentDescription = "Logo Toko",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(52.dp)
                                .clip(RoundedCornerShape(14.dp))
                        )
                    }
                    OutlinedButton(
                        onClick = {
                            logoLauncher.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                        }
                    ) {
                        Text(if (form.logoUri == null) "Pilih Logo Toko" else "Ganti Logo Toko")
                    }
                }
                OutlinedTextField(
                    value = form.storeName,
                    onValueChange = { form = form.copy(storeName = it) },
                    label = { Text("Nama Toko") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = form.ownerName,
                    onValueChange = { form = form.copy(ownerName = it) },
                    label = { Text("Nama Pemilik") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = form.address,
                    onValueChange = { form = form.copy(address = it) },
                    label = { Text("Alamat") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = form.phone,
                    onValueChange = { form = form.copy(phone = it) },
                    label = { Text("Nomor Telepon") },
                    modifier = Modifier.fillMaxWidth()
                )
                OutlinedTextField(
                    value = form.receiptFooter,
                    onValueChange = { form = form.copy(receiptFooter = it) },
                    label = { Text("Teks Footer Struk") },
                    modifier = Modifier.fillMaxWidth()
                )

                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Aktifkan Biaya Layanan / Pajak")
                    Switch(
                        checked = form.taxEnabled,
                        onCheckedChange = { form = form.copy(taxEnabled = it) }
                    )
                }

                if (form.taxEnabled) {
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = form.taxLabel,
                            onValueChange = { form = form.copy(taxLabel = it) },
                            label = { Text("Label Pajak") },
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = taxPercentInput,
                            onValueChange = { taxPercentInput = it },
                            label = { Text("Persen (%)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Mode Gelap")
                    Switch(
                        checked = isDark,
                        onCheckedChange = { enabled ->
                            form = form.copy(darkMode = enabled)
                            viewModel.toggleDarkMode(enabled, form)
                        }
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Kunci PIN Saat Buka Aplikasi")
                    Switch(
                        checked = form.pinEnabled,
                        onCheckedChange = { form = form.copy(pinEnabled = it) }
                    )
                }

                if (form.pinEnabled) {
                    OutlinedTextField(
                        value = form.pinCode,
                        onValueChange = { if (it.length <= 6) form = form.copy(pinCode = it.filter { ch -> ch.isDigit() }) },
                        label = { Text("PIN (4-6 angka)") },
                        visualTransformation = PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Button(
                    onClick = {
                        when {
                            form.storeName.isBlank() -> viewModel.showMessage("Nama toko wajib diisi.")
                            form.pinEnabled && form.pinCode.length !in 4..6 -> viewModel.showMessage("PIN harus 4 sampai 6 angka.")
                            else -> {
                                val pct = (taxPercentInput.replace(',', '.').toDoubleOrNull() ?: 0.0).coerceIn(0.0, 100.0)
                                viewModel.saveSettings(
                                    form.copy(
                                        storeName = form.storeName.trim(),
                                        ownerName = form.ownerName.trim().ifBlank { "Pemilik Toko" },
                                        taxPercent = pct
                                    )
                                )
                            }
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier.fillMaxWidth().padding(top = 10.dp)
                ) {
                    Text("Simpan Pengaturan", color = Color.White)
                }

                if (state.settings.pinEnabled) {
                    OutlinedButton(
                        onClick = { viewModel.lockApp() },
                        modifier = Modifier.fillMaxWidth().padding(top = 6.dp)
                    ) { Text("Kunci Aplikasi Sekarang") }
                }
            }
        }

        item {
            BentoCard(modifier = Modifier.fillMaxWidth()) {
                Text("Backup, Restore & Data", style = MaterialTheme.typography.titleLarge)
                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Button(
                        onClick = { backupLauncher.launch("KasirUsahaPribadi-Backup.db") },
                        colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                        modifier = Modifier.weight(1f)
                    ) { Text("Backup .db", color = Color.White) }
                    OutlinedButton(
                        onClick = { restoreLauncher.launch(arrayOf("*/*")) },
                        modifier = Modifier.weight(1f)
                    ) { Text("Restore .db") }
                }
                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    OutlinedButton(
                        onClick = { confirmClearAction = "seed" },
                        modifier = Modifier.weight(1f)
                    ) { Text("Muat Data Demo") }
                    OutlinedButton(
                        onClick = { confirmClearAction = "empty" },
                        modifier = Modifier.weight(1f)
                    ) { Text("Kosongkan Data", color = errorColor) }
                }
            }
        }

        item {
            var expandedTab by remember { mutableStateOf<String?>("Beranda") }
            val featureGuides = remember {
                listOf(
                    "Beranda" to listOf(
                        "Omzet Penjualan Hari Ini: Total penjualan hari ini beserta jumlah transaksi dan ringkasan laba kotor.",
                        "Laba Kotor & Transaksi Hari Ini: Dihitung otomatis dari selisih harga jual (setelah diskon) dan modal HPP.",
                        "Grafik Penjualan 7 Hari: Ketuk nama hari di bawah grafik untuk melihat omzet dan jumlah transaksi hari itu.",
                        "Produk Terlaris & Perhatian Stok: Menampilkan barang paling laku serta peringatan stok menipis atau habis."
                    ),
                    "Kasir" to listOf(
                        "Keranjang & Catatan Item: Ketuk produk untuk menambah, atur jumlah (+/-), hapus item, dan beri catatan per item.",
                        "Cari & Scan Barcode Offline: Gunakan pencarian teks atau kamera barcode ML Kit tanpa internet.",
                        "Simpan Sementara (Hold Order): Tahan transaksi pembeli yang belum selesai untuk dilanjutkan nanti.",
                        "Diskon, Pajak & Pembayaran: Mendukung diskon Rp/%, pajak opsional, metode Tunai/QRIS/Transfer/Lainnya, tombol nominal cepat, dan hitung kembalian otomatis.",
                        "Struk Digital & Printer 58mm: Nomor otomatis INV-YYYYMMDD-001, bagikan teks/gambar PNG/PDF atau cetak Bluetooth thermal 58mm."
                    ),
                    "Produk" to listOf(
                        "CRUD Produk & Kategori: Tambah, cari, filter kategori, ubah, dan hapus produk beserta foto galeri lokal, HPP, harga jual, satuan, dan batas minimum stok.",
                        "Atur Stok & Label Habis: Tambah stok masuk (restock) atau koreksi manual dengan catatan. Stok 0 otomatis bertanda Habis.",
                        "Riwayat Stok: Mencatat seluruh pergerakan stok dan dapat difilter per produk."
                    ),
                    "Laporan" to listOf(
                        "Periode Laporan: Harian, 7 Hari, Bulanan, dan Rentang Tanggal Kustom.",
                        "Laba Bersih & Rincian: Menampilkan Omzet, HPP, Laba Kotor, Total Pengeluaran, Laba Bersih, rincian metode bayar, dan produk terlaris.",
                        "Struk, Koreksi & Pembatalan Transaksi: Lihat struk lama, ubah item/diskon/pembayaran, atau batalkan transaksi dengan penyesuaian stok otomatis.",
                        "CRUD Pengeluaran & Ekspor: Catat pengeluaran usaha serta ekspor laporan ke CSV atau PDF."
                    ),
                    "Pengaturan" to listOf(
                        "Profil Usaha & Pajak: Atur logo, nama toko, pemilik, alamat, telepon, footer struk, serta pajak/biaya layanan opsional.",
                        "Mode Gelap & Kunci PIN: Ganti tema Terang/Gelap langsung dan aktifkan kunci PIN 4-6 angka tanpa login online.",
                        "Backup, Restore & Kosongkan Data: Simpan dan pulihkan database SQLite lokal (.db), muat data demo, atau kosongkan data."
                    )
                )
            }

            BentoCard(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Panduan Semua Fitur", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                    OutlinedButton(
                        onClick = { expandedTab = if (expandedTab == "ALL") null else "ALL" },
                        shape = RoundedCornerShape(12.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Text(if (expandedTab == "ALL") "Tutup Semua" else "Buka Semua")
                    }
                }
                Spacer(modifier = Modifier.height(6.dp))
                Text(
                    "Ketuk salah satu tab di bawah untuk membaca fungsi lengkap seluruh fitur aplikasi.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
                Spacer(modifier = Modifier.height(10.dp))
                featureGuides.forEachIndexed { idx, (tabTitle, bullets) ->
                    val isOpen = expandedTab == "ALL" || expandedTab == tabTitle
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { expandedTab = if (expandedTab == tabTitle) null else tabTitle }
                            .padding(vertical = 8.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "\${idx + 1}. Tab $tabTitle",
                                fontWeight = FontWeight.SemiBold,
                                color = primaryAccent
                            )
                            Icon(
                                imageVector = if (isOpen) Icons.Rounded.KeyboardArrowUp else Icons.Rounded.KeyboardArrowDown,
                                contentDescription = null
                            )
                        }
                        if (isOpen) {
                            Spacer(modifier = Modifier.height(6.dp))
                            bullets.forEach { desc ->
                                Text(
                                    text = "• $desc",
                                    style = MaterialTheme.typography.bodyMedium,
                                    modifier = Modifier.padding(vertical = 2.dp)
                                )
                            }
                        }
                    }
                    if (idx < featureGuides.lastIndex) {
                        HorizontalDivider(color = ChampagneGold.copy(alpha = 0.25f))
                    }
                }
            }
        }
    }

    confirmClearAction?.let { action ->
        ConfirmDeleteDialog(
            title = if (action == "seed") "Muat Data Contoh Demo?" else "Kosongkan Semua Data?",
            message = if (action == "seed")
                "Data contoh demo akan dimuat ke perangkat Anda."
            else
                "Seluruh produk, kategori, transaksi, dan pengeluaran akan dihapus bersih.",
            confirmText = if (action == "seed") "Ya, Muat Demo" else "Ya, Kosongkan",
            onConfirm = {
                if (action == "seed") viewModel.loadDemoSeed()
                else viewModel.clearAllData()
                confirmClearAction = null
            },
            onDismiss = { confirmClearAction = null }
        )
    }
}

@Composable
fun PinLockScreen(
    storeName: String,
    onSubmitPin: (String) -> Boolean
) {
    val errorColor = MaterialTheme.colorScheme.error
    var pin by remember { mutableStateOf("") }
    var isError by remember { mutableStateOf(false) }

    Surface(
        modifier = Modifier.fillMaxSize(),
        color = MaterialTheme.colorScheme.background
    ) {
        Column(
            modifier = Modifier.fillMaxSize().padding(24.dp),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            BentoCard(modifier = Modifier.fillMaxWidth()) {
                Text(storeName, style = MaterialTheme.typography.headlineMedium)
                Text("Masukkan PIN untuk membuka kasir", style = MaterialTheme.typography.bodyMedium)
                OutlinedTextField(
                    value = pin,
                    onValueChange = {
                        if (it.length <= 6) {
                            pin = it.filter { ch -> ch.isDigit() }
                            isError = false
                        }
                    },
                    visualTransformation = PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword),
                    label = { Text("Kode PIN") },
                    modifier = Modifier.fillMaxWidth().padding(top = 12.dp)
                )
                if (isError) {
                    Text("PIN salah, coba lagi.", color = errorColor)
                }
                Button(
                    onClick = {
                        if (!onSubmitPin(pin)) isError = true
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = EmeraldPrimary),
                    modifier = Modifier.fillMaxWidth().padding(top = 12.dp),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Text("Buka Aplikasi", color = Color.White)
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/id/kasirzamrud/offline/MainActivity.kt',
    category: 'Layar Aplikasi',
    description: 'Entry point Activity ringan dengan 1 tab aktif SaveableStateHolder, ExitTransition.None, dan Dark Mode instan',
    content: `package id.kasirzamrud.offline

import android.app.Application
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.SizeTransform
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarDuration
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.saveable.rememberSaveableStateHolder
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import coil.ImageLoader
import coil.ImageLoaderFactory
import coil.memory.MemoryCache
import coil.request.CachePolicy
import id.kasirzamrud.offline.ui.components.FloatingBottomNavBar
import id.kasirzamrud.offline.ui.components.PosDestination
import id.kasirzamrud.offline.ui.screens.DashboardScreen
import id.kasirzamrud.offline.ui.screens.KasirScreen
import id.kasirzamrud.offline.ui.screens.LaporanPengeluaranScreen
import id.kasirzamrud.offline.ui.screens.PengaturanScreen
import id.kasirzamrud.offline.ui.screens.PinLockScreen
import id.kasirzamrud.offline.ui.screens.ProdukStokScreen
import id.kasirzamrud.offline.ui.theme.KasirZamrudTheme
import id.kasirzamrud.offline.ui.viewmodel.PosViewModel

class KasirZamrudApp : Application(), ImageLoaderFactory {
    override fun newImageLoader(): ImageLoader {
        return ImageLoader.Builder(this)
            .memoryCache {
                MemoryCache.Builder(this)
                    .maxSizePercent(0.14)
                    .build()
            }
            .diskCachePolicy(CachePolicy.DISABLED)
            .allowRgb565(true)
            .crossfade(false)
            .build()
    }
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val viewModel: PosViewModel = viewModel()
            KasirZamrudRoot(viewModel)
        }
    }
}

@Composable
fun KasirZamrudRoot(viewModel: PosViewModel) {
    val state by viewModel.mainState.collectAsState()
    val darkModeOverride by viewModel.darkModeOverride.collectAsState()
    val isUnlocked by viewModel.isUnlocked.collectAsState()
    val snackbarMsg by viewModel.snackbarMessage.collectAsState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(snackbarMsg) {
        snackbarMsg?.let { msg ->
            snackbarHostState.currentSnackbarData?.dismiss()
            snackbarHostState.showSnackbar(msg, duration = SnackbarDuration.Short)
            viewModel.clearMessage()
        }
    }

    val effectiveDarkMode = darkModeOverride ?: state.settings.darkMode

    KasirZamrudTheme(darkTheme = effectiveDarkMode) {
        val needPin = state.settings.pinEnabled && !isUnlocked
        if (needPin) {
            PinLockScreen(
                storeName = state.settings.storeName,
                onSubmitPin = { viewModel.unlockWithPin(it) }
            )
        } else {
            val saveableStateHolder = rememberSaveableStateHolder()
            var currentTab by rememberSaveable { mutableStateOf(PosDestination.BERANDA) }

            BackHandler(enabled = currentTab != PosDestination.BERANDA) {
                currentTab = PosDestination.BERANDA
            }

            Scaffold(
                containerColor = MaterialTheme.colorScheme.background,
                snackbarHost = { SnackbarHost(snackbarHostState) },
                bottomBar = {
                    FloatingBottomNavBar(
                        currentRoute = currentTab.route,
                        onSelect = { dest -> currentTab = dest }
                    )
                }
            ) { innerPadding ->
                val bottomSpace = innerPadding.calculateBottomPadding() + 14.dp
                AnimatedContent(
                    targetState = currentTab,
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(top = innerPadding.calculateTopPadding()),
                    transitionSpec = {
                        val dir = if (targetState.ordinal >= initialState.ordinal) 1 else -1
                        (fadeIn(animationSpec = tween(70)) + slideInHorizontally(
                            animationSpec = tween(85)
                        ) { fullWidth -> dir * (fullWidth / 28) })
                            .togetherWith(ExitTransition.None)
                            .using(SizeTransform(clip = false))
                    },
                    label = "tabTransition"
                ) { tab ->
                    saveableStateHolder.SaveableStateProvider(tab.route) {
                        when (tab) {
                            PosDestination.BERANDA -> DashboardScreen(
                                state = state,
                                bottomPadding = bottomSpace,
                                onOpenKasir = { currentTab = PosDestination.KASIR },
                                onOpenProduk = { currentTab = PosDestination.PRODUK },
                                onLoadSeedDemo = { viewModel.loadDemoSeed() }
                            )
                            PosDestination.KASIR -> KasirScreen(
                                viewModel = viewModel,
                                state = state,
                                bottomPadding = bottomSpace,
                                onOpenProduk = { currentTab = PosDestination.PRODUK }
                            )
                            PosDestination.PRODUK -> ProdukStokScreen(
                                viewModel = viewModel,
                                state = state,
                                bottomPadding = bottomSpace
                            )
                            PosDestination.LAPORAN -> LaporanPengeluaranScreen(
                                viewModel = viewModel,
                                state = state,
                                bottomPadding = bottomSpace
                            )
                            PosDestination.PENGATURAN -> PengaturanScreen(
                                viewModel = viewModel,
                                state = state,
                                bottomPadding = bottomSpace
                            )
                        }
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'README_ANDROID_STUDIO.md',
    category: 'Panduan & Aset',
    description: 'Struktur folder lengkap, cara menambah file font ke res/font/, menjalankan di Android Studio, dan membuat file APK',
    content: `# Kasir Usaha Pribadi — Panduan Android Studio & Pembuatan APK

Aplikasi kasir (Point of Sale) **100% OFFLINE** untuk usaha pribadi tunggal menggunakan Kotlin, Jetpack Compose + Material 3, Room SQLite, MVVM + StateFlow, Navigation Compose, ML Kit Bundled Barcode Scanner, dan dukungan printer Bluetooth thermal 58mm.

---

## 1. Struktur Folder Proyek Lengkap

\`\`\`text
KasirZamrudOffline/
├── settings.gradle.kts
├── gradle.properties
├── build.gradle.kts
├── gradle/
│   └── libs.versions.toml
└── app/
    ├── build.gradle.kts
    └── src/main/
        ├── AndroidManifest.xml                  # Tanpa izin INTERNET
        ├── res/
        │   ├── font/                            # Bundel font lokal (.ttf)
        │   │   ├── playfair_display_semibold.ttf
        │   │   ├── playfair_display_bold.ttf
        │   │   ├── poppins_regular.ttf
        │   │   ├── poppins_semibold.ttf
        │   │   ├── cormorant_garamond_semibold.ttf
        │   │   └── fraunces_warm_semibold.ttf
        │   ├── values/
        │   │   ├── strings.xml
        │   │   └── themes.xml
        │   └── xml/
        │       └── file_paths.xml               # Untuk berbagi gambar/PDF/CSV offline
        └── java/id/kasirzamrud/offline/
            ├── MainActivity.kt                  # KasirZamrudApp + Navigasi Utama
            ├── data/
            │   ├── local/
            │   │   ├── PosDatabase.kt           # SQLite Room Database + WAL Checkpoint
            │   │   ├── dao/PosDaos.kt           # DAO & @Transaction atomik penjualan/stok
            │   │   └── entity/PosEntities.kt    # Semua entitas tabel lokal
            │   └── repository/
            │       └── PosRepository.kt         # Validasi & aturan bisnis offline
            ├── ui/
            │   ├── components/
            │   │   └── BentoComponents.kt       # BentoCard 26dp, CountUp, Floating Nav
            │   ├── screens/
            │   │   ├── DashboardScreen.kt       # Beranda Bento Grid + Grafik 7 Hari
            │   │   ├── KasirScreen.kt           # Kasir + Scan Barcode + Struk Teks/PNG/PDF + 58mm
            │   │   ├── ProdukStokScreen.kt      # CRUD Produk, Kategori, Riwayat Stok
            │   │   ├── LaporanPengeluaranScreen.kt # Laporan Harian/Mingguan/Bulanan/Kustom
            │   │   └── PengaturanAndPinScreens.kt  # Profil, Logo, PIN, Tema Gelap, Backup DB
            │   ├── theme/
            │   │   ├── Color.kt                 # Hijau Zamrud, Sage, Krem, Emas Champagne
            │   │   ├── Type.kt                  # Playfair Display + Poppins lokal
            │   │   └── Theme.kt                 # Material 3 Light/Dark Theme
            │   └── viewmodel/
            │       └── PosViewModel.kt          # StateFlow & aksi seluruh aplikasi
            └── util/
                ├── Formatters.kt                # Format Rupiah & generator INV-YYYYMMDD-001
                └── ExportAndPrinterHelper.kt    # Teks, Gambar PNG, PDF, CSV, Thermal 58mm, Backup .db
\`\`\`

---

## 2. Langkah Menyiapkan Font Lokal (Wajib Sebelum Build)

Karena aplikasi berjalan **tanpa internet**, font dibundel langsung di folder \`app/src/main/res/font/\`:
1. Unduh font **Playfair Display** (\`PlayfairDisplay-SemiBold.ttf\`, \`PlayfairDisplay-Bold.ttf\`) dan **Poppins** (\`Poppins-Regular.ttf\`, \`Poppins-SemiBold.ttf\`).
2. Buat folder \`app/src/main/res/font/\` di Android Studio.
3. Salin ke-4 file \`.ttf\` tersebut lalu ubah namanya menjadi huruf kecil dengan garis bawah:
   - \`playfair_display_semibold.ttf\`
   - \`playfair_display_bold.ttf\`
   - \`poppins_regular.ttf\`
   - \`poppins_semibold.ttf\`

---

## 3. Cara Menjalankan di Android Studio

1. Ekstrak file ZIP proyek (\`KasirZamrud-AndroidKotlin.zip\`) ke folder kerja Anda.
2. Buka **Android Studio** (disarankan versi Ladybug / Meerkat atau lebih baru dengan JDK 17).
3. Pilih **File → Open**, lalu arahkan ke folder \`KasirZamrudOffline\`.
4. Tunggu proses **Gradle Sync** selesai.
5. Sambungkan HP Android (aktifkan *USB Debugging*) atau jalankan Emulator Android (API 26+).
6. Tekan tombol **Run ▶** (Shift + F10).

---

## 4. Cara Membuat File APK (Siap Dipasang di HP)

### A. APK Debug (Untuk Pemakaian Pribadi Langsung)
1. Di menu atas Android Studio, klik **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
2. Setelah selesai, klik tautan **locate** pada notifikasi kanan bawah, atau buka folder:
   \`app/build/outputs/apk/debug/app-debug.apk\`
3. Salin file \`app-debug.apk\` ke HP Anda lalu pasang (*Install*).

### B. APK Release (Ukuran Lebih Kecil & Teroptimasi)
1. Klik **Build → Generate Signed Bundle / APK...** → pilih **APK** → klik **Next**.
2. Pilih **Create new...** untuk membuat *keystore* pribadi (simpan password keystore dengan aman agar nanti bisa update versi aplikasi).
3. Pilih build variant **release**, centang **V2 (Full APK Signature)**, lalu klik **Finish**.
4. File APK siap pakai berada di \`app/release/app-release.apk\`.
`,
  },
];
