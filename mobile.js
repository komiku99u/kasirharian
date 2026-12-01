/* =========================================================
   MOBILE UI CONTROLLER
   Terhubung langsung ke state & fungsi inti di script.js
   ========================================================= */

let mCurrentView = "home";
let mEditingProductIndex = null;
let mSortDir = null; // null | "asc" | "desc"
let mProductLimit = 80;
let mPosLimit = 80;
let mToastTimer = null;
let mScanTimer = null;

function mShowToast(msg) {
  const box = document.getElementById("m-toast-box");
  const text = document.getElementById("m-toast-message");
  if (!box || !text) return;

  text.textContent = msg;
  box.classList.remove("m-hidden");
  clearTimeout(mToastTimer);
  mToastTimer = setTimeout(() => {
    box.classList.add("m-hidden");
  }, 2000);
}

function mToggleDrawer(open) {
  const drawer = document.getElementById("m-sidebar-drawer");
  const overlay = document.getElementById("m-sidebar-overlay");
  if (!drawer || !overlay) return;

  if (open) {
    overlay.classList.remove("m-hidden");
    requestAnimationFrame(() => {
      overlay.classList.add("open");
      drawer.classList.add("open");
    });
  } else {
    drawer.classList.remove("open");
    overlay.classList.remove("open");
    setTimeout(() => {
      overlay.classList.add("m-hidden");
    }, 250);
  }
}

function mRunMenuAction(fn) {
  mToggleDrawer(false);
  if (typeof fn === "function") {
    fn();
  }
}

function mTriggerImportCSV() {
  const input = document.getElementById("importFile");
  if (input) {
    input.value = "";
    input.click();
  }
}

function mNavigate(viewName) {
  mToggleDrawer(false);
  mCurrentView = viewName;

  document.querySelectorAll("#mobileApp .m-view").forEach((el) => {
    el.classList.add("m-hidden");
  });

  const target = document.getElementById(`m-view-${viewName}`);
  if (target) {
    target.classList.remove("m-hidden");
  }

  document.querySelectorAll("#mobileApp .m-drawer-item[data-menu]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.menu === viewName);
  });

  if (viewName === "products") {
    mRenderProductList(true);
  } else if (viewName === "pos-select") {
    mRenderPosProductList(true);
    mUpdateCartBadge();
  } else if (viewName === "pos-cart") {
    const deskBayar = document.getElementById("bayar");
    const mobBayar = document.getElementById("m-bayar");
    if (deskBayar && mobBayar) {
      mobBayar.value = deskBayar.value;
    }
    mRenderCart();
  }
}

/* =========================================================
   HELPER FILTER & SORT PRODUK (TANPA UBAH URUTAN ASLI)
   ========================================================= */
function mGetFilteredIndices(keyword) {
  const q = (keyword || "").toLowerCase().trim();
  const indices = [];

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    if (!q) {
      indices.push(i);
    } else {
      const nama = (p.nama || "").toLowerCase();
      const barcode = (p.barcode || "").toLowerCase();
      if (nama.includes(q) || barcode.includes(q)) {
        indices.push(i);
      }
    }
  }

  if (mSortDir === "asc") {
    indices.sort((a, b) => (products[a].nama || "").localeCompare(products[b].nama || ""));
  } else if (mSortDir === "desc") {
    indices.sort((a, b) => (products[b].nama || "").localeCompare(products[a].nama || ""));
  }

  return indices;
}

function mSortProducts() {
  mSortDir = mSortDir === "asc" ? "desc" : "asc";
  if (mCurrentView === "products") {
    mRenderProductList(true);
  } else if (mCurrentView === "pos-select") {
    mRenderPosProductList(true);
  }
  mShowToast(mSortDir === "asc" ? "Diurutkan A - Z" : "Diurutkan Z - A");
}

/* =========================================================
   DAFTAR PRODUK
   ========================================================= */
