-- Base de datos compatible con backend/api.php (Semana 7 - Aplicaciones Web UNIANDES)
-- Compatible con MySQL 5.7+ / MAMP / phpMyAdmin

CREATE DATABASE IF NOT EXISTS `factura_sexto`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `factura_sexto`;

-- --------------------------------------------------------
-- 1. Tabla: empresas
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `empresas` (
  `id_empresa` INT AUTO_INCREMENT PRIMARY KEY,
  `ruc` VARCHAR(13) NOT NULL UNIQUE,
  `razon_social` VARCHAR(150) NOT NULL,
  `nombre_comercial` VARCHAR(150) NOT NULL,
  `direccion_matriz` VARCHAR(200) NOT NULL,
  `telefono` VARCHAR(20) DEFAULT NULL,
  `obligado_contabilidad` VARCHAR(5) NOT NULL DEFAULT 'SÍ'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 2. Tabla: clientes
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `clientes` (
  `id_cliente` INT AUTO_INCREMENT PRIMARY KEY,
  `identificacion` VARCHAR(20) NOT NULL UNIQUE,
  `razon_social` VARCHAR(150) NOT NULL,
  `direccion` VARCHAR(200) DEFAULT NULL,
  `telefono` VARCHAR(20) DEFAULT NULL,
  `correo` VARCHAR(120) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 3. Tabla: impuestos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `impuestos` (
  `id_impuesto` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo` VARCHAR(10) NOT NULL UNIQUE,
  `descripcion` VARCHAR(80) NOT NULL,
  `porcentaje` DECIMAL(5,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 4. Tabla: productos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `productos` (
  `id_producto` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo` VARCHAR(30) NOT NULL UNIQUE,
  `descripcion` VARCHAR(180) NOT NULL,
  `precio_unitario` DECIMAL(10,2) NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `id_impuesto` INT NOT NULL,
  CONSTRAINT `fk_productos_impuesto`
    FOREIGN KEY (`id_impuesto`) REFERENCES `impuestos` (`id_impuesto`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 5. Tabla: formas_pago
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `formas_pago` (
  `codigo` VARCHAR(10) PRIMARY KEY,
  `descripcion` VARCHAR(120) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 6. Tabla: facturas
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `facturas` (
  `id_factura` INT AUTO_INCREMENT PRIMARY KEY,
  `id_empresa` INT NOT NULL,
  `id_cliente` INT NOT NULL,
  `establecimiento` VARCHAR(3) NOT NULL DEFAULT '001',
  `punto_emision` VARCHAR(3) NOT NULL DEFAULT '001',
  `secuencial` VARCHAR(9) NOT NULL,
  `fecha_emision` DATE NOT NULL,
  `ambiente` VARCHAR(20) NOT NULL DEFAULT 'PRUEBAS',
  `tipo_emision` VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
  `subtotal` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `descuento` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `iva` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `propina` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `estado` VARCHAR(20) NOT NULL DEFAULT 'EMITIDA',
  CONSTRAINT `fk_facturas_empresa`
    FOREIGN KEY (`id_empresa`) REFERENCES `empresas` (`id_empresa`),
  CONSTRAINT `fk_facturas_cliente`
    FOREIGN KEY (`id_cliente`) REFERENCES `clientes` (`id_cliente`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 7. Tabla: detalle_factura
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `detalle_factura` (
  `id_detalle` INT AUTO_INCREMENT PRIMARY KEY,
  `id_factura` INT NOT NULL,
  `id_producto` INT NOT NULL,
  `codigo` VARCHAR(30) NOT NULL,
  `descripcion` VARCHAR(180) NOT NULL,
  `cantidad` DECIMAL(10,2) NOT NULL,
  `precio_unitario` DECIMAL(10,2) NOT NULL,
  `descuento` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `subtotal` DECIMAL(10,2) NOT NULL,
  CONSTRAINT `fk_detalle_factura`
    FOREIGN KEY (`id_factura`) REFERENCES `facturas` (`id_factura`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_detalle_producto`
    FOREIGN KEY (`id_producto`) REFERENCES `productos` (`id_producto`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 8. Tabla: pagos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `pagos` (
  `id_pago` INT AUTO_INCREMENT PRIMARY KEY,
  `id_factura` INT NOT NULL,
  `codigo_forma_pago` VARCHAR(10) NOT NULL,
  `valor` DECIMAL(10,2) NOT NULL,
  `plazo` INT NOT NULL DEFAULT 0,
  `unidad_tiempo` VARCHAR(20) NOT NULL DEFAULT 'días',
  CONSTRAINT `fk_pagos_factura`
    FOREIGN KEY (`id_factura`) REFERENCES `facturas` (`id_factura`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_pagos_forma`
    FOREIGN KEY (`codigo_forma_pago`) REFERENCES `formas_pago` (`codigo`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ========================================================
-- DATOS DE PRUEBA
-- ========================================================

INSERT INTO `empresas` (`id_empresa`, `ruc`, `razon_social`, `nombre_comercial`, `direccion_matriz`, `telefono`, `obligado_contabilidad`) VALUES
(1, '1890001234001', 'Comercial Demostración S.A.', 'TECNO STORE', 'Av. Cevallos y Mera, Ambato - Ecuador', '032 800 000', 'SÍ');

INSERT INTO `clientes` (`id_cliente`, `identificacion`, `razon_social`, `direccion`, `telefono`, `correo`) VALUES
(1, '1801234567', 'Juan Pérez', 'Av. Bolivariana, Ambato', '0991234567', 'juan.perez@example.com'),
(2, '1712345678', 'María Gómez', 'Av. Amazonas N34-120, Quito', '0987654321', 'maria.gomez@example.com'),
(3, '0919876543', 'Carlos Mendoza', 'Cdla. Kennedy Norte, Guayaquil', '0994455667', 'carlos.mendoza@example.com');

INSERT INTO `impuestos` (`id_impuesto`, `codigo`, `descripcion`, `porcentaje`) VALUES
(1, 'IVA0', 'IVA 0%', 0.00),
(2, 'IVA15', 'IVA 15%', 15.00);

INSERT INTO `productos` (`id_producto`, `codigo`, `descripcion`, `precio_unitario`, `stock`, `id_impuesto`) VALUES
(1, 'P001', 'Laptop Lenovo IdeaPad 15"', 650.00, 12, 2),
(2, 'P002', 'Mouse inalámbrico óptico', 15.00, 50, 2),
(3, 'P003', 'Teclado USB ergonómico', 25.00, 35, 2),
(4, 'P004', 'Monitor LED 24 pulgadas Full HD', 180.00, 20, 2),
(5, 'P005', 'Cable HDMI 2 metros', 10.00, 80, 2),
(6, 'S001', 'Soporte técnico y mantenimiento preventivo', 120.00, 99, 2);

INSERT INTO `formas_pago` (`codigo`, `descripcion`) VALUES
('01', 'Sin utilización del sistema financiero (Efectivo)'),
('19', 'Tarjeta de crédito'),
('20', 'Transferencia bancaria / Otros con utilización del sistema financiero');

INSERT INTO `facturas` (`id_factura`, `id_empresa`, `id_cliente`, `establecimiento`, `punto_emision`, `secuencial`, `fecha_emision`, `ambiente`, `tipo_emision`, `subtotal`, `descuento`, `iva`, `propina`, `total`, `estado`) VALUES
(1, 1, 1, '001', '001', '000000001', '2026-12-08', 'PRUEBAS', 'NORMAL', 705.00, 0.00, 105.75, 0.00, 810.75, 'EMITIDA'),
(2, 1, 2, '001', '001', '000000002', '2026-12-10', 'PRUEBAS', 'NORMAL', 390.00, 10.00, 57.00, 0.00, 437.00, 'EMITIDA'),
(3, 1, 3, '001', '001', '000000003', '2026-12-12', 'PRUEBAS', 'NORMAL', 120.00, 0.00, 18.00, 0.00, 138.00, 'EMITIDA');

INSERT INTO `detalle_factura` (`id_factura`, `id_producto`, `codigo`, `descripcion`, `cantidad`, `precio_unitario`, `descuento`, `subtotal`) VALUES
(1, 1, 'P001', 'Laptop Lenovo IdeaPad 15"', 1.00, 650.00, 0.00, 650.00),
(1, 2, 'P002', 'Mouse inalámbrico óptico', 2.00, 15.00, 0.00, 30.00),
(1, 3, 'P003', 'Teclado USB ergonómico', 1.00, 25.00, 0.00, 25.00),
(2, 4, 'P004', 'Monitor LED 24 pulgadas Full HD', 2.00, 180.00, 10.00, 350.00),
(2, 5, 'P005', 'Cable HDMI 2 metros', 3.00, 10.00, 0.00, 30.00),
(3, 6, 'S001', 'Soporte técnico y mantenimiento preventivo', 1.00, 120.00, 0.00, 120.00);

INSERT INTO `pagos` (`id_factura`, `codigo_forma_pago`, `valor`, `plazo`, `unidad_tiempo`) VALUES
(1, '20', 810.75, 0, 'días'),
(2, '19', 437.00, 30, 'días'),
(3, '01', 138.00, 0, 'días');
