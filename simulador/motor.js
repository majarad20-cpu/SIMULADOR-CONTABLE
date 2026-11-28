"use strict";
/* Controlador principal del Simulador Contable Chile:
   - Seeding automático de empresas demo y reinicio seguro del sandbox
   - Centro del Simulador (Hub), catálogo de casos prácticos y HUD persistente de verificación en vivo
   - Integración de eventos con Escenarios y arranque de Contabilidad Completa */

(function () {
  const { DEMO_META, cargarDatosDemo, crearEmpresaBlanco } = window.SimDatosDemo;
  const { CASOS, obtenerCaso } = window.SimCasos;

  const estado = {
    casoActivo: recuerdo("casoActivo", null),
    hudColapsado: false,
    pistasAbiertas: 0,
    verSolucion: false,
    filtroNivel: "todos",
    completados: recuerdo("completados", {}),
    confirmarReset: false,
    modalBlanco: false,
  };

  function guardarProgreso() {
    recordar("casoActivo", estado.casoActivo);
    recordar("completados", estado.completados);
  }

  function evaluarCaso(caso) {
    if (!caso || S.eid !== caso.id || S.cargandoAsientos) return null;
    const resultados = caso.pasos.map((p) => {
      try {
        return { ...p, ...p.verificar() };
      } catch (e) {
        return { ...p, ok: false, detalle: "Pendiente de datos en el módulo." };
      }
    });
    const okCount = resultados.filter((r) => r.ok).length;
    const total = resultados.length;
    const completo = total > 0 && okCount === total;
    if (completo && !estado.completados[caso.id]) {
      estado.completados[caso.id] = { fecha: new Date().toISOString(), pasos: total };
      guardarProgreso();
    }
    return { resultados, okCount, total, pct: Math.round((okCount / total) * 100), completo };
  }

  async function asegurarDatosIniciales() {
    const existentes = await S.almacen.leerCol("empresas");
    if (!existentes.length) {
      await cargarDatosDemo();
      recordar("empresa", "demo_andina");
    }
  }

  async function restaurarTodo() {
    await ocupado(async () => {
      estado.casoActivo = null;
      estado.confirmarReset = false;
      estado.pistasAbiertas = 0;
      estado.verSolucion = false;
      guardarProgreso();
      await S.almacen.limpiarTodo();
      await cargarDatosDemo();
      S.eid = null;
      cambiarEmpresa("demo_andina");
      ir("sim-hub");
      aviso("Simulador restaurado con las 3 empresas de demostración frescas.");
    }, "No se pudo restaurar el simulador");
  }

  async function iniciarCaso(casoId, reiniciar = false) {
    const caso = obtenerCaso(casoId);
    if (!caso) return;
    await ocupado(async () => {
      const existe = S.empresas.some((e) => e.id === caso.id);
      if (!existe || reiniciar) {
        await caso.preparar();
      }
      estado.casoActivo = caso.id;
      estado.hudColapsado = false;
      estado.pistasAbiertas = 0;
      estado.verSolucion = false;
      guardarProgreso();
      S.eid = null;
      cambiarEmpresa(caso.id);
      const primerDestino = caso.pasos[0]?.ir || "inicio";
      ir(primerDestino);
      aviso(reiniciar ? `Caso reiniciado: ${caso.titulo}` : `Caso activo: ${caso.titulo}`);
    }, "No se pudo iniciar el caso práctico");
  }

  function salirCaso() {
    estado.casoActivo = null;
    estado.pistasAbiertas = 0;
    estado.verSolucion = false;
    guardarProgreso();
    render();
    aviso("Saliste del modo guiado. La empresa de práctica queda guardada si deseas volver.");
  }

  function verificarCasoActivo() {
    const caso = obtenerCaso(estado.casoActivo);
    if (!caso) return;
    if (S.eid !== caso.id) {
      cambiarEmpresa(caso.id);
      return;
    }
    const ev = evaluarCaso(caso);
    render();
    if (ev?.completo) {
      aviso(`¡Excelente! Completaste todos los pasos (${ev.okCount}/${ev.total}) de «${caso.titulo}».`);
    } else if (ev) {
      aviso(`Avance verificado: ${ev.okCount} de ${ev.total} objetivos cumplidos.`);
    }
  }

  /* -------------------- Banner persistente + HUD de caso activo -------------------- */
  function bannerHTML() {
    const e = empresa();
    const modoBd = S.almacen?.modoPersistencia || "navegador";
    const caso = estado.casoActivo ? obtenerCaso(estado.casoActivo) : null;
    const resueltos = Object.keys(estado.completados || {}).length;

    const ribbon = `
      <div class="sim-ribbon" id="sim-ribbon">
        <div class="sim-ribbon-izq">
          <span class="sim-badge">Simulador Contable</span>
          <span class="sim-ribbon-info">
            Guardado local (${esc(modoBd)}) · ${e ? `<strong>${esc(e.razon_social)}</strong> (${e.tipo_contabilidad === "simplificada" ? "Simplificada" : "Completa"})` : "Sin empresa activa"}
            · Casos: <strong>${resueltos}/${CASOS.length}</strong>
          </span>
        </div>
        <div class="sim-ribbon-acciones">
          ${S.vista !== "sim-hub" ? '<button class="btn sec" type="button" data-ir="sim-hub">Centro Simulador</button>' : ""}
          ${S.vista !== "sim-casos" ? '<button class="btn sec" type="button" data-ir="sim-casos">Casos prácticos</button>' : ""}
          ${S.vista !== "sim-escenarios" ? '<button class="btn sec" type="button" data-ir="sim-escenarios">Escenarios</button>' : ""}
          ${estado.confirmarReset
            ? `<span class="confirmar"><span>¿Restaurar empresas demo?</span>
                <button class="btn peligro" type="button" data-sim="confirmar-reset">Sí, restaurar</button>
                <button class="btn sec" type="button" data-sim="cancelar-reset">Cancelar</button></span>`
            : '<button class="btn sec" type="button" data-sim="pedir-reset" title="Vuelve a cargar las 3 empresas demo limpias">Restaurar demo</button>'}
        </div>
      </div>`;

    if (!caso) return ribbon;

    const enEmpresaCaso = S.eid === caso.id;
    const ev = enEmpresaCaso ? evaluarCaso(caso) : null;
    const pasosHtml = ev
      ? `<ul class="sim-pasos">
          ${ev.resultados.map((p) => `
            <li class="sim-paso ${p.ok ? "ok" : ""}">
              <span class="sim-paso-ico">${p.ok ? "✓" : "○"}</span>
              <div>
                <span>${esc(p.texto)}</span>
                <span class="sim-paso-det">${esc(p.detalle || "")}</span>
              </div>
              ${p.ir ? `<button class="btn sec" type="button" data-ir="${esc(p.ir)}">Ir al módulo</button>` : ""}
            </li>`).join("")}
        </ul>`
      : `<div class="aviso">Estás viendo otra empresa. <button class="btn enlace" type="button" data-sim="volver-empresa-caso">Volver a la empresa del caso</button> para evaluar tu progreso.</div>`;

    const pistasHtml = estado.pistasAbiertas > 0
      ? caso.pistas.slice(0, estado.pistasAbiertas).map((t, i) => `<div class="sim-pista-box"><strong>Pista ${i + 1}:</strong> ${esc(t)}</div>`).join("")
      : "";

    const solHtml = estado.verSolucion
      ? `<div class="sim-solucion-box"><strong>Solución contable de referencia:</strong><pre>${esc(caso.solucion)}</pre></div>`
      : "";

    const hud = `
      <section class="sim-hud" id="sim-hud" aria-label="Seguimiento del caso práctico">
        <div class="sim-hud-cab">
          <div class="sim-hud-titulo">
            <span class="sim-badge ${ev?.completo ? "ok" : "warn"}">${ev?.completo ? "Caso completado" : "Caso en curso"}</span>
            <strong>${esc(caso.titulo)}</strong>
            ${ev ? `<span class="sim-ribbon-info">(${ev.okCount}/${ev.total} pasos · ${ev.pct} %)</span>` : ""}
          </div>
          <div class="sim-ribbon-acciones">
            <button class="btn" type="button" data-sim="verificar-caso">Verificar ahora</button>
            <button class="btn sec" type="button" data-sim="toggle-hud">${estado.hudColapsado ? "Expandir guía" : "Minimizar"}</button>
            <button class="btn sec" type="button" data-sim="reiniciar-caso" data-id="${esc(caso.id)}">Reiniciar</button>
            <button class="btn sec" type="button" data-sim="salir-caso">Salir del caso</button>
          </div>
        </div>
        ${ev ? `<div class="sim-hud-barra"><i style="width:${ev.pct}%"></i></div>` : ""}
        ${estado.hudColapsado ? "" : `
          <div class="sim-hud-cuerpo">
            <div class="sim-hud-enunciado">${esc(caso.enunciado)}</div>
            ${pasosHtml}
            <div class="sim-ribbon-acciones">
              ${estado.pistasAbiertas < caso.pistas.length
                ? `<button class="btn sec" type="button" data-sim="mostrar-pista">Mostrar pista (${estado.pistasAbiertas}/${caso.pistas.length})</button>`
                : ""}
              <button class="btn sec" type="button" data-sim="toggle-solucion">${estado.verSolucion ? "Ocultar solución" : "Ver solución contable"}</button>
            </div>
            ${pistasHtml}
            ${solHtml}
          </div>`}
      </section>`;

    return ribbon + hud;
  }

  /* -------------------- Vista 1: Centro del Simulador (Hub) -------------------- */
  function vistaHub() {
    const e = empresa();
    const resueltos = Object.keys(estado.completados || {}).length;
    const sigCaso = CASOS.find((c) => !estado.completados[c.id]) || CASOS[0];
    const accesos = e
      ? (esSimplificada()
          ? [["caja", "Libro de caja"], ["rcv", "Compras y ventas (RCV)"], ["f29", "Borrador F29"], ["rrhh", "Remuneraciones"], ["renta", "Renta anual (F22)"], ["resumen", "Resumen ejecutivo"]]
          : [["nuevo", "+ Nuevo asiento"], ["asientos", "Asientos"], ["rcv", "RCV"], ["f29", "Borrador F29"], ["ocho", "Balance 8 columnas"], ["resultados", "Estado de Resultados"], ["general", "Balance General"], ["rrhh", "Remuneraciones"], ["activos", "Activo fijo"], ["renta", "Renta anual (F22)"]])
      : [];

    const modalBlancoHtml = estado.modalBlanco ? `
      <div class="sim-modal-fondo" id="sim-modal-blanco">
        <form class="sim-modal" data-sim-form="nueva-blanco">
          <h2>Crear empresa de práctica en blanco</h2>
          <p class="ayuda">Ideal para practicar desde cero con un plan de cuentas limpio sin afectar las empresas de demostración.</p>
          <label class="sim-campo"><span class="sim-campo-cab">Razón social</span><input id="sim-nb-razon" required value="Mi Empresa de Práctica SpA"></label>
          <div class="sim-campo-doble">
            <label class="sim-campo"><span class="sim-campo-cab">Tipo de contabilidad</span>
              <select id="sim-nb-tipo">
                <option value="completa">Completa (asientos y balances)</option>
                <option value="simplificada">Simplificada (Libro de caja)</option>
              </select>
            </label>
            <label class="sim-campo"><span class="sim-campo-cab">Régimen tributario</span>
              <select id="sim-nb-regimen">
                <option value="Pro Pyme general (14 D N° 3)">Pro Pyme general (14 D N° 3)</option>
                <option value="Pro Pyme transparente (14 D N° 8)">Pro Pyme transparente (14 D N° 8)</option>
                <option value="Régimen general semi integrado (14 A)">Régimen general semi integrado (14 A)</option>
              </select>
            </label>
          </div>
          <div class="acciones">
            <button class="btn" type="submit">Crear y abrir empresa</button>
            <button class="btn sec" type="button" data-sim="cerrar-blanco">Cancelar</button>
          </div>
        </form>
      </div>` : "";

    return `
      <section class="sim-hero">
        <div class="sim-hero-top">
          <div>
            <h1>Simulador Contable Chile</h1>
            <p>Entorno interactivo completo basado en el motor de <strong>Contabilidad Completa v${VERSION}</strong>. Practica con empresas ficticias precargadas, resuelve casos guiados con corrección automática y simula escenarios tributarios y laborales en tiempo real, directo en tu navegador.</p>
          </div>
          <div class="acciones">
            <button class="btn" type="button" data-ir="sim-casos">Ir a Casos Prácticos</button>
            <button class="btn sec" type="button" data-ir="sim-escenarios">Abrir Escenarios «Qué pasa si»</button>
          </div>
        </div>
        <div class="sim-kpis">
          <div class="sim-kpi"><span>Empresas en sandbox</span><strong>${S.empresas.length}</strong><small>Completa y Simplificada</small></div>
          <div class="sim-kpi"><span>Casos resueltos</span><strong>${resueltos} / ${CASOS.length}</strong><small>${Math.round((resueltos / CASOS.length) * 100)} % completado</small></div>
          <div class="sim-kpi"><span>Laboratorios What-If</span><strong>4</strong><small>14D/14A · F29 · Ley 21.735 · Finiquito</small></div>
          <div class="sim-kpi"><span>Exportación directa</span><strong>PDF · XLSX</strong><small>CSV · Previred TXT · LRE · JSON</small></div>
        </div>
      </section>

      <section class="caja">
        <div class="cabecera">
          <h2>1. Entorno Sandbox — Empresas de demostración precargadas</h2>
          <div class="acciones">
            <button class="btn sec" type="button" data-sim="abrir-blanco">+ Nueva empresa en blanco</button>
            <button class="btn sec" type="button" data-ir="empresas">Importar / Respaldar JSON</button>
          </div>
        </div>
        <div class="sim-grid">
          ${DEMO_META.map((d) => {
            const emp = S.empresas.find((x) => x.id === d.id);
            const activa = S.eid === d.id;
            return `<article class="sim-card ${activa ? "activa" : ""}">
              <div class="sim-card-cab">
                <h3>${esc(d.razon)}</h3>
                <span class="sim-badge ${activa ? "ok" : ""}">${activa ? "Activa" : esc(d.tipo)}</span>
              </div>
              <div class="sim-card-meta"><span>${esc(d.regimen)}</span>${emp ? `<span>RUT ${esc(emp.rut)}</span>` : ""}</div>
              <p class="sim-card-desc">${esc(d.resumen)}</p>
              <div class="sim-tags">${d.modulos.map((m) => `<span class="sim-tag">${esc(m)}</span>`).join("")}</div>
              <div class="sim-card-pie">
                ${emp
                  ? `<button class="btn ${activa ? "sec" : ""}" type="button" data-sim="usar-empresa" data-id="${esc(d.id)}">${activa ? "Ver resumen" : "Abrir empresa"}</button>`
                  : `<button class="btn sec" type="button" data-sim="pedir-reset">Restaurar empresa demo</button>`}
              </div>
            </article>`;
          }).join("")}
        </div>
        ${e ? `<div><p class="ayuda" style="margin-bottom:8px">Acceso rápido a los módulos de <strong>${esc(e.razon_social)}</strong></p>
          <div class="sim-accesos">${accesos.map(([v, t]) => `<button class="btn sec" type="button" data-ir="${esc(v)}">${esc(t)}</button>`).join("")}</div></div>` : ""}
      </section>

      <div class="paneles">
        <section class="caja">
          <div class="cabecera">
            <h2>2. Casos Prácticos con Corrección Automática</h2>
            <span class="sim-badge">${resueltos}/${CASOS.length}</span>
          </div>
          <p class="ayuda">10 ejercicios progresivos que crean su propia empresa aislada y validan tus asientos, RCV, F29, Libro de Caja, liquidaciones, finiquitos, activo fijo y Renta F22 contra el motor contable real.</p>
          <div class="sim-hud-enunciado">
            <strong>Siguiente sugerido:</strong> ${esc(sigCaso.titulo)}<br>
            <span class="sim-ribbon-info">${esc(sigCaso.resumen)}</span>
          </div>
          <div class="acciones">
            <button class="btn" type="button" data-sim="iniciar-caso" data-id="${esc(sigCaso.id)}">Iniciar este caso</button>
            <button class="btn sec" type="button" data-ir="sim-casos">Ver los ${CASOS.length} casos</button>
          </div>
        </section>

        <section class="caja">
          <div class="cabecera">
            <h2>3. Simulador de Escenarios («Qué pasa si»)</h2>
            <span class="sim-badge">Tiempo real</span>
          </div>
          <p class="ayuda">Compara decisiones tributarias y laborales al instante con controles deslizantes, usando la normativa chilena vigente y datos opcionales de tu empresa activa.</p>
          <div class="sim-accesos">
            <button class="btn sec" type="button" data-sim="abrir-esc" data-tab="regimenes">Comparador 14D3 / 14D8 / 14A</button>
            <button class="btn sec" type="button" data-sim="abrir-esc" data-tab="f29">Simulador IVA y F29</button>
            <button class="btn sec" type="button" data-sim="abrir-esc" data-tab="rem">Costo Empresa y Ley 21.735</button>
            <button class="btn sec" type="button" data-sim="abrir-esc" data-tab="fin">Simulador Finiquito</button>
          </div>
        </section>
      </div>
      ${modalBlancoHtml}`;
  }

  /* -------------------- Vista 2: Catálogo de Casos Prácticos -------------------- */
  function vistaCasos() {
    const resueltos = Object.keys(estado.completados || {}).length;
    const pct = Math.round((resueltos / CASOS.length) * 100);
    const filtrados = estado.filtroNivel === "todos" ? CASOS : CASOS.filter((c) => String(c.nivel) === estado.filtroNivel);

    return `
      ${cabecera("Casos Prácticos Guiados", `${resueltos} de ${CASOS.length} completados (${pct} %)`)}
      <section class="caja">
        <div class="cabecera">
          <div class="sim-filtros">
            ${[
              ["todos", `Todos (${CASOS.length})`],
              ["1", "Nivel 1 · Fundamentos"],
              ["2", "Nivel 2 · Operación Mensual"],
              ["3", "Nivel 3 · RRHH y Activo Fijo"],
              ["4", "Nivel 4 · Operación Renta"],
            ].map(([k, t]) => `<button type="button" class="sim-tab" aria-selected="${estado.filtroNivel === k}" data-sim-nivel="${k}">${t}</button>`).join("")}
          </div>
          <span class="sim-ribbon-info">Cada caso crea su propia empresa aislada sin alterar tus otros datos.</span>
        </div>
        <div class="sim-hud-barra"><i style="width:${pct}%"></i></div>
      </section>

      <div class="sim-grid">
        ${filtrados.map((c) => {
          const hecho = !!estado.completados[c.id];
          const activo = estado.casoActivo === c.id;
          const existe = S.empresas.some((x) => x.id === c.id);
          return `<article class="sim-card ${activo ? "activa" : ""}">
            <div class="sim-card-cab">
              <span class="sim-nivel n${c.nivel}">${esc(c.nivelTexto)}</span>
              ${hecho ? '<span class="sim-badge ok">✓ Completado</span>' : activo ? '<span class="sim-badge warn">En curso</span>' : `<span class="sim-tag">${esc(c.modulo)}</span>`}
            </div>
            <h3>${esc(c.titulo)}</h3>
            <p class="sim-card-desc">${esc(c.resumen)}</p>
            <div class="sim-card-meta"><span>${c.pasos.length} objetivos verificables</span><span>${c.pistas.length} pistas + solución</span></div>
            <div class="sim-card-pie">
              <button class="btn" type="button" data-sim="iniciar-caso" data-id="${esc(c.id)}">${activo ? "Continuar caso" : existe ? "Retomar caso" : "Iniciar caso"}</button>
              ${existe ? `<button class="btn sec" type="button" data-sim="reiniciar-caso" data-id="${esc(c.id)}">Reiniciar</button>` : ""}
            </div>
          </article>`;
        }).join("")}
      </div>`;
  }

  /* -------------------- Listeners del Simulador -------------------- */
  document.addEventListener("click", (ev) => {
    const tab = ev.target.closest("[data-sim-tab]");
    if (tab) {
      window.SimEscenarios.state.tab = tab.dataset.simTab;
      render();
      return;
    }
    const niv = ev.target.closest("[data-sim-nivel]");
    if (niv) {
      estado.filtroNivel = niv.dataset.simNivel;
      render();
      return;
    }
    const b = ev.target.closest("[data-sim]");
    if (!b) return;
    switch (b.dataset.sim) {
      case "pedir-reset":
        estado.confirmarReset = true;
        render();
        break;
      case "cancelar-reset":
        estado.confirmarReset = false;
        render();
        break;
      case "confirmar-reset":
        restaurarTodo();
        break;
      case "usar-empresa":
        cambiarEmpresa(b.dataset.id);
        ir("inicio");
        break;
      case "abrir-esc":
        window.SimEscenarios.state.tab = b.dataset.tab || "regimenes";
        ir("sim-escenarios");
        break;
      case "iniciar-caso":
        iniciarCaso(b.dataset.id, false);
        break;
      case "reiniciar-caso":
        iniciarCaso(b.dataset.id, true);
        break;
      case "verificar-caso":
        verificarCasoActivo();
        break;
      case "salir-caso":
        salirCaso();
        break;
      case "volver-empresa-caso":
        if (estado.casoActivo) {
          cambiarEmpresa(estado.casoActivo);
          render();
        }
        break;
      case "toggle-hud":
        estado.hudColapsado = !estado.hudColapsado;
        render();
        break;
      case "mostrar-pista": {
        const c = obtenerCaso(estado.casoActivo);
        if (c && estado.pistasAbiertas < c.pistas.length) {
          estado.pistasAbiertas++;
          render();
        }
        break;
      }
      case "toggle-solucion":
        estado.verSolucion = !estado.verSolucion;
        render();
        break;
      case "abrir-blanco":
        estado.modalBlanco = true;
        render();
        break;
      case "cerrar-blanco":
        estado.modalBlanco = false;
        render();
        break;
      case "esc-cargar-reg":
        window.SimEscenarios.cargarDesdeEmpresaRegimenes();
        break;
      case "esc-cargar-f29":
        window.SimEscenarios.cargarDesdeEmpresaF29();
        break;
    }
  });

  document.addEventListener("input", (ev) => {
    const el = ev.target.closest("[data-esc]");
    if (el) window.SimEscenarios.actualizarCampo(el.dataset.esc, el);
  });

  document.addEventListener("change", (ev) => {
    const el = ev.target.closest("[data-esc]");
    if (el) window.SimEscenarios.actualizarCampo(el.dataset.esc, el);
  });

  document.addEventListener("submit", async (ev) => {
    const form = ev.target.closest('[data-sim-form="nueva-blanco"]');
    if (!form) return;
    ev.preventDefault();
    const razon = ($("#sim-nb-razon")?.value || "").trim();
    const tipo = $("#sim-nb-tipo")?.value || "completa";
    const regimen = $("#sim-nb-regimen")?.value || "Pro Pyme general (14 D N° 3)";
    if (!razon) return aviso("Ingresa una razón social.");
    await ocupado(async () => {
      const id = await crearEmpresaBlanco({ razon, tipo, regimen });
      estado.modalBlanco = false;
      cambiarEmpresa(id);
      ir("inicio");
      aviso(`Empresa de práctica «${razon}» creada.`);
    }, "No se pudo crear la empresa de práctica");
  });

  window.Simulador = {
    estado,
    asegurarDatosIniciales,
    restaurarTodo,
    iniciarCaso,
    verificarCasoActivo,
    salirCaso,
    evaluarCaso,
    bannerHTML,
    vistaHub,
    vistaCasos,
    vistaEscenarios: () => window.SimEscenarios.vistaEscenarios(),
  };

  iniciar();
})();