function mToggleProductSearch() {
  const bar = document.getElementById("m-product-search-bar");
  const input = document.getElementById("m-product-search-input");
  if (!bar || !input) return;

  const willShow = bar.classList.contains("m-hidden");
  bar.classList.toggle("m-hidden");
  if (willShow) {
    input.focus();
  } else {
    input.value = "";
    mRenderProductList(true);
  }
}

function mRenderProductList(resetLimit = false) {
  const container = document.getElementById("m-product-list-container");
  const countLabel = document.getElementById("m-product-count-label");
  if (!container || !countLabel) return;

  if (resetLimit) {
    mProductLimit = 80;
    container.scrollTop = 0;
  }

  const keyword = document.getElementById("m-product-search-input")?.value || "";
  const indices = mGetFilteredIndices(keyword);

  countLabel.textContent = `Produk: ${rupiah(indices.length)}`;

  if (indices.length === 0) {
    container.innerHTML = `<div class="m-empty-state">Tidak ada produk</div>`;
    return;
  }

  const visible = indices.slice(0, mProductLimit);
  let html = visible
    .map((idx) => {
      const p = products[idx];
      const barcodeText = p.barcode ? escapeHtml(p.barcode) : "-";
      const barcodeIcon = p.barcode
        ? `<svg style="width:15px;height:15px" viewBox="0 0 24 24" fill="currentColor"><path d="M2 6h2v12H2V6zm3 0h1v12H5V6zm2 0h2v12H7V6zm3 0h1v12h-1V6zm2 0h2v12h-2V6zm3 0h1v12h-1V6zm2 0h3v12h-3V6zm4 0h1v12h-1V6z"/></svg>`
        : "";
      return `
        <div class="m-product-row" onclick="mOpenProductForm(${idx})">
          <div class="m-product-row-left">
            <div class="m-product-name">${escapeHtml(p.nama)}</div>
            <div class="m-product-barcode-sub">${barcodeText}</div>
          </div>
          <div class="m-product-row-right">
            <div class="m-product-price">Rp ${rupiah(p.harga)}</div>
            <div class="m-product-badges">${barcodeIcon}</div>
          </div>
        </div>
      `;
    })
    .join("");

  if (indices.length > mProductLimit) {
    const sisa = indices.length - mProductLimit;
    html += `
      <div class="m-load-more-wrap">
        <button type="button" class="m-load-more-btn" onclick="mLoadMoreProducts()">
          Tampilkan lebih banyak (${rupiah(sisa)} lagi)
        </button>
      </div>
    `;
  }

  container.innerHTML = html;
}

function mLoadMoreProducts() {
  mProductLimit += 100;
  mRenderProductList(false);
}

/* =========================================================
   FORM TAMBAH / EDIT PRODUK
   ========================================================= */
function mOpenProductForm(index = null) {
  const titleEl = document.getElementById("m-form-product-title");
  const nameEl = document.getElementById("m-form-prod-name");
  const hargaEl = document.getElementById("m-form-prod-harga");
  const barcodeEl = document.getElementById("m-form-prod-barcode");
  const deleteWrap = document.getElementById("m-form-delete-wrap");

  if (index !== null && index !== undefined && products[index]) {
    mEditingProductIndex = index;
    const p = products[index];
    titleEl.textContent = "Edit Produk";
    nameEl.value = p.nama || "";
    hargaEl.value = p.harga || "";
    barcodeEl.value = p.barcode || "";
    deleteWrap.classList.remove("m-hidden");
  } else {
    mEditingProductIndex = null;
    titleEl.textContent = "Tambah Produk";
    nameEl.value = "";
    hargaEl.value = "";
    barcodeEl.value = "";
    deleteWrap.classList.add("m-hidden");
  }

  mUpdateDuplikatWarning();
  mNavigate("product-form");
}

function mUpdateDuplikatWarning() {
  const infoEl = document.getElementById("m-form-duplikat-info");
  const barcodeEl = document.getElementById("m-form-prod-barcode");
  const nameEl = document.getElementById("m-form-prod-name");
  if (!infoEl || !barcodeEl || !nameEl) return;

  const excludeIdx = mEditingProductIndex !== null ? mEditingProductIndex : -1;
  const { duplikatBarcode, duplikatNama } = cekDuplikatProduk(
    barcodeEl.value,
    nameEl.value,
    excludeIdx
  );

  if (duplikatBarcode || duplikatNama) {
    infoEl.textContent = "⚠️ " + formatPesanDuplikatProduk(duplikatBarcode, duplikatNama);
    infoEl.classList.remove("m-hidden");
  } else {
    infoEl.textContent = "";
    infoEl.classList.add("m-hidden");
  }
}

