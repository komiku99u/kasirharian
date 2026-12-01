let editIndex = -1;
let products = JSON.parse(localStorage.getItem("products") || "[]");
let productIndex = {};
let cart = [];
let halamanProduk = 0;
const produkPerHalaman = 24;
let sudahBayar = false;

let editProdukIndex = -1;

// Simpan pilihan tampilan katalog
let tampilanProduk =
  localStorage.getItem("tampilanProduk") || "grid";

function buildProductIndex() {
  productIndex = {};

  products.forEach((p, index) => {
    if (!p.barcode) return;

    productIndex[p.barcode] = {
      ...p,
      index,
    };
  });
}

function saveProducts() {
  localStorage.setItem("products", JSON.stringify(products));

  buildProductIndex();

  console.log(
    "Jumlah index:",
    Object.keys(productIndex).length
  );
}

function exportCSV() {
  let csv = "barcode,nama,harga\n";

  products.forEach((p) => {
    csv += `"${p.barcode}","${p.nama}",${p.harga}\n`;
  });

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const a = document.createElement("a");

  a.href = URL.createObjectURL(blob);

  a.download = "produk.csv";

  a.click();
}

function rupiah(n) {
  return Number(n).toLocaleString("id-ID");
}


/* =========================================================
   KATALOG PRODUK
   ========================================================= */

function renderProdukGrid() {
  const grid =
    document.getElementById("produkGrid");

  if (!grid) return;

  grid.innerHTML = "";

  /*
   * Terapkan mode Grid / List
   */
  grid.classList.toggle(
    "produk-list-view",
    tampilanProduk === "list"
  );

  const btnGrid =
    document.getElementById("btnGridView");

  const btnList =
    document.getElementById("btnListView");

  if (btnGrid) {
    btnGrid.classList.toggle(
      "active",
      tampilanProduk === "grid"
    );
  }

  if (btnList) {
    btnList.classList.toggle(
      "active",
      tampilanProduk === "list"
    );
  }

  const awal =
    halamanProduk * produkPerHalaman;

  const akhir =
    awal + produkPerHalaman;

  const tampil =
    products.slice(awal, akhir);

  tampil.forEach((p) => {
    const index =
      products.indexOf(p);

    /*
     * Jika produk tidak mempunyai URL gambar,
     * gunakan placeholder.
     */
    const gambar =
      p.gambar && p.gambar.trim();

    let gambarHTML = "";

    if (gambar) {
      /*
       * Produk mempunyai gambar.
       * Jika URL rusak, gunakan placeholder.
       */
      gambarHTML = `
        <img
          src="${gambar}"
          alt="${escapeHtml(p.nama)}"
          onerror="
            this.style.display='none';
            this.nextElementSibling.style.display='flex';
          "
        >

        <div
          class="produk-placeholder"
          style="display:none;"
        >
          <span>NO IMAGE</span>
          <b>${escapeHtml(p.nama)}</b>
        </div>
      `;
    } else {
      /*
       * Tidak ada URL gambar.
       */
      gambarHTML = `
        <div class="produk-placeholder">
          <span>NO IMAGE</span>
          <b>${escapeHtml(p.nama)}</b>
        </div>
      `;
    }

    grid.innerHTML += `
      <div
        class="produk-card"
        onclick="tambahKeCart(${index})"
      >

        <div class="produk-image">
          ${gambarHTML}
        </div>

        <div class="produk-info">

          <b>${escapeHtml(p.nama)}</b>

          <div class="produk-footer">

            <span>
              Rp ${rupiah(p.harga)}
            </span>

            <button
              class="edit-produk"
              onclick="
                event.stopPropagation();
                bukaEditProduk(${index});
              "
            >
              ✏️
            </button>

          </div>

        </div>

      </div>
    `;
  });

  const totalHalaman =
    Math.max(
      1,
      Math.ceil(
        products.length /
        produkPerHalaman
      )
    );

  document.getElementById(
    "halamanProduk"
  ).textContent =
    halamanProduk +
    1 +
    " / " +
    totalHalaman;

  const tombolPrev =
    document.getElementById(
      "btnPrev"
    );

  const tombolNext =
    document.getElementById(
      "btnNext"
    );

  if (tombolPrev) {
    tombolPrev.disabled =
      halamanProduk === 0;
  }

  if (tombolNext) {
    tombolNext.disabled =
      halamanProduk >=
      totalHalaman - 1;
  }
}


