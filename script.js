// Inisialisasi Database LocalStorage
const initDB = () => {
    if (!localStorage.getItem('productsDB')) {
        const initialProducts = [
            { barcode: "12345", name: "Aqua Botol 600ml", price: 4000 },
            { barcode: "67890", name: "Indomie Goreng", price: 3000 },
            { barcode: "11111", name: "Teh Pucuk Harum", price: 4500 },
            { barcode: "22222", name: "Chitato Sapi Panggang", price: 10500 },
            { barcode: "33333", name: "Silverqueen 65g", price: 16000 },
            { barcode: "44444", name: "Roti Aoka", price: 3500 },
            { barcode: "8997234722858", name: "Lapis Bogor Agrinesia 500g", price: 38000 }
        ];
        localStorage.setItem('productsDB', JSON.stringify(initialProducts));
    }
    if (!localStorage.getItem('transactionHistory')) {
        localStorage.setItem('transactionHistory', JSON.stringify([]));
    }
};

initDB();

// Database produk dan riwayat dari LocalStorage
let productsDB = JSON.parse(localStorage.getItem('productsDB'));
let transactionHistory = JSON.parse(localStorage.getItem('transactionHistory'));

// Helper fungsi untuk menyimpan data ke LocalStorage
const saveProductsDB = () => localStorage.setItem('productsDB', JSON.stringify(productsDB));
const saveTransactionHistory = () => localStorage.setItem('transactionHistory', JSON.stringify(transactionHistory));

// State keranjang belanja
let cart = [];

// Elemen DOM
const barcodeInput = document.getElementById('barcode-input');
const addBtn = document.getElementById('add-btn');
const cartItemsContainer = document.getElementById('cart-items');
const emptyCartMessage = document.getElementById('empty-cart-message');
const subtotalEl = document.getElementById('subtotal-amount');
const taxEl = document.getElementById('tax-amount');
const totalEl = document.getElementById('total-amount');
const cashInput = document.getElementById('cash-input');
const changeEl = document.getElementById('change-amount');
const payBtn = document.getElementById('pay-btn');

// Format mata uang Rupiah
const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(number);
};

// Handle pencarian produk dengan barcode
const handleBarcodeScan = () => {
    const code = barcodeInput.value.trim();
    if (!code) {
        alert('Silakan masukkan atau scan barcode produk terlebih dahulu!');
        barcodeInput.focus();
        return;
    }

    const product = productsDB.find(p => p.barcode === code);
    
    if (product) {
        addToCart(product);
        barcodeInput.value = ''; // Reset input setelah berhasil
    } else {
        alert('Produk tidak ditemukan! Cek kembali barcode Anda.');
        barcodeInput.select();
    }
};

// Event listener untuk input barcode
// Biasanya scanner mengirimkan event 'Enter' setelah menscan
barcodeInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        handleBarcodeScan();
    }
});

addBtn.addEventListener('click', handleBarcodeScan);

// Tambah produk ke keranjang
const addToCart = (product) => {
    const existingItem = cart.find(item => item.barcode === product.barcode);
    
    if (existingItem) {
        existingItem.qty += 1;
    } else {
        cart.push({
            ...product,
            qty: 1
        });
    }
    
    renderCart();
};

// Update kuantitas
window.updateQty = function(barcode, change) {
    const item = cart.find(item => item.barcode === barcode);
    if (item) {
        item.qty += change;
        if (item.qty <= 0) {
            window.removeFromCart(barcode);
            return;
        }
        renderCart();
    }
};

// Format input harga secara otomatis dengan titik
window.formatPriceInput = function(inputEl) {
    let val = inputEl.value.replace(/\D/g, '');
    if (val) {
        inputEl.value = new Intl.NumberFormat('id-ID').format(val);
    } else {
        inputEl.value = '';
    }
};

// Update harga manual
window.updatePrice = function(barcode, newPrice) {
    const item = cart.find(item => item.barcode === barcode);
    if (item) {
        const rawValue = newPrice.replace(/\D/g, '');
        const parsedPrice = parseFloat(rawValue);
        item.price = isNaN(parsedPrice) || parsedPrice < 0 ? 0 : parsedPrice;
        renderCart();
    }
};

