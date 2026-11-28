"use strict";
/* Laboratorios interactivos "Qué pasa si..." (What-If) conectados con las reglas
   reales de Contabilidad Completa (LIR 14D3/14D8/14A, IVA/F29, Ley 21.735, Finiquitos). */

(function () {
  const escState = {
    tab: "regimenes",
    reg: {
      anio: 2026,
      ingresos: 65000000,
      egresos: 38000000,
      activoFijo: 6000000,
      multas: 500000,
      retiros: 12000000,
      incentivoPct: 50,
      ppm: 850000,
      tasaGC: 13.5,
      socios: 2,
    },
    f29: {
      ventasNetas: 12000000,
      ventasExentas: 1500000,
      comprasNetas: 7200000,
      comprasSinCredito: 400000,
      remanenteAnt: 0,
      utmAnt: 69611,
      utmAct: 69889,
      tasaPpm: 0.125,
      honorariosBruto: 800000,
      tasaHon: 15.25,
      impUnico: 45000,
      anticipoIva: 0,
    },
    rem: {
      periodo: "2026-09",
      sueldoBase: 1200000,
      jornada: 42,
      tipoContrato: "indefinido",
      gratificacion: "legal",
      colacion: 60000,
      movilizacion: 45000,
      afp: "Habitat",
      salud: "fonasa",
      planUf: 4.5,
      uf: 40120,
      cargas: 0,
      apvMonto: 0,
      apvRegimen: "B",
      horasExtra: 0,
      mutualTasa: 0.93,
    },
    fin: {
      fechaIngreso: "2022-03-01",
      fechaTermino: "2026-09-30",
      causal: "necesidades",
      sueldoBase: 1400000,
      gratificacion: "legal",
      colacion: 60000,
      movilizacion: 40000,
      diasMes: 30,
      vacDias: 12,
      avisoDado: false,
      recargo: 0,
      afcImputable: 450000,
      uf: 40120,
    },
  };

  /* -------------------- 1. Comparador de Regímenes (14 D3 vs 14 D8 vs 14 A) -------------------- */
  function calcularComparadorRegimenes(p) {
    const anio = +p.anio || 2026;
    const tasaD3 = REGIMENES_RENTA.d3[1](anio);
    const tasaA = REGIMENES_RENTA.a[1](anio);
    const utmRef = utm(`${anio}-12`) || 72512;
    const ufRef = 40650;
    const tope5000Uf = Math.round(5000 * ufRef);

    // Base contable financiera (depreciación lineal 6 años = 1/6 del activo fijo en 14 A; instantánea en 14 D)
    const depLineal = Math.round((p.activoFijo || 0) / 6);
    const rliD3 = Math.max(0, p.ingresos - p.egresos - p.activoFijo); // multas se agregan (se neutralizan si no estaban en egresos) -> asumimos egresos operacionales + multas como gasto rechazado aparte
    const rliD8 = Math.max(0, p.ingresos - p.egresos - p.activoFijo);
    const rli14A = Math.max(0, p.ingresos - p.egresos - depLineal);

    // Incentivo al ahorro art. 14 E (solo 14 D N° 3, hasta 50 % RLI no retirada, máx 5.000 UF)
    const rliInvertida = Math.max(0, rliD3 - p.retiros);
    const incMax = Math.min(Math.round((rliInvertida * (p.incentivoPct || 0)) / 100), Math.round(rliD3 * 0.5), tope5000Uf);
    const baseD3 = Math.max(0, rliD3 - incMax);

    const idpcD3 = Math.round((baseD3 * tasaD3) / 100);
    const multaArt21D3 = Math.round((p.multas || 0) * 0.4); // art. 21 inc. 1 (40 %) cuando aplica
    const idpcD8 = 0; // Transparente no paga IDPC
    const idpc14A = Math.round((rli14A * tasaA) / 100);
    const multaArt21A = Math.round((p.multas || 0) * 0.4);

    const tasaGC = (p.tasaGC || 0) / 100;

    // Carga personal estimada de los socios (Global Complementario sobre retiros o base atribuida)
    // 14 D3: crédito 100 % del IDPC asociado a los retiros (factor tasa / (1 - tasa))
    const factorD3 = tasaD3 / (100 - tasaD3);
    const credD3 = Math.min(idpcD3, Math.round(p.retiros * factorD3));
    const baseGcD3 = p.retiros + credD3;
    const gcNetoD3 = Math.round(baseGcD3 * tasaGC) - credD3;
    const totalD3 = idpcD3 + multaArt21D3 + gcNetoD3;

    // 14 D8: se atribuye el 100 % de la base a los socios (sin IDPC, sin art. 21)
    const gcNetoD8 = Math.round(rliD8 * tasaGC);
    const totalD8 = idpcD8 + gcNetoD8;

    // 14 A: crédito 65 % (restitución 35 %) sobre los retiros
    const factorA = tasaA / (100 - tasaA);
    const credBrutoA = Math.min(idpc14A, Math.round(p.retiros * factorA));
    const credEfectivoA = Math.round(credBrutoA * 0.65);
    const baseGcA = p.retiros + credBrutoA;
    const gcNetoA = Math.round(baseGcA * tasaGC) - credEfectivoA;
    const total14A = idpc14A + multaArt21A + gcNetoA;

    const lista = [
      {
        clave: "d3",
        nombre: "Pro Pyme General (14 D N° 3)",
        tasaLabel: `IDPC ${String(tasaD3).replace(".", ",")} % · Crédito 100 %`,
        rli: rliD3,
        incentivo: incMax,
        baseAfecta: baseD3,
        idpc: idpcD3,
        multaArt21: multaArt21D3,
        saldoF22Empresa: idpcD3 + multaArt21D3 - (p.ppm || 0),
        gcSocios: gcNetoD3,
        totalCarga: totalD3,
        flujoCajaEmpresa: p.ingresos - p.egresos - p.activoFijo - p.multas - idpcD3 - multaArt21D3 - p.retiros,
      },
      {
        clave: "d8",
        nombre: "Pro Pyme Transparente (14 D N° 8)",
        tasaLabel: "IDPC 0 % · Atribución 100 % a socios",
        rli: rliD8,
        incentivo: 0,
        baseAfecta: rliD8,
        idpc: 0,
        multaArt21: 0,
        saldoF22Empresa: -(p.ppm || 0),
        gcSocios: gcNetoD8,
        totalCarga: totalD8,
        flujoCajaEmpresa: p.ingresos - p.egresos - p.activoFijo - p.multas - p.retiros,
      },
      {
        clave: "a",
        nombre: "Semi Integrado (14 A)",
        tasaLabel: `IDPC ${tasaA} % · Crédito 65 % (rest. 35 %)`,
        rli: rli14A,
        incentivo: 0,
        baseAfecta: rli14A,
        idpc: idpc14A,
        multaArt21: multaArt21A,
        saldoF22Empresa: idpc14A + multaArt21A - (p.ppm || 0),
        gcSocios: gcNetoA,
        totalCarga: total14A,
        flujoCajaEmpresa: p.ingresos - p.egresos - p.activoFijo - p.multas - idpc14A - multaArt21A - p.retiros,
      },
    ];

    const mejor = lista.slice().sort((a, b) => a.totalCarga - b.totalCarga)[0];
    const peor = lista.slice().sort((a, b) => b.totalCarga - a.totalCarga)[0];
    return { lista, mejor, peor, ahorroMax: peor.totalCarga - mejor.totalCarga, utmRef, depLineal };
  }

  function renderRegimenesResultados() {
    const p = escState.reg;
    const r = calcularComparadorRegimenes(p);
    const maxBarra = Math.max(1, ...r.lista.map((x) => Math.max(0, x.totalCarga)));

    return `
      <div class="sim-comp-grid">
        ${r.lista.map((x) => `
          <div class="sim-reg-card ${x.clave === r.mejor.clave ? "mejor" : ""}">
            <div class="sim-card-cab">
              <h3>${esc(x.nombre)}</h3>
              ${x.clave === r.mejor.clave ? '<span class="sim-badge ok">Menor carga</span>' : ""}
            </div>
            <small class="ayuda">${esc(x.tasaLabel)}</small>
            <div class="sim-reg-total ${x.totalCarga < 0 ? "neg" : ""}">$${clp(x.totalCarga)}</div>
            <small class="ayuda">Carga tributaria combinada estimada (Empresa + Socios)</small>
            <div class="sim-reg-lista">
              <div class="sim-reg-fila"><span>RLI determinada</span><b>$${clp(x.rli)}</b></div>
              ${x.incentivo ? `<div class="sim-reg-fila"><span>Incentivo 14 E</span><b>−$${clp(x.incentivo)}</b></div>` : ""}
              <div class="sim-reg-fila"><span>IDPC Empresa</span><b>$${clp(x.idpc)}</b></div>
              ${x.multaArt21 ? `<div class="sim-reg-fila"><span>Art. 21 (40 % multas)</span><b>$${clp(x.multaArt21)}</b></div>` : ""}
              <div class="sim-reg-fila"><span>F22 Empresa (tras PPM)</span><b>${x.saldoF22Empresa < 0 ? "Devol. $" + clp(-x.saldoF22Empresa) : "$" + clp(x.saldoF22Empresa)}</b></div>
              <div class="sim-reg-fila"><span>IGC neto socios (${p.socios})</span><b>${x.gcSocios < 0 ? "Devol. $" + clp(-x.gcSocios) : "$" + clp(x.gcSocios)}</b></div>
            </div>
          </div>`).join("")}
      </div>

      <section class="caja">
        <h2>Comparativa visual de carga tributaria total (Año Comercial ${p.anio})</h2>
        <div class="sim-barras">
          ${r.lista.map((x) => {
            const pct = Math.min(100, Math.max(0, Math.round((Math.max(0, x.totalCarga) / maxBarra) * 100)));
            return `<div class="sim-barra-item">
              <div class="sim-barra-etq"><span>${esc(x.nombre)}</span><b>$${clp(x.totalCarga)} (${p.ingresos > 0 ? ((x.totalCarga / p.ingresos) * 100).toFixed(1) : "0.0"} % s/ingresos)</b></div>
              <div class="sim-barra-pista"><div class="sim-barra-relleno ${x.clave === r.mejor.clave ? "" : x.clave === "a" ? "warn" : "sec"}" style="width:${pct}%"></div></div>
            </div>`;
          }).join("")}
        </div>
        <div class="sim-nota-legal">
          <strong>Análisis del escenario:</strong> Con las variables actuales, <strong>${esc(r.mejor.nombre)}</strong> genera la menor carga combinada estimada ($${clp(r.mejor.totalCarga)}), ahorrando hasta <strong>$${clp(r.ahorroMax)}</strong> respecto a ${esc(r.peor.nombre)}.
          En 14 D N° 3 y 14 D N° 8 el activo fijo ($${clp(p.activoFijo)}) se deprecia instantáneamente en el ejercicio, mientras que en 14 A se dedujo depreciación financiera estimada ($${clp(r.depLineal)}). Simulación referencial; verifica topes de ingresos (75.000 UF) y composición societaria según Circular SII N° 62 de 2020.
        </div>
      </section>`;
  }

  function vistaLabRegimenes() {
    const p = escState.reg;
    const e = empresa();
    return `
      <div class="sim-lab">
        <div class="sim-controles">
          <div class="cabecera">
            <h2>Parámetros del ejercicio</h2>
            ${e ? '<button class="btn sec" type="button" data-sim="esc-cargar-reg">Traer de empresa</button>' : ""}
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Año comercial (tasa IDPC Pro Pyme)</span><strong id="lbl-reg-anio">${p.anio} (${String(REGIMENES_RENTA.d3[1](p.anio)).replace(".", ",")} %)</strong></div>
            <select data-esc="reg.anio">
              ${[2025, 2026, 2027, 2028, 2029].map((a) => `<option value="${a}" ${a === p.anio ? "selected" : ""}>${a} — Pro Pyme ${String(REGIMENES_RENTA.d3[1](a)).replace(".", ",")} % / 14 A 27 %</option>`).join("")}
            </select>
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Ingresos anuales netos</span><strong id="lbl-reg-ingresos">$${clp(p.ingresos)}</strong></div>
            <input type="range" min="5000000" max="300000000" step="1000000" value="${p.ingresos}" data-esc="reg.ingresos">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Costos y gastos operacionales</span><strong id="lbl-reg-egresos">$${clp(p.egresos)}</strong></div>
            <input type="range" min="0" max="250000000" step="1000000" value="${p.egresos}" data-esc="reg.egresos">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Compra activo fijo en el año</span><strong id="lbl-reg-activoFijo">$${clp(p.activoFijo)}</strong></div>
            <input type="range" min="0" max="40000000" step="500000" value="${p.activoFijo}" data-esc="reg.activoFijo">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Retiros de socios en el año</span><strong id="lbl-reg-retiros">$${clp(p.retiros)}</strong></div>
            <input type="range" min="0" max="100000000" step="500000" value="${p.retiros}" data-esc="reg.retiros">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Gastos rechazados / multas (art. 21)</span><strong id="lbl-reg-multas">$${clp(p.multas)}</strong></div>
            <input type="range" min="0" max="10000000" step="100000" value="${p.multas}" data-esc="reg.multas">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Incentivo al ahorro 14 E (% RLI reinv.)</span><strong id="lbl-reg-incentivoPct">${p.incentivoPct} %</strong></div>
            <input type="range" min="0" max="50" step="5" value="${p.incentivoPct}" data-esc="reg.incentivoPct">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Tasa marginal IGC socios estimada</span><strong id="lbl-reg-tasaGC">${String(p.tasaGC).replace(".", ",")} %</strong></div>
            <input type="range" min="0" max="40" step="0.5" value="${p.tasaGC}" data-esc="reg.tasaGC">
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">PPM pagados ($)</span><input type="number" min="0" step="50000" value="${p.ppm}" data-esc="reg.ppm"></label>
            <label class="sim-campo"><span class="sim-campo-cab">N° de socios</span><input type="number" min="1" max="20" value="${p.socios}" data-esc="reg.socios"></label>
          </div>
        </div>
        <div class="sim-resultados" id="sim-esc-resultados">${renderRegimenesResultados()}</div>
      </div>`;
  }

  /* -------------------- 2. Simulador IVA y F29 Mensual -------------------- */
  function calcularSimF29(p) {
    const debito = Math.round((p.ventasNetas || 0) * 0.19);
    const creditoMes = Math.round((p.comprasNetas || 0) * 0.19);
    const remReaj = p.remanenteAnt > 0 && p.utmAnt > 0 && p.utmAct > 0
      ? Math.round((Math.round((p.remanenteAnt / p.utmAnt) * 100) / 100) * p.utmAct)
      : Math.round(p.remanenteAnt || 0);
    const totalCreditos = creditoMes + remReaj;
    const ivaDet = Math.max(0, debito - totalCreditos);
    const remSig = Math.max(0, totalCreditos - debito);
    const basePpm = Math.round((p.ventasNetas || 0) + (p.ventasExentas || 0));
    const ppm = Math.round((basePpm * (p.tasaPpm || 0)) / 100);
    const retHon = Math.round(((p.honorariosBruto || 0) * (p.tasaHon || 0)) / 100);
    const impUnico = Math.round(p.impUnico || 0);
    const anticipoAplicado = Math.min(ivaDet, Math.round(p.anticipoIva || 0));
    const totalPagar = Math.max(0, ivaDet - anticipoAplicado) + ppm + retHon + impUnico;
    return { debito, creditoMes, remReaj, totalCreditos, ivaDet, remSig, basePpm, ppm, retHon, impUnico, anticipoAplicado, totalPagar };
  }

  function renderF29Resultados() {
    const p = escState.f29;
    const r = calcularSimF29(p);
    const filas = [
      ["538", "Total débitos fiscales (19 % s/ventas afectas)", r.debito],
      ["520", "Crédito fiscal facturas de compra del mes", r.creditoMes],
      ["504", "Remanente crédito fiscal mes anterior reajustado por UTM", r.remReaj],
      ["537", "Total créditos fiscales del período", r.totalCreditos],
      ["89", "Impuesto IVA determinado (Débitos − Créditos)", r.ivaDet],
      ["77", "Remanente de crédito fiscal para el mes siguiente", r.remSig],
      ["563", "Base imponible PPM (ventas afectas + exentas)", r.basePpm],
      ["62", `PPM obligatorio (${String(p.tasaPpm).replace(".", ",")} %)`, r.ppm],
      ["151", `Retención boletas de honorarios (${String(p.tasaHon).replace(".", ",")} %)`, r.retHon],
      ["48", "Impuesto Único de Segunda Categoría (trabajadores)", r.impUnico],
    ];
    const maxComp = Math.max(1, r.ivaDet, r.ppm, r.retHon, r.impUnico, r.remSig);

    return `
      <div class="tarjetas">
        <div class="tarjeta"><span>IVA Determinado (89)</span><strong>$${clp(r.ivaDet)}</strong></div>
        <div class="tarjeta"><span>Remanente sig. mes (77)</span><strong>$${clp(r.remSig)}</strong></div>
        <div class="tarjeta"><span>PPM + Retenciones</span><strong>$${clp(r.ppm + r.retHon + r.impUnico)}</strong></div>
        <div class="tarjeta"><span>Total a pagar F29 (91)</span><strong>$${clp(r.totalPagar)}</strong></div>
      </div>

      <section class="caja">
        <h2>Desglose de códigos del Formulario 29</h2>
        <div class="tabla">
          <table>
            <thead><tr><th>Código</th><th>Glosa tributaria</th><th class="num">Monto ($)</th></tr></thead>
            <tbody>
              ${filas.map(([cod, glosa, val]) => `<tr><td class="cod">${cod}</td><td>${esc(glosa)}</td><td class="num">${val ? "$" + clp(val) : "—"}</td></tr>`).join("")}
            </tbody>
            <tfoot>
              <tr class="total"><td class="cod">91</td><td>TOTAL A PAGAR DENTRO DE PLAZO</td><td class="num">$${clp(r.totalPagar)}</td></tr>
            </tfoot>
          </table>
        </div>
        <div class="sim-barras">
          ${[
            ["IVA determinado (89)", r.ivaDet, ""],
            ["PPM del mes (62)", r.ppm, "sec"],
            ["Retención honorarios (151)", r.retHon, "warn"],
            ["Impuesto único (48)", r.impUnico, "sec"],
            ...(r.remSig > 0 ? [["Remanente a favor mes siguiente (77)", r.remSig, ""]] : []),
          ].map(([etq, val, cls]) => `<div class="sim-barra-item">
            <div class="sim-barra-etq"><span>${etq}</span><b>$${clp(val)}</b></div>
            <div class="sim-barra-pista"><div class="sim-barra-relleno ${cls}" style="width:${Math.round((val / maxComp) * 100)}%"></div></div>
          </div>`).join("")}
        </div>
        ${p.comprasSinCredito > 0 ? `<div class="sim-nota-legal">Las compras sin derecho a crédito ($${clp(p.comprasSinCredito)}) no suman al código 520: su IVA ($${clp(Math.round(p.comprasSinCredito * 0.19))}) pasa a formar parte del costo o gasto de la empresa.</div>` : ""}
      </section>`;
  }

  function vistaLabF29() {
    const p = escState.f29;
    const e = empresa();
    return `
      <div class="sim-lab">
        <div class="sim-controles">
          <div class="cabecera">
            <h2>Variables del mes</h2>
            ${e && S.rcv.length ? '<button class="btn sec" type="button" data-sim="esc-cargar-f29">Traer del RCV</button>' : ""}
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Ventas afectas netas</span><strong id="lbl-f29-ventasNetas">$${clp(p.ventasNetas)}</strong></div>
            <input type="range" min="0" max="60000000" step="200000" value="${p.ventasNetas}" data-esc="f29.ventasNetas">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Ventas exentas</span><strong id="lbl-f29-ventasExentas">$${clp(p.ventasExentas)}</strong></div>
            <input type="range" min="0" max="20000000" step="100000" value="${p.ventasExentas}" data-esc="f29.ventasExentas">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Compras afectas con crédito</span><strong id="lbl-f29-comprasNetas">$${clp(p.comprasNetas)}</strong></div>
            <input type="range" min="0" max="60000000" step="200000" value="${p.comprasNetas}" data-esc="f29.comprasNetas">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Compras sin derecho a crédito</span><strong id="lbl-f29-comprasSinCredito">$${clp(p.comprasSinCredito)}</strong></div>
            <input type="range" min="0" max="10000000" step="100000" value="${p.comprasSinCredito}" data-esc="f29.comprasSinCredito">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Remanente IVA mes anterior</span><strong id="lbl-f29-remanenteAnt">$${clp(p.remanenteAnt)}</strong></div>
            <input type="range" min="0" max="5000000" step="50000" value="${p.remanenteAnt}" data-esc="f29.remanenteAnt">
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">UTM mes ant.</span><input type="number" min="1" value="${p.utmAnt}" data-esc="f29.utmAnt"></label>
            <label class="sim-campo"><span class="sim-campo-cab">UTM mes decl.</span><input type="number" min="1" value="${p.utmAct}" data-esc="f29.utmAct"></label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Tasa PPM (%)</span><input type="number" min="0" max="10" step="0.025" value="${p.tasaPpm}" data-esc="f29.tasaPpm"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Ret. BHE (%)</span><input type="number" min="0" max="20" step="0.25" value="${p.tasaHon}" data-esc="f29.tasaHon"></label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Honorarios bruto ($)</span><input type="number" min="0" step="50000" value="${p.honorariosBruto}" data-esc="f29.honorariosBruto"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Imp. Único ($)</span><input type="number" min="0" step="10000" value="${p.impUnico}" data-esc="f29.impUnico"></label>
          </div>
        </div>
        <div class="sim-resultados" id="sim-esc-resultados">${renderF29Resultados()}</div>
      </div>`;
  }

  /* -------------------- 3. Simulador Costo Empresa y Reforma Pensiones (Ley 21.735) -------------------- */
  function calcularSimRem(p) {
    const prevUfAnt = S.prev?.uf || {};
    const ufGuardada = prevUfAnt[p.periodo];
    const utmAnt = S.utm?.[p.periodo];
    // Asegurar UTM y UF para el período simulado (incluyendo años futuros 2027-2033)
    const anio = +p.periodo.slice(0, 4);
    if (!utm(p.periodo)) S.utm = { ...(S.utm || {}), [p.periodo]: Math.round(71721 * Math.pow(1.035, Math.max(0, anio - 2026))) };
    S.prev = { ...(S.prev || { uf: {}, parametros: [], feriados: [] }), uf: { ...prevUfAnt, [p.periodo]: p.uf } };
    const tr = {
      ...trabajadorVacio(),
      nombre: "Trabajador simulado",
      tipo: p.tipoContrato,
      jornada: p.jornada,
      sueldo_base: p.sueldoBase,
      gratificacion: p.gratificacion,
      colacion: p.colacion,
      movilizacion: p.movilizacion,
      afp: p.afp,
      afp_comision: AFPS[p.afp] ?? 1.27,
      salud: p.salud,
      plan_uf: p.salud === "isapre" ? p.planUf : 0,
      cargas: p.cargas,
      apv_monto: p.apvMonto,
      apv_regimen: p.apvRegimen,
    };
    const eBackup = empresa()?.rem_config;
    const liq = calcularLiquidacionTrabajador(tr, p.periodo, {
      dias: 30, horas_extra: p.horasExtra || 0, horas_extra_100: 0, festivos: 0, comisiones: 0, bonos: 0, vacaciones: 0, no_imponibles: 0, anticipos: 0, otros_desc: 0,
    });
    // Ajustar mutual si difiere de la empresa
    const mutualSim = Math.round((liq.imponible * (p.mutualTasa || 0.93)) / 100);
    const diffMutual = mutualSim - (liq.emp_mutual || 0);
    liq.emp_mutual = mutualSim;
    liq.aportes_empleador += diffMutual;
    liq.costo_empresa += diffMutual;

    // Proyección calendario Ley 21.735 (2025-2033)
    const calendario = [
      ["2025-09", "Ago 2025"],
      ["2026-09", "Ago 2026"],
      ["2027-09", "Ago 2027"],
      ["2028-09", "Ago 2028"],
      ["2029-09", "Ago 2029"],
      ["2030-09", "Ago 2030"],
      ["2031-09", "Ago 2031"],
      ["2032-09", "Ago 2032"],
      ["2033-09", "Ago 2033"],
    ].map(([per, etq]) => {
      const pr = parametrosPrev(per);
      const sisSep = per < "2026-08" ? pr.sis : 0;
      const tasaTotal = +(pr.reforma + sisSep).toFixed(2);
      const monto = Math.round((liq.base_afp * tasaTotal) / 100);
      return { per, etq, reforma: pr.reforma, sis: sisSep, tasaTotal, monto };
    });

    // Restaurar S.utm / S.prev para no contaminar datos reales
    if (utmAnt === undefined) delete S.utm[p.periodo];
    if (ufGuardada === undefined) delete S.prev.uf[p.periodo]; else S.prev.uf[p.periodo] = ufGuardada;
    void eBackup;

    const prMes = parametrosPrev(p.periodo);
    return { liq, calendario, prMes };
  }

  function renderRemResultados() {
    const p = escState.rem;
    const { liq: l, calendario, prMes } = calcularSimRem(p);
    const maxCal = Math.max(1, ...calendario.map((x) => x.monto));
    const brechaPct = l.liquido > 0 ? (((l.costo_empresa - l.liquido) / l.liquido) * 100).toFixed(1) : "0.0";

    return `
      <div class="tarjetas">
        <div class="tarjeta"><span>Total Imponible</span><strong>$${clp(l.imponible)}</strong></div>
        <div class="tarjeta"><span>Líquido Trabajador</span><strong>$${clp(l.liquido)}</strong></div>
        <div class="tarjeta"><span>Aportes Empleador</span><strong>$${clp(l.aportes_empleador)}</strong></div>
        <div class="tarjeta"><span>Costo Total Empresa</span><strong>$${clp(l.costo_empresa)}</strong></div>
      </div>

      <div class="paneles">
        <section class="caja">
          <h2>Liquidación del trabajador (${esc(p.periodo)})</h2>
          <div class="tabla">
            <table>
              <tbody>
                <tr><td>Sueldo base (${p.jornada} hrs/sem)</td><td class="num">$${clp(l.sueldo_base)}</td></tr>
                <tr><td>Gratificación</td><td class="num">$${clp(l.gratificacion)}</td></tr>
                ${l.horas_extra ? `<tr><td>Horas extra (${p.horasExtra} hrs)</td><td class="num">$${clp(l.horas_extra)}</td></tr>` : ""}
                <tr class="grupo"><td>Total Imponible${l.tope_aplicado ? " (tope UF aplicado)" : ""}</td><td class="num">$${clp(l.imponible)}</td></tr>
                <tr><td>No imponibles (colación, movilización${l.asig_familiar ? ", asig. familiar" : ""})</td><td class="num">$${clp(l.no_imponible)}</td></tr>
                <tr><td>AFP ${esc(p.afp)} (${String(10 + (AFPS[p.afp] || 1.27)).replace(".", ",")} %)</td><td class="num neg">−$${clp(l.afp)}</td></tr>
                <tr><td>Salud (${p.salud === "isapre" ? `Isapre ${p.planUf} UF` : "Fonasa 7 %"})</td><td class="num neg">−$${clp(l.salud)}</td></tr>
                <tr><td>Seguro de cesantía trabajador</td><td class="num neg">−$${clp(l.cesantia)}</td></tr>
                ${l.apv ? `<tr><td>APV (Régimen ${esc(p.apvRegimen)})</td><td class="num neg">−$${clp(l.apv)}</td></tr>` : ""}
                <tr><td>Impuesto Único 2ª Categoría</td><td class="num neg">−$${clp(l.impuesto_unico)}</td></tr>
              </tbody>
              <tfoot>
                <tr class="total"><td>Sueldo Líquido a Pagar</td><td class="num">$${clp(l.liquido)}</td></tr>
              </tfoot>
            </table>
          </div>
        </section>

        <section class="caja">
          <h2>Costo del empleador (+${brechaPct} % sobre líquido)</h2>
          <div class="tabla">
            <table>
              <tbody>
                <tr><td>Total Haberes (imponible + no imponible)</td><td class="num">$${clp(l.imponible + l.no_imponible)}</td></tr>
                <tr><td>Reforma de Pensiones Ley 21.735 (${String(prMes.reforma).replace(".", ",")} %)</td><td class="num">$${clp(l.emp_reforma)}</td></tr>
                <tr><td>SIS empleador${p.periodo >= "2026-08" ? " (integrado en reforma)" : ""}</td><td class="num">$${clp(l.emp_sis)}</td></tr>
                <tr><td>Seguro de cesantía empleador</td><td class="num">$${clp(l.emp_cesantia)}</td></tr>
                <tr><td>Mutual de seguridad + SANNA (${String(p.mutualTasa).replace(".", ",")} %)</td><td class="num">$${clp(l.emp_mutual)}</td></tr>
              </tbody>
              <tfoot>
                <tr class="total"><td>Costo Mensual Total Empresa</td><td class="num">$${clp(l.costo_empresa)}</td></tr>
              </tfoot>
            </table>
          </div>
          <div class="sim-nota-legal">
            Desde <strong>agosto de 2026</strong> la cotización adicional del empleador sube a <strong>3,5 %</strong> (integrando el SIS) y crece gradualmente hasta <strong>8,5 % en 2033</strong>.
          </div>
        </section>
      </div>

      <section class="caja">
        <h2>Impacto gradual Reforma de Pensiones Ley 21.735 (2025 – 2033)</h2>
        <div class="sim-barras">
          ${calendario.map((x) => `<div class="sim-barra-item">
            <div class="sim-barra-etq"><span>${x.etq} · Tasa empleador ${String(x.tasaTotal).replace(".", ",")} %${x.sis ? ` (1 % reforma + ${String(x.sis).replace(".", ",")} % SIS)` : " (reforma con SIS integrado)"}</span><b>$${clp(x.monto)}/mes</b></div>
            <div class="sim-barra-pista"><div class="sim-barra-relleno ${x.per.slice(0, 4) === p.periodo.slice(0, 4) ? "" : "sec"}" style="width:${Math.round((x.monto / maxCal) * 100)}%"></div></div>
          </div>`).join("")}
        </div>
      </section>`;
  }

  function vistaLabRemuneraciones() {
    const p = escState.rem;
    return `
      <div class="sim-lab">
        <div class="sim-controles">
          <h2>Ficha salarial simulada</h2>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Mes a simular</span><input type="month" value="${p.periodo}" data-esc="rem.periodo"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Contrato</span>
              <select data-esc="rem.tipoContrato">
                <option value="indefinido" ${p.tipoContrato === "indefinido" ? "selected" : ""}>Indefinido</option>
                <option value="plazo_fijo" ${p.tipoContrato === "plazo_fijo" ? "selected" : ""}>Plazo fijo</option>
              </select>
            </label>
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Sueldo base mensual</span><strong id="lbl-rem-sueldoBase">$${clp(p.sueldoBase)}</strong></div>
            <input type="range" min="350000" max="6500000" step="50000" value="${p.sueldoBase}" data-esc="rem.sueldoBase">
          </div>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Jornada semanal</span><strong id="lbl-rem-jornada">${p.jornada} hrs${p.jornada <= 30 ? " (parcial)" : ""}</strong></div>
            <input type="range" min="10" max="44" step="1" value="${p.jornada}" data-esc="rem.jornada">
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Gratificación</span>
              <select data-esc="rem.gratificacion">
                <option value="legal" ${p.gratificacion === "legal" ? "selected" : ""}>25 % con tope 4,75 IMM</option>
                <option value="ninguna" ${p.gratificacion === "ninguna" ? "selected" : ""}>Sin gratificación mensual</option>
              </select>
            </label>
            <label class="sim-campo"><span class="sim-campo-cab">AFP</span>
              <select data-esc="rem.afp">
                ${Object.keys(AFPS).map((k) => `<option value="${k}" ${k === p.afp ? "selected" : ""}>${k} (${String(AFPS[k]).replace(".", ",")} %)</option>`).join("")}
              </select>
            </label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Salud</span>
              <select data-esc="rem.salud">
                <option value="fonasa" ${p.salud === "fonasa" ? "selected" : ""}>Fonasa (7 %)</option>
                <option value="isapre" ${p.salud === "isapre" ? "selected" : ""}>Isapre (plan UF)</option>
              </select>
            </label>
            <label class="sim-campo"><span class="sim-campo-cab">Plan Isapre (UF)</span><input type="number" min="0" max="20" step="0.1" value="${p.planUf}" data-esc="rem.planUf"></label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Colación ($)</span><input type="number" min="0" step="10000" value="${p.colacion}" data-esc="rem.colacion"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Movilización ($)</span><input type="number" min="0" step="10000" value="${p.movilizacion}" data-esc="rem.movilizacion"></label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Cargas fam.</span><input type="number" min="0" max="10" value="${p.cargas}" data-esc="rem.cargas"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Horas extra 50%</span><input type="number" min="0" max="48" value="${p.horasExtra}" data-esc="rem.horasExtra"></label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">APV ($)</span><input type="number" min="0" step="25000" value="${p.apvMonto}" data-esc="rem.apvMonto"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Valor UF ($)</span><input type="number" min="30000" step="100" value="${p.uf}" data-esc="rem.uf"></label>
          </div>
        </div>
        <div class="sim-resultados" id="sim-esc-resultados">${renderRemResultados()}</div>
      </div>`;
  }

  /* -------------------- 4. Simulador de Finiquito e Indemnización -------------------- */
  function renderFiniquitoResultados() {
    const p = escState.fin;
    const t = {
      ...trabajadorVacio(),
      fecha_ingreso: p.fechaIngreso,
      sueldo_base: p.sueldoBase,
      gratificacion: p.gratificacion,
      colacion: p.colacion,
      movilizacion: p.movilizacion,
      haberes_fijos: [],
    };
    const r = calcularFiniquito(t, {
      fecha: p.fechaTermino,
      causal: p.causal,
      uf: p.uf,
      base: null,
      dias_mes: p.diasMes,
      vac_dias: p.vacDias,
      anticipos: 0,
      otros: [],
      indemnizar: p.causal === "necesidades" || p.causal === "desahucio",
      aviso_dado: !!p.avisoDado,
      recargo: p.recargo,
      afc_imputable: p.causal === "necesidades" ? p.afcImputable : 0,
    });
    const filas = [
      ["Indemnización por años de servicio (" + r.anos.computables + " años)", r.indemnizacion],
      ["Indemnización sustitutiva de aviso previo", r.aviso],
      ...(r.recargo ? [[`Recargo legal art. 168 (${p.recargo} %)`, r.recargo]] : []),
      ...(r.afc ? [["Imputación aporte empleador AFC (art. 13 Ley 19.728)", -r.afc]] : []),
      [`Feriado proporcional (${p.vacDias} días hábiles → ${r.corridos} corridos)`, r.vacaciones],
      [`Remuneración proporcional del mes (${p.diasMes} días)`, r.rem_mes],
    ];
    return `
      <div class="tarjetas">
        <div class="tarjeta"><span>Antigüedad computable</span><strong>${r.anos.computables} año${r.anos.computables === 1 ? "" : "s"}</strong></div>
        <div class="tarjeta"><span>Base indemnización (tope 90 UF)</span><strong>$${clp(r.baseTope)}</strong></div>
        <div class="tarjeta"><span>Feriado (${r.corridos} corridos)</span><strong>$${clp(r.vacaciones)}</strong></div>
        <div class="tarjeta"><span>Total Finiquito</span><strong>$${clp(r.total)}</strong></div>
      </div>

      <section class="caja">
        <h2>Detalle del finiquito simulado</h2>
        <div class="tabla">
          <table>
            <thead><tr><th>Concepto</th><th class="num">Monto ($)</th></tr></thead>
            <tbody>
              ${filas.map(([glosa, val]) => `<tr><td>${esc(glosa)}</td><td class="num ${val < 0 ? "neg" : ""}">${val < 0 ? "−$" + clp(-val) : "$" + clp(val)}</td></tr>`).join("")}
            </tbody>
            <tfoot>
              <tr class="total"><td>TOTAL LÍQUIDO A PAGAR EN FINIQUITO</td><td class="num">$${clp(r.total)}</td></tr>
            </tfoot>
          </table>
        </div>
        <div class="sim-nota-legal">
          Base feriado proporcional: <strong>$${clp(r.baseFeriado)}</strong> (excluye colación y movilización, art. 71 CT).
          La conversión de ${p.vacDias} días hábiles desde el día siguiente al término (${fmtFecha(p.fechaTermino)}) equivale exactamente a <strong>${r.corridos} días corridos</strong> considerando sábados inhábiles y feriados legales de Chile.
        </div>
      </section>`;
  }

  function vistaLabFiniquito() {
    const p = escState.fin;
    return `
      <div class="sim-lab">
        <div class="sim-controles">
          <h2>Condiciones del término</h2>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Fecha ingreso</span><input type="date" value="${p.fechaIngreso}" data-esc="fin.fechaIngreso"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Fecha término</span><input type="date" value="${p.fechaTermino}" data-esc="fin.fechaTermino"></label>
          </div>
          <label class="sim-campo"><span class="sim-campo-cab">Causal de término</span>
            <select data-esc="fin.causal">
              <option value="necesidades" ${p.causal === "necesidades" ? "selected" : ""}>Art. 161 inc. 1 · Necesidades de la empresa</option>
              <option value="desahucio" ${p.causal === "desahucio" ? "selected" : ""}>Art. 161 inc. 2 · Desahucio escrito</option>
              <option value="renuncia" ${p.causal === "renuncia" ? "selected" : ""}>Art. 159 N° 2 · Renuncia voluntaria</option>
              <option value="mutuo" ${p.causal === "mutuo" ? "selected" : ""}>Art. 159 N° 1 · Mutuo acuerdo</option>
              <option value="incumplimiento" ${p.causal === "incumplimiento" ? "selected" : ""}>Art. 160 · Sin derecho a indemnización</option>
            </select>
          </label>
          <div class="sim-campo">
            <div class="sim-campo-cab"><span>Sueldo base</span><strong id="lbl-fin-sueldoBase">$${clp(p.sueldoBase)}</strong></div>
            <input type="range" min="500000" max="5000000" step="50000" value="${p.sueldoBase}" data-esc="fin.sueldoBase">
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Gratificación</span>
              <select data-esc="fin.gratificacion">
                <option value="legal" ${p.gratificacion === "legal" ? "selected" : ""}>Legal (25 % tope)</option>
                <option value="ninguna" ${p.gratificacion === "ninguna" ? "selected" : ""}>Sin gratificación</option>
              </select>
            </label>
            <label class="sim-campo"><span class="sim-campo-cab">Valor UF ($)</span><input type="number" min="30000" step="100" value="${p.uf}" data-esc="fin.uf"></label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Vacaciones (días háb.)</span><input type="number" min="0" max="60" step="0.5" value="${p.vacDias}" data-esc="fin.vacDias"></label>
            <label class="sim-campo"><span class="sim-campo-cab">Días trab. mes</span><input type="number" min="0" max="30" value="${p.diasMes}" data-esc="fin.diasMes"></label>
          </div>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Recargo art. 168</span>
              <select data-esc="fin.recargo">
                ${[0, 30, 50, 80, 100].map((r) => `<option value="${r}" ${r === p.recargo ? "selected" : ""}>${r} %</option>`).join("")}
              </select>
            </label>
            <label class="sim-campo"><span class="sim-campo-cab">Imputación AFC ($)</span><input type="number" min="0" step="50000" value="${p.afcImputable}" data-esc="fin.afcImputable"></label>
          </div>
          <label class="chk"><input type="checkbox" ${p.avisoDado ? "checked" : ""} data-esc="fin.avisoDado"> Aviso previo dado con 30 días de anticipación</label>
        </div>
        <div class="sim-resultados" id="sim-esc-resultados">${renderFiniquitoResultados()}</div>
      </div>`;
  }

  /* -------------------- Vistas y acciones públicas -------------------- */
  function vistaEscenarios() {
    const tabs = [
      ["regimenes", "1. Regímenes (14 D3 vs 14 D8 vs 14 A)"],
      ["f29", "2. IVA y Formulario 29"],
      ["rem", "3. Costo Empresa y Ley 21.735"],
      ["fin", "4. Finiquito e Indemnización"],
    ];
    const cuerpo = {
      regimenes: vistaLabRegimenes,
      f29: vistaLabF29,
      rem: vistaLabRemuneraciones,
      fin: vistaLabFiniquito,
    }[escState.tab]();

    return `
      ${cabecera("Simulador de Escenarios («Qué pasa si»)", "Prueba decisiones tributarias y laborales en tiempo real sin tocar tu contabilidad")}
      <div class="sim-tabs" role="tablist">
        ${tabs.map(([k, t]) => `<button type="button" class="sim-tab" role="tab" aria-selected="${escState.tab === k}" data-sim-tab="${k}">${t}</button>`).join("")}
      </div>
      ${cuerpo}`;
  }

  function actualizarCampo(path, el) {
    const [grupo, campo] = path.split(".");
    const obj = escState[grupo];
    if (!obj) return;
    if (el.type === "checkbox") obj[campo] = el.checked;
    else if (el.type === "date" || el.type === "month" || (el.tagName === "SELECT" && isNaN(Number(el.value)))) obj[campo] = el.value;
    else obj[campo] = Number(el.value);

    // Actualizar etiqueta del slider si existe
    const lbl = document.getElementById(`lbl-${grupo}-${campo}`);
    if (lbl) {
      if (campo === "anio") lbl.textContent = `${obj.anio} (${String(REGIMENES_RENTA.d3[1](obj.anio)).replace(".", ",")} %)`;
      else if (campo === "incentivoPct" || campo === "tasaGC") lbl.textContent = `${String(obj[campo]).replace(".", ",")} %`;
      else if (campo === "jornada") lbl.textContent = `${obj.jornada} hrs${obj.jornada <= 30 ? " (parcial)" : ""}`;
      else lbl.textContent = `$${clp(obj[campo])}`;
    }

    const cont = document.getElementById("sim-esc-resultados");
    if (cont) {
      cont.innerHTML = {
        regimenes: renderRegimenesResultados,
        f29: renderF29Resultados,
        rem: renderRemResultados,
        fin: renderFiniquitoResultados,
      }[escState.tab]();
    }
  }

  function cargarDesdeEmpresaRegimenes() {
    const e = empresa();
    if (!e) return;
    const anio = e.ejercicio || 2026;
    const er = estadoResultadosEmp(`${anio}-01-01`, `${anio}-12-31`);
    const multas = esSimplificada()
      ? S.caja.filter((m) => m.fecha.startsWith(String(anio)) && /multa|rechazado/i.test(m.categoria)).reduce((s, m) => s + (m.monto || 0), 0)
      : S.cuentas.filter((c) => c.imputable && /multa/i.test(c.nombre)).reduce((s, c) => s + Math.max(0, saldoNatural(c.tipo, ...(() => {
          const x = saldosPeriodo(`${anio}-01-01`, `${anio}-12-31`).cuentas.find((q) => q.cuenta.id === c.id);
          return x ? [x.debe, x.haber] : [0, 0];
        })())), 0);
    const afAnio = S.activos.filter((a) => String(a.fecha_adq).startsWith(String(anio))).reduce((s, a) => s + (a.costo || 0), 0);
    escState.reg.anio = anio;
    escState.reg.ingresos = Math.max(0, er.ingresos?.total || 0);
    escState.reg.egresos = Math.max(0, (er.gastos?.total || 0) - multas);
    escState.reg.multas = multas;
    escState.reg.activoFijo = afAnio;
    render();
    aviso(`Cifras cargadas desde ${e.razon_social} (${anio}).`);
  }

  function cargarDesdeEmpresaF29() {
    if (!S.rcv.length) return aviso("La empresa activa no tiene documentos en el RCV.");
    const periodos = [...new Set(S.rcv.map((d) => d.periodo))].sort();
    const ult = periodos[periodos.length - 1];
    const docs = S.rcv.filter((d) => d.periodo === ult);
    const vtas = docs.filter((d) => d.registro === "VENTA");
    const cmps = docs.filter((d) => d.registro === "COMPRA");
    const signo = (d) => ([60, 61, 112].includes(+d.tipo_doc) ? -1 : 1);
    escState.f29.ventasNetas = Math.max(0, vtas.reduce((s, d) => s + signo(d) * (d.neto || 0), 0));
    escState.f29.ventasExentas = Math.max(0, vtas.reduce((s, d) => s + signo(d) * (d.exento || 0), 0));
    escState.f29.comprasNetas = Math.max(0, cmps.reduce((s, d) => s + signo(d) * (d.neto || 0), 0));
    escState.f29.tasaPpm = empresa()?.tasa_ppm ?? 0.125;
    render();
    aviso(`Cifras del RCV ${ult} cargadas al simulador F29.`);
  }

  window.SimEscenarios = {
    state: escState,
    vistaEscenarios,
    actualizarCampo,
    cargarDesdeEmpresaRegimenes,
    cargarDesdeEmpresaF29,
    calcularComparadorRegimenes,
    calcularSimF29,
    calcularSimRem,
  };
})();