/*
 * Mengubah tampilan katalog:
 *
 * grid = dengan gambar
 * list = tanpa gambar
 */
function ubahTampilanProduk(mode) {
  if (
    mode !== "grid" &&
    mode !== "list"
  ) {
    return;
  }

  tampilanProduk = mode;

  localStorage.setItem(
    "tampilanProduk",
    mode
  );

  renderProdukGrid();
}


function nextProduk() {
  const totalHalaman =
    Math.ceil(
      products.length /
      produkPerHalaman
    );

  if (
    halamanProduk <
    totalHalaman - 1
  ) {
    halamanProduk++;

    renderProdukGrid();
  }
}


function prevProduk() {
  if (halamanProduk > 0) {
    halamanProduk--;

    renderProdukGrid();
  }
}


/* =========================================================
   EDIT PRODUK
   ========================================================= */

function bukaEditProduk(index) {
  editProdukIndex = index;

  const p = products[index];

  document.getElementById(
    "editBarcode"
  ).value = p.barcode;

  document.getElementById(
    "editNama"
  ).value = p.nama;

  document.getElementById(
    "editHarga"
  ).value = p.harga;

  document.getElementById(
    "editProdukPopup"
  ).style.display = "flex";
}


function tutupEditProduk() {
  document.getElementById(
    "editProdukPopup"
  ).style.display = "none";

  editProdukIndex = -1;
}


async function simpanEditProduk() {
  const btnSimpan =
    document.querySelector(
      "#editProdukPopup .popup-buttons button"
    );

  const btnBatal =
    document.querySelector(
      "#editProdukPopup .danger"
    );

  btnSimpan.disabled = true;
  btnBatal.disabled = true;

  btnSimpan.textContent =
    "⏳ Menyimpan...";

  if (editProdukIndex < 0) {
    return;
  }

  const nama =
    document.getElementById(
      "editNama"
    ).value.trim();

  const harga =
    Number(
      document.getElementById(
        "editHarga"
      ).value
    );

  if (!nama || !harga) {
    showAlert(
      "Nama dan harga wajib diisi"
    );

    return;
  }

  const produk =
    products[editProdukIndex];

  const data = {
    barcode: produk.barcode,
    nama: nama,
    harga: harga,
  };

  try {
    const url =
      `https://script.google.com/macros/s/AKfycbzTLMB4ZQBHozoLVMIaKXhQALfbXbiEb2Fmg792LYj9BtILo669V1l8-4XfNtfIJJs/exec` +
      `?action=update` +
      `&barcode=${encodeURIComponent(
        produk.barcode
      )}` +
      `&nama=${encodeURIComponent(
        nama
      )}` +
      `&harga=${encodeURIComponent(
        harga
      )}`;

    const res =
      await fetch(url);

    const hasil =
      await res.json();

    if (!hasil.success) {
      showAlert(
        "Gagal memperbarui Spreadsheet"
      );

      return;
    }

    produk.nama = nama;

    produk.harga = harga;

    saveProducts();

    renderProdukGrid();

    cariProduk();

    btnSimpan.disabled = false;
    btnBatal.disabled = false;

    btnSimpan.textContent =
      "Simpan";

    tutupEditProduk();

    showAlert(
      "Produk berhasil diperbarui"
    );
  } catch (err) {
    console.error(err);

    showAlert(
      "Tidak dapat terhubung ke Apps Script"
    );
  } finally {
    btnSimpan.disabled = false;
    btnBatal.disabled = false;

    btnSimpan.textContent =
      "Simpan";
  }
}


/* =========================================================
   TAMBAH PRODUK
   ========================================================= */