function mSaveProduct() {
  const nama = (document.getElementById("m-form-prod-name")?.value || "").trim().toUpperCase();
  const harga = Number(document.getElementById("m-form-prod-harga")?.value || 0);
  let barcode = (document.getElementById("m-form-prod-barcode")?.value || "").trim();

  if (!nama || !harga) {
    showAlert("Lengkapi data produk");
    return;
  }

  const excludeIdx = mEditingProductIndex !== null ? mEditingProductIndex : -1;
  const { duplikatBarcode, duplikatNama } = cekDuplikatProduk(barcode, nama, excludeIdx);
  if (duplikatBarcode || duplikatNama) {
    showAlert(formatPesanDuplikatProduk(duplikatBarcode, duplikatNama));
    return;
  }

  if (!barcode) {
    barcode = "PLU-" + Date.now().toString().slice(-6);
  }

  if (mEditingProductIndex !== null && products[mEditingProductIndex]) {
    products[mEditingProductIndex] = {
      barcode,
      nama,
      harga,
      gambar: products[mEditingProductIndex].gambar || "",
    };
    mShowToast("Perubahan produk disimpan");
  } else {
    products.unshift({
      barcode,
      nama,
      harga,
      gambar: "",
    });
    mShowToast("Produk ditambahkan");
  }

  saveProducts();
  renderProdukGrid();
  cariProduk();
  mEditingProductIndex = null;
  mNavigate("products");
}

function mDeleteEditingProduct() {
  if (mEditingProductIndex === null || !products[mEditingProductIndex]) return;
  const countBefore = products.length;
  hapusProduk(mEditingProductIndex);
  if (products.length < countBefore) {
    mEditingProductIndex = null;
    mNavigate("products");
    mShowToast("Produk dihapus");
  }
}

/* =========================================================
   TRANSAKSI BARU (PILIH PRODUK)
   ========================================================= */
function mTogglePosBarcode() {
  const bar = document.getElementById("m-pos-barcode-bar");
  const input = document.getElementById("m-scanBarcode");
  if (!bar || !input) return;

  const willShow = bar.classList.contains("m-hidden");
  bar.classList.toggle("m-hidden");
  if (willShow) {
    input.focus();
  } else {
    input.value = "";
  }
}

function mTogglePosSearch() {
  const bar = document.getElementById("m-pos-search-bar");
  const input = document.getElementById("m-pos-search-input");
  if (!bar || !input) return;

  const willShow = bar.classList.contains("m-hidden");
  bar.classList.toggle("m-hidden");
  if (willShow) {
    input.focus();
  } else {
    input.value = "";
    mRenderPosProductList(true);
  }
}

function mRenderPosProductList(resetLimit = false) {
  const container = document.getElementById("m-pos-product-list");
  if (!container) return;

  if (resetLimit) {
    mPosLimit = 80;
    container.scrollTop = 0;
  }

  const keyword = document.getElementById("m-pos-search-input")?.value || "";
  const indices = mGetFilteredIndices(keyword);

  if (indices.length === 0) {
    container.innerHTML = `<div class="m-empty-state">Produk tidak ditemukan</div>`;
    return;
  }

  const visible = indices.slice(0, mPosLimit);
  let html = visible
    .map((idx) => {
      const p = products[idx];
      return `
        <div class="m-pos-item">
          <div class="m-pos-item-info" onclick="mAddToCart(${idx})">
            <div class="m-pos-item-name">${escapeHtml(p.nama)}</div>
            <div class="m-pos-item-price">Rp ${rupiah(p.harga)}</div>
          </div>
          <button type="button" class="m-pos-add-btn" onclick="mAddToCart(${idx})" aria-label="Tambah ${escapeHtml(p.nama)}">+</button>
        </div>
      `;
    })
    .join("");

  if (indices.length > mPosLimit) {
    const sisa = indices.length - mPosLimit;
    html += `
      <div class="m-load-more-wrap">
        <button type="button" class="m-load-more-btn" onclick="mLoadMorePosProducts()">
          Tampilkan lebih banyak (${rupiah(sisa)} lagi)
        </button>
      </div>
    `;
  }

  container.innerHTML = html;
}

