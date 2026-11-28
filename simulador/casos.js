"use strict";
/* Catálogo de 10 casos prácticos de contabilidad y tributación chilena
   con entorno aislado por caso y validación en vivo contra el motor contable. */

(function () {
  const { simRut, cuentaId, armarTributarias } = window.SimDatosDemo;

  function ctaPorCodigo(cod) {
    return S.cuentas.find((c) => c.codigo === cod) || null;
  }

  function saldoCuenta(codigo, desde = "2026-01-01", hasta = "2026-12-31") {
    const c = ctaPorCodigo(codigo);
    if (!c) return { debe: 0, haber: 0, saldo: 0 };
    const d = saldosPeriodo(desde, hasta).cuentas.find((x) => x.cuenta.id === c.id);
    if (!d) return { debe: 0, haber: 0, saldo: 0 };
    return { debe: d.debe, haber: d.haber, saldo: saldoNatural(c.tipo, d.debe, d.haber) };
  }

  function asientosCuadran() {
    if (!S.lista.length) return false;
    return S.lista.every((a) => {
      const td = (a.lineas || []).reduce((s, l) => s + (l.debe || 0), 0);
      const th = (a.lineas || []).reduce((s, l) => s + (l.haber || 0), 0);
      return td > 0 && td === th;
    });
  }

  async function crearBaseCaso(id, { razon, tipo = "completa", regimen = "Pro Pyme general (14 D N° 3)", ejercicio = 2026, tasa_ppm = 0.125, saldo_inicial_caja = 0 }) {
    if (S.empresas.some((e) => e.id === id)) {
      await BD.deleteEmpresa(id);
    }
    const cuentas = planBase();
    const numRut = 78000000 + parseInt(id.replace(/\D/g, "") || "1", 10) * 1111;
    await BD.setEmpresa(id, {
      razon_social: razon,
      rut: simRut(numRut),
      giro: "Empresa de práctica — Simulador Contable Chile",
      direccion: "Av. Providencia 1500",
      comuna: "Providencia",
      representante: "Estudiante / Practicante",
      rut_representante: simRut(17654321),
      regimen,
      tipo_contabilidad: tipo,
      inicio_actividades: `${ejercicio}-01-02`,
      ejercicio,
      tasa_ppm,
      caja_inicial: { [String(ejercicio)]: saldo_inicial_caja },
      ultimo_folio: 0,
      simulador_caso: id,
      tributarias: armarTributarias(cuentas),
      rem_config: { mutual_nombre: "ACHS", mutual_tasa: 0.93, ccaf: "Los Andes", region: "Metropolitana de Santiago", comuna: "Providencia" },
      creado: Date.now(),
      cuentas,
    });
    return { cuentas, cta: (cod) => cuentaId(cuentas, cod) };
  }

  const CASOS = [
    /* ===================== NIVEL 1: FUNDAMENTOS ===================== */
    {
      id: "caso_01",
      nivel: 1,
      nivelTexto: "Nivel 1 · Fundamentos",
      modulo: "Contabilidad Completa",
      titulo: "1. Inicio de actividades, aporte de capital y compra de activo fijo",
      resumen: "Registra el asiento de apertura con aporte de socios y la primera compra de muebles con factura afecta a IVA.",
      enunciado:
        "La sociedad «Práctica 01 · Inicio SpA» inicia actividades el 02/01/2026. " +
        "(1) Registra el asiento de apertura: los socios aportan $2.000.000 en Caja (1.1.01) y $8.000.000 en Banco (1.1.02) contra Capital (3.1.01) por $10.000.000. " +
        "(2) El 10/01/2026 compra muebles de oficina con factura afecta por $1.000.000 neto + $190.000 IVA crédito fiscal (1.1.09), pagado al contado con Banco ($1.190.000), cargando Muebles y útiles (1.2.05). " +
        "(3) Verifica que el Balance General cuadre al 31/01/2026.",
      pistas: [
        "Para el asiento de apertura, ve a «+ Nuevo asiento», ingresa fecha 2026-01-02, carga Caja ($2.000.000) y Banco ($8.000.000) al Debe, y abona Capital ($10.000.000) al Haber.",
        "En la compra con factura del 10/01/2026: Muebles y útiles (1.2.05) va al Debe por el neto ($1.000.000), IVA crédito fiscal (1.1.09) al Debe por $190.000, y Banco (1.1.02) al Haber por el total ($1.190.000).",
      ],
      solucion:
        "Asiento 1 (02/01/2026 — Apertura):\n" +
        "  Debe  1.1.01 Caja                 $2.000.000\n" +
        "  Debe  1.1.02 Banco                $8.000.000\n" +
        "  Haber 3.1.01 Capital                         $10.000.000\n\n" +
        "Asiento 2 (10/01/2026 — Compra de muebles con factura):\n" +
        "  Debe  1.2.05 Muebles y útiles     $1.000.000\n" +
        "  Debe  1.1.09 IVA crédito fiscal     $190.000\n" +
        "  Haber 1.1.02 Banco                            $1.190.000\n\n" +
        "Resultado: Total Activo = $10.000.000 = Pasivo ($0) + Patrimonio ($10.000.000).",
      async preparar() {
        await crearBaseCaso("caso_01", { razon: "Práctica 01 · Inicio SpA" });
      },
      pasos: [
        {
          texto: "Registrar el aporte de Capital (3.1.01) por $10.000.000 (Caja $2.000.000 + Banco $8.000.000)",
          ir: "nuevo",
          verificar() {
            const cap = saldoCuenta("3.1.01").saldo;
            const caja = saldoCuenta("1.1.01").saldo;
            const bco = saldoCuenta("1.1.02").debe;
            const ok = cap === 10000000 && caja === 2000000 && bco >= 8000000;
            return { ok, detalle: `Capital: $${clp(cap)} · Caja: $${clp(caja)} · Débito Banco: $${clp(bco)}` };
          },
        },
        {
          texto: "Registrar compra de Muebles y útiles (1.2.05) por $1.000.000 neto + IVA crédito (1.1.09) $190.000 pagado con Banco",
          ir: "nuevo",
          verificar() {
            const mueb = saldoCuenta("1.2.05").saldo;
            const iva = saldoCuenta("1.1.09").saldo;
            const bco = saldoCuenta("1.1.02").saldo;
            const ok = mueb === 1000000 && iva === 190000 && bco === 6810000;
            return { ok, detalle: `Muebles: $${clp(mueb)} · IVA Créd.: $${clp(iva)} · Saldo Banco: $${clp(bco)}` };
          },
        },
        {
          texto: "Cuadre del Balance General (Activo = Pasivo + Patrimonio = $10.000.000)",
          ir: "general",
          verificar() {
            const bg = balanceGeneral("2026-01-31");
            const ok = asientosCuadran() && bg.activo.total === 10000000 && bg.activo.total === bg.totalPasivoPatrimonio;
            return { ok, detalle: `Activo: $${clp(bg.activo.total)} · Pasivo + Patrimonio: $${clp(bg.totalPasivoPatrimonio)}` };
          },
        },
      ],
    },

    {
      id: "caso_02",
      nivel: 1,
      nivelTexto: "Nivel 1 · Fundamentos",
      modulo: "Contabilidad Completa",
      titulo: "2. Ciclo comercial con IVA: compra, venta y costo de ventas",
      resumen: "Contabiliza la compra de mercaderías, una venta afecta a IVA y el reconocimiento del costo de ventas.",
      enunciado:
        "La empresa parte con $5.000.000 en Banco y $5.000.000 en Capital (ya registrados). " +
        "(1) El 05/02/2026 compra mercaderías (1.1.11) por $1.000.000 neto + $190.000 IVA crédito fiscal (1.1.09), al crédito simple con Proveedores (2.1.01) por $1.190.000. " +
        "(2) El 15/02/2026 vende mercaderías con factura a Clientes (1.1.04) por $1.800.000 neto (4.1.01 Ventas) + $342.000 IVA débito fiscal (2.1.10), total $2.142.000. " +
        "(3) El 15/02/2026 contabiliza el Costo de ventas (5.1.01) por $700.000 rebajando Mercaderías (1.1.11). " +
        "(4) Comprueba una utilidad de $1.100.000 en el Estado de Resultados.",
      pistas: [
        "Compra: Debe Mercaderías $1.000.000 + Debe IVA crédito $190.000 = Haber Proveedores $1.190.000.",
        "Venta: Debe Clientes $2.142.000 = Haber Ventas $1.800.000 + Haber IVA débito $342.000. Costo: Debe Costo de ventas $700.000 = Haber Mercaderías $700.000.",
      ],
      solucion:
        "Asiento Compra (05/02/2026):\n" +
        "  Debe  1.1.11 Mercaderías          $1.000.000\n" +
        "  Debe  1.1.09 IVA crédito fiscal     $190.000\n" +
        "  Haber 2.1.01 Proveedores                      $1.190.000\n\n" +
        "Asiento Venta (15/02/2026):\n" +
        "  Debe  1.1.04 Clientes             $2.142.000\n" +
        "  Haber 4.1.01 Ventas                           $1.800.000\n" +
        "  Haber 2.1.10 IVA débito fiscal                  $342.000\n\n" +
        "Asiento Costo de ventas (15/02/2026):\n" +
        "  Debe  5.1.01 Costo de ventas        $700.000\n" +
        "  Haber 1.1.11 Mercaderías                        $700.000\n\n" +
        "Utilidad bruta = $1.800.000 − $700.000 = $1.100.000. Stock final = $300.000. IVA neto a pagar = $152.000.",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_02", { razon: "Práctica 02 · Ciclo Comercial Ltda." });
        await BD.setAsiento("caso_02", "c02_ap", {
          fecha: "2026-01-02", glosa: "Apertura de ejercicio", apertura: true, cierre: false, creado: 1,
          lineas: [{ cuenta: cta("1.1.02"), debe: 5000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 5000000 }],
        });
      },
      pasos: [
        {
          texto: "Registrar compra de mercaderías ($1.000.000 neto + $190.000 IVA crédito contra Proveedores)",
          ir: "nuevo",
          verificar() {
            const mD = saldoCuenta("1.1.11").debe;
            const ivaC = saldoCuenta("1.1.09").saldo;
            const prov = saldoCuenta("2.1.01").saldo;
            const ok = mD === 1000000 && ivaC === 190000 && prov === 1190000;
            return { ok, detalle: `Débito Mercad.: $${clp(mD)} · IVA Créd.: $${clp(ivaC)} · Proveedores: $${clp(prov)}` };
          },
        },
        {
          texto: "Registrar venta con factura ($1.800.000 neto + $342.000 IVA débito contra Clientes)",
          ir: "nuevo",
          verificar() {
            const vta = saldoCuenta("4.1.01").saldo;
            const ivaD = saldoCuenta("2.1.10").saldo;
            const cli = saldoCuenta("1.1.04").saldo;
            const ok = vta === 1800000 && ivaD === 342000 && cli === 2142000;
            return { ok, detalle: `Ventas: $${clp(vta)} · IVA Déb.: $${clp(ivaD)} · Clientes: $${clp(cli)}` };
          },
        },
        {
          texto: "Registrar Costo de ventas (5.1.01) por $700.000 rebajando Mercaderías (stock final $300.000)",
          ir: "nuevo",
          verificar() {
            const cv = saldoCuenta("5.1.01").saldo;
            const stock = saldoCuenta("1.1.11").saldo;
            const ok = cv === 700000 && stock === 300000;
            return { ok, detalle: `Costo de ventas: $${clp(cv)} · Stock final Mercaderías: $${clp(stock)}` };
          },
        },
        {
          texto: "Confirmar utilidad de $1.100.000 en Estado de Resultados y cuadre de Balance de 8 columnas",
          ir: "resultados",
          verificar() {
            const er = estadoResultados("2026-01-01", "2026-02-28");
            const b8 = balanceOcho("2026-01-01", "2026-02-28");
            const ok = er.resultado === 1100000 && b8.resultado === 1100000 && asientosCuadran();
            return { ok, detalle: `Resultado EERR: $${clp(er.resultado)} · Balance 8 col.: $${clp(b8.resultado)}` };
          },
        },
      ],
    },

    {
      id: "caso_03",
      nivel: 1,
      nivelTexto: "Nivel 1 · Fundamentos",
      modulo: "Tributario · Honorarios",
      titulo: "3. Boleta de honorarios electrónica (BHE) y retención 2026 (15,25 %)",
      resumen: "Registra una BHE recibida en el módulo de Honorarios, contabilízala y verifica su reflejo en el F29 código 151.",
      enunciado:
        "En marzo de 2026 la empresa recibe la Boleta de Honorarios Electrónica (BHE) folio 215 emitida el 20/03/2026 por «Sofía Méndez Castro» (RUT " + simRut(16789123) + ") por un monto bruto de $600.000 por «Diseño de sitio web». " +
        "(1) Registra la BHE en el módulo Tributario → Honorarios (período 2026-03). El sistema aplicará la tasa de retención vigente para 2026 (15,25 % = $91.500; líquido $508.500). " +
        "(2) Pulsa «Contabilizar honorarios del mes» y guarda el asiento generado. " +
        "(3) Abre el Borrador F29 de 2026-03 y verifica que el código 151 muestre $91.500.",
      pistas: [
        "Ve a Tributario → Honorarios, selecciona el mes 2026-03 y pulsa «+ Nueva boleta». Ingresa el monto $600.000 con opción «Bruto».",
        "Después de guardar la boleta, pulsa «Contabilizar honorarios del mes» y confirma el asiento. Luego abre Tributario → Borrador F29 en 2026-03.",
      ],
      solucion:
        "Cálculo Ley 21.133 (año 2026 = 15,25 %):\n" +
        "  Honorario bruto:      $600.000\n" +
        "  Retención (15,25 %):   $91.500 → Código 151 del F29\n" +
        "  Líquido a pagar:      $508.500\n\n" +
        "Asiento contable:\n" +
        "  Debe  5.2.03 Honorarios                         $600.000\n" +
        "  Haber 2.1.08 Retención de honorarios por pagar             $91.500\n" +
        "  Haber 1.1.02 Banco                                        $508.500",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_03", { razon: "Práctica 03 · Honorarios SpA" });
        await BD.setAsiento("caso_03", "c03_ap", {
          fecha: "2026-01-02", glosa: "Apertura de ejercicio", apertura: true, cierre: false, creado: 1,
          lineas: [{ cuenta: cta("1.1.02"), debe: 3000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 3000000 }],
        });
      },
      pasos: [
        {
          texto: "Registrar la BHE folio 215 en marzo 2026 por $600.000 bruto (retención 15,25 % = $91.500)",
          ir: "honorarios",
          verificar() {
            const b = S.honorarios.find((x) => x.periodo === "2026-03" && x.bruto === 600000 && x.retencion === 91500);
            return { ok: !!b, detalle: b ? `BHE folio ${b.folio}: bruto $${clp(b.bruto)}, retención $${clp(b.retencion)}, líquido $${clp(b.liquido)}` : `Boletas registradas en 2026-03: ${S.honorarios.filter((x) => x.periodo === "2026-03").length}` };
          },
        },
        {
          texto: "Contabilizar los honorarios de marzo en el Libro Diario",
          ir: "honorarios",
          verificar() {
            const b = S.honorarios.find((x) => x.periodo === "2026-03" && x.bruto === 600000 && !!x.asiento);
            const ret = saldoCuenta("2.1.08").saldo;
            return { ok: !!b && ret >= 91500, detalle: b ? `Contabilizada · Saldo Retención por pagar (2.1.08): $${clp(ret)}` : "Aún falta contabilizar la boleta." };
          },
        },
        {
          texto: "Comprobar retención de $91.500 en el Borrador F29 de 2026-03 (código 151)",
          ir: "f29",
          verificar() {
            const f = calcularF29("2026-03");
            const c151 = f.codigos["151"] || 0;
            return { ok: c151 === 91500, detalle: `Código 151 en F29 2026-03: $${clp(c151)}` };
          },
        },
      ],
    },

    /* ===================== NIVEL 2: OPERACIÓN MENSUAL Y TRIBUTARIA ===================== */
    {
      id: "caso_04",
      nivel: 2,
      nivelTexto: "Nivel 2 · Operación Mensual",
      modulo: "RCV y Borrador F29",
      titulo: "4. Centralización de RCV con Nota de Crédito y cierre de F29",
      resumen: "Centraliza las compras y ventas pendientes de marzo 2026 (incluyendo una nota de crédito) y guarda el Borrador F29.",
      enunciado:
        "El Registro de Compras y Ventas (RCV) de marzo 2026 ya está cargado con 2 facturas de venta ($4.000.000 y $1.500.000 neto), 1 nota de crédito de venta ($500.000 neto) y 2 facturas de compra ($2.500.000 y $500.000 neto). " +
        "(1) Abre Tributario → Compras y ventas (RCV) en el período 2026-03 y centraliza las ventas pendientes. " +
        "(2) En la pestaña Compras del RCV, centraliza las compras pendientes. " +
        "(3) Abre Tributario → Borrador F29 en 2026-03, verifica que el IVA determinado (código 89) sea $380.000 (débito $950.000 − crédito $570.000), el PPM (0,125 % sobre $5.000.000) sea $6.250 y guarda el borrador en el historial.",
      pistas: [
        "En Tributario → Compras y ventas (RCV), asegúrate de estar en 2026-03. Usa «Centralizar ventas pendientes» y luego «Centralizar compras pendientes», guardando cada asiento.",
        "En Tributario → Borrador F29 (2026-03), revisa el resumen (IVA $380.000 + PPM $6.250 = Total $386.250) y pulsa «Guardar borrador».",
      ],
      solucion:
        "Resumen RCV 2026-03:\n" +
        "  Ventas netas: $4.000.000 + $1.500.000 − $500.000 (NC) = $5.000.000 · IVA Débito (cód. 538) = $950.000\n" +
        "  Compras netas: $2.500.000 + $500.000 = $3.000.000 · IVA Crédito (cód. 520) = $570.000\n" +
        "  IVA Determinado (cód. 89): $950.000 − $570.000 = $380.000\n" +
        "  PPM 0,125 % (cód. 62): $5.000.000 × 0,125 % = $6.250\n" +
        "  Total a pagar F29 (cód. 91): $386.250",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_04", { razon: "Práctica 04 · RCV y F29 Ltda.", tasa_ppm: 0.125 });
        await BD.setAsiento("caso_04", "c04_ap", {
          fecha: "2026-01-02", glosa: "Apertura de ejercicio", apertura: true, cierre: false, creado: 1,
          lineas: [{ cuenta: cta("1.1.02"), debe: 6000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 6000000 }],
        });
        const docs = [
          { id: "v1", registro: "VENTA", periodo: "2026-03", tipo_doc: 33, folio: "501", fecha: "2026-03-08", rut: simRut(76111222), razon_social: "Cliente Alfa SpA", cantidad: 1, exento: 0, neto: 4000000, iva: 760000, total: 4760000, cuenta: cta("4.1.01"), asiento: "" },
          { id: "v2", registro: "VENTA", periodo: "2026-03", tipo_doc: 33, folio: "502", fecha: "2026-03-18", rut: simRut(76222333), razon_social: "Cliente Beta Ltda.", cantidad: 1, exento: 0, neto: 1500000, iva: 285000, total: 1785000, cuenta: cta("4.1.01"), asiento: "" },
          { id: "v3", registro: "VENTA", periodo: "2026-03", tipo_doc: 61, folio: "12", fecha: "2026-03-22", rut: simRut(76111222), razon_social: "Cliente Alfa SpA", cantidad: 1, exento: 0, neto: 500000, iva: 95000, total: 595000, cuenta: cta("4.1.01"), asiento: "" },
          { id: "c1", registro: "COMPRA", periodo: "2026-03", tipo_doc: 33, folio: "9012", fecha: "2026-03-04", rut: simRut(96333444), razon_social: "Mayorista Andes S.A.", cantidad: 1, exento: 0, neto: 2500000, iva: 475000, total: 2975000, cuenta: cta("1.1.11"), asiento: "" },
          { id: "c2", registro: "COMPRA", periodo: "2026-03", tipo_doc: 33, folio: "784", fecha: "2026-03-15", rut: simRut(76444555), razon_social: "Servicios Logísticos SpA", cantidad: 1, exento: 0, neto: 500000, iva: 95000, total: 595000, cuenta: cta("5.2.12"), asiento: "" },
        ];
        for (const d of docs) await S.almacen.set(`empresas/caso_04/rcv/${d.id}`, d);
      },
      pasos: [
        {
          texto: "Centralizar todas las ventas de marzo 2026 (2 facturas + 1 nota de crédito)",
          ir: "rcv",
          verificar() {
            const vs = S.rcv.filter((d) => d.periodo === "2026-03" && d.registro === "VENTA");
            const cent = vs.filter((d) => !!d.asiento).length;
            return { ok: vs.length > 0 && cent === vs.length, detalle: `${cent} de ${vs.length} documentos de venta centralizados` };
          },
        },
        {
          texto: "Centralizar todas las compras de marzo 2026 (2 facturas)",
          ir: "rcv",
          verificar() {
            const cs = S.rcv.filter((d) => d.periodo === "2026-03" && d.registro === "COMPRA");
            const cent = cs.filter((d) => !!d.asiento).length;
            return { ok: cs.length > 0 && cent === cs.length, detalle: `${cent} de ${cs.length} documentos de compra centralizados` };
          },
        },
        {
          texto: "Guardar el Borrador F29 de marzo 2026 (IVA $380.000, PPM $6.250, Total $386.250)",
          ir: "f29",
          verificar() {
            const b = S.f29Borradores.find((x) => x.id === "2026-03" || x.periodo === "2026-03");
            const ok = !!b && b.codigos?.["89"] === 380000 && b.codigos?.["62"] === 6250 && b.codigos?.["91"] === 386250;
            return { ok, detalle: b ? `F29 guardado · IVA $${clp(b.codigos?.["89"])} · PPM $${clp(b.codigos?.["62"])} · Total $${clp(b.codigos?.["91"])}` : "Aún no guardas el borrador F29 de 2026-03." };
          },
        },
      ],
    },

    {
      id: "caso_05",
      nivel: 2,
      nivelTexto: "Nivel 2 · Operación Mensual",
      modulo: "Contabilidad Simplificada",
      titulo: "5. Libro de Caja (14 D N° 8): flujos percibidos vs base imponible",
      resumen: "Distingue entre flujo total de caja (con IVA) y monto que afecta la base imponible en un contribuyente Pro Pyme Transparente.",
      enunciado:
        "«Práctica 05 · Taller Simplificado SpA» lleva Contabilidad Simplificada (14 D N° 8) y parte enero 2026 con saldo inicial de caja de $1.000.000. En enero 2026 registra en el Libro de Caja: " +
        "(1) Ingreso por Ventas con Factura el 15/01/2026 por $2.000.000 neto (+ IVA $380.000 → flujo total $2.380.000, afecta base $2.000.000). " +
        "(2) Egreso por Compras y gastos con Factura el 20/01/2026 por $800.000 neto (+ IVA $152.000 → flujo total $952.000, afecta base $800.000 porque la factura da crédito fiscal). " +
        "(3) Egreso por Arriendo sin IVA (Contrato u otro) el 25/01/2026 por $400.000 (flujo $400.000, afecta base $400.000). " +
        "(4) Comprueba que el saldo final de caja sea $2.028.000 y el resultado neto tributario (base imponible) sea $800.000.",
      pistas: [
        "Abre Libros → Libro de caja e ingresos y egresos, asegúrate de estar en Enero 2026 y usa el botón «+ Nuevo movimiento» para aprovechar el cálculo automático de IVA y base imponible.",
        "Recuerda: en una compra con Factura, el flujo de caja es el total con IVA ($952.000), pero el monto que afecta la base es solo el neto ($800.000). En Arriendo (sin IVA), flujo y base son $400.000.",
      ],
      solucion:
        "Flujo de Caja Enero 2026:\n" +
        "  Saldo inicial:              +$1.000.000\n" +
        "  (+) Venta con factura:      +$2.380.000  (Afecta base: +$2.000.000)\n" +
        "  (−) Compra con factura:       −$952.000  (Afecta base:   −$800.000)\n" +
        "  (−) Arriendo local:           −$400.000  (Afecta base:   −$400.000)\n" +
        "  ──────────────────────────────────────────────────────────────────\n" +
        "  Saldo final de caja:        +$2.028.000\n" +
        "  Base imponible neta (14D8):   +$800.000",
      async preparar() {
        await crearBaseCaso("caso_05", {
          razon: "Práctica 05 · Taller Simplificado SpA",
          tipo: "simplificada",
          regimen: "Pro Pyme transparente (14 D N° 8)",
          tasa_ppm: 0.2,
          saldo_inicial_caja: 1000000,
        });
      },
      pasos: [
        {
          texto: "Registrar ingreso por Ventas con Factura en enero 2026 (flujo $2.380.000 · base $2.000.000)",
          ir: "caja",
          verificar() {
            const m = S.caja.find((x) => x.tipo === 1 && x.fecha.startsWith("2026-01") && x.monto === 2380000 && x.base === 2000000);
            return { ok: !!m, detalle: m ? `Registrado: flujo $${clp(m.monto)} · base $${clp(m.base)}` : "Aún falta el ingreso por ventas con factura." };
          },
        },
        {
          texto: "Registrar egreso por compra con Factura en enero 2026 (flujo $952.000 · base $800.000)",
          ir: "caja",
          verificar() {
            const m = S.caja.find((x) => x.tipo === 2 && x.fecha.startsWith("2026-01") && x.monto === 952000 && x.base === 800000);
            return { ok: !!m, detalle: m ? `Registrado: flujo $${clp(m.monto)} · base $${clp(m.base)}` : "Aún falta la compra con factura (flujo $952.000, base $800.000)." };
          },
        },
        {
          texto: "Registrar egreso por Arriendo sin IVA ($400.000 flujo y $400.000 base)",
          ir: "caja",
          verificar() {
            const m = S.caja.find((x) => x.tipo === 2 && x.fecha.startsWith("2026-01") && x.monto === 400000 && x.base === 400000);
            return { ok: !!m, detalle: m ? `Registrado: flujo $${clp(m.monto)} · base $${clp(m.base)}` : "Aún falta el arriendo por $400.000." };
          },
        },
        {
          texto: "Verificar Saldo Final de Caja = $2.028.000 y Resultado Neto Tributario = $800.000",
          ir: "caja",
          verificar() {
            const M = modeloLibroCaja(2026, "01");
            const ok = M.totales.saldo === 2028000 && M.totales.neto === 800000;
            return { ok, detalle: `Saldo caja: $${clp(M.totales.saldo)} · Base imponible neta: $${clp(M.totales.neto)}` };
          },
        },
      ],
    },

    {
      id: "caso_06",
      nivel: 2,
      nivelTexto: "Nivel 2 · Operación Mensual",
      modulo: "Cierre y Apertura",
      titulo: "6. Cierre del ejercicio contable y asiento de apertura del año siguiente",
      resumen: "Ejecuta el cierre anual de cuentas de resultado y genera la apertura del ejercicio 2027.",
      enunciado:
        "«Práctica 06 · Cierre Anual Ltda.» terminó sus operaciones del ejercicio 2026 con Ventas por $12.000.000 y Gastos totales por $7.500.000 (utilidad del ejercicio: $4.500.000). " +
        "(1) Revisa el Estado de Resultados 2026 para confirmar la utilidad de $4.500.000. " +
        "(2) Ve a Administración → Cierre de ejercicio y genera el asiento de cierre del año 2026 (llevando el resultado a Resultado del ejercicio 3.1.04). " +
        "(3) Ve a Administración → Apertura de ejercicio y genera el asiento de apertura del ejercicio 2027 (01/01/2027) arrastrando los saldos de Activo, Pasivo y Patrimonio.",
      pistas: [
        "En Administración → Cierre de ejercicio, elige el año 2026, verifica la cuenta destino (3.1.04 Resultado del ejercicio) y confirma el cierre.",
        "Luego ve a Administración → Apertura de ejercicio para el año 2027, revisa la propuesta de saldos iniciales y confirma la apertura.",
      ],
      solucion:
        "1. Cierre 31/12/2026: salda Ingresos ($12.000.000 al Debe) contra Gastos ($7.500.000 al Haber) y abona la utilidad ($4.500.000) a 3.1.04 Resultado del ejercicio.\n" +
        "2. Apertura 01/01/2027: traspasa los saldos finales de balance (Banco $12.500.000, Proveedores $1.000.000, Capital $7.000.000 y Resultado/Utilidades $4.500.000) como asiento inicial de 2027.",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_06", { razon: "Práctica 06 · Cierre Anual Ltda." });
        const as = [
          { id: "c06_1", fecha: "2026-01-02", glosa: "Apertura 2026", apertura: true, cierre: false, creado: 1, lineas: [{ cuenta: cta("1.1.02"), debe: 8000000, haber: 0 }, { cuenta: cta("2.1.01"), debe: 0, haber: 1000000 }, { cuenta: cta("3.1.01"), debe: 0, haber: 7000000 }] },
          { id: "c06_2", fecha: "2026-06-15", glosa: "Ingresos por servicios primer semestre", apertura: false, cierre: false, creado: 2, lineas: [{ cuenta: cta("1.1.02"), debe: 12000000, haber: 0 }, { cuenta: cta("4.1.02"), debe: 0, haber: 12000000 }] },
          { id: "c06_3", fecha: "2026-09-20", glosa: "Gastos de operación y arriendo 2026", apertura: false, cierre: false, creado: 3, lineas: [{ cuenta: cta("5.2.04"), debe: 4500000, haber: 0 }, { cuenta: cta("5.2.12"), debe: 3000000, haber: 0 }, { cuenta: cta("1.1.02"), debe: 0, haber: 7500000 }] },
        ];
        for (const a of as) await BD.setAsiento("caso_06", a.id, a);
      },
      pasos: [
        {
          texto: "Confirmar utilidad contable de $4.500.000 en el ejercicio 2026",
          ir: "resultados",
          verificar() {
            const er = estadoResultados("2026-01-01", "2026-12-31");
            return { ok: er.resultado === 4500000, detalle: `Resultado 2026: $${clp(er.resultado)}` };
          },
        },
        {
          texto: "Generar el asiento de cierre del ejercicio 2026",
          ir: "cierre",
          verificar() {
            const ci = S.lista.find((a) => a.cierre && a.fecha.startsWith("2026"));
            return { ok: !!ci, detalle: ci ? `Cierre registrado el ${fmtFecha(ci.fecha)} (Asiento N° ${ci.numero})` : "Aún no generas el asiento de cierre 2026." };
          },
        },
        {
          texto: "Generar el asiento de apertura del ejercicio 2027",
          ir: "apertura",
          verificar() {
            const ap = S.lista.find((a) => a.apertura && a.fecha.startsWith("2027"));
            return { ok: !!ap && asientosCuadran(), detalle: ap ? `Apertura 2027 registrada el ${fmtFecha(ap.fecha)} por $${clp(ap.total)}` : "Aún no generas el asiento de apertura 2027." };
          },
        },
      ],
    },

    /* ===================== NIVEL 3: GESTIÓN LABORAL Y ACTIVO FIJO ===================== */
    {
      id: "caso_07",
      nivel: 3,
      nivelTexto: "Nivel 3 · Gestión y RRHH",
      modulo: "Personal y Remuneraciones",
      titulo: "7. Liquidación de sueldo con Ley 21.735 (Reforma de Pensiones) y contabilización",
      resumen: "Liquida el mes de septiembre 2026 aplicando la reforma de pensiones (3,5 % empleador con SIS integrado) y contabiliza el asiento.",
      enunciado:
        "En «Práctica 07 · Remuneraciones SpA» ya está creada la trabajadora «Daniela Castro» (sueldo base $1.000.000, gratificación legal con tope, colación $50.000, movilización $30.000, AFP Habitat 11,27 %, Fonasa 7 %, contrato indefinido). " +
        "(1) Ve a Gestión → Personal y remuneraciones → pestaña «Liquidaciones» y selecciona el período 2026-09 (septiembre 2026, ya con Ley 21.735 tramo 3,5 % que integra el SIS). " +
        "(2) Pulsa «Calcular y guardar liquidaciones» para generar su liquidación del mes. " +
        "(3) Pulsa «Contabilizar remuneraciones del mes» y guarda el asiento en el Libro Diario.",
      pistas: [
        "En Gestión → Personal y remuneraciones, entra a la pestaña «Liquidaciones», cambia el selector de mes a 2026-09 y pulsa «Calcular y guardar liquidaciones».",
        "Una vez guardada la liquidación, aparecerá el botón «Contabilizar remuneraciones del mes». Haz clic, revisa el asiento de sueldos + leyes sociales y guárdalo.",
      ],
      solucion:
        "Liquidación septiembre 2026 (UTM $71.721 · Ley 21.735 vigente desde ago-2026 = 3,5 % incluye SIS):\n" +
        "  Sueldo base $1.000.000 + Gratificación legal tope 4,75 IMM/12 ($219.115) = Imponible $1.219.115\n" +
        "  No imponibles: Colación $50.000 + Movilización $30.000 = $80.000\n" +
        "  Descuentos legales: AFP 11,27 %, Fonasa 7 %, AFC trabajador 0,6 %, Impuesto Único 2da Cat.\n" +
        "  Aportes empleador: Reforma pensiones 3,5 % (incluye SIS), AFC empleador 2,4 %, Mutual 0,93 %.\n" +
        "  Asiento: Debe Remuneraciones + Leyes sociales / Haber Remuneraciones por pagar + Cotizaciones por pagar + Impuesto único.",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_07", { razon: "Práctica 07 · Remuneraciones SpA" });
        await BD.setAsiento("caso_07", "c07_ap", {
          fecha: "2026-01-02", glosa: "Apertura de ejercicio", apertura: true, cierre: false, creado: 1,
          lineas: [{ cuenta: cta("1.1.02"), debe: 10000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 10000000 }],
        });
        const t = {
          ...trabajadorVacio(),
          nombre: "Daniela Castro Vera", rut: simRut(18543210), sexo: "F", fecha_nac: "1993-04-12",
          cargo: "Jefa de Operaciones", tipo: "indefinido", fecha_ingreso: "2025-01-02",
          jornada: 42, sueldo_base: 1000000, gratificacion: "legal", colacion: 50000, movilizacion: 30000,
          afp: "Habitat", afp_comision: 1.27, salud: "fonasa", cargas: 0, activo: true,
        };
        await S.almacen.set("empresas/caso_07/trabajadores/w1", t);
      },
      pasos: [
        {
          texto: "Calcular y guardar la liquidación de septiembre 2026 (2026-09)",
          ir: "rrhh",
          verificar() {
            const l = S.liquidaciones.find((x) => x.periodo === "2026-09");
            return { ok: !!l, detalle: l ? `Líquido: $${clp(l.liquido)} · Reforma emp.: $${clp(l.emp_reforma)} (SIS integrado: $${clp(l.emp_sis)}) · Costo empresa: $${clp(l.costo_empresa)}` : "Aún no guardas la liquidación de 2026-09." };
          },
        },
        {
          texto: "Contabilizar las remuneraciones de septiembre 2026 en el Libro Diario",
          ir: "rrhh",
          verificar() {
            const l = S.liquidaciones.find((x) => x.periodo === "2026-09" && !!x.asiento);
            const rem = saldoCuenta("5.2.01").saldo;
            const leyes = saldoCuenta("5.2.02").saldo;
            return { ok: !!l && rem > 0 && leyes > 0, detalle: l ? `Contabilizada · Gasto Remun.: $${clp(rem)} · Leyes Sociales: $${clp(leyes)}` : "Falta pulsar «Contabilizar remuneraciones del mes» y guardar el asiento." };
          },
        },
      ],
    },

    {
      id: "caso_08",
      nivel: 3,
      nivelTexto: "Nivel 3 · Gestión y RRHH",
      modulo: "Finiquitos",
      titulo: "8. Finiquito por necesidades de la empresa (art. 161 inc. 1) y baja",
      resumen: "Calcula un finiquito con años de servicio, aviso previo y feriado proporcional, da de baja al trabajador y contabilízalo.",
      enunciado:
        "El trabajador «Jorge Herrera» ingresó el 01/03/2023 (sueldo base $1.200.000, sin gratificación, colación $50.000, movilización $30.000) y se le pone término el 30/09/2026 por «Necesidades de la empresa» (art. 161 inc. 1), sin aviso previo anticipado. " +
        "(1) Abre Gestión → Personal y remuneraciones → pestaña «Finiquitos» y pulsa «+ Nuevo finiquito». " +
        "(2) Selecciona a Jorge Herrera, fecha de término 2026-09-30, causal «Necesidades de la empresa», UF 40.000, y revisa los años computables (3 años y 7 meses → 4 años), aviso previo y feriado proporcional. " +
        "(3) Guarda el finiquito (dará de baja automática al trabajador) y contabilízalo.",
      pistas: [
        "En Gestión → Personal y remuneraciones → Finiquitos, pulsa «+ Nuevo finiquito». Verifica que la fecha de término sea 2026-09-30 y la UF sea 40.000.",
        "Después de guardar el finiquito, en la tabla de finiquitos guardados haz clic en «Contabilizar» y guarda el asiento resultante.",
      ],
      solucion:
        "Antigüedad del 01/03/2023 al 30/09/2026 = 3 años y 7 meses → fracción superior a 6 meses computa 4 años.\n" +
        "Base indemnización (art. 172 CT): $1.200.000 + $50.000 + $30.000 = $1.280.000 (< tope 90 UF).\n" +
        "  Indemnización años de servicio: 4 × $1.280.000 = $5.120.000\n" +
        "  Indemnización sustitutiva aviso previo: $1.280.000\n" +
        "  Feriado proporcional: días hábiles convertidos a corridos (sobre sueldo base sin colación/movilización).",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_08", { razon: "Práctica 08 · Finiquitos Ltda." });
        await BD.setAsiento("caso_08", "c08_ap", {
          fecha: "2026-01-02", glosa: "Apertura de ejercicio", apertura: true, cierre: false, creado: 1,
          lineas: [{ cuenta: cta("1.1.02"), debe: 15000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 15000000 }],
        });
        const t = {
          ...trabajadorVacio(),
          nombre: "Jorge Herrera Salinas", rut: simRut(15987654), sexo: "M", fecha_nac: "1986-07-20",
          cargo: "Técnico de Mantenimiento", tipo: "indefinido", fecha_ingreso: "2023-03-01",
          jornada: 42, sueldo_base: 1200000, gratificacion: "ninguna", colacion: 50000, movilizacion: 30000,
          afp: "Capital", afp_comision: 1.44, salud: "fonasa", cargas: 0, activo: true,
        };
        await S.almacen.set("empresas/caso_08/trabajadores/w1", t);
      },
      pasos: [
        {
          texto: "Calcular y guardar el finiquito por necesidades de la empresa (término 30/09/2026)",
          ir: "rrhh",
          verificar() {
            const fq = S.finiquitos.find((x) => x.causal === "necesidades" && x.fecha === "2026-09-30");
            const baja = S.trabajadores.some((t) => t.activo === false);
            return { ok: !!fq && baja, detalle: fq ? `Finiquito guardado: Indem. $${clp(fq.indemnizacion)} + Aviso $${clp(fq.aviso)} · Trabajador dado de baja` : "Aún no guardas el finiquito de Jorge Herrera." };
          },
        },
        {
          texto: "Contabilizar el finiquito en el Libro Diario",
          ir: "rrhh",
          verificar() {
            const fq = S.finiquitos.find((x) => !!x.asiento);
            return { ok: !!fq && asientosCuadran(), detalle: fq ? "Finiquito contabilizado correctamente." : "Pulsa «Contabilizar» en la tabla de finiquitos guardados." };
          },
        },
      ],
    },

    {
      id: "caso_09",
      nivel: 3,
      nivelTexto: "Nivel 3 · Gestión y RRHH",
      modulo: "Activo Fijo",
      titulo: "9. Alta de activo fijo, depreciación mensual y conciliación",
      resumen: "Crea la ficha de un bien de activo fijo, genera su depreciación mensual y concíliala con las cuentas contables.",
      enunciado:
        "El 05/01/2026 la empresa compró un Servidor de Datos (ya contabilizado en 1.2.06 Equipos computacionales por $1.800.000). " +
        "(1) Ve a Gestión → Activo fijo → pestaña «Fichas» y agrega el bien: Nombre «Servidor de Datos», Fecha adquisición 2026-01-05, Costo $1.800.000, Valor residual $0, Vida útil normal 6 años (72 meses -> $25.000/mes), vinculado a la cuenta 1.2.06 Equipos computacionales. " +
        "(2) Ve a la pestaña «Depreciación mensual», selecciona el período 2026-01 y pulsa «Contabilizar depreciación de enero 2026», guardando el asiento. " +
        "(3) Revisa la pestaña «Libro de activo fijo» para verificar la conciliación entre fichas y contabilidad.",
      pistas: [
        "En Gestión → Activo fijo → Fichas, pulsa «+ Nuevo bien», selecciona categoría Equipos computacionales (6 años), costo $1.800.000, fecha 2026-01-05 y elige la cuenta 1.2.06.",
        "Luego entra a la pestaña «Depreciación mensual», elige 2026-01 y contabiliza el asiento ($25.000 a Depreciación del ejercicio / Depreciación acumulada).",
      ],
      solucion:
        "Depreciación lineal mensual = ($1.800.000 − $0) ÷ 72 meses = $25.000/mes.\n\n" +
        "Asiento Depreciación enero 2026:\n" +
        "  Debe  5.2.10 Depreciación del ejercicio   $25.000\n" +
        "  Haber 1.2.07 Depreciación acumulada                 $25.000",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_09", { razon: "Práctica 09 · Activo Fijo SpA" });
        await BD.setAsiento("caso_09", "c09_ap", {
          fecha: "2026-01-02", glosa: "Apertura de ejercicio", apertura: true, cierre: false, creado: 1,
          lineas: [{ cuenta: cta("1.1.02"), debe: 5000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 5000000 }],
        });
        await BD.setAsiento("caso_09", "c09_af", {
          fecha: "2026-01-05", glosa: "Compra Servidor de Datos Fac. 3310", apertura: false, cierre: false, creado: 2,
          lineas: [{ cuenta: cta("1.2.06"), debe: 1800000, haber: 0 }, { cuenta: cta("1.1.09"), debe: 342000, haber: 0 }, { cuenta: cta("1.1.02"), debe: 0, haber: 2142000 }],
        });
      },
      pasos: [
        {
          texto: "Crear la ficha de activo fijo por $1.800.000 (vida útil 6 años = 72 meses) vinculada a 1.2.06",
          ir: "activos",
          verificar() {
            const cId = ctaPorCodigo("1.2.06")?.id;
            const af = S.activos.find((a) => a.costo === 1800000 && a.vida_meses === 72 && a.cuenta === cId);
            return { ok: !!af, detalle: af ? `Ficha «${af.nombre}» creada · Dep. mensual: $${clp(depMes(af, "2026-01"))}` : `Activos registrados: ${S.activos.length}` };
          },
        },
        {
          texto: "Contabilizar la depreciación de enero 2026 ($25.000)",
          ir: "activos",
          verificar() {
            const dep = S.depreciaciones.find((d) => d.id === "2026-01" && (d.items || []).length > 0);
            const gasto = saldoCuenta("5.2.10").saldo;
            return { ok: !!dep && gasto === 25000, detalle: dep ? `Depreciación 2026-01 contabilizada · Gasto (5.2.10): $${clp(gasto)}` : "Aún falta contabilizar la depreciación de enero 2026." };
          },
        },
      ],
    },

    /* ===================== NIVEL 4: OPERACIÓN RENTA (F22) ===================== */
    {
      id: "caso_10",
      nivel: 4,
      nivelTexto: "Nivel 4 · Operación Renta",
      modulo: "Renta Anual (F22)",
      titulo: "10. Renta Líquida Imponible (14 D N° 3), gasto rechazado e incentivo al ahorro (14 E)",
      resumen: "Determina la RLI de una Pyme con multas fiscales (gasto rechazado), aplica el incentivo al ahorro art. 14 E y guarda el borrador F22.",
      enunciado:
        "«Práctica 10 · Operación Renta SpA» (Pro Pyme General 14 D N° 3, tasa IDPC 2026 = 12,5 %) obtuvo en 2026: Ventas $20.000.000, Gastos operacionales $11.700.000 y una Multa fiscal contabilizada en 5.3.02 por $300.000 (utilidad contable = $8.000.000; PPM pagados = $250.000). " +
        "(1) Abre Tributario → Renta anual (F22) para el año comercial 2026 y observa cómo la multa ($300.000) se agrega automáticamente a la base (RLI = $8.300.000). " +
        "(2) Aplica el Incentivo al Ahorro (art. 14 letra E, código 1432) por $2.000.000 (dentro del tope del 50 % de la RLI). " +
        "(3) Guarda el borrador de Renta 2026 y comprueba la rebaja del IDPC (de $1.037.500 a $787.500).",
      pistas: [
        "En Tributario → Renta anual (F22), pestaña «Renta líquida imponible», busca el campo «Incentivo al ahorro (art. 14 letra E)» e ingresa 2.000.000.",
        "Pulsa «Guardar borrador» para registrar los cálculos y revisa luego la pestaña «Borrador F22» y «Capital propio tributario».",
      ],
      solucion:
        "Determinación RLI Pro Pyme General 14 D N° 3 (AT 2027 / Año Comercial 2026):\n" +
        "  Resultado contable:                  $8.000.000\n" +
        "  (+) Multas fiscales (art. 21):         $300.000\n" +
        "  (=) Renta Líquida Imponible (RLI):   $8.300.000\n" +
        "  (−) Incentivo al ahorro (art. 14 E): $2.000.000  (tope 50 % = $4.150.000)\n" +
        "  (=) Base afecta a IDPC:              $6.300.000\n" +
        "  IDPC 12,5 %:                           $787.500  (ahorro tributario = $250.000)\n" +
        "  (−) Crédito PPM pagados:               $250.000\n" +
        "  (=) Impuesto a pagar estimado:         $537.500",
      async preparar() {
        const { cta } = await crearBaseCaso("caso_10", { razon: "Práctica 10 · Operación Renta SpA", regimen: "Pro Pyme general (14 D N° 3)" });
        const as = [
          { id: "c10_1", fecha: "2026-01-02", glosa: "Apertura 2026", apertura: true, cierre: false, creado: 1, lineas: [{ cuenta: cta("1.1.02"), debe: 10000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 10000000 }] },
          { id: "c10_2", fecha: "2026-05-15", glosa: "Ventas cobradas ejercicio 2026", apertura: false, cierre: false, creado: 2, lineas: [{ cuenta: cta("1.1.02"), debe: 20000000, haber: 0 }, { cuenta: cta("4.1.01"), debe: 0, haber: 20000000 }] },
          { id: "c10_3", fecha: "2026-08-20", glosa: "Gastos operacionales y multa fiscal", apertura: false, cierre: false, creado: 3, lineas: [{ cuenta: cta("5.2.04"), debe: 6000000, haber: 0 }, { cuenta: cta("5.2.12"), debe: 5700000, haber: 0 }, { cuenta: cta("5.3.02"), debe: 300000, haber: 0 }, { cuenta: cta("1.1.02"), debe: 0, haber: 12000000 }] },
          { id: "c10_4", fecha: "2026-10-18", glosa: "Pago PPM acumulados 2026", apertura: false, cierre: false, creado: 4, lineas: [{ cuenta: cta("1.1.10"), debe: 250000, haber: 0 }, { cuenta: cta("1.1.02"), debe: 0, haber: 250000 }] },
        ];
        for (const a of as) await BD.setAsiento("caso_10", a.id, a);
      },
      pasos: [
        {
          texto: "Confirmar determinación de RLI por $8.300.000 (utilidad $8.000.000 + multa $300.000)",
          ir: "renta",
          verificar() {
            const r = S.renta.find((x) => x.anio === 2026 || x.id === "2026") || nuevaRenta(2026);
            const c = calcularRenta(JSON.parse(JSON.stringify(r)));
            return { ok: c.rli === 8300000, detalle: `Resultado contable: $${clp(c.er.resultado)} · RLI determinada: $${clp(c.rli)}` };
          },
        },
        {
          texto: "Aplicar Incentivo al Ahorro (art. 14 E) por $2.000.000 y guardar el borrador de Renta 2026",
          ir: "renta",
          verificar() {
            const r = S.renta.find((x) => x.anio === 2026 || x.id === "2026");
            if (!r) return { ok: false, detalle: "Aún no guardas el borrador de Renta 2026." };
            const c = calcularRenta(JSON.parse(JSON.stringify(r)));
            const ok = c.incentivo === 2000000 && c.baseAfecta === 6300000 && c.idpc === 787500;
            return { ok, detalle: `Incentivo: $${clp(c.incentivo)} · Base afecta: $${clp(c.baseAfecta)} · IDPC (12,5 %): $${clp(c.idpc)}` };
          },
        },
      ],
    },
  ];

  window.SimCasos = {
    CASOS,
    obtenerCaso: (id) => CASOS.find((c) => c.id === id) || null,
  };
})();