function tambahProduk() {
  const barcode =
    document
      .getElementById("barcode")
      .value
      .trim();

  const nama =
    document
      .getElementById("nama")
      .value
      .trim();

  const harga =
    Number(
      document
        .getElementById("harga")
        .value
    );

  if (!nama || !harga) {
    showAlert(
      "Lengkapi data produk"
    );

    return;
  }

  if (editIndex >= 0) {
    products[editIndex] = {
      barcode,
      nama,
      harga,
      gambar:
        products[editIndex].gambar ||
        "",
    };

    editIndex = -1;

    document.getElementById(
      "btnBatal"
    ).style.display = "none";

    document.getElementById(
      "btnProduk"
    ).textContent =
      "Tambah Produk";
  } else {
    products.unshift({
      barcode,
      nama,
      harga,
      gambar: "",
    });
  }

  saveProducts();

  renderProdukGrid();

  buildProductIndex();

  console.log(
    "Jumlah index:",
    Object.keys(productIndex).length
  );

  cariProduk();

  document.getElementById(
    "barcode"
  ).value = "";

  document.getElementById(
    "nama"
  ).value = "";

  document.getElementById(
    "harga"
  ).value = "";
}


function hapusProduk(index) {
  if (
    !confirm("Hapus produk?")
  ) {
    return;
  }

  products.splice(index, 1);

  saveProducts();

  renderProdukGrid();

  buildProductIndex();

  console.log(
    "Jumlah index:",
    Object.keys(productIndex).length
  );

  cariProduk();
}


function editProduk(index) {
  const p = products[index];

  document.getElementById(
    "barcode"
  ).value = p.barcode;

  document.getElementById(
    "nama"
  ).value = p.nama;

  document.getElementById(
    "harga"
  ).value = p.harga;

  editIndex = index;

  document.getElementById(
    "btnProduk"
  ).textContent =
    "Simpan Perubahan";

  document.getElementById(
    "btnBatal"
  ).style.display = "block";

  window.scrollTo({
    top: 0,
    behavior: "smooth",
  });
}


/* =========================================================
   PENCARIAN PRODUK
   ========================================================= */

function cariProduk() {
  const keyword =
    document
      .getElementById("cari")
      .value
      .toLowerCase()
      .trim();

  const el =
    document.getElementById(
      "hasilCari"
    );

  el.innerHTML = "";

  if (keyword.length < 2) {
    return;
  }

  const hasil =
    products.filter(
      (p) =>
        p.nama
          .toLowerCase()
          .includes(keyword) ||
        p.barcode
          .toLowerCase()
          .includes(keyword)
    );

  hasil.forEach((p) => {
    const realIndex =
      products.indexOf(p);

    el.innerHTML += `
      <div class="item">

        <div
          style="cursor:pointer;flex:1"
          onclick="
            tambahKeCart(${realIndex})
          "
        >

          <b>${escapeHtml(p.nama)}</b><br>

          ${p.barcode || "-"}<br>

          Rp ${rupiah(p.harga)}

        </div>

        <div class="row">

          <button
            class="small"
            onclick="
              editProduk(${realIndex})
            "
          >
            Edit
          </button>

          <button
            class="small danger"
            onclick="
              hapusProduk(${realIndex})
            "
          >
            Hapus
          </button>

        </div>

      </div>
    `;
  });

  if (hasil.length === 0) {
    el.innerHTML = `
      <div
        style="padding:10px;opacity:.7;"
      >
        Produk tidak ditemukan
      </div>
    `;
  }
}


/* =========================================================
   CART
   ========================================================= */

function tambahKeCart(index) {
  const p = products[index];

  let existing =
    cart.find(
      (x) =>
        x.barcode &&
        x.barcode === p.barcode
    );

  if (!existing) {
    existing =
      cart.find(
        (x) =>
          x.nama === p.nama
      );
  }

  if (existing) {
    existing.qty++;
  } else {
    cart.push({
      ...p,
      qty: 1,
    });
  }

  renderCart();

  renderProdukGrid();

  document.getElementById(
    "cari"
  ).value = "";

  document.getElementById(
    "hasilCari"
  ).innerHTML = "";
}


function batalEdit() {
  editIndex = -1;

  barcode.value = "";
  nama.value = "";
  harga.value = "";

  btnProduk.textContent =
    "Tambah Produk";

  btnBatal.style.display =
    "none";
}