function mLoadMorePosProducts() {
  mPosLimit += 100;
  mRenderPosProductList(false);
}

function mAddToCart(index) {
  const p = products[index];
  if (!p) return;
  tambahKeCart(index);
  mShowToast(`+1 ${p.nama}`);
}

function mUpdateCartBadge() {
  const badge = document.getElementById("m-pos-cart-badge");
  if (!badge) return;
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);
  badge.textContent = totalQty;
}

/* =========================================================
   KERANJANG & PEMBAYARAN
   ========================================================= */
function mRenderCart() {
  const container = document.getElementById("m-cart-items-container");
  const totalEl = document.getElementById("m-cart-total-amount");
  const prodCountEl = document.getElementById("m-cart-summary-products");
  const itemCountEl = document.getElementById("m-cart-summary-items");
  if (!container || !totalEl || !prodCountEl || !itemCountEl) return;

  if (cart.length === 0) {
    container.innerHTML = `
      <div class="m-cart-empty">
        <svg style="width:36px;height:36px" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
        <p>Keranjang transaksi masih kosong</p>
      </div>
    `;
  } else {
    container.innerHTML = cart
      .map((item, idx) => {
        const subtotal = item.harga * item.qty;
        return `
          <div class="m-cart-row">
            <div class="m-cart-row-top">
              <div class="m-cart-item-name">${idx + 1}. ${escapeHtml(item.nama)}</div>
              <div class="m-cart-qty-box">
                <button type="button" class="m-qty-btn" onclick="ubahQty(${idx}, -1)" aria-label="Kurangi">-</button>
                <span class="m-qty-val">${item.qty}</span>
                <button type="button" class="m-qty-btn" onclick="ubahQty(${idx}, 1)" aria-label="Tambah">+</button>
              </div>
              <div class="m-cart-item-sub">${rupiah(subtotal)}</div>
            </div>
            <div class="m-cart-row-mid">
              <span class="m-cart-unit-price">Rp ${rupiah(item.harga)}</span>
              <button type="button" class="m-cart-del-btn" onclick="ubahQty(${idx}, -${item.qty})">
                <span>Hapus</span>
              </button>
            </div>
          </div>
        `;
      })
      .join("");
  }

  const total = getTotal();
  const totalQty = cart.reduce((sum, item) => sum + item.qty, 0);

  totalEl.textContent = `Rp ${rupiah(total)}`;
  prodCountEl.textContent = `Produk: ${cart.length}`;
  itemCountEl.textContent = `Jumlah item: ${totalQty}`;
  mUpdateCartBadge();
  mUpdateKembalian();
}

function mUpdateKembalian() {
  const mobBayar = document.getElementById("m-bayar");
  const kembalianEl = document.getElementById("m-kembalian");
  const rowEl = document.getElementById("m-kembalian-row");
  if (!mobBayar || !kembalianEl || !rowEl) return;

  const bayarVal = Number(mobBayar.value || 0);
  const selisih = bayarVal - getTotal();
  kembalianEl.textContent = rupiah(selisih);
  rowEl.classList.toggle("kurang", selisih < 0);
}

function mSyncBayarFromMobile() {
  const mobBayar = document.getElementById("m-bayar");
  const deskBayar = document.getElementById("bayar");
  if (mobBayar && deskBayar) {
    deskBayar.value = mobBayar.value;
    updateKembalian();
  }
  mUpdateKembalian();
}