// Hapus dari keranjang
window.removeFromCart = function(barcode) {
    cart = cart.filter(item => item.barcode !== barcode);
    renderCart();
};

// Render isi keranjang ke HTML
const renderCart = () => {
    cartItemsContainer.innerHTML = '';
    
    if (cart.length === 0) {
        emptyCartMessage.style.display = 'block';
        updateSummary();
        return;
    }
    
    emptyCartMessage.style.display = 'none';
    
    cart.forEach(item => {
        const subtotal = item.price * item.qty;
        const tr = document.createElement('tr');
        
        tr.innerHTML = `
            <td>
                <div style="font-weight: 500;">${item.name}</div>
                <div style="font-size: 12px; color: var(--text-muted);"><i class="fa-solid fa-barcode"></i> ${item.barcode}</div>
            </td>
            <td>
                <div class="editable-price">
                    <span>Rp</span>
                    <input type="text" value="${new Intl.NumberFormat('id-ID').format(item.price)}" oninput="formatPriceInput(this)" onchange="updatePrice('${item.barcode}', this.value)">
                </div>
            </td>
            <td>
                <div class="qty-control">
                    <button class="qty-btn" onclick="updateQty('${item.barcode}', -1)">
                        <i class="fa-solid fa-minus" style="font-size: 12px;"></i>
                    </button>
                    <span style="font-weight: 600; width: 24px; text-align: center;">${item.qty}</span>
                    <button class="qty-btn" onclick="updateQty('${item.barcode}', 1)">
                        <i class="fa-solid fa-plus" style="font-size: 12px;"></i>
                    </button>
                </div>
            </td>
            <td style="font-weight: 600;">${formatRupiah(subtotal)}</td>
            <td>
                <button class="btn btn-danger" onclick="removeFromCart('${item.barcode}')">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </td>
        `;
        cartItemsContainer.appendChild(tr);
    });
    
    updateSummary();
};

// Hitung total
let currentTotal = 0;
let currentTaxRate = 0.1; // Default 10%

const updateSummary = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const tax = subtotal * currentTaxRate;
    currentTotal = subtotal + tax;

    // Update label persentase pajak di UI
    const taxLabelEl = document.querySelector('.summary-row:nth-child(2) span:first-child');
    if (taxLabelEl) {
        taxLabelEl.textContent = `Pajak (${currentTaxRate * 100}%)`;
    }

    subtotalEl.textContent = formatRupiah(subtotal);
    taxEl.textContent = formatRupiah(tax);
    totalEl.textContent = formatRupiah(currentTotal);
    
    calculateChange();
};

// Hitung kembalian
const calculateChange = () => {
    // Hilangkan semua karakter non-digit (termasuk titik) sebelum diparse
    const rawValue = cashInput.value.replace(/\D/g, '');
    const cash = parseFloat(rawValue) || 0;
    
    if (cart.length > 0 && cash >= currentTotal) {
        const change = cash - currentTotal;
        changeEl.textContent = formatRupiah(change);
        changeEl.style.color = "var(--success)";
        payBtn.disabled = false;
    } else {
        changeEl.textContent = cash > 0 ? "Uang kurang!" : "Rp 0";
        changeEl.style.color = cash > 0 && cash < currentTotal ? "var(--danger)" : "var(--text-main)";
        payBtn.disabled = true;
    }
};

cashInput.addEventListener('input', (e) => {
    // Format input uang secara otomatis dengan pemisah ribuan (titik)
    let val = e.target.value.replace(/\D/g, '');
    if (val) {
        e.target.value = new Intl.NumberFormat('id-ID').format(val);
    } else {
        e.target.value = '';
    }
    calculateChange();
});

// Proses pembayaran
const receiptModal = document.getElementById('receipt-modal');
const btnCloseReceipt = document.getElementById('btn-close-receipt');
const btnPrintReceipt = document.getElementById('btn-print-receipt');