function renderCart() {
  const el =
    document.getElementById(
      "cartList"
    );

  el.innerHTML = "";

  let total = 0;

  cart.forEach(
    (item, index) => {
      total +=
        item.harga *
        item.qty;

      el.innerHTML += `
        <div class="item">

          <div>
            <b>${escapeHtml(
              item.nama
            )}</b><br>

            Rp ${rupiah(
              item.harga *
              item.qty
            )}
          </div>

          <div class="row">

            <button
              class="small"
              onclick="
                ubahQty(${index},-1)
              "
            >
              -
            </button>

            <span>
              ${item.qty}
            </span>

            <button
              class="small"
              onclick="
                ubahQty(${index},1)
              "
            >
              +
            </button>

          </div>

        </div>
      `;
    }
  );

  document.getElementById(
    "total"
  ).textContent =
    rupiah(total);

  updateKembalian();
}


function ubahQty(index, nilai) {
  cart[index].qty += nilai;

  if (
    cart[index].qty <= 0
  ) {
    cart.splice(index, 1);
  }

  renderCart();
}


function getTotal() {
  return cart.reduce(
    (t, i) =>
      t +
      i.harga *
      i.qty,
    0
  );
}


function updateKembalian() {
  const bayar =
    Number(
      document.getElementById(
        "bayar"
      ).value || 0
    );

  document.getElementById(
    "kembalian"
  ).textContent =
    rupiah(
      bayar -
      getTotal()
    );
}


/* =========================================================
   SISTEM PRINT STRUK
   PRINTER THERMAL 58 MM
   ========================================================= */

let transaksiTerakhir =
  null;


function prosesBayar() {
  const total =
    getTotal();

  const bayar =
    Number(
      document.getElementById(
        "bayar"
      ).value || 0
    );

  if (total <= 0) {
    showAlert(
      "Belum ada transaksi"
    );

    return;
  }

  if (bayar < total) {
    showAlert(
      "Uang bayar kurang"
    );

    return;
  }

  const waktu =
    new Date();

  transaksiTerakhir = {
    waktu: waktu,

    items:
      cart.map(
        (item) => ({
          ...item,
        })
      ),

    total: total,

    bayar: bayar,

    kembalian:
      bayar - total,
  };

  renderStruk(
    transaksiTerakhir
  );

  const btnPrint =
    document.getElementById(
      "btnPrint"
    );

  if (btnPrint) {
    btnPrint.style.display =
      "block";
  }

  showAlert(
    "Pembayaran berhasil. Struk siap dicetak."
  );

  cart = [];

  document.getElementById(
    "bayar"
  ).value = "";

  renderCart();

  document.getElementById(
    "scanBarcode"
  ).focus();
}


/* =========================================================
   RENDER STRUK
   ========================================================= */

function renderStruk(
  transaksi
) {
  const el =
    document.getElementById(
      "strukPrint"
    );

  if (
    !el ||
    !transaksi
  ) {
    return;
  }

  const pad = (n) =>
    String(n).padStart(
      2,
      "0"
    );

  const d =
    transaksi.waktu;

  const tanggal =
    `${pad(
      d.getDate()
    )}/` +
    `${pad(
      d.getMonth() + 1
    )}/` +
    `${d.getFullYear()} ` +
    `${pad(
      d.getHours()
    )}:` +
    `${pad(
      d.getMinutes()
    )}`;

  const itemHtml =
    transaksi.items
      .map(
        (item) => {
          const subtotal =
            item.harga *
            item.qty;

          return `
            <div class="receipt-item">

              <div class="receipt-name">
                ${escapeHtml(
                  item.nama
                )}
              </div>

              <div class="receipt-line">

                <span>
                  ${item.qty} x
                  ${rupiah(
                    item.harga
                  )}
                </span>

                <span>
                  Rp ${rupiah(
                    subtotal
                  )}
                </span>

              </div>

            </div>
          `;
        }
      )
      .join("");

  el.innerHTML = `
    <div class="receipt">

      <div class="receipt-center receipt-store">
        TOKO TIRTA KENCANA
      </div>

      <div class="receipt-center">
        Ds.Sidokaton, Kec.Kudu, Kab.Jombang 61454
      </div>

      <div class="receipt-center">
        ${tanggal}
      </div>

      <div class="receipt-separator">
        --------------------------
      </div>

      ${itemHtml}

      <div class="receipt-separator">
        --------------------------
      </div>

      <div class="receipt-total">

        <span>
          TOTAL
        </span>

        <span>
          Rp ${rupiah(
            transaksi.total
          )}
        </span>

      </div>

      <div class="receipt-line">

        <span>
          BAYAR
        </span>

        <span>
          Rp ${rupiah(
            transaksi.bayar
          )}
        </span>

      </div>

      <div class="receipt-line">

        <span>
          KEMBALI
        </span>

        <span>
          Rp ${rupiah(
            transaksi.kembalian
          )}
        </span>

      </div>

      <div class="receipt-separator">
        --------------------------
      </div>

      <div class="receipt-center receipt-thanks">
        TERIMA KASIH
      </div>

    </div>
  `;
}