function mBayarPas() {
  bayarPas();
  const deskBayar = document.getElementById("bayar");
  const mobBayar = document.getElementById("m-bayar");
  if (deskBayar && mobBayar) {
    mobBayar.value = deskBayar.value;
  }
  mUpdateKembalian();
}

function mTambahBayar(nominal) {
  tambahBayar(nominal);
  const deskBayar = document.getElementById("bayar");
  const mobBayar = document.getElementById("m-bayar");
  if (deskBayar && mobBayar) {
    mobBayar.value = deskBayar.value;
  }
  mUpdateKembalian();
}

function mResetBayar() {
  resetBayar();
  const mobBayar = document.getElementById("m-bayar");
  if (mobBayar) {
    mobBayar.value = "";
  }
  mUpdateKembalian();
}

function mProsesBayar() {
  const mobBayar = document.getElementById("m-bayar");
  const deskBayar = document.getElementById("bayar");
  if (mobBayar && deskBayar) {
    deskBayar.value = mobBayar.value;
  }

  prosesBayar();

  if (cart.length === 0 && mobBayar) {
    mobBayar.value = "";
    mRenderCart();
  }
}

/* =========================================================
   BARCODE SCANNER MOBILE & SINKRONISASI UI
   ========================================================= */
function refreshMobileUI() {
  mUpdateCartBadge();
  if (mCurrentView === "products") {
    mRenderProductList(false);
  } else if (mCurrentView === "pos-select") {
    mRenderPosProductList(false);
  } else if (mCurrentView === "pos-cart") {
    mRenderCart();
  }
}

(function initMobileUI() {
  const mScan = document.getElementById("m-scanBarcode");
  if (mScan) {
    const handleBarcodeLookup = () => {
      const kode = mScan.value.trim();
      if (!kode) return;

      const produk = productIndex[kode];
      if (produk) {
        tambahKeCart(produk.index);
        mScan.value = "";
        mShowToast(`+1 ${produk.nama}`);
      } else {
        showAlert("Barcode tidak ditemukan");
      }
    };

    mScan.addEventListener("input", () => {
      clearTimeout(mScanTimer);
      mScanTimer = setTimeout(handleBarcodeLookup, 200);
    });

    mScan.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        clearTimeout(mScanTimer);
        handleBarcodeLookup();
      }
    });
  }

  // Auto load more saat scroll mendekati bawah
  const prodListEl = document.getElementById("m-product-list-container");
  if (prodListEl) {
    prodListEl.addEventListener("scroll", () => {
      if (prodListEl.scrollTop + prodListEl.clientHeight >= prodListEl.scrollHeight - 120) {
        const keyword = document.getElementById("m-product-search-input")?.value || "";
        const total = mGetFilteredIndices(keyword).length;
        if (mProductLimit < total) {
          mLoadMoreProducts();
        }
      }
    });
  }

  const posListEl = document.getElementById("m-pos-product-list");
  if (posListEl) {
    posListEl.addEventListener("scroll", () => {
      if (posListEl.scrollTop + posListEl.clientHeight >= posListEl.scrollHeight - 120) {
        const keyword = document.getElementById("m-pos-search-input")?.value || "";
        const total = mGetFilteredIndices(keyword).length;
        if (mPosLimit < total) {
          mLoadMorePosProducts();
        }
      }
    });
  }

  const mFormBarcode = document.getElementById("m-form-prod-barcode");
  const mFormName = document.getElementById("m-form-prod-name");
  if (mFormBarcode) {
    mFormBarcode.addEventListener("input", mUpdateDuplikatWarning);
    mFormBarcode.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const excludeIdx = mEditingProductIndex !== null ? mEditingProductIndex : -1;
        const { duplikatBarcode } = cekDuplikatProduk(mFormBarcode.value, "", excludeIdx);
        if (duplikatBarcode) {
          e.preventDefault();
          showAlert(formatPesanDuplikatProduk(duplikatBarcode, null));
        }
      }
    });
  }
  if (mFormName) {
    mFormName.addEventListener("input", mUpdateDuplikatWarning);
  }

  // Mulai di halaman Home dan render awal
  mNavigate("home");
  mUpdateCartBadge();
})();
