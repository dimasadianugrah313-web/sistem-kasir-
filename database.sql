CREATE DATABASE IF NOT EXISTS kasirku_db;
USE kasirku_db;

-- Tabel untuk menyimpan data produk
CREATE TABLE IF NOT EXISTS produk (
    id INT AUTO_INCREMENT PRIMARY KEY,
    barcode VARCHAR(100) NOT NULL UNIQUE,
    nama_produk VARCHAR(255) NOT NULL,
    harga DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel untuk menyimpan riwayat transaksi
CREATE TABLE IF NOT EXISTS transaksi (
    id VARCHAR(50) PRIMARY KEY,
    tanggal_transaksi DATETIME NOT NULL,
    total DECIMAL(15,2) NOT NULL,
    pajak DECIMAL(15,2) DEFAULT 0,
    subtotal DECIMAL(15,2) NOT NULL
);

-- Tabel untuk detail item yang dibeli pada setiap transaksi
CREATE TABLE IF NOT EXISTS transaksi_item (
    id INT AUTO_INCREMENT PRIMARY KEY,
    transaksi_id VARCHAR(50) NOT NULL,
    nama_produk VARCHAR(255) NOT NULL,
    qty INT NOT NULL,
    harga_satuan DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(15,2) NOT NULL,
    FOREIGN KEY (transaksi_id) REFERENCES transaksi(id) ON DELETE CASCADE
);

-- Masukkan data dummy awal untuk produk
INSERT INTO produk (barcode, nama_produk, harga) VALUES 
('12345', 'Aqua Botol 600ml', 4000),
('67890', 'Indomie Goreng', 3000),
('11111', 'Teh Pucuk Harum', 4500),
('22222', 'Chitato Sapi Panggang', 10500),
('33333', 'Silverqueen 65g', 16000),
('44444', 'Roti Aoka', 3500),
('8997234722858', 'Lapis Bogor Agrinesia 500g', 38000)
ON DUPLICATE KEY UPDATE barcode=barcode;