/* =========================================================
   ESCAPE HTML
   ========================================================= */

function escapeHtml(value) {
  return String(value)
    .replace(
      /&/g,
      "&amp;"
    )
    .replace(
      /</g,
      "&lt;"
    )
    .replace(
      />/g,
      "&gt;"
    )
    .replace(
      /"/g,
      "&quot;"
    )
    .replace(
      /'/g,
      "&#039;"
    );
}


/* =========================================================
   PRINT
   ========================================================= */

function printStruk() {
  if (!transaksiTerakhir) {
    showAlert(
      "Belum ada transaksi yang bisa dicetak"
    );

    return;
  }

  renderStruk(
    transaksiTerakhir
  );

  window.print();
}


/* =========================================================
   PEMBAYARAN
   ========================================================= */

function tambahBayar(nominal) {
  const bayar =
    Number(
      document.getElementById(
        "bayar"
      ).value || 0
    );

  document.getElementById(
    "bayar"
  ).value =
    bayar + nominal;

  updateKembalian();
}


function bayarPas() {
  document.getElementById(
    "bayar"
  ).value =
    getTotal();

  updateKembalian();
}


function resetBayar() {
  document.getElementById(
    "bayar"
  ).value = "";

  updateKembalian();
}


/* =========================================================
   PILIH PRODUK PERTAMA
   ========================================================= */

function pilihProdukPertama() {
  const keyword =
    document
      .getElementById(
        "cari"
      )
      .value
      .toLowerCase()
      .trim();

  if (keyword.length < 2) {
    return;
  }

  const hasil =
    products.filter(
      (p) =>
        p.nama
          .toLowerCase()
          .includes(keyword) ||
        p.barcode
          .toLowerCase()
          .includes(keyword)
    );

  if (hasil.length > 0) {
    const realIndex =
      products.indexOf(
        hasil[0]
      );

    tambahKeCart(
      realIndex
    );
  }
}


/* =========================================================
   BARCODE SCANNER
   ========================================================= */

const scanInput =
  document.getElementById(
    "scanBarcode"
  );

let scanTimer;

scanInput.addEventListener(
  "input",
  function () {
    clearTimeout(
      scanTimer
    );

    scanTimer =
      setTimeout(
        () => {
          const kode =
            scanInput.value.trim();

          if (!kode) {
            return;
          }

          const produk =
            productIndex[kode];

          if (produk) {
            tambahKeCart(
              produk.index
            );

            scanInput.value =
              "";
          } else {
            showAlert(
              "Barcode tidak ditemukan"
            );
          }
        },
        200
      );
  }
);


/* =========================================================
   LOAD AWAL
   ========================================================= */

window.onload = () => {
  document
    .getElementById(
      "scanBarcode"
    )
    .focus();

  renderProdukGrid();
};


buildProductIndex();

console.log(
  "Jumlah index:",
  Object.keys(
    productIndex
  ).length
);

cariProduk();


/* =========================================================
   IMPORT CSV
   ========================================================= */