payBtn.addEventListener('click', () => {
    if (payBtn.disabled) return;
    
    // Kalkulasi nilai untuk struk
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
    const tax = subtotal * currentTaxRate;
    const rawCash = cashInput.value.replace(/\D/g, '');
    const cash = parseFloat(rawCash) || 0;
    const change = cash - currentTotal;

    // Isi data struk
    const transactionDate = new Date();
    document.getElementById('receipt-date').textContent = transactionDate.toLocaleString('id-ID');
    
    const receiptItemsContainer = document.getElementById('receipt-items');
    receiptItemsContainer.innerHTML = '';
    
    // Copy item keranjang untuk disimpan ke riwayat
    const savedItems = [];
    
    cart.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${item.name}<br><small>${item.qty} x ${formatRupiah(item.price)}</small></td>
            <td>${formatRupiah(item.price * item.qty)}</td>
        `;
        receiptItemsContainer.appendChild(tr);
        savedItems.push({ name: item.name, qty: item.qty, price: item.price });
    });

    // Simpan ke riwayat transaksi
    transactionHistory.push({
        id: Date.now().toString(),
        date: transactionDate.toISOString(),
        items: savedItems,
        total: currentTotal
    });
    saveTransactionHistory();

    document.getElementById('receipt-subtotal').textContent = formatRupiah(subtotal);
    document.getElementById('receipt-tax-label').textContent = `Pajak (${currentTaxRate * 100}%)`;
    document.getElementById('receipt-tax').textContent = formatRupiah(tax);
    document.getElementById('receipt-total').textContent = formatRupiah(currentTotal);
    document.getElementById('receipt-cash').textContent = formatRupiah(cash);
    document.getElementById('receipt-change').textContent = formatRupiah(change);

    // Tampilkan modal struk
    receiptModal.classList.add('active');
});

btnCloseReceipt.addEventListener('click', () => {
    receiptModal.classList.remove('active');
    
    // Reset state setelah transaksi selesai
    cart = [];
    cashInput.value = '';
    barcodeInput.value = '';
    renderCart();
    
    // Kembalikan fokus ke scanner
    barcodeInput.focus();
});

btnPrintReceipt.addEventListener('click', () => {
    document.body.classList.add('print-receipt');
    window.print();
    document.body.classList.remove('print-receipt');
});

// Fokus ke input barcode saat halaman dimuat
window.onload = () => {
    renderCart();
    barcodeInput.focus();
    
    // Jadikan teks dummy barcode bisa diklik untuk memudahkan pengujian
    document.querySelectorAll('code').forEach(codeEl => {
        codeEl.style.cursor = 'pointer';
        codeEl.title = 'Klik untuk otomatis mengisi dan mencari barcode';
        codeEl.addEventListener('click', (e) => {
            barcodeInput.value = e.target.textContent;
            handleBarcodeScan();
        });
    });
    
    // Jika user mengklik area kosong di web, kembalikan fokus ke input barcode agar siap scan
    document.addEventListener('click', (e) => {
        if (!e.target.closest('button') && !e.target.closest('input') && !e.target.closest('a') && !e.target.closest('code')) {
            barcodeInput.focus();
        }
    });

    // Logika untuk menu Sidebar
    const navLinks = document.querySelectorAll('.sidebar nav a');
    const transaksiWorkspace = document.getElementById('transaksi-workspace');
    const produkWorkspace = document.getElementById('produk-workspace');
    const laporanWorkspace = document.getElementById('laporan-workspace');
    const placeholderWorkspace = document.getElementById('placeholder-workspace');
    const pengaturanWorkspace = document.getElementById('pengaturan-workspace');
    const featureNameEl = document.getElementById('feature-name');

    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault(); // Mencegah reload halaman
            
            // Hapus class active dari semua menu
            navLinks.forEach(nav => nav.classList.remove('active'));
            // Tambahkan class active ke menu yang diklik
            link.classList.add('active');

            const menuName = link.textContent.trim();

            if (menuName === 'Transaksi') {
                transaksiWorkspace.style.display = 'flex';
                produkWorkspace.style.display = 'none';
                laporanWorkspace.style.display = 'none';
                placeholderWorkspace.style.display = 'none';
                pengaturanWorkspace.style.display = 'none';
                barcodeInput.focus();
            } else if (menuName === 'Produk') {
                transaksiWorkspace.style.display = 'none';
                produkWorkspace.style.display = 'flex';
                laporanWorkspace.style.display = 'none';
                placeholderWorkspace.style.display = 'none';
                pengaturanWorkspace.style.display = 'none';
                renderProductList(); // Render tabel produk saat dibuka
            } else if (menuName === 'Laporan') {
                transaksiWorkspace.style.display = 'none';
                produkWorkspace.style.display = 'none';
                laporanWorkspace.style.display = 'flex';
                placeholderWorkspace.style.display = 'none';
                pengaturanWorkspace.style.display = 'none';
                renderLaporan(); // Render data laporan saat dibuka
            } else if (menuName === 'Pengaturan') {
                transaksiWorkspace.style.display = 'none';
                produkWorkspace.style.display = 'none';
                laporanWorkspace.style.display = 'none';
                placeholderWorkspace.style.display = 'none';
                pengaturanWorkspace.style.display = 'flex';
            } else {
                transaksiWorkspace.style.display = 'none';
                produkWorkspace.style.display = 'none';
                laporanWorkspace.style.display = 'none';
                pengaturanWorkspace.style.display = 'none';
                placeholderWorkspace.style.display = 'flex';
                featureNameEl.textContent = menuName;
            }
        });
    });

    // Logika Pengaturan (Settings)
    const btnThemeLight = document.getElementById('btn-theme-light');
    const btnThemeDark = document.getElementById('btn-theme-dark');
    const btnSaveSettings = document.getElementById('btn-save-settings');
    const inputTaxRate = document.getElementById('setting-tax-rate');

    btnThemeLight.addEventListener('click', () => {
        document.body.classList.remove('dark-theme');
    });

    btnThemeDark.addEventListener('click', () => {
        document.body.classList.add('dark-theme');
    });

    btnSaveSettings.addEventListener('click', () => {
        const newTax = parseFloat(inputTaxRate.value);
        if (!isNaN(newTax) && newTax >= 0 && newTax <= 100) {
            currentTaxRate = newTax / 100;
            updateSummary(); // Hitung ulang total di keranjang dengan pajak baru
            alert('Pengaturan berhasil disimpan!');
        } else {
            alert('Persentase pajak tidak valid!');
        }
    });

    // Logika Manajemen Produk
    const produkTableBody = document.getElementById('produk-table-body');
    const btnAddProduct = document.getElementById('btn-add-product');
    const addProductModal = document.getElementById('add-product-modal');
    const closeAddProductBtn = document.getElementById('close-add-product');
    const btnCancelProduct = document.getElementById('btn-cancel-product');
    const btnSaveNewProduct = document.getElementById('btn-save-new-product');

    // Render daftar produk ke tabel
    const renderProductList = () => {
        produkTableBody.innerHTML = '';
        productsDB.forEach(product => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><code style="background-color: var(--background); padding: 2px 6px; border-radius: 4px; font-weight: 600;">${product.barcode}</code></td>
                <td style="font-weight: 500;">${product.name}</td>
                <td>
                    <div class="editable-price">
                        <span>Rp</span>
                        <input type="text" value="${new Intl.NumberFormat('id-ID').format(product.price)}" oninput="formatPriceInput(this)" onchange="updateProductDBPrice('${product.barcode}', this.value)">
                    </div>
                </td>
                <td>
                    <button class="btn btn-danger" style="padding: 6px 10px;" title="Hapus Produk" onclick="deleteProduct('${product.barcode}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            `;
            produkTableBody.appendChild(tr);
        });
    };

    window.updateProductDBPrice = (barcode, newPrice) => {
        const product = productsDB.find(p => p.barcode === barcode);
        if (product) {
            const rawValue = newPrice.replace(/\D/g, '');
            const parsedPrice = parseFloat(rawValue);
            product.price = isNaN(parsedPrice) || parsedPrice < 0 ? 0 : parsedPrice;
            saveProductsDB();
        }
    };

    window.deleteProduct = (barcode) => {
        if(confirm('Apakah Anda yakin ingin menghapus produk ini?')) {
            productsDB = productsDB.filter(p => p.barcode !== barcode);
            saveProductsDB();
            renderProductList();
        }
    };

    // Buka tutup modal tambah produk
    const closeProductModal = () => {
        addProductModal.classList.remove('active');
        document.getElementById('new-product-barcode').value = '';
        document.getElementById('new-product-name').value = '';
        document.getElementById('new-product-price').value = '';
    };

    btnAddProduct.addEventListener('click', () => {
        addProductModal.classList.add('active');
        document.getElementById('new-product-barcode').focus();
    });

    closeAddProductBtn.addEventListener('click', closeProductModal);
    btnCancelProduct.addEventListener('click', closeProductModal);

    addProductModal.addEventListener('click', (e) => {
        if (e.target === addProductModal) closeProductModal();
    });

    // Simpan produk baru
    btnSaveNewProduct.addEventListener('click', () => {
        const barcode = document.getElementById('new-product-barcode').value.trim();
        const name = document.getElementById('new-product-name').value.trim();
        const rawPrice = document.getElementById('new-product-price').value.replace(/\D/g, '');
        const price = parseFloat(rawPrice);

        if (!barcode || !name || isNaN(price) || price < 0) {
            alert('Mohon isi semua data dengan benar!');
            return;
        }

        if (productsDB.find(p => p.barcode === barcode)) {
            alert('Produk dengan barcode tersebut sudah ada!');
            return;
        }

        productsDB.push({ barcode, name, price });
        saveProductsDB();
        closeProductModal();
        renderProductList();
    });

    // Logika Laporan (Reports)
    const renderLaporan = () => {
        const totalRevenueEl = document.getElementById('laporan-total-revenue');
        const totalTxEl = document.getElementById('laporan-total-transactions');
        const laporanTableBody = document.getElementById('laporan-table-body');

        // Hitung total keseluruhan
        const totalRevenue = transactionHistory.reduce((sum, tx) => sum + tx.total, 0);
        
        totalRevenueEl.textContent = formatRupiah(totalRevenue);
        totalTxEl.textContent = transactionHistory.length;

        // Render tabel laporan
        laporanTableBody.innerHTML = '';
        
        // Urutkan dari yang terbaru
        const sortedHistory = [...transactionHistory].reverse();

        if (sortedHistory.length === 0) {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td colspan="4" style="text-align: center; color: var(--text-muted); padding: 32px 0;">Belum ada transaksi.</td>`;
            laporanTableBody.appendChild(tr);
        } else {
            sortedHistory.forEach(tx => {
                const tr = document.createElement('tr');
                
                // Format item terjual: "2x Aqua, 1x Indomie"
                const itemsStr = tx.items.map(item => `${item.qty}x ${item.name}`).join('<br>');
                const txDate = new Date(tx.date);

                tr.innerHTML = `
                    <td style="color: var(--text-muted); font-size: 13px;">${txDate.toLocaleString('id-ID')}</td>
                    <td style="font-weight: 500;">${itemsStr}</td>
                    <td style="font-weight: bold; color: var(--success);">${formatRupiah(tx.total)}</td>
                    <td class="no-print">
                        <button class="btn btn-danger" style="padding: 6px 10px;" title="Hapus Transaksi" onclick="deleteTransaction('${tx.id}')">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                `;
                laporanTableBody.appendChild(tr);
            });
        }
    };

    window.deleteTransaction = (id) => {
        if (confirm('Apakah Anda yakin ingin menghapus riwayat transaksi ini? Data pendapatan akan berkurang.')) {
            transactionHistory = transactionHistory.filter(tx => tx.id !== id);
            saveTransactionHistory();
            renderLaporan();
        }
    };

    const btnPrintLaporan = document.getElementById('btn-print-laporan');
    if (btnPrintLaporan) {
        btnPrintLaporan.addEventListener('click', () => {
            document.body.classList.add('print-laporan');
            window.print();
            document.body.classList.remove('print-laporan');
        });
    }

    // Logika Kamera Barcode / QR Code
    const scanCameraBtn = document.getElementById('scan-camera-btn');
    const scanCameraBtnNewProduct = document.getElementById('scan-camera-btn-new-product');
    const cameraModal = document.getElementById('camera-modal');
    const closeCameraBtn = document.getElementById('close-camera');
    let html5QrCode;
    let cameraScanTarget = 'transaksi'; // 'transaksi' atau 'tambah-produk'
    
    let isProcessingScan = false;
    let cameraStartPromise = null;

    const stopCamera = async () => {
        cameraModal.classList.remove('active');
        isProcessingScan = true; // Lock agar tidak ada deteksi barcode baru yang diproses
        
        if (html5QrCode) {
            try {
                // Jika kamera sedang dalam proses dinyalakan, tunggu sampai selesai
                if (cameraStartPromise) {
                    await cameraStartPromise;
                }
                
                // Cek apakah kamera sedang menyala (mendukung versi baru & lama dari html5-qrcode)
                const isScanning = typeof html5QrCode.getState === 'function' ? 
                                  html5QrCode.getState() === 2 : 
                                  html5QrCode.isScanning;
                                  
                if (isScanning || html5QrCode.isScanning) {
                    await html5QrCode.stop();
                }
                html5QrCode.clear();
            } catch (err) {
                console.error("Gagal mematikan kamera:", err);
                try { html5QrCode.clear(); } catch(e){}
            }
        }
    };

    const openCameraScanner = () => {
        // Cegah buka ganda jika sedang proses menyala
        if (cameraStartPromise) return; 
        
        cameraModal.classList.add('active');
        isProcessingScan = false;
        
        // Inisialisasi scanner jika belum ada
        if (!html5QrCode) {
            html5QrCode = new Html5Qrcode("reader", {
                formatsToSupport: [
                    Html5QrcodeSupportedFormats.EAN_13,
                    Html5QrcodeSupportedFormats.EAN_8,
                    Html5QrcodeSupportedFormats.UPC_A,
                    Html5QrcodeSupportedFormats.UPC_E,
                    Html5QrcodeSupportedFormats.CODE_128,
                    Html5QrcodeSupportedFormats.QR_CODE
                ]
            });
        }

        // Mulai kamera dan simpan promise-nya
        cameraStartPromise = html5QrCode.start(
            { facingMode: "environment" }, 
            {
                fps: 10,
                qrbox: { width: 300, height: 100 }
            },
            (decodedText) => {
                // Cegah scan berulang kali saat sedang diproses atau sedang distop
                if (isProcessingScan) return;
                isProcessingScan = true;

                // Stop kamera secara asinkron, lalu jalankan logika
                stopCamera().then(() => {
                    if (cameraScanTarget === 'transaksi') {
                        barcodeInput.value = decodedText;
                        handleBarcodeScan();
                    } else if (cameraScanTarget === 'tambah-produk') {
                        document.getElementById('new-product-barcode').value = decodedText;
                    }
                });
            },
            (errorMessage) => {
                // Proses scan berjalan
            }
        ).then(() => {
            cameraStartPromise = null;
        }).catch(err => {
            cameraStartPromise = null;
            if (!isProcessingScan) {
                alert("Tidak dapat mengakses kamera. Pastikan browser memiliki izin.");
                stopCamera();
            }
        });
    };

    scanCameraBtn.addEventListener('click', () => {
        cameraScanTarget = 'transaksi';
        openCameraScanner();
    });

    scanCameraBtnNewProduct.addEventListener('click', () => {
        cameraScanTarget = 'tambah-produk';
        openCameraScanner();
    });

    closeCameraBtn.addEventListener('click', () => {
        stopCamera();
    });
    
    // Tutup modal jika user mengklik area luar modal
    cameraModal.addEventListener('click', (e) => {
        if (e.target === cameraModal) {
            stopCamera();
        }
    });
};
