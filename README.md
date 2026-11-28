# Simulador Contable Chile

Aplicación web estática e interactiva construida a partir del motor de **Contabilidad Completa (Chile)** (`v2.11.1`). Funciona íntegramente en el navegador —sin servidor ni dependencias externas— guardando los datos localmente en `IndexedDB` (con respaldo automático a `localStorage`), lista para abrir localmente o publicar en **GitHub Pages**.

## ¿Qué incluye?

### 1. Entorno Sandbox Completo (3 empresas ficticias precargadas)
Incluye todos los módulos de **Contabilidad Completa** y **Contabilidad Simplificada** con exportación directa a **PDF, Excel, CSV, Previred TXT, LRE y JSON**:

- **Comercializadora Andina Ltda.** — Contabilidad **Completa**, Régimen **Pro Pyme General (14 D N° 3)**: asiento de apertura, asientos mensuales, RCV enero–marzo (marzo pendiente de centralizar), F29 declarados, 2 activos fijos con depreciación mensual, 2 trabajadores con liquidaciones, socio, honorarios y renta anual.
- **Café del Sur SpA** — Contabilidad **Simplificada**, Régimen **Pro Pyme Transparente (14 D N° 8)**: Libro de Caja SII (Res. Ex. N° 14 y 31), Control Anual, F29 pagado en líneas, trabajador con jornada parcial (30 hrs) y atribución de base a socios (DJ 1947).
- **Ingeniería Austral S.A.** — Contabilidad **Completa**, Régimen **General Semi Integrado (14 A)**: depreciación acelerada, gastos rechazados (art. 21), ejecutiva sobre tope imponible con Isapre en UF y APV régimen B, y registros RAI/DDAN/SAC.
- **Empresas en blanco y reinicio rápido**: botón para crear empresas limpias de práctica y botón **Restaurar demo** para volver al estado inicial en un clic.

### 2. Casos Prácticos Guiados (10 ejercicios con corrección automática)
Cada caso crea su propia empresa aislada y valida tus registros en tiempo real contra el motor contable (asientos, Balance General, Estado de Resultados, RCV, F29, Libro de Caja, Remuneraciones, Finiquitos, Activo Fijo y Renta F22):

- **Nivel 1 · Fundamentos**: Inicio de actividades y apertura · Ciclo comercial con IVA y costo de ventas · Boleta de honorarios (15,25 % año 2026) y código 151 del F29.
- **Nivel 2 · Operación Mensual**: Centralización de RCV con Nota de Crédito y Borrador F29 · Libro de Caja (14 D N° 8) flujo vs base imponible · Cierre de ejercicio y apertura 2027.
- **Nivel 3 · Gestión Laboral y Activo Fijo**: Liquidación de sueldo con Reforma de Pensiones Ley 21.735 · Finiquito por necesidades de la empresa (art. 161-1) · Alta de activo fijo y depreciación mensual.
- **Nivel 4 · Operación Renta**: Renta Líquida Imponible 14 D N° 3, gasto rechazado e incentivo al ahorro (art. 14 letra E).

### 3. Simulador de Escenarios («Qué pasa si»)
Cuatro laboratorios en tiempo real (que además pueden importar las cifras de tu empresa activa sin modificarla):
1. **Comparador de Regímenes Tributarios (14 D N° 3 vs 14 D N° 8 vs 14 A)** — compara RLI, IDPC 2025–2029, incentivo 14 E, depreciación instantánea vs lineal, art. 21 y carga combinada empresa + socios.
2. **Simulador de IVA y Formulario 29** — códigos 538, 520, 504 (reajuste UTM), 537, 89, 77, 563, 62, 151, 48 y 91.
3. **Simulador de Costo Empresa y Ley 21.735** — calcula liquidación y proyecta el alza escalonada del aporte empleador de 2025 a 2033 (incluyendo la integración del SIS desde agosto 2026).
4. **Simulador de Finiquito e Indemnización** — causales del Código del Trabajo, tope 90 UF, recargos art. 168, imputación AFC y conversión exacta de feriado proporcional de días hábiles a corridos.

## Cómo usar

### En local
Abre `index.html` directamente en Chrome, Edge, Firefox o Safari (o sirve la carpeta con cualquier servidor estático como `python3 -m http.server 8080`).

### Publicación en GitHub Pages
1. Ve a **Settings → Pages** en el repositorio de GitHub.
2. En **Source**, selecciona **Deploy from a branch**, rama `main` y carpeta `/ (root)`.
3. Guarda: el simulador quedará publicado en `https://<usuario>.github.io/SIMULADOR-CONTABLE/`.

## Estructura del proyecto

- `index.html` — Motor completo de Contabilidad Completa adaptado a persistencia en navegador (`IndexedDB` / `localStorage`) y descargas nativas.
- `simulador/simulador.css` — Estilos del simulador integrados con las variables de tema y confort visual del motor.
- `simulador/datos_demo.js` — Generador de las 3 empresas ficticias cuadradas y empresas de práctica en blanco.
- `simulador/casos.js` — Catálogo de 10 casos prácticos con validación automática contra el motor contable.
- `simulador/escenarios.js` — Los 4 laboratorios interactivos «Qué pasa si».
- `simulador/motor.js` — Controlador del Centro del Simulador, HUD de seguimiento y eventos.
- `tests/` — Análisis estático (`npm run lint`) y pruebas end-to-end en Chromium (`npm test`).

## Pruebas automáticas

```bash
cd tests
PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 npm install
npm run lint
npm test
```