document
  .getElementById(
    "importFile"
  )
  .addEventListener(
    "change",
    function (e) {
      const file =
        e.target.files[0];

      if (!file) {
        return;
      }

      const reader =
        new FileReader();

      reader.onload =
        function () {
          try {
            const rows =
              reader.result
                .split("\n")
                .filter(
                  (r) =>
                    r.trim()
                );

            const hasil = [];

            for (
              let i = 1;
              i < rows.length;
              i++
            ) {
              const kolom =
                rows[i].split(",");

              if (
                kolom.length < 3
              ) {
                continue;
              }

              hasil.push({
                barcode:
                  kolom[0]
                    .replace(
                      /"/g,
                      ""
                    )
                    .trim(),

                nama:
                  kolom[1]
                    .replace(
                      /"/g,
                      ""
                    )
                    .trim(),

                harga:
                  Number(
                    kolom[2]
                  ),
              });
            }

            let tambah = 0;
            let update = 0;

            hasil.forEach(
              (item) => {
                const existing =
                  products.find(
                    (p) =>
                      p.barcode ===
                      item.barcode
                  );

                if (existing) {
                  existing.nama =
                    item.nama;

                  existing.harga =
                    item.harga;

                  update++;
                } else {
                  products.unshift(
                    item
                  );

                  tambah++;
                }
              }
            );

            saveProducts();

            renderProdukGrid();

            showAlert(
              `Import selesai

Produk baru : ${tambah}
Produk diperbarui : ${update}
Total produk : ${products.length}`
            );
          } catch {
            showAlert(
              "Format CSV tidak valid"
            );
          }
        };

      reader.readAsText(
        file
      );
    }
  );


/* =========================================================
   POPUP
   ========================================================= */

function showAlert(msg) {
  const popup =
    document.getElementById(
      "popup"
    );

  const popupPrint =
    document.getElementById(
      "popupPrint"
    );

  const popupCancel =
    document.getElementById(
      "popupCancel"
    );

  popup.style.display =
    "flex";

  document.getElementById(
    "popupTitle"
  ).innerText =
    "Informasi";

  document.getElementById(
    "popupMessage"
  ).innerText =
    msg;

  popupCancel.style.display =
    "none";

  popupPrint.style.display =
    "none";

  if (
    msg ===
    "Pembayaran berhasil. Struk siap dicetak."
  ) {
    popupPrint.style.display =
      "block";
  }

  document.getElementById(
    "popupOk"
  ).onclick =
    function () {
      popup.style.display =
        "none";

      popupPrint.style.display =
        "none";
    };
}


/* =========================================================
   SINKRON PRODUK GOOGLE SPREADSHEET
   ========================================================= */

async function sinkronProduk() {
  try {
    const url =
      "https://script.google.com/macros/s/AKfycbzTLMB4ZQBHozoLVMIaKXhQALfbXbiEb2Fmg792LYj9BtILo669V1l8-4XfNtfIJJs/exec";

    const res =
      await fetch(url);

    const data =
      await res.json();

    let tambah = 0;
    let update = 0;

    data.forEach(
      (item) => {
        const existing =
          products.find(
            (p) =>
              p.barcode ===
              item.barcode
          );

        if (existing) {
          existing.nama =
            item.nama;

          existing.harga =
            Number(
              item.harga
            );

          existing.gambar =
            item.gambar || "";

          update++;
        } else {
          products.unshift({
            barcode:
              item.barcode,

            nama:
              item.nama,

            harga:
              Number(
                item.harga
              ),

            gambar:
              item.gambar || "",
          });

          tambah++;
        }
      }
    );

    saveProducts();

    renderProdukGrid();

    cariProduk();

    showAlert(
      `Sinkron selesai

Produk baru : ${tambah}
Produk diperbarui : ${update}
Total produk : ${products.length}`
    );
  } catch (err) {
    showAlert(
      "Gagal mengambil data spreadsheet"
    );

    console.error(err);
  }
}

