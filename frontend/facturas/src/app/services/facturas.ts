import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';

export interface FacturaResumen {
  id_factura: number;
  numero_factura: string;
  fecha_emision: string;
  identificacion: string;
  cliente: string;
  subtotal: number | string;
  descuento: number | string;
  iva: number | string;
  total: number | string;
  estado: string;
}

export interface DetalleFactura {
  id_detalle?: number;
  id_factura?: number;
  id_producto?: number;
  codigo?: string;
  codigo_principal?: string;
  codigo_producto?: string;
  descripcion?: string;
  nombre?: string;
  producto?: string;
  cantidad: number | string;
  precio_unitario?: number | string;
  precio?: number | string;
  descuento?: number | string;
  subtotal?: number | string;
  precio_total_sin_impuesto?: number | string;
  iva?: number | string;
  valor_iva?: number | string;
}

export interface PagoFactura {
  id_pago?: number;
  id_factura?: number;
  codigo_forma_pago?: string;
  forma_pago?: string;
  descripcion?: string;
  valor?: number | string;
  total?: number | string;
  monto?: number | string;
  plazo?: number | string | null;
  unidad_tiempo?: string | null;
}

export interface FacturaCompleta extends FacturaResumen {
  id_empresa?: number;
  id_cliente?: number;
  establecimiento?: string;
  punto_emision?: string;
  secuencial?: string;
  direccion_cliente?: string;
  telefono_cliente?: string;
  correo_cliente?: string;
  ruc?: string;
  empresa?: string;
  nombre_comercial?: string;
  direccion_matriz?: string;
  telefono_empresa?: string;
  obligado_contabilidad?: string;
  ambiente?: string;
  tipo_emision?: string;
  clave_acceso?: string;
  subtotal_iva?: number | string;
  subtotal_0?: number | string;
  subtotal_sin_impuestos?: number | string;
  propina?: number | string;
  detalles: DetalleFactura[];
  pagos: PagoFactura[];
}

@Service()
export class Facturas {
  ruta = 'http://localhost/sexto/semana7/backend/api.php';

  private readonly http = inject(HttpClient);

  listarEmpresas(): Observable<any[]> {
    return this.http.get<any[]>(this.ruta + '?accion=listarEmpresas');
  }

  listarFacturas(): Observable<FacturaResumen[]> {
    return this.http.get<FacturaResumen[]>(this.ruta + '?accion=listarFacturas');
  }

  obtenerFactura(id: number): Observable<FacturaCompleta> {
    return this.http.get<FacturaCompleta>(
      this.ruta + '?accion=obtenerFactura&id=' + id
    );
  }
}
