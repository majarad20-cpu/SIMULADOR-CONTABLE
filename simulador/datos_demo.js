"use strict";
/* Datos de demostración realistas para el Simulador Contable Chile.
   Todas las cifras están cuadradas contable y tributariamente con el motor de Contabilidad Completa. */

(function () {
  function simRut(cuerpo) {
    return formatoRut(String(cuerpo) + dv(String(cuerpo)));
  }

  function cuentaId(cuentas, codigo) {
    const c = cuentas.find((x) => x.codigo === codigo);
    return c ? c.id : "";
  }

  function armarTributarias(cuentas) {
    const c = (cod) => cuentaId(cuentas, cod);
    return {
      compras_neto: c("1.1.11"),
      compras_exento: c("5.2.12"),
      iva_credito: c("1.1.09"),
      proveedores: c("2.1.01"),
      ventas_neto: c("4.1.01"),
      ventas_exento: c("4.1.02"),
      iva_debito: c("2.1.10"),
      clientes: c("1.1.04"),
      ventas_boletas: c("1.1.01"),
      sueldo_empresarial: c("5.2.01"),
      pago_sueldos: c("1.1.02"),
      afp_por_pagar: c("2.1.07"),
      salud_por_pagar: c("2.1.07"),
      honorarios_gasto: c("5.2.03"),
      honorarios_pago: c("1.1.02"),
      retencion_honorarios: c("2.1.08"),
      impuesto_unico: c("2.1.09"),
      depreciacion_gasto: c("5.2.10"),
      depreciacion_acumulada: c("1.2.07"),
      rem_sueldos: c("5.2.01"),
      rem_leyes: c("5.2.02"),
      rem_por_pagar: c("2.1.06"),
      rem_cotizaciones: c("2.1.07"),
    };
  }

  const DEMO_META = [
    {
      id: "demo_andina",
      razon: "Comercializadora Andina Ltda.",
      tipo: "Completa",
      regimen: "Pro Pyme General (14 D N° 3)",
      resumen: "Distribuidora comercial con inventario, RCV (enero–marzo, marzo pendiente de centralizar), F29, 2 activos fijos, 2 trabajadores con liquidaciones, socio y honorarios.",
      modulos: ["Asientos", "RCV", "F29", "Balance 8 col.", "RRHH", "Activo fijo", "Renta 14 D3"],
    },
    {
      id: "demo_cafe",
      razon: "Café del Sur SpA",
      tipo: "Simplificada",
      regimen: "Pro Pyme Transparente (14 D N° 8)",
      resumen: "Cafetería en contabilidad simplificada con Libro de Caja SII (Res. 14/31), Control Anual, RCV, F29, jornada parcial 30h y atribución de base a 2 socios.",
      modulos: ["Libro de Caja", "Ingresos y Egresos", "Control Anual", "F29", "Jornada parcial", "DJ 1947"],
    },
    {
      id: "demo_austral",
      razon: "Ingeniería Austral S.A.",
      tipo: "Completa",
      regimen: "Régimen General Semi Integrado (14 A)",
      resumen: "Empresa de ingeniería bajo régimen 14 A (27 %) con leasing, depreciación acelerada, gastos rechazados (art. 21), ejecutiva con renta sobre tope imponible e Isapre UF y registros RAI/DDAN/SAC.",
      modulos: ["Balance General", "Depreciación acelerada", "Topes UF / APV B", "Renta 14 A", "CPT desde balance"],
    },
  ];

  async function sembrarConfigCompartida() {
    await S.almacen.set("config/utm", {
      valores: {
        "2026-11": 72367,
        "2026-12": 72512,
      },
    });
    await S.almacen.set("config/previsional", {
      uf: {
        "2026-01": 38450.2,
        "2026-02": 38620.8,
        "2026-03": 38810.5,
        "2026-04": 39025.0,
        "2026-05": 39240.4,
        "2026-06": 39480.0,
        "2026-07": 39690.3,
        "2026-08": 39895.6,
        "2026-09": 40120.0,
        "2026-10": 40310.5,
        "2026-11": 40490.0,
        "2026-12": 40650.0,
      },
      parametros: [],
      feriados: [],
    });
    await S.almacen.set("config/contador", {
      nombre: "Claudia Rojas Valenzuela",
      rut: simRut(14258963),
      firma: "",
    });
  }

  async function sembrarAndina() {
    const eid = "demo_andina";
    const cuentas = planBase();
    const cta = (cod) => cuentaId(cuentas, cod);
    const rutEmp = simRut(76543210);

    await BD.setEmpresa(eid, {
      razon_social: "Comercializadora Andina Ltda.",
      rut: rutEmp,
      giro: "Venta al por mayor de insumos y equipamiento comercial",
      direccion: "Av. Apoquindo 4500, Of. 602",
      comuna: "Las Condes",
      representante: "Rodrigo Contreras Silva",
      rut_representante: simRut(13456789),
      regimen: "Pro Pyme general (14 D N° 3)",
      tipo_contabilidad: "completa",
      inicio_actividades: "2024-03-01",
      ejercicio: 2026,
      tasa_ppm: 0.125,
      ultimo_folio: 12,
      simulador_demo: true,
      tributarias: armarTributarias(cuentas),
      rem_config: { mutual_nombre: "ACHS", mutual_tasa: 0.93, ccaf: "Los Andes", region: "Metropolitana de Santiago", comuna: "Las Condes" },
      creado: Date.now() - 3000,
      cuentas,
    });

    const asientos = [
      {
        id: "and_a1",
        fecha: "2026-01-02",
        glosa: "Asiento de apertura ejercicio 2026",
        apertura: true,
        cierre: false,
        creado: 1,
        lineas: [
          { cuenta: cta("1.1.01"), debe: 1850000, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 14200000, haber: 0 },
          { cuenta: cta("1.1.04"), debe: 3450000, haber: 0 },
          { cuenta: cta("1.1.11"), debe: 6800000, haber: 0 },
          { cuenta: cta("1.2.04"), debe: 12600000, haber: 0 },
          { cuenta: cta("1.2.06"), debe: 2400000, haber: 0 },
          { cuenta: cta("1.2.07"), debe: 0, haber: 2200000 },
          { cuenta: cta("2.1.01"), debe: 0, haber: 4100000 },
          { cuenta: cta("3.1.01"), debe: 0, haber: 25000000 },
          { cuenta: cta("3.1.02"), debe: 0, haber: 10000000 },
        ],
      },
      {
        id: "and_a2",
        fecha: "2026-01-31",
        glosa: "Centralización de ventas enero 2026 (RCV)",
        apertura: false,
        cierre: false,
        creado: 2,
        lineas: [
          { cuenta: cta("1.1.04"), debe: 7616000, haber: 0 },
          { cuenta: cta("1.1.01"), debe: 1428000, haber: 0 },
          { cuenta: cta("4.1.01"), debe: 0, haber: 7600000 },
          { cuenta: cta("2.1.10"), debe: 0, haber: 1444000 },
        ],
      },
      {
        id: "and_a3",
        fecha: "2026-01-31",
        glosa: "Centralización de compras enero 2026 (RCV)",
        apertura: false,
        cierre: false,
        creado: 3,
        lineas: [
          { cuenta: cta("1.1.11"), debe: 3800000, haber: 0 },
          { cuenta: cta("5.2.06"), debe: 400000, haber: 0 },
          { cuenta: cta("1.1.09"), debe: 798000, haber: 0 },
          { cuenta: cta("2.1.01"), debe: 0, haber: 4998000 },
        ],
      },
      {
        id: "and_a4",
        fecha: "2026-01-31",
        glosa: "Costo de ventas enero 2026",
        apertura: false,
        cierre: false,
        creado: 4,
        lineas: [
          { cuenta: cta("5.1.01"), debe: 4180000, haber: 0 },
          { cuenta: cta("1.1.11"), debe: 0, haber: 4180000 },
        ],
      },
      {
        id: "and_a5",
        fecha: "2026-01-31",
        glosa: "Arriendo oficina y servicios básicos enero 2026",
        apertura: false,
        cierre: false,
        creado: 5,
        lineas: [
          { cuenta: cta("5.2.04"), debe: 750000, haber: 0 },
          { cuenta: cta("5.2.05"), debe: 145000, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 895000 },
        ],
      },
      {
        id: "and_a6",
        fecha: "2026-01-31",
        glosa: "Cobro de facturas de clientes y pago a proveedores enero 2026",
        apertura: false,
        cierre: false,
        creado: 6,
        lineas: [
          { cuenta: cta("1.1.02"), debe: 6800000, haber: 0 },
          { cuenta: cta("1.1.04"), debe: 0, haber: 6800000 },
        ],
      },
      {
        id: "and_a7",
        fecha: "2026-01-31",
        glosa: "Pago a proveedores por transferencia enero 2026",
        apertura: false,
        cierre: false,
        creado: 7,
        lineas: [
          { cuenta: cta("2.1.01"), debe: 4600000, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 4600000 },
        ],
      },
      {
        id: "and_a8",
        fecha: "2026-01-31",
        glosa: "Honorarios asesoría contable BHE #104 enero 2026",
        apertura: false,
        cierre: false,
        creado: 8,
        lineas: [
          { cuenta: cta("5.2.03"), debe: 400000, haber: 0 },
          { cuenta: cta("2.1.08"), debe: 0, haber: 61000 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 339000 },
        ],
      },
      {
        id: "and_a9",
        fecha: "2026-01-31",
        glosa: "DEPRECIACIÓN 2026-01",
        apertura: false,
        cierre: false,
        creado: 9,
        lineas: [
          { cuenta: cta("5.2.10"), debe: 183333, haber: 0 },
          { cuenta: cta("1.2.07"), debe: 0, haber: 183333 },
        ],
      },
      {
        id: "and_a10",
        fecha: "2026-02-18",
        glosa: "Pago Formulario 29 período enero 2026 (IVA, PPM y retención BHE)",
        apertura: false,
        cierre: false,
        creado: 10,
        lineas: [
          { cuenta: cta("2.1.10"), debe: 1444000, haber: 0 },
          { cuenta: cta("1.1.09"), debe: 0, haber: 798000 },
          { cuenta: cta("1.1.10"), debe: 9500, haber: 0 },
          { cuenta: cta("2.1.08"), debe: 61000, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 716500 },
        ],
      },
      {
        id: "and_a11",
        fecha: "2026-02-28",
        glosa: "Centralización de ventas febrero 2026 (RCV)",
        apertura: false,
        cierre: false,
        creado: 11,
        lineas: [
          { cuenta: cta("1.1.04"), debe: 8449000, haber: 0 },
          { cuenta: cta("1.1.01"), debe: 1666000, haber: 0 },
          { cuenta: cta("4.1.01"), debe: 0, haber: 8500000 },
          { cuenta: cta("2.1.10"), debe: 0, haber: 1615000 },
        ],
      },
      {
        id: "and_a12",
        fecha: "2026-02-28",
        glosa: "Centralización de compras febrero 2026 (RCV)",
        apertura: false,
        cierre: false,
        creado: 12,
        lineas: [
          { cuenta: cta("1.1.11"), debe: 4300000, haber: 0 },
          { cuenta: cta("5.2.07"), debe: 350000, haber: 0 },
          { cuenta: cta("1.1.09"), debe: 883500, haber: 0 },
          { cuenta: cta("2.1.01"), debe: 0, haber: 5533500 },
        ],
      },
      {
        id: "and_a13",
        fecha: "2026-02-28",
        glosa: "Costo de ventas febrero 2026",
        apertura: false,
        cierre: false,
        creado: 13,
        lineas: [
          { cuenta: cta("5.1.01"), debe: 4675000, haber: 0 },
          { cuenta: cta("1.1.11"), debe: 0, haber: 4675000 },
        ],
      },
      {
        id: "and_a14",
        fecha: "2026-02-28",
        glosa: "Arriendo, servicios básicos y retiro socio febrero 2026",
        apertura: false,
        cierre: false,
        creado: 14,
        lineas: [
          { cuenta: cta("5.2.04"), debe: 750000, haber: 0 },
          { cuenta: cta("5.2.05"), debe: 152000, haber: 0 },
          { cuenta: cta("3.1.05"), debe: 1200000, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 2102000 },
        ],
      },
      {
        id: "and_a15",
        fecha: "2026-02-28",
        glosa: "DEPRECIACIÓN 2026-02",
        apertura: false,
        cierre: false,
        creado: 15,
        lineas: [
          { cuenta: cta("5.2.10"), debe: 183333, haber: 0 },
          { cuenta: cta("1.2.07"), debe: 0, haber: 183333 },
        ],
      },
      {
        id: "and_a16",
        fecha: "2026-02-28",
        glosa: "Cobro facturas de clientes febrero 2026",
        apertura: false,
        cierre: false,
        creado: 16,
        lineas: [
          { cuenta: cta("1.1.02"), debe: 7900000, haber: 0 },
          { cuenta: cta("1.1.04"), debe: 0, haber: 7900000 },
        ],
      },
      {
        id: "and_a17",
        fecha: "2026-03-19",
        glosa: "Pago Formulario 29 período febrero 2026",
        apertura: false,
        cierre: false,
        creado: 17,
        lineas: [
          { cuenta: cta("2.1.10"), debe: 1615000, haber: 0 },
          { cuenta: cta("1.1.09"), debe: 0, haber: 883500 },
          { cuenta: cta("1.1.10"), debe: 10625, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 742125 },
        ],
      },
    ];
    for (const a of asientos) await BD.setAsiento(eid, a.id, a);

    // RCV Enero y Febrero centralizados + Marzo pendiente para practicar centralización
    const rcvDocs = [
      { id: "r1", registro: "VENTA", periodo: "2026-01", tipo_doc: 33, folio: "1001", fecha: "2026-01-10", rut: simRut(77112233), razon_social: "Distribuidora Norte SpA", cantidad: 1, exento: 0, neto: 4000000, iva: 760000, total: 4760000, cuenta: cta("4.1.01"), asiento: "and_a2" },
      { id: "r2", registro: "VENTA", periodo: "2026-01", tipo_doc: 33, folio: "1002", fecha: "2026-01-22", rut: simRut(76889900), razon_social: "Ferretería Cordillera Ltda.", cantidad: 1, exento: 0, neto: 2400000, iva: 456000, total: 2856000, cuenta: cta("4.1.01"), asiento: "and_a2" },
      { id: "r3", registro: "VENTA", periodo: "2026-01", tipo_doc: 39, folio: "RES-2026-01", fecha: "2026-01-31", rut: rutEmp, razon_social: "Resumen boletas electrónicas", cantidad: 48, exento: 0, neto: 1200000, iva: 228000, total: 1428000, cuenta: cta("4.1.01"), asiento: "and_a2" },
      { id: "r4", registro: "COMPRA", periodo: "2026-01", tipo_doc: 33, folio: "88412", fecha: "2026-01-08", rut: simRut(96445566), razon_social: "Importadora Pacífico S.A.", cantidad: 1, exento: 0, neto: 3800000, iva: 722000, total: 4522000, cuenta: cta("1.1.11"), asiento: "and_a3" },
      { id: "r5", registro: "COMPRA", periodo: "2026-01", tipo_doc: 33, folio: "5519", fecha: "2026-01-19", rut: simRut(76332211), razon_social: "Papelería Central Ltda.", cantidad: 1, exento: 0, neto: 400000, iva: 76000, total: 476000, cuenta: cta("5.2.06"), asiento: "and_a3" },

      { id: "r6", registro: "VENTA", periodo: "2026-02", tipo_doc: 33, folio: "1003", fecha: "2026-02-09", rut: simRut(77112233), razon_social: "Distribuidora Norte SpA", cantidad: 1, exento: 0, neto: 4600000, iva: 874000, total: 5474000, cuenta: cta("4.1.01"), asiento: "and_a11" },
      { id: "r7", registro: "VENTA", periodo: "2026-02", tipo_doc: 33, folio: "1004", fecha: "2026-02-19", rut: simRut(77445511), razon_social: "Constructora Maule SpA", cantidad: 1, exento: 0, neto: 2500000, iva: 475000, total: 2975000, cuenta: cta("4.1.01"), asiento: "and_a11" },
      { id: "r8", registro: "VENTA", periodo: "2026-02", tipo_doc: 39, folio: "RES-2026-02", fecha: "2026-02-28", rut: rutEmp, razon_social: "Resumen boletas electrónicas", cantidad: 54, exento: 0, neto: 1400000, iva: 266000, total: 1666000, cuenta: cta("4.1.01"), asiento: "and_a11" },
      { id: "r9", registro: "COMPRA", periodo: "2026-02", tipo_doc: 33, folio: "89105", fecha: "2026-02-06", rut: simRut(96445566), razon_social: "Importadora Pacífico S.A.", cantidad: 1, exento: 0, neto: 4300000, iva: 817000, total: 5117000, cuenta: cta("1.1.11"), asiento: "and_a12" },
      { id: "r10", registro: "COMPRA", periodo: "2026-02", tipo_doc: 33, folio: "312", fecha: "2026-02-14", rut: simRut(77998811), razon_social: "Agencia Digital Sur SpA", cantidad: 1, exento: 0, neto: 350000, iva: 66500, total: 416500, cuenta: cta("5.2.07"), asiento: "and_a12" },

      // Marzo 2026 pendiente de centralizar (incluye nota de crédito de venta)
      { id: "r11", registro: "VENTA", periodo: "2026-03", tipo_doc: 33, folio: "1005", fecha: "2026-03-07", rut: simRut(77112233), razon_social: "Distribuidora Norte SpA", cantidad: 1, exento: 0, neto: 5200000, iva: 988000, total: 6188000, cuenta: cta("4.1.01"), asiento: "" },
      { id: "r12", registro: "VENTA", periodo: "2026-03", tipo_doc: 61, folio: "21", fecha: "2026-03-14", rut: simRut(77112233), razon_social: "Distribuidora Norte SpA", cantidad: 1, exento: 0, neto: 200000, iva: 38000, total: 238000, cuenta: cta("4.1.01"), asiento: "" },
      { id: "r13", registro: "VENTA", periodo: "2026-03", tipo_doc: 39, folio: "RES-2026-03", fecha: "2026-03-31", rut: rutEmp, razon_social: "Resumen boletas electrónicas", cantidad: 61, exento: 0, neto: 1500000, iva: 285000, total: 1785000, cuenta: cta("4.1.01"), asiento: "" },
      { id: "r14", registro: "COMPRA", periodo: "2026-03", tipo_doc: 33, folio: "90044", fecha: "2026-03-05", rut: simRut(96445566), razon_social: "Importadora Pacífico S.A.", cantidad: 1, exento: 0, neto: 3900000, iva: 741000, total: 4641000, cuenta: cta("1.1.11"), asiento: "" },
      { id: "r15", registro: "COMPRA", periodo: "2026-03", tipo_doc: 33, folio: "5701", fecha: "2026-03-20", rut: simRut(76332211), razon_social: "Papelería Central Ltda.", cantidad: 1, exento: 0, neto: 280000, iva: 53200, total: 333200, cuenta: cta("5.2.06"), asiento: "" },
    ];
    for (const d of rcvDocs) await S.almacen.set(`empresas/${eid}/rcv/${d.id}`, d);

    // Activos fijos (Camioneta 7 años = 84 meses -> $150.000/mes; Equipos 6 años = 72 meses -> $33.333/mes; total = $183.333/mes)
    await S.almacen.set(`empresas/${eid}/activos/af1`, {
      codigo: "AF-001", nombre: "Camioneta de reparto Mitsubishi L200", cat: 3, fecha_adq: "2025-01-15",
      costo: 12600000, residual: 0, vida_normal_meses: 84, vida_meses: 84, acelerada: false,
      cuenta: cta("1.2.04"), documento: "Fac. 4412", estado: "activo", fecha_baja: "",
    });
    await S.almacen.set(`empresas/${eid}/activos/af2`, {
      codigo: "AF-002", nombre: "Estaciones de trabajo y servidor ERP", cat: 5, fecha_adq: "2025-01-20",
      costo: 2400000, residual: 0, vida_normal_meses: 72, vida_meses: 72, acelerada: false,
      cuenta: cta("1.2.06"), documento: "Fac. 18920", estado: "activo", fecha_baja: "",
    });
    await S.almacen.set(`empresas/${eid}/depreciaciones/2026-01`, {
      periodo: "2026-01",
      items: [{ activo: "af1", monto: 150000, asiento: "and_a9" }, { activo: "af2", monto: 33333, asiento: "and_a9" }],
    });
    await S.almacen.set(`empresas/${eid}/depreciaciones/2026-02`, {
      periodo: "2026-02",
      items: [{ activo: "af1", monto: 150000, asiento: "and_a15" }, { activo: "af2", monto: 33333, asiento: "and_a15" }],
    });

    // Honorarios y socio
    await S.almacen.set(`empresas/${eid}/socios/s1`, {
      nombre: "Rodrigo Contreras Silva", rut: simRut(13456789), sueldo_bruto: 1800000, activo: true,
    });
    await S.almacen.set(`empresas/${eid}/honorarios/h1`, {
      periodo: "2026-01", tipo: "BHE", folio: "104", fecha: "2026-01-28",
      rut: simRut(14258963), nombre: "Claudia Rojas Valenzuela",
      bruto: 400000, tasa: 15.25, retencion: 61000, liquido: 339000,
      glosa: "Asesoría contable y tributaria mensual", asiento: "and_a8",
    });

    // Trabajadores
    const t1 = {
      ...trabajadorVacio(),
      nombre: "Ana Morales Tapia", rut: simRut(17845231), sexo: "F", fecha_nac: "1992-08-14",
      cargo: "Analista Comercial", tipo: "indefinido", fecha_ingreso: "2024-05-02",
      jornada: 42, sueldo_base: 1150000, gratificacion: "legal", colacion: 60000, movilizacion: 45000,
      afp: "Habitat", afp_comision: 1.27, salud: "fonasa", cargas: 0, activo: true,
    };
    const t2 = {
      ...trabajadorVacio(),
      nombre: "Carlos Fuentes Muñoz", rut: simRut(16321984), sexo: "M", fecha_nac: "1988-11-03",
      cargo: "Encargado de Bodega", tipo: "indefinido", fecha_ingreso: "2024-06-01",
      jornada: 42, sueldo_base: 720000, gratificacion: "legal", colacion: 50000, movilizacion: 40000,
      afp: "Modelo", afp_comision: 0.58, salud: "fonasa", cargas: 2, activo: true,
    };
    await S.almacen.set(`empresas/${eid}/trabajadores/w1`, t1);
    await S.almacen.set(`empresas/${eid}/trabajadores/w2`, t2);

    // F29 declarados Enero y Febrero
    await S.almacen.set(`empresas/${eid}/f29/2026-01`, {
      periodo: "2026-01", declarado: true, folio_sii: "784512301", fecha_declaracion: "2026-02-18",
      observacion: "Declarado dentro de plazo (ejemplo simulador)",
      codigos: { "538": 1444000, "520": 798000, "537": 798000, "89": 646000, "77": 0, "563": 7600000, "115": 0.125, "62": 9500, "151": 61000, "48": 0, "91": 716500 },
      entradas: { remanente_anterior: 0, anticipo_anterior: 0, utm_anterior: 69751, utm_actual: 69611, tasa_ppm: 0.125, base_ppm: null, ajustes: {} },
      alertas: [], comparacion: [], guardado_en: "2026-02-18T14:20:00.000Z",
    });
    await S.almacen.set(`empresas/${eid}/f29/2026-02`, {
      periodo: "2026-02", declarado: true, folio_sii: "789654120", fecha_declaracion: "2026-03-19",
      observacion: "Declarado dentro de plazo (ejemplo simulador)",
      codigos: { "538": 1615000, "520": 883500, "537": 883500, "89": 731500, "77": 0, "563": 8500000, "115": 0.125, "62": 10625, "151": 0, "48": 0, "91": 742125 },
      entradas: { remanente_anterior: 0, anticipo_anterior: 0, utm_anterior: 69611, utm_actual: 69889, tasa_ppm: 0.125, base_ppm: null, ajustes: {} },
      alertas: [], comparacion: [], guardado_en: "2026-03-19T16:05:00.000Z",
    });

    // Renta 2026 preconfigurada con socios
    await S.almacen.set(`empresas/${eid}/renta/2026`, {
      anio: 2026, regimen: "d3", tasa: 12.5, observacion: "Escenario demostrativo Pro Pyme General 14 D N° 3",
      perdida_anterior: 0,
      propietarios: [
        { nombre: "Rodrigo Contreras Silva", rut: simRut(13456789), porcentaje: 60 },
        { nombre: "Valeria Pino Lagos", rut: simRut(15678432), porcentaje: 40 },
      ],
      cpt_inicial: 35000000,
      capital: { inicial: 25000000, movimientos: [] },
      rai_inicial: 10000000,
      sac_inicial: 1250000,
      retiros: [{ fecha: "2026-02-28", socio: "Rodrigo Contreras Silva", rut: simRut(13456789), monto: 1200000, credito: 171429 }],
    });
  }

  async function sembrarCafe() {
    const eid = "demo_cafe";
    const cuentas = planBase();
    const rutEmp = simRut(77890123);

    await BD.setEmpresa(eid, {
      razon_social: "Café del Sur SpA",
      rut: rutEmp,
      giro: "Cafetería, pastelería artesanal y venta de café de especialidad",
      direccion: "Calle Yungay 615",
      comuna: "Valdivia",
      representante: "Camila Vera Soto",
      rut_representante: simRut(18234567),
      regimen: "Pro Pyme transparente (14 D N° 8)",
      tipo_contabilidad: "simplificada",
      inicio_actividades: "2025-01-02",
      ejercicio: 2026,
      tasa_ppm: 0.2,
      caja_inicial: { "2026": 3250000 },
      ultimo_folio: 4,
      simulador_demo: true,
      rem_config: { mutual_nombre: "Mutual de Seguridad", mutual_tasa: 0.93, ccaf: "Caja 18", region: "De Los Ríos", comuna: "Valdivia" },
      creado: Date.now() - 2000,
      cuentas,
    });

    const movs = [
      { id: "c1", fecha: "2026-01-15", tipo: 1, categoria: "Ventas", doc_tipo: "Boleta", doc_num: "1-240", rut: rutEmp, glosa: "Ventas cafetería primera quincena enero", neto: 2100000, exento: 0, iva: 399000, retencion: 0, monto: 2499000, base: 2100000, orden: 1 },
      { id: "c2", fecha: "2026-01-31", tipo: 1, categoria: "Ventas", doc_tipo: "Boleta", doc_num: "241-510", rut: rutEmp, glosa: "Ventas cafetería segunda quincena enero", neto: 2400000, exento: 0, iva: 456000, retencion: 0, monto: 2856000, base: 2400000, orden: 2 },
      { id: "c3", fecha: "2026-01-09", tipo: 2, categoria: "Compra de existencias", doc_tipo: "Factura", doc_num: "4512", rut: simRut(76210987), glosa: "Compra café en grano e insumos pastelería", neto: 1350000, exento: 0, iva: 256500, retencion: 0, monto: 1606500, base: 1350000, orden: 3 },
      { id: "c4", fecha: "2026-01-10", tipo: 2, categoria: "Arriendo", doc_tipo: "Contrato u otro", doc_num: "ARR-01", rut: simRut(11223344), glosa: "Arriendo local comercial enero 2026", neto: 850000, exento: 0, iva: 0, retencion: 0, monto: 850000, base: 850000, orden: 4 },
      { id: "c5", fecha: "2026-01-25", tipo: 2, categoria: "Servicios básicos", doc_tipo: "Factura", doc_num: "981231", rut: simRut(96111222), glosa: "Electricidad, agua e internet enero", neto: 210000, exento: 0, iva: 39900, retencion: 0, monto: 249900, base: 210000, orden: 5 },
      { id: "c6", fecha: "2026-01-30", tipo: 2, categoria: "Honorarios", doc_tipo: "Boleta de honorarios", doc_num: "88", rut: simRut(14258963), glosa: "Honorarios contabilidad simplificada enero", neto: 180000, exento: 0, iva: 0, retencion: 27450, monto: 152550, base: 180000, orden: 6 },

      { id: "c7", fecha: "2026-02-18", tipo: 2, categoria: "Pago de impuestos (IVA, PPM, F29)", doc_tipo: "Formulario 29", doc_num: "784900112", rut: rutEmp, glosa: "Pago F29 enero 2026 - IVA", neto: 0, exento: 0, iva: 0, retencion: 0, monto: 558600, base: 0, f29_periodo: "2026-01", f29_concepto: "iva", orden: 7 },
      { id: "c8", fecha: "2026-02-18", tipo: 2, categoria: "Pago de impuestos (IVA, PPM, F29)", doc_tipo: "Formulario 29", doc_num: "784900112", rut: rutEmp, glosa: "Pago F29 enero 2026 - PPM", neto: 0, exento: 0, iva: 0, retencion: 0, monto: 9000, base: 0, f29_periodo: "2026-01", f29_concepto: "ppm", orden: 8 },
      { id: "c9", fecha: "2026-02-18", tipo: 2, categoria: "Pago de impuestos (IVA, PPM, F29)", doc_tipo: "Formulario 29", doc_num: "784900112", rut: rutEmp, glosa: "Pago F29 enero 2026 - Retención honorarios", neto: 0, exento: 0, iva: 0, retencion: 0, monto: 27450, base: 27450, f29_periodo: "2026-01", f29_concepto: "retencion", orden: 9 },
      { id: "c10", fecha: "2026-02-28", tipo: 1, categoria: "Ventas", doc_tipo: "Boleta", doc_num: "511-1060", rut: rutEmp, glosa: "Ventas cafetería febrero 2026 (temporada alta)", neto: 5200000, exento: 0, iva: 988000, retencion: 0, monto: 6188000, base: 5200000, orden: 10 },
      { id: "c11", fecha: "2026-02-12", tipo: 2, categoria: "Compra de existencias", doc_tipo: "Factura", doc_num: "4790", rut: simRut(76210987), glosa: "Insumos café, leche y repostería febrero", neto: 1620000, exento: 0, iva: 307800, retencion: 0, monto: 1927800, base: 1620000, orden: 11 },
      { id: "c12", fecha: "2026-02-10", tipo: 2, categoria: "Arriendo", doc_tipo: "Contrato u otro", doc_num: "ARR-02", rut: simRut(11223344), glosa: "Arriendo local comercial febrero 2026", neto: 850000, exento: 0, iva: 0, retencion: 0, monto: 850000, base: 850000, orden: 12 },
      { id: "c13", fecha: "2026-02-27", tipo: 2, categoria: "Retiros de socios", doc_tipo: "", doc_num: "", rut: simRut(18234567), glosa: "Retiro socia Camila Vera febrero", neto: 600000, exento: 0, iva: 0, retencion: 0, monto: 600000, base: 0, orden: 13 },
    ];
    for (const m of movs) await S.almacen.set(`empresas/${eid}/caja/${m.id}`, m);

    // Trabajador en jornada parcial (30 hrs) con horario definido por día
    const tPart = {
      ...trabajadorVacio(),
      nombre: "Matías Paredes Rivas", rut: simRut(19456321), sexo: "M", fecha_nac: "1998-04-22",
      cargo: "Barista Jornada Parcial", tipo: "indefinido", fecha_ingreso: "2025-03-01",
      jornada: 30, sueldo_base: 460000, gratificacion: "legal", colacion: 35000, movilizacion: 25000,
      afp: "Uno", afp_comision: 0.46, salud: "fonasa", cargas: 0, activo: true,
      horario: [
        { dia: 1, entrada: "08:30", salida: "14:30", colacion: 0 },
        { dia: 2, entrada: "08:30", salida: "14:30", colacion: 0 },
        { dia: 3, entrada: "08:30", salida: "14:30", colacion: 0 },
        { dia: 4, entrada: "08:30", salida: "14:30", colacion: 0 },
        { dia: 5, entrada: "08:30", salida: "14:30", colacion: 0 },
      ],
    };
    await S.almacen.set(`empresas/${eid}/trabajadores/wc1`, tPart);

    await S.almacen.set(`empresas/${eid}/renta/2026`, {
      anio: 2026, regimen: "d8", tasa: 0, observacion: "Pro Pyme Transparente 14 D N° 8 · Atribución a socios",
      perdida_anterior: 0,
      propietarios: [
        { nombre: "Camila Vera Soto", rut: simRut(18234567), porcentaje: 70 },
        { nombre: "Felipe Araya Díaz", rut: simRut(17123456), porcentaje: 30 },
      ],
      cpt_inicial: 3250000,
      capital: { inicial: 3000000, movimientos: [] },
    });
  }

  async function sembrarAustral() {
    const eid = "demo_austral";
    const cuentas = planBase();
    const cta = (cod) => cuentaId(cuentas, cod);
    const rutEmp = simRut(96712340);

    await BD.setEmpresa(eid, {
      razon_social: "Ingeniería Austral S.A.",
      rut: rutEmp,
      giro: "Servicios de ingeniería estructural, proyectos industriales y consultoría",
      direccion: "Av. Nueva Costanera 3800, Piso 8",
      comuna: "Vitacura",
      representante: "Gonzalo Echeverría Morales",
      rut_representante: simRut(10987654),
      regimen: "Régimen general semi integrado (14 A)",
      tipo_contabilidad: "completa",
      inicio_actividades: "2020-01-10",
      ejercicio: 2026,
      tasa_ppm: 1.5,
      ultimo_folio: 30,
      simulador_demo: true,
      tributarias: armarTributarias(cuentas),
      rem_config: { mutual_nombre: "IST", mutual_tasa: 1.26, ccaf: "Los Héroes", region: "Metropolitana de Santiago", comuna: "Vitacura" },
      creado: Date.now() - 1000,
      cuentas,
    });

    const asientos = [
      {
        id: "aus_a1",
        fecha: "2026-01-02",
        glosa: "Asiento de apertura ejercicio 2026",
        apertura: true,
        cierre: false,
        creado: 1,
        lineas: [
          { cuenta: cta("1.1.02"), debe: 48500000, haber: 0 },
          { cuenta: cta("1.1.04"), debe: 24000000, haber: 0 },
          { cuenta: cta("1.2.03"), debe: 36000000, haber: 0 },
          { cuenta: cta("1.2.06"), debe: 9000000, haber: 0 },
          { cuenta: cta("1.2.07"), debe: 0, haber: 9500000 },
          { cuenta: cta("2.1.01"), debe: 0, haber: 11000000 },
          { cuenta: cta("2.2.01"), debe: 0, haber: 22000000 },
          { cuenta: cta("3.1.01"), debe: 0, haber: 50000000 },
          { cuenta: cta("3.1.02"), debe: 0, haber: 25000000 },
        ],
      },
      {
        id: "aus_a2",
        fecha: "2026-01-28",
        glosa: "Facturación proyectos de ingeniería enero 2026",
        apertura: false,
        cierre: false,
        creado: 2,
        lineas: [
          { cuenta: cta("1.1.04"), debe: 33320000, haber: 0 },
          { cuenta: cta("4.1.02"), debe: 0, haber: 28000000 },
          { cuenta: cta("2.1.10"), debe: 0, haber: 5320000 },
        ],
      },
      {
        id: "aus_a3",
        fecha: "2026-01-31",
        glosa: "Gastos de oficina, arriendo y multa fiscal atraso (art. 21)",
        apertura: false,
        cierre: false,
        creado: 3,
        lineas: [
          { cuenta: cta("5.2.04"), debe: 3200000, haber: 0 },
          { cuenta: cta("5.2.09"), debe: 680000, haber: 0 },
          { cuenta: cta("5.3.02"), debe: 450000, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 4330000 },
        ],
      },
      {
        id: "aus_a4",
        fecha: "2026-02-26",
        glosa: "Facturación servicios ingeniería febrero 2026",
        apertura: false,
        cierre: false,
        creado: 4,
        lineas: [
          { cuenta: cta("1.1.04"), debe: 38080000, haber: 0 },
          { cuenta: cta("4.1.02"), debe: 0, haber: 32000000 },
          { cuenta: cta("2.1.10"), debe: 0, haber: 6080000 },
        ],
      },
      {
        id: "aus_a5",
        fecha: "2026-02-28",
        glosa: "Intereses bancarios y costos operacionales febrero 2026",
        apertura: false,
        cierre: false,
        creado: 5,
        lineas: [
          { cuenta: cta("5.2.04"), debe: 3200000, haber: 0 },
          { cuenta: cta("5.3.01"), debe: 540000, haber: 0 },
          { cuenta: cta("5.2.03"), debe: 4800000, haber: 0 },
          { cuenta: cta("1.1.02"), debe: 0, haber: 8540000 },
        ],
      },
    ];
    for (const a of asientos) await BD.setAsiento(eid, a.id, a);

    // Activo fijo con depreciación acelerada (art. 31 N° 5 LIR -> genera DDAN en 14 A)
    await S.almacen.set(`empresas/${eid}/activos/aus_af1`, {
      codigo: "AF-101", nombre: "Equipo de topografía láser 3D", cat: 2, fecha_adq: "2025-01-10",
      costo: 36000000, residual: 0, vida_normal_meses: 108, vida_meses: 36, acelerada: true,
      cuenta: cta("1.2.03"), documento: "DIN 90124", estado: "activo", fecha_baja: "",
    });
    await S.almacen.set(`empresas/${eid}/activos/aus_af2`, {
      codigo: "AF-102", nombre: "Workstations CAD y licencias", cat: 5, fecha_adq: "2025-01-15",
      costo: 9000000, residual: 0, vida_normal_meses: 72, vida_meses: 24, acelerada: true,
      cuenta: cta("1.2.06"), documento: "Fac. 7741", estado: "activo", fecha_baja: "",
    });

    // Trabajadora de renta alta (tope imponible UF + Isapre UF + APV régimen B)
    const tAlta = {
      ...trabajadorVacio(),
      nombre: "Francisca Larraín Ovalle", rut: simRut(15432876), sexo: "F", fecha_nac: "1985-06-19",
      cargo: "Gerenta de Proyectos", tipo: "indefinido", fecha_ingreso: "2021-03-01",
      jornada: 42, sueldo_base: 4800000, gratificacion: "legal", colacion: 120000, movilizacion: 90000,
      afp: "Cuprum", afp_comision: 1.44, salud: "isapre", isapre: "Colmena", plan_uf: 6.5,
      apv_monto: 250000, apv_regimen: "B", cargas: 0, activo: true,
    };
    await S.almacen.set(`empresas/${eid}/trabajadores/wa1`, tAlta);

    await S.almacen.set(`empresas/${eid}/renta/2026`, {
      anio: 2026, regimen: "a", tasa: 27, observacion: "Régimen Semi Integrado 14 A · Crédito 65 % restitución",
      vipc: 3.4, perdida_anterior: 0,
      propietarios: [
        { nombre: "Gonzalo Echeverría Morales", rut: simRut(10987654), porcentaje: 50 },
        { nombre: "Inversiones Patagonia Ltda.", rut: simRut(76901234), porcentaje: 50 },
      ],
      cpt_inicial: 75000000,
      capital: { inicial: 50000000, movimientos: [] },
      rai_inicial: 25000000,
      sac_inicial: 6800000,
    });
  }

  async function cargarDatosDemo() {
    await sembrarConfigCompartida();
    await sembrarAndina();
    await sembrarCafe();
    await sembrarAustral();
  }

  async function crearEmpresaBlanco({ razon, tipo = "completa", regimen = "Pro Pyme general (14 D N° 3)", ejercicio = 2026 } = {}) {
    const id = "prac_" + nuevoId();
    const cuentas = planBase();
    const cuerpo = 77000000 + Math.floor(Math.random() * 899999);
    await BD.setEmpresa(id, {
      razon_social: razon || "Empresa de Práctica SpA",
      rut: simRut(cuerpo),
      giro: "Servicios y comercio general (práctica en simulador)",
      direccion: "Av. Libertador 1000",
      comuna: "Santiago",
      representante: "Usuario Simulador",
      rut_representante: simRut(16543210),
      regimen,
      tipo_contabilidad: tipo,
      inicio_actividades: `${ejercicio}-01-02`,
      ejercicio,
      tasa_ppm: tipo === "simplificada" ? 0.2 : 0.125,
      caja_inicial: { [String(ejercicio)]: 0 },
      ultimo_folio: 0,
      tributarias: armarTributarias(cuentas),
      rem_config: { mutual_nombre: "ACHS", mutual_tasa: 0.93, ccaf: "Los Andes", region: "Metropolitana de Santiago", comuna: "Santiago" },
      creado: Date.now(),
      cuentas,
    });
    return id;
  }

  window.SimDatosDemo = {
    DEMO_META,
    simRut,
    cuentaId,
    armarTributarias,
    cargarDatosDemo,
    sembrarConfigCompartida,
    crearEmpresaBlanco,
  };
})();