async function simpanKeSpreadsheet() {
  if (!products.length) {
    showAlert("Tidak ada produk untuk disimpan.");
    return;
  }

  const yakin = confirm(
    `Simpan ${products.length} produk ke Google Spreadsheet?\n\n` +
      `Produk yang barcode-nya sudah ada akan diperbarui.\n` +
      `Produk baru akan ditambahkan.\n\n` +
      `Produk lain yang hanya ada di Spreadsheet tidak akan dihapus.`
  );

  if (!yakin) return;

  try {
    showAlert("Sedang menyimpan data ke Spreadsheet...");

    const url =
      "https://script.google.com/macros/s/AKfycbzTLMB4ZQBHozoLVMIaKXhQALfbXbiEb2Fmg792LYj9BtILo669V1l8-4XfNtfIJJs/exec";

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        products: products,
      }),
    });

    const hasil = await response.json();

    if (!hasil.success) {
      showAlert(
        "Gagal menyimpan:\n" + (hasil.message || "Kesalahan tidak diketahui")
      );
      return;
    }

    showAlert(
      `Berhasil disimpan ke Spreadsheet.\n\n` +
        `Produk diperbarui : ${hasil.update}\n` +
        `Produk baru : ${hasil.tambah}\n` +
        `Total data lokal : ${hasil.total}`
    );
  } catch (error) {
    console.error(error);
    showAlert("Gagal terhubung ke Google Spreadsheet.");
  }
}

async function samakanSpreadsheet() {
  if (!products.length) {
    showAlert(
      "Data lokal kosong.\n\n" +
        "Proses dibatalkan agar Spreadsheet tidak ikut menjadi kosong."
    );
    return;
  }

  const yakin = confirm(
    "PERINGATAN!\n\n" +
      "Spreadsheet akan dibuat PERSIS sama dengan data lokal di PC.\n\n" +
      "Produk yang hanya ada di Spreadsheet akan DIHAPUS.\n\n" +
      "Jumlah produk lokal: " +
      products.length +
      "\n\nLanjutkan?"
  );

  if (!yakin) return;

  const yakinLagi = confirm(
    "KONFIRMASI TERAKHIR\n\n" +
      "Semua data produk di Spreadsheet akan diganti dengan data lokal.\n\n" +
      "Produk yang tidak ada di PC akan dihapus.\n\n" +
      "Yakin ingin melanjutkan?"
  );

  if (!yakinLagi) return;

  try {
    showAlert("Sedang menyamakan Spreadsheet...");

    const url =
      "https://script.google.com/macros/s/AKfycbzTLMB4ZQBHozoLVMIaKXhQALfbXbiEb2Fmg792LYj9BtILo669V1l8-4XfNtfIJJs/exec";

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify({
        action: "replace",
        products: products,
      }),
    });

    const hasil = await response.json();

    if (!hasil.success) {
      showAlert(
        "Gagal menyamakan Spreadsheet.\n\n" +
          (hasil.message || "Kesalahan tidak diketahui")
      );
      return;
    }

    showAlert("Spreadsheet berhasil disamakan.\n\nTotal produk: " + hasil.total);
  } catch (error) {
    console.error(error);
    showAlert("Gagal terhubung ke Google Spreadsheet.");
  }
}

/* =========================================================
   HAPUS SEMUA PRODUK (LOKAL)
   ========================================================= */

