# STOCKPULSE React migration

This is the new React + TypeScript application workspace. The classic production prototype remains at `../stockpulse` while modules are migrated, so the existing Vercel project and operational flows are not replaced prematurely.

## Stack
- React 18 + TypeScript
- Vite
- Tailwind CSS
- Framer Motion
- Lucide React

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Migration contract
1. Keep the classic app available until each module has a tested React equivalent.
2. Migrate one module at a time, preserving data models, local persistence, validations and user workflows.
3. Do not label demo data as live operational data.
4. Switch the existing Vercel project root only after feature parity and build verification.
5. The React workspace contains the migrated read-only modules documented below; no module is considered feature-complete until its write workflows and regression checks are ported.


## Estado real de la migración (7 de diciembre de 2026)

- **Centro de mando:** interfaz React funcional con filtros, selección de señales y lectura de métricas.
- **Puente de datos:** lee el almacenamiento local heredado `stockpulse_demo_v1` en el mismo navegador/origen. Actualiza la vista periódicamente.
- **Radar de inventario:** lectura de existencias y cobertura, con ajuste manual de stock que registra el movimiento y el motivo en el almacenamiento local.
- **Proveedores:** vista React de lectura con fiabilidad, plazo, volumen de pedidos y retrasos registrados.
- **Centro de compras:** vista React de lectura con pedidos, unidades recibidas/pendientes y detección de pedidos vencidos.
- **Plan de compra:** cálculo orientativo de reposición por consumo, plazo, stock y entradas pendientes; no emite órdenes.
- **Escritura local parcial:** el Radar de inventario permite ajustar existencias y registrar el movimiento en el historial local. No hay sincronización cloud ni multiusuario.
- **Automatizaciones:** cola de tareas e historial de ejecuciones en lectura local; todavía no permite ejecutar análisis, cambiar reglas ni gestionar tareas desde React.
- **Ventas:** panel e histórico comercial en lectura local; alta, edición y cancelación siguen en la aplicación clásica.
- **Insights:** indicadores económicos y operativos calculados con los registros locales; no es contabilidad ni previsión validada.
- **Data Desk:** revisión básica de calidad de datos, libro de movimientos y exportación CSV de los últimos 200 movimientos.
- **Pendiente:** alta y edición completa de productos, recepciones, generación y modificación de pedidos, operaciones de ventas, gestión activa de automatizaciones, simulador, Demand Intelligence y SaaS/conexiones.
- **Persistencia:** el puente usa localStorage. No representa una conexión cloud, multiusuario, Supabase ni ERP.
- **Despliegue:** esta carpeta no se ha establecido todavía como raíz del proyecto Vercel existente.

La migración se considera completa por módulo únicamente cuando la vista React conserva sus reglas, validaciones, operaciones de escritura, persistencia, estados de error y pruebas de regresión. Una pantalla visual no cuenta como paridad funcional.
