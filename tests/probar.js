/* Pruebas end-to-end del Simulador Contable Chile en Chromium headless.
   Uso: cd tests && npm install && npm test */
const path = require("path");
const fs = require("fs");
const http = require("http");
const { chromium } = require("playwright-core");

const ROOT = path.resolve(__dirname, "..");
const espera = (ms = 120) => new Promise((r) => setTimeout(r, ms));

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
};

function iniciarServidor() {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      const urlPath = (req.url || "/").split("?")[0];
      const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
      const file = path.join(ROOT, rel);
      if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(file);
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => ok({ srv, port: srv.address().port }));
  });
}

function buscarNavegador() {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  for (const p of ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

let pasaron = 0;
let fallos = 0;
function ok(nombre, cond, detalle = "") {
  if (cond) {
    pasaron++;
    console.log(`  ✔ ${nombre}`);
  } else {
    fallos++;
    console.log(`  ✘ ${nombre} ${detalle}`);
  }
}

(async () => {
  const { srv, port } = await iniciarServidor();
  const browser = await chromium.launch({ executablePath: buscarNavegador(), args: ["--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errores = [];
  page.on("pageerror", (e) => errores.push("pageerror: " + e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !/Failed to load resource|net::|ERR_/.test(m.text())) {
      errores.push("console: " + m.text());
    }
  });
  await page.route("**/fonts.googleapis.com/**", (r) => r.abort());
  await page.route("**/fonts.gstatic.com/**", (r) => r.abort());

  try {
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForFunction(() => typeof S !== "undefined" && S.almacen && S.empresas.length >= 3 && !S.cargandoAsientos);
    await espera(150);

    console.log("1. Arranque, persistencia y 3 empresas demo precargadas");
    const init = await page.evaluate(() => ({
      vista: S.vista,
      empresas: S.empresas.map((e) => ({ id: e.id, razon: e.razon_social, tipo: e.tipo_contabilidad, rutOk: rutValido(e.rut) })),
      modoBd: S.almacen.modoPersistencia,
      descargas: !!S.descargas,
      titulo: document.querySelector("h1")?.textContent || "",
    }));
    ok("abre en el Centro del Simulador (sim-hub)", init.vista === "sim-hub" && /Simulador Contable/.test(init.titulo), JSON.stringify(init));
    ok("precarga las 3 empresas demo con RUTs válidos", init.empresas.length === 3 && init.empresas.every((e) => e.rutOk), JSON.stringify(init.empresas));
    ok("descargas nativas del navegador activadas", init.descargas);
    ok("persistencia en navegador activa (IndexedDB o localStorage)", ["IndexedDB", "localStorage"].includes(init.modoBd), init.modoBd);

    console.log("2. Integridad contable de las 3 empresas demo");
    const demos = await page.evaluate(async () => {
      const out = {};
      for (const id of ["demo_andina", "demo_cafe", "demo_austral"]) {
        cambiarEmpresa(id);
        await new Promise((r) => setTimeout(r, 120));
        const e = empresa();
        if (e.tipo_contabilidad === "completa") {
          const bg = balanceGeneral("2026-12-31");
          const er = estadoResultados("2026-01-01", "2026-12-31");
          const b8 = balanceOcho("2026-01-01", "2026-12-31");
          out[id] = {
            tipo: "completa",
            asientos: S.lista.length,
            cuadra: bg.activo.total > 0 && bg.activo.total === bg.totalPasivoPatrimonio,
            activo: bg.activo.total,
            resultado: er.resultado,
            b8Ok: b8.iguales.debitos === b8.iguales.creditos && b8.iguales.activo === b8.iguales.pasivo,
            rcv: S.rcv.length,
            activos: S.activos.length,
            trabajadores: S.trabajadores.length,
          };
        } else {
          const M1 = modeloLibroCaja(2026, "01");
          const M2 = modeloLibroCaja(2026, "02");
          out[id] = {
            tipo: "simplificada",
            movs: S.caja.length,
            saldoEne: M1.totales.saldo,
            saldoFeb: M2.totales.saldo,
            trabajadores: S.trabajadores.length,
          };
        }
      }
      return out;
    });
    ok("Comercializadora Andina cuadra Balance General y Balance 8 col.", demos.demo_andina.cuadra && demos.demo_andina.b8Ok && demos.demo_andina.asientos >= 15, JSON.stringify(demos.demo_andina));
    ok("Comercializadora Andina tiene RCV, activos fijos y trabajadores", demos.demo_andina.rcv >= 15 && demos.demo_andina.activos === 2 && demos.demo_andina.trabajadores === 2);
    ok("Café del Sur (simplificada) tiene Libro de Caja con saldos positivos y barista", demos.demo_cafe.movs >= 10 && demos.demo_cafe.saldoEne > 0 && demos.demo_cafe.saldoFeb > 0 && demos.demo_cafe.trabajadores === 1, JSON.stringify(demos.demo_cafe));
    ok("Ingeniería Austral (14 A) cuadra Balance General y 8 col.", demos.demo_austral.cuadra && demos.demo_austral.b8Ok && demos.demo_austral.activos === 2 && demos.demo_austral.trabajadores === 1, JSON.stringify(demos.demo_austral));

    console.log("3. Navegación por todos los módulos de Contabilidad Completa y Simplificada");
    const vistasCompleta = ["inicio", "asientos", "cuentas", "rcv", "f29", "sueldos", "honorarios", "rrhh", "activos", "diario", "mayor", "ocho", "resultados", "general", "renta", "dj", "resumen", "revisor", "cotizador", "apariencia", "empresas"];
    await page.evaluate(() => { cambiarEmpresa("demo_andina"); });
    await espera(120);
    for (const v of vistasCompleta) {
      const len = await page.evaluate((vista) => { ir(vista); return (document.querySelector("#main")?.textContent || "").trim().length; }, v);
      ok(`vista completa «${v}» renderiza sin errores`, len > 80, `len=${len}`);
    }
    await page.evaluate(() => { cambiarEmpresa("demo_cafe"); });
    await espera(120);
    for (const v of ["inicio", "caja", "f29", "rrhh", "renta", "resumen"]) {
      const len = await page.evaluate((vista) => { ir(vista); return (document.querySelector("#main")?.textContent || "").trim().length; }, v);
      ok(`vista simplificada «${v}» renderiza sin errores`, len > 80, `len=${len}`);
    }

    console.log("4. Persistencia local al recargar el navegador");
    await page.evaluate(async () => {
      await window.SimDatosDemo.crearEmpresaBlanco({ razon: "Empresa Persistencia Test SpA" });
    });
    await espera(200);
    await page.reload();
    await page.waitForFunction(() => typeof S !== "undefined" && S.almacen && S.empresas.length >= 4);
    const pers = await page.evaluate(() => S.empresas.some((e) => e.razon_social === "Empresa Persistencia Test SpA"));
    ok("los datos creados persisten tras recargar la página (IndexedDB)", pers);

    console.log("5. Casos Prácticos Guiados y validación automática");
    await page.evaluate(() => ir("sim-casos"));
    await espera(80);
    const nCasos = await page.evaluate(() => window.SimCasos.CASOS.length);
    ok("catálogo tiene los 10 casos prácticos", nCasos === 10, `n=${nCasos}`);

    // Resolver Caso 1 end-to-end
    await page.evaluate(() => window.Simulador.iniciarCaso("caso_01", true));
    await espera(200);
    const evAntes = await page.evaluate(() => window.Simulador.evaluarCaso(window.SimCasos.obtenerCaso("caso_01")));
    ok("Caso 1 parte con 0/3 pasos cumplidos", evAntes && evAntes.okCount === 0 && evAntes.total === 3, JSON.stringify(evAntes));

    await page.evaluate(async () => {
      const cta = (cod) => S.cuentas.find((c) => c.codigo === cod).id;
      await BD.setAsiento("caso_01", "sol_1", {
        fecha: "2026-01-02", glosa: "Apertura", apertura: true, cierre: false, creado: 1,
        lineas: [{ cuenta: cta("1.1.01"), debe: 2000000, haber: 0 }, { cuenta: cta("1.1.02"), debe: 8000000, haber: 0 }, { cuenta: cta("3.1.01"), debe: 0, haber: 10000000 }],
      });
      await BD.setAsiento("caso_01", "sol_2", {
        fecha: "2026-01-10", glosa: "Compra muebles", apertura: false, cierre: false, creado: 2,
        lineas: [{ cuenta: cta("1.2.05"), debe: 1000000, haber: 0 }, { cuenta: cta("1.1.09"), debe: 190000, haber: 0 }, { cuenta: cta("1.1.02"), debe: 0, haber: 1190000 }],
      });
    });
    await espera(150);
    const evDespues = await page.evaluate(() => window.Simulador.evaluarCaso(window.SimCasos.obtenerCaso("caso_01")));
    ok("Caso 1 valida 3/3 al registrar los asientos correctos", evDespues && evDespues.completo && evDespues.okCount === 3, JSON.stringify(evDespues));

    // Resolver Caso 5 (Libro de Caja simplificada)
    await page.evaluate(() => window.Simulador.iniciarCaso("caso_05", true));
    await espera(200);
    await page.evaluate(async () => {
      await S.almacen.set("empresas/caso_05/caja/m1", { fecha: "2026-01-15", tipo: 1, categoria: "Ventas", doc_tipo: "Factura", doc_num: "1", rut: empresa().rut, glosa: "Venta", neto: 2000000, exento: 0, iva: 380000, retencion: 0, monto: 2380000, base: 2000000, orden: 1 });
      await S.almacen.set("empresas/caso_05/caja/m2", { fecha: "2026-01-20", tipo: 2, categoria: "Compras y gastos", doc_tipo: "Factura", doc_num: "2", rut: "76.111.222-3", glosa: "Compra", neto: 800000, exento: 0, iva: 152000, retencion: 0, monto: 952000, base: 800000, orden: 2 });
      await S.almacen.set("empresas/caso_05/caja/m3", { fecha: "2026-01-25", tipo: 2, categoria: "Arriendo", doc_tipo: "Contrato u otro", doc_num: "3", rut: "11.222.333-4", glosa: "Arriendo", neto: 400000, exento: 0, iva: 0, retencion: 0, monto: 400000, base: 400000, orden: 3 });
    });
    await espera(150);
    const evC5 = await page.evaluate(() => window.Simulador.evaluarCaso(window.SimCasos.obtenerCaso("caso_05")));
    ok("Caso 5 (Libro de Caja 14 D8) valida 4/4 con saldo $2.028.000 y base $800.000", evC5 && evC5.completo && evC5.okCount === 4, JSON.stringify(evC5));

    // Verificar que los 10 casos se preparan sin error
    for (const cid of ["caso_02", "caso_03", "caso_04", "caso_06", "caso_07", "caso_08", "caso_09", "caso_10"]) {
      await page.evaluate((id) => window.Simulador.iniciarCaso(id, true), cid);
      await espera(150);
      const ev = await page.evaluate((id) => window.Simulador.evaluarCaso(window.SimCasos.obtenerCaso(id)), cid);
      ok(`Caso «${cid}» prepara su entorno aislado y evalúa sin errores`, !!ev && ev.total >= 2, JSON.stringify(ev));
    }

    console.log("6. Simulador de Escenarios («Qué pasa si»)");
    await page.evaluate(() => { window.Simulador.salirCaso(); cambiarEmpresa("demo_andina"); ir("sim-escenarios"); });
    await espera(120);
    for (const tab of ["regimenes", "f29", "rem", "fin"]) {
      await page.click(`[data-sim-tab="${tab}"]`);
      await espera(80);
      const txt = await page.textContent("#sim-esc-resultados");
      ok(`laboratorio «${tab}» renderiza resultados`, (txt || "").length > 150, `len=${(txt || "").length}`);
    }
    const escCalc = await page.evaluate(() => {
      const reg = window.SimEscenarios.calcularComparadorRegimenes({ anio: 2026, ingresos: 60000000, egresos: 35000000, activoFijo: 5000000, multas: 0, retiros: 10000000, incentivoPct: 50, ppm: 500000, tasaGC: 13.5, socios: 2 });
      const f29 = window.SimEscenarios.calcularSimF29({ ventasNetas: 10000000, ventasExentas: 0, comprasNetas: 6000000, comprasSinCredito: 0, remanenteAnt: 0, utmAnt: 69611, utmAct: 69889, tasaPpm: 0.125, honorariosBruto: 1000000, tasaHon: 15.25, impUnico: 0, anticipoIva: 0 });
      const rem26 = window.SimEscenarios.calcularSimRem({ periodo: "2026-09", sueldoBase: 1000000, jornada: 42, tipoContrato: "indefinido", gratificacion: "legal", colacion: 50000, movilizacion: 30000, afp: "Habitat", salud: "fonasa", planUf: 0, uf: 40120, cargas: 0, apvMonto: 0, apvRegimen: "B", horasExtra: 0, mutualTasa: 0.93 });
      return {
        regCount: reg.lista.length,
        d8Idpc: reg.lista.find((x) => x.clave === "d8").idpc,
        f29Iva: f29.ivaDet,
        f29Total: f29.totalPagar,
        remCal2033: rem26.calendario[rem26.calendario.length - 1].reforma,
      };
    });
    ok("Comparador de regímenes calcula 3 regímenes y 14 D8 tiene IDPC $0", escCalc.regCount === 3 && escCalc.d8Idpc === 0, JSON.stringify(escCalc));
    ok("Simulador F29 calcula IVA $760.000 y Total $925.000 exactos", escCalc.f29Iva === 760000 && escCalc.f29Total === 925000, JSON.stringify(escCalc));
    ok("Simulador Ley 21.735 proyecta 8,5 % en 2033", escCalc.remCal2033 === 8.5, JSON.stringify(escCalc));

    console.log("7. Restaurar datos demo");
    await page.evaluate(() => window.Simulador.restaurarTodo());
    await espera(250);
    const trasReset = await page.evaluate(() => ({
      n: S.empresas.length,
      ids: S.empresas.map((e) => e.id).sort(),
      vista: S.vista,
    }));
    ok("Restaurar demo deja exactamente las 3 empresas demo limpias", trasReset.n === 3 && JSON.stringify(trasReset.ids) === JSON.stringify(["demo_andina", "demo_austral", "demo_cafe"]), JSON.stringify(trasReset));

    ok("cero errores de JavaScript / consola durante toda la sesión", errores.length === 0, errores.join(" | "));
  } finally {
    await browser.close();
    srv.close();
  }

  console.log(`\nResultado: ${pasaron} pruebas pasaron, ${fallos} fallaron.`);
  process.exit(fallos ? 1 : 0);
})();