function hapusSemuaProduk() {
  if (!products.length) {
    showAlert("Daftar produk sudah kosong.");
    return;
  }

  const yakin = confirm(
    `⚠️ PERINGATAN!\n\n` +
      `Semua ${products.length} produk di kasir (PC ini) akan dihapus.\n` +
      `Tindakan ini tidak dapat dibatalkan.\n\n` +
      `Lanjutkan?`
  );

  if (!yakin) return;

  const ketikKonfirmasi = prompt(
    'Ketik "HAPUS" (huruf besar semua) untuk mengonfirmasi:'
  );

  if (ketikKonfirmasi !== "HAPUS") {
    showAlert("Penghapusan dibatalkan.");
    return;
  }

  // Kosongkan array produk, index pencarian, dan penyimpanan browser
  products = [];
  productIndex = {};
  halamanProduk = 0;
  localStorage.removeItem("products");

  // Reset form edit jika sedang terbuka
  batalEdit();
  tutupEditProduk();

  // Perbarui tampilan katalog dan hasil pencarian
  renderProdukGrid();
  document.getElementById("cari").value = "";
  document.getElementById("hasilCari").innerHTML = "";

  showAlert(
    "Semua produk lokal berhasil dihapus.\n\n" +
      "Catatan: Data di Google Spreadsheet belum berubah sampai Anda mengisi produk baru lalu menekan tombol 'Simpan ke Spreadsheet'."
  );
}


  // =========================================
  // KONFIRMASI PERTAMA
  // =========================================

  const yakin =
    confirm(
      "PERINGATAN!\n\n" +

      "Spreadsheet akan dibuat PERSIS " +
      "sama dengan data lokal di PC.\n\n" +

      "Produk yang hanya ada di Spreadsheet " +
      "akan DIHAPUS.\n\n" +

      "Jumlah produk lokal: " +
      products.length +
      "\n\n" +

      "Lanjutkan?"
    );


  if (!yakin) {
    return;
  }


  // =========================================
  // KONFIRMASI KEDUA
  // =========================================

  const yakinLagi =
    confirm(
      "KONFIRMASI TERAKHIR\n\n" +

      "Semua data produk di Spreadsheet " +
      "akan diganti dengan data lokal.\n\n" +

      "Produk yang tidak ada di PC akan dihapus.\n\n" +

      "Yakin ingin melanjutkan?"
    );


  if (!yakinLagi) {
    return;
  }


  try {

    showAlert(
      "Sedang menyamakan Spreadsheet..."
    );


    const url =
      "https://script.google.com/macros/s/AKfycbzTLMB4ZQBHozoLVMIaKXhQALfbXbiEb2Fmg792LYj9BtILo669V1l8-4XfNtfIJJs/exec";


    const response =
      await fetch(
        url,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "text/plain;charset=utf-8"
          },

          body: JSON.stringify({

            action:
              "replace",

            products:
              products

          })
        }
      );


    const hasil =
      await response.json();


    if (!hasil.success) {

      showAlert(
        "Gagal menyamakan Spreadsheet.\n\n" +
        (
          hasil.message ||
          "Kesalahan tidak diketahui"
        )
      );

      return;
    }


    showAlert(
      "Spreadsheet berhasil disamakan.\n\n" +

      "Total produk: " +
      hasil.total
    );


  } catch (error) {

    console.error(error);

    showAlert(
      "Gagal terhubung ke Google Spreadsheet."
    );
  }
}

  const yakin =
    confirm(
      `Simpan ${products.length} produk ke Google Spreadsheet?\n\n` +
      `Produk yang barcode-nya sudah ada akan diperbarui.\n` +
      `Produk baru akan ditambahkan.\n\n` +
      `Produk lain yang hanya ada di Spreadsheet tidak akan dihapus.`
    );


  if (!yakin) {
    return;
  }


  try {

    showAlert(
      "Sedang menyimpan data ke Spreadsheet..."
    );


    const url =
      "https://script.google.com/macros/s/AKfycbzTLMB4ZQBHozoLVMIaKXhQALfbXbiEb2Fmg792LYj9BtILo669V1l8-4XfNtfIJJs/exec";


    const response =
      await fetch(
        url,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "text/plain;charset=utf-8"
          },

          body: JSON.stringify({
            products:
              products
          })
        }
      );


    const hasil =
      await response.json();


    if (!hasil.success) {

      showAlert(
        "Gagal menyimpan:\n" +
        (hasil.message ||
          "Kesalahan tidak diketahui")
      );

      return;
    }


    showAlert(
      `Berhasil disimpan ke Spreadsheet.\n\n` +

      `Produk diperbarui : ${hasil.update}\n` +

      `Produk baru : ${hasil.tambah}\n` +

      `Total data lokal : ${hasil.total}`
    );


  } catch (error) {

    console.error(error);

    showAlert(
      "Gagal terhubung ke Google Spreadsheet."
    );
  }
}

/* =========================================================
   KONFIRMASI
   ========================================================= */

function showConfirm(
  msg,
  callback
) {
  document.getElementById(
    "popup"
  ).style.display =
    "flex";

  document.getElementById(
    "popupTitle"
  ).innerText =
    "Konfirmasi";

  document.getElementById(
    "popupMessage"
  ).innerText =
    msg;

  document.getElementById(
    "popupCancel"
  ).style.display =
    "block";

  document.getElementById(
    "popupOk"
  ).onclick =
    function () {
      document.getElementById(
        "popup"
      ).style.display =
        "none";

      callback(true);
    };

  document.getElementById(
    "popupCancel"
  ).onclick =
    function () {
      document.getElementById(
        "popup"
      ).style.display =
        "none";

      callback(false);
    };
}
