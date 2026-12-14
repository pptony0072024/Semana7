import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import {
  DetalleFactura,
  FacturaCompleta,
  FacturaResumen,
  Facturas as serviciofac,
  PagoFactura,
} from '../../services/facturas';
import { jsPDF } from 'jspdf';

@Component({
  imports: [CommonModule],
  selector: 'app-facturas',
  styleUrl: './facturas.css',
  templateUrl: './facturas.html',
})
export class Facturas implements OnInit {
  constructor(
    private readonly facservice: serviciofac,
    private readonly cdr: ChangeDetectorRef
  ) {}

  facturas: FacturaResumen[] = [];
  facturaSeleccionada: FacturaCompleta | null = null;
  cargandoListado = false;
  cargandoFacturaId: number | null = null;
  errorMensaje = '';

  ngOnInit(): void {
    this.cargarFacturas();
  }

  cargarFacturas(): void {
    this.cargandoListado = true;
    this.errorMensaje = '';

    this.facservice.listarFacturas().subscribe({
      next: (lista) => {
        this.facturas = lista;
        this.cargandoListado = false;

        if (lista.length > 0) {
          this.seleccionarFactura(lista[0].id_factura);
        }

        this.cdr.detectChanges();
      },
      error: (dato) => {
        console.error('Error al cargar facturas:', dato);
        this.cargandoListado = false;
        this.errorMensaje =
          'No se logró cargar el listado de facturas desde la API.';
        this.cdr.detectChanges();
      },
    });
  }

  seleccionarFactura(id: number): void {
    this.cargandoFacturaId = id;
    this.facservice.obtenerFactura(id).subscribe({
      next: (factura) => {
        this.facturaSeleccionada = factura;
        this.cargandoFacturaId = null;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al obtener factura:', err);
        this.cargandoFacturaId = null;
        alert('No se logró cargar el detalle de la factura seleccionada.');
        this.cdr.detectChanges();
      },
    });
  }

  imprimir(): void {
    window.print();
  }

  descargarPDF(id: number): void {
    this.procesarReportePDF(id, 'descargar');
  }

  verPDF(id: number): void {
    this.procesarReportePDF(id, 'vista');
  }

  private procesarReportePDF(id: number, modo: 'descargar' | 'vista'): void {
    this.cargandoFacturaId = id;

    this.facservice.obtenerFactura(id).subscribe({
      next: (factura) => {
        this.facturaSeleccionada = factura;
        this.cargandoFacturaId = null;

        const doc = this.construirDocumentoPDF(factura);
        const numeroLimpio = (factura.numero_factura || String(id)).replace(
          /[^a-zA-Z0-9_-]/g,
          '_'
        );

        if (modo === 'descargar') {
          doc.save(`Factura_${numeroLimpio}.pdf`);
        } else {
          const blobUrl = doc.output('bloburl');
          window.open(String(blobUrl), '_blank');
        }

        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al generar PDF:', err);
        this.cargandoFacturaId = null;
        alert('No se pudo obtener la información de la factura para el PDF.');
        this.cdr.detectChanges();
      },
    });
  }

  // =========================================================
  // GENERACIÓN DEL REPORTE PDF CON JAVASCRIPT (jsPDF)
  // =========================================================
  private construirDocumentoPDF(factura: FacturaCompleta): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth(); // 210 mm
    const pageHeight = doc.internal.pageSize.getHeight(); // 297 mm
    const marginX = 14;
    const usableWidth = pageWidth - marginX * 2; // 182 mm
    const bottomLimit = pageHeight - 24;

    // Paleta de colores corporativa (consistente con la vista HTML)
    const colorPrimario: [number, number, number] = [30, 41, 59]; // #1e293b
    const colorAcento: [number, number, number] = [37, 99, 235]; // #2563eb
    const colorFondoSuave: [number, number, number] = [241, 245, 249]; // #f1f5f9
    const colorZebra: [number, number, number] = [248, 250, 252]; // #f8fafc
    const colorBorde: [number, number, number] = [203, 213, 225]; // #cbd5e1
    const colorTexto: [number, number, number] = [30, 41, 59];
    const colorTextoSecundario: [number, number, number] = [100, 116, 139];

    let y = 14;

    // ---------------------------------------------------------
    // 1. FRANJA SUPERIOR DECORATIVA
    // ---------------------------------------------------------
    doc.setFillColor(...colorPrimario);
    doc.rect(0, 0, pageWidth, 5, 'F');
    doc.setFillColor(...colorAcento);
    doc.rect(0, 5, pageWidth, 1.5, 'F');

    // ---------------------------------------------------------
    // 2. ENCABEZADO (DATOS DE LA EMPRESA + DATOS DE LA FACTURA)
    // ---------------------------------------------------------
    const colIzqW = 96;
    const colDerW = usableWidth - colIzqW - 4;
    const colDerX = marginX + colIzqW + 4;

    const nombreComercial =
      factura.nombre_comercial || factura.empresa || 'EMPRESA EMISORA';
    const razonSocial = factura.empresa || nombreComercial;
    const direccionMatriz = factura.direccion_matriz || 'Sin dirección matriz';
    const obligado = factura.obligado_contabilidad || 'SÍ';

    const dirMatrizLineas = doc.splitTextToSize(
      `Dirección: ${direccionMatriz}`,
      colIzqW - 8
    );

    const claveAcceso = factura.clave_acceso || '';
    const claveLineas = claveAcceso
      ? doc.splitTextToSize(`Clave acceso: ${claveAcceso}`, colDerW - 8)
      : [];

    const altoIzq = 30 + dirMatrizLineas.length * 4.5 + 10;
    const altoDer = 42 + claveLineas.length * 3.8;
    const headerHeight = Math.max(46, altoIzq, altoDer);

    // Caja izquierda: Emisor
    doc.setDrawColor(...colorBorde);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(marginX, y, colIzqW, headerHeight, 2, 2, 'FD');

    let yIzq = y + 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(...colorPrimario);
    const tituloEmp = doc.splitTextToSize(nombreComercial, colIzqW - 8);
    doc.text(tituloEmp, marginX + 4, yIzq);
    yIzq += tituloEmp.length * 5.5 + 1;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...colorTexto);
    const razonLineas = doc.splitTextToSize(razonSocial, colIzqW - 8);
    doc.text(razonLineas, marginX + 4, yIzq);
    yIzq += razonLineas.length * 4.5 + 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...colorTextoSecundario);
    doc.text(dirMatrizLineas, marginX + 4, yIzq);
    yIzq += dirMatrizLineas.length * 4.2 + 2;

    if (factura.telefono_empresa) {
      doc.text(`Teléfono: ${factura.telefono_empresa}`, marginX + 4, yIzq);
      yIzq += 4.5;
    }

    doc.text(`Obligado a llevar contabilidad: ${obligado}`, marginX + 4, yIzq);

    // Caja derecha: Datos de Factura
    doc.setFillColor(...colorZebra);
    doc.roundedRect(colDerX, y, colDerW, headerHeight, 2, 2, 'FD');

    // Banda interna superior derecha
    doc.setFillColor(...colorPrimario);
    doc.rect(colDerX, y, colDerW, 9, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(255, 255, 255);
    doc.text('FACTURA', colDerX + colDerW / 2, y + 6.2, { align: 'center' });

    let yDer = y + 14.5;
    const escribirCampoDerecho = (
      etiqueta: string,
      valor: string,
      negritaValor = false
    ) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...colorPrimario);
      doc.text(etiqueta, colDerX + 4, yDer);

      doc.setFont('helvetica', negritaValor ? 'bold' : 'normal');
      doc.setTextColor(...colorTexto);
      doc.text(valor, colDerX + 28, yDer);
      yDer += 5.2;
    };

    escribirCampoDerecho('RUC:', factura.ruc || 'N/A', true);
    escribirCampoDerecho('Nro.:', factura.numero_factura || 'N/A', true);
    escribirCampoDerecho(
      'Emisión:',
      this.formatearFecha(factura.fecha_emision)
    );
    escribirCampoDerecho('Estado:', (factura.estado || 'EMITIDA').toUpperCase());
    escribirCampoDerecho(
      'Ambiente:',
      `${factura.ambiente || 'PRUEBAS'} / ${factura.tipo_emision || 'NORMAL'}`
    );

    if (claveLineas.length > 0) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.2);
      doc.setTextColor(...colorTextoSecundario);
      doc.text(claveLineas, colDerX + 4, yDer);
    }

    y += headerHeight + 7;

    // ---------------------------------------------------------
    // 3. DATOS DEL CLIENTE
    // ---------------------------------------------------------
    y = this.dibujarTituloSeccion(doc, 'DATOS DEL CLIENTE', marginX, y, usableWidth, colorPrimario);

    const filasCliente: Array<[string, string, string, string]> = [
      [
        'Cliente:',
        factura.cliente || 'Consumidor Final',
        'Identificación:',
        factura.identificacion || '9999999999999',
      ],
      [
        'Dirección:',
        factura.direccion_cliente || 'No registrada',
        'Teléfono:',
        factura.telefono_cliente || 'No registrado',
      ],
    ];

    const colLabel1 = 24;
    const colVal1 = 76;
    const colLabel2 = 28;
    const colVal2 = usableWidth - colLabel1 - colVal1 - colLabel2; // 54

    for (const [l1, v1, l2, v2] of filasCliente) {
      const lineasV1 = doc.splitTextToSize(v1, colVal1 - 4);
      const lineasV2 = doc.splitTextToSize(v2, colVal2 - 4);
      const rowH = Math.max(7.5, Math.max(lineasV1.length, lineasV2.length) * 4.2 + 3.2);

      // Etiqueta 1
      doc.setFillColor(...colorFondoSuave);
      doc.setDrawColor(...colorBorde);
      doc.rect(marginX, y, colLabel1, rowH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(...colorPrimario);
      doc.text(l1, marginX + 2.5, y + 5);

      // Valor 1
      doc.setFillColor(255, 255, 255);
      doc.rect(marginX + colLabel1, y, colVal1, rowH, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...colorTexto);
      doc.text(lineasV1, marginX + colLabel1 + 2.5, y + 5);

      // Etiqueta 2
      const xL2 = marginX + colLabel1 + colVal1;
      doc.setFillColor(...colorFondoSuave);
      doc.rect(xL2, y, colLabel2, rowH, 'FD');
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...colorPrimario);
      doc.text(l2, xL2 + 2.5, y + 5);

      // Valor 2
      const xV2 = xL2 + colLabel2;
      doc.setFillColor(255, 255, 255);
      doc.rect(xV2, y, colVal2, rowH, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...colorTexto);
      doc.text(lineasV2, xV2 + 2.5, y + 5);

      y += rowH;
    }

    // Fila de correo (colspan completo)
    const correoTexto = factura.correo_cliente || 'No registrado';
    const rowCorreoH = 7.5;
    doc.setFillColor(...colorFondoSuave);
    doc.setDrawColor(...colorBorde);
    doc.rect(marginX, y, colLabel1, rowCorreoH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...colorPrimario);
    doc.text('Correo:', marginX + 2.5, y + 5);

    doc.setFillColor(255, 255, 255);
    doc.rect(marginX + colLabel1, y, usableWidth - colLabel1, rowCorreoH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...colorTexto);
    doc.text(correoTexto, marginX + colLabel1 + 2.5, y + 5);

    y += rowCorreoH + 8;

    // ---------------------------------------------------------
    // 4. DETALLE DE PRODUCTOS / SERVICIOS
    // ---------------------------------------------------------
    y = this.dibujarTituloSeccion(doc, 'DETALLE DE FACTURA', marginX, y, usableWidth, colorPrimario);

    const colsDetalle = [
      { titulo: 'Código', ancho: 24, align: 'center' as const },
      { titulo: 'Descripción', ancho: 74, align: 'left' as const },
      { titulo: 'Cant.', ancho: 16, align: 'right' as const },
      { titulo: 'P. Unit.', ancho: 22, align: 'right' as const },
      { titulo: 'Desc.', ancho: 22, align: 'right' as const },
      { titulo: 'Subtotal', ancho: 24, align: 'right' as const },
    ];

    const dibujarEncabezadoDetalle = (posY: number): number => {
      const headerH = 8;
      let cx = marginX;
      doc.setFillColor(...colorPrimario);
      doc.setDrawColor(...colorPrimario);
      doc.rect(marginX, posY, usableWidth, headerH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);

      for (const col of colsDetalle) {
        const textX =
          col.align === 'center'
            ? cx + col.ancho / 2
            : col.align === 'right'
            ? cx + col.ancho - 2.5
            : cx + 2.5;
        doc.text(col.titulo, textX, posY + 5.3, { align: col.align });
        cx += col.ancho;
      }

      return posY + headerH;
    };

    y = dibujarEncabezadoDetalle(y);

    const detalles = factura.detalles || [];

    if (detalles.length === 0) {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...colorBorde);
      doc.rect(marginX, y, usableWidth, 8, 'FD');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(...colorTextoSecundario);
      doc.text(
        'No existen ítems registrados en el detalle de esta factura.',
        marginX + usableWidth / 2,
        y + 5.2,
        { align: 'center' }
      );
      y += 8;
    } else {
      detalles.forEach((item, index) => {
        const codigo = this.obtenerCodigoDetalle(item);
        const descripcion = this.obtenerDescripcionDetalle(item);
        const cantidad = this.aNumero(item.cantidad);
        const precioUnit = this.obtenerPrecioUnitarioDetalle(item);
        const descuento = this.aNumero(item.descuento);
        const subtotalItem = this.obtenerSubtotalDetalle(item);

        const descLineas = doc.splitTextToSize(
          descripcion,
          colsDetalle[1].ancho - 5
        );
        const rowH = Math.max(7.5, descLineas.length * 4.2 + 3.2);

        // Salto de página automático si no cabe la fila
        if (y + rowH > bottomLimit) {
          doc.addPage();
          y = 16;
          y = dibujarEncabezadoDetalle(y);
        }

        const esPar = index % 2 === 1;
        doc.setFillColor(
          ...(esPar ? colorZebra : ([255, 255, 255] as [number, number, number]))
        );
        doc.setDrawColor(...colorBorde);

        let cx = marginX;
        const valores: Array<string | string[]> = [
          codigo,
          descLineas,
          this.formatearCantidad(cantidad),
          this.formatearMoneda(precioUnit),
          this.formatearMoneda(descuento),
          this.formatearMoneda(subtotalItem),
        ];

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...colorTexto);

        colsDetalle.forEach((col, cIdx) => {
          doc.rect(cx, y, col.ancho, rowH, 'FD');
          const val = valores[cIdx];
          const textX =
            col.align === 'center'
              ? cx + col.ancho / 2
              : col.align === 'right'
              ? cx + col.ancho - 2.5
              : cx + 2.5;
          doc.text(val, textX, y + 5, { align: col.align });
          cx += col.ancho;
        });

        y += rowH;
      });
    }

    y += 8;

    // ---------------------------------------------------------
    // 5. FORMAS DE PAGO (IZQUIERDA) Y TOTALES (DERECHA)
    // ---------------------------------------------------------
    const bloqueFinalAltoEstimado = Math.max(
      56,
      16 + (factura.pagos?.length || 1) * 8
    );
    if (y + bloqueFinalAltoEstimado > bottomLimit) {
      doc.addPage();
      y = 16;
    }

    const yInicioBloqueFinal = y;

    // 5A. Formas de pago (columna izquierda)
    const pagosW = 94;
    let yPagos = this.dibujarTituloSeccion(
      doc,
      'FORMAS DE PAGO',
      marginX,
      yInicioBloqueFinal,
      pagosW,
      colorPrimario
    );

    const colsPago = [
      { titulo: 'Forma de pago', ancho: 50, align: 'left' as const },
      { titulo: 'Valor', ancho: 24, align: 'right' as const },
      { titulo: 'Plazo', ancho: 20, align: 'center' as const },
    ];

    // Encabezado pagos
    doc.setFillColor(...colorPrimario);
    doc.setDrawColor(...colorPrimario);
    doc.rect(marginX, yPagos, pagosW, 7.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    let px = marginX;
    for (const col of colsPago) {
      const tx =
        col.align === 'center'
          ? px + col.ancho / 2
          : col.align === 'right'
          ? px + col.ancho - 2
          : px + 2.5;
      doc.text(col.titulo, tx, yPagos + 5, { align: col.align });
      px += col.ancho;
    }
    yPagos += 7.5;

    const pagos = factura.pagos || [];
    if (pagos.length === 0) {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...colorBorde);
      doc.rect(marginX, yPagos, pagosW, 7.5, 'FD');
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(...colorTextoSecundario);
      doc.text('Sin pagos registrados', marginX + pagosW / 2, yPagos + 5, {
        align: 'center',
      });
      yPagos += 7.5;
    } else {
      pagos.forEach((pago, idx) => {
        const nombrePago = this.obtenerNombrePago(pago);
        const valorPago = this.obtenerValorPago(pago);
        const plazoPago = this.obtenerPlazoPago(pago);

        const pagoLineas = doc.splitTextToSize(nombrePago, colsPago[0].ancho - 4);
        const rowH = Math.max(7.5, pagoLineas.length * 4 + 3.2);

        doc.setFillColor(
          ...(idx % 2 === 1
            ? colorZebra
            : ([255, 255, 255] as [number, number, number]))
        );
        doc.setDrawColor(...colorBorde);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...colorTexto);

        let cx = marginX;
        const vals: Array<string | string[]> = [
          pagoLineas,
          this.formatearMoneda(valorPago),
          plazoPago,
        ];

        colsPago.forEach((col, cIdx) => {
          doc.rect(cx, yPagos, col.ancho, rowH, 'FD');
          const tx =
            col.align === 'center'
              ? cx + col.ancho / 2
              : col.align === 'right'
              ? cx + col.ancho - 2
              : cx + 2.5;
          doc.text(vals[cIdx], tx, yPagos + 4.8, { align: col.align });
          cx += col.ancho;
        });

        yPagos += rowH;
      });
    }

    // 5B. Cuadro de totales (columna derecha)
    const totalesW = usableWidth - pagosW - 6; // 82 mm
    const totalesX = marginX + pagosW + 6;
    let yTot = yInicioBloqueFinal;

    const totales = this.calcularTotales(factura);
    const filasTotales: Array<{ etiqueta: string; valor: string; destacado?: boolean }> = [
      {
        etiqueta: `Subtotal IVA ${totales.porcentajeIva}%`,
        valor: this.formatearMoneda(totales.subtotalIva),
      },
      {
        etiqueta: 'Subtotal IVA 0%',
        valor: this.formatearMoneda(totales.subtotalCero),
      },
      {
        etiqueta: 'Subtotal sin impuestos',
        valor: this.formatearMoneda(totales.subtotal),
      },
      {
        etiqueta: 'Descuento',
        valor: this.formatearMoneda(totales.descuento),
      },
      {
        etiqueta: `IVA ${totales.porcentajeIva}%`,
        valor: this.formatearMoneda(totales.iva),
      },
      {
        etiqueta: 'Propina',
        valor: this.formatearMoneda(totales.propina),
      },
      {
        etiqueta: 'VALOR TOTAL',
        valor: this.formatearMoneda(totales.total),
        destacado: true,
      },
    ];

    const totLabelW = 48;
    const totValW = totalesW - totLabelW;

    for (const fila of filasTotales) {
      const rowH = fila.destacado ? 9 : 7;

      if (fila.destacado) {
        doc.setFillColor(...colorPrimario);
        doc.setDrawColor(...colorPrimario);
        doc.rect(totalesX, yTot, totalesW, rowH, 'FD');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text(fila.etiqueta, totalesX + 3, yTot + 6);
        doc.text(fila.valor, totalesX + totalesW - 3, yTot + 6, {
          align: 'right',
        });
      } else {
        doc.setFillColor(...colorZebra);
        doc.setDrawColor(...colorBorde);
        doc.rect(totalesX, yTot, totLabelW, rowH, 'FD');
        doc.setFillColor(255, 255, 255);
        doc.rect(totalesX + totLabelW, yTot, totValW, rowH, 'FD');

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...colorTexto);
        doc.text(fila.etiqueta, totalesX + 2.5, yTot + 4.8);
        doc.text(fila.valor, totalesX + totalesW - 2.5, yTot + 4.8, {
          align: 'right',
        });
      }

      yTot += rowH;
    }

    // ---------------------------------------------------------
    // 6. PIE DE PÁGINA EN TODAS LAS PÁGINAS
    // ---------------------------------------------------------
    const totalPaginas = doc.getNumberOfPages();
    const ahora = new Date();
    const fechaGeneracion = `${String(ahora.getDate()).padStart(2, '0')}/${String(
      ahora.getMonth() + 1
    ).padStart(2, '0')}/${ahora.getFullYear()} ${String(
      ahora.getHours()
    ).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;

    for (let i = 1; i <= totalPaginas; i++) {
      doc.setPage(i);
      const yPie = pageHeight - 15;

      doc.setDrawColor(...colorBorde);
      doc.setLineWidth(0.3);
      doc.line(marginX, yPie - 3, pageWidth - marginX, yPie - 3);

      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(...colorTextoSecundario);
      doc.text(
        'Gracias por su compra. Documento generado mediante JavaScript (jsPDF).',
        marginX,
        yPie + 1
      );
      doc.text(
        `Página ${i} de ${totalPaginas}  |  Generado: ${fechaGeneracion}`,
        pageWidth - marginX,
        yPie + 1,
        { align: 'right' }
      );
    }

    return doc;
  }

  private dibujarTituloSeccion(
    doc: jsPDF,
    titulo: string,
    x: number,
    y: number,
    ancho: number,
    color: [number, number, number]
  ): number {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...color);
    doc.text(titulo, x, y);

    doc.setDrawColor(...color);
    doc.setLineWidth(0.4);
    doc.line(x, y + 1.5, x + ancho, y + 1.5);
    doc.setLineWidth(0.2);

    return y + 4.5;
  }

  // =========================================================
  // FUNCIONES AUXILIARES (USADAS EN HTML Y EN PDF)
  // =========================================================
  aNumero(valor: number | string | null | undefined): number {
    const n = Number(valor ?? 0);
    return Number.isFinite(n) ? n : 0;
  }

  formatearMoneda(valor: number | string | null | undefined): string {
    return `$${this.aNumero(valor).toFixed(2)}`;
  }

  formatearCantidad(valor: number | string | null | undefined): string {
    const n = this.aNumero(valor);
    return Number.isInteger(n) ? String(n) : n.toFixed(2);
  }

  formatearFecha(fecha: string | null | undefined): string {
    if (!fecha) {
      return 'N/A';
    }
    const soloFecha = String(fecha).trim().split(' ')[0].split('T')[0];
    const partes = soloFecha.split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return fecha;
  }

  obtenerCodigoDetalle(item: DetalleFactura): string {
    if (item.codigo) return item.codigo;
    if (item.codigo_principal) return item.codigo_principal;
    if (item.codigo_producto) return item.codigo_producto;
    if (item.id_producto !== undefined) {
      return `P${String(item.id_producto).padStart(3, '0')}`;
    }
    return '-';
  }

  obtenerDescripcionDetalle(item: DetalleFactura): string {
    return item.descripcion || item.nombre || item.producto || 'Producto / Servicio';
  }

  obtenerPrecioUnitarioDetalle(item: DetalleFactura): number {
    return this.aNumero(item.precio_unitario ?? item.precio ?? 0);
  }

  obtenerSubtotalDetalle(item: DetalleFactura): number {
    if (item.subtotal !== undefined && item.subtotal !== null) {
      return this.aNumero(item.subtotal);
    }
    if (
      item.precio_total_sin_impuesto !== undefined &&
      item.precio_total_sin_impuesto !== null
    ) {
      return this.aNumero(item.precio_total_sin_impuesto);
    }
    const cant = this.aNumero(item.cantidad);
    const pu = this.obtenerPrecioUnitarioDetalle(item);
    const desc = this.aNumero(item.descuento);
    return Math.max(0, cant * pu - desc);
  }

  obtenerNombrePago(pago: PagoFactura): string {
    return (
      pago.forma_pago ||
      pago.descripcion ||
      pago.codigo_forma_pago ||
      'Forma de pago'
    );
  }

  obtenerValorPago(pago: PagoFactura): number {
    return this.aNumero(pago.valor ?? pago.total ?? pago.monto ?? 0);
  }

  obtenerPlazoPago(pago: PagoFactura): string {
    if (pago.plazo === undefined || pago.plazo === null || pago.plazo === '') {
      return '0 días';
    }
    const unidad = pago.unidad_tiempo || 'días';
    return `${pago.plazo} ${unidad}`;
  }

  calcularTotales(factura: FacturaCompleta): {
    subtotal: number;
    descuento: number;
    iva: number;
    propina: number;
    total: number;
    subtotalIva: number;
    subtotalCero: number;
    porcentajeIva: number;
  } {
    const subtotal = this.aNumero(factura.subtotal);
    const descuento = this.aNumero(factura.descuento);
    const iva = this.aNumero(factura.iva);
    const propina = this.aNumero(factura.propina);
    const total = this.aNumero(
      factura.total ?? subtotal - descuento + iva + propina
    );

    const base = subtotal - descuento > 0 ? subtotal - descuento : subtotal;
    const porcentajeIva =
      iva > 0 && base > 0 ? Math.round((iva / base) * 100) : 15;

    const subtotalIva =
      factura.subtotal_iva !== undefined && factura.subtotal_iva !== null
        ? this.aNumero(factura.subtotal_iva)
        : iva > 0
        ? subtotal
        : 0;

    const subtotalCero =
      factura.subtotal_0 !== undefined && factura.subtotal_0 !== null
        ? this.aNumero(factura.subtotal_0)
        : iva > 0
        ? 0
        : subtotal;

    return {
      subtotal,
      descuento,
      iva,
      propina,
      total,
      subtotalIva,
      subtotalCero,
      porcentajeIva,
    };
  }
}
