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
5. The React workspace is currently an interactive design foundation; secondary modules are migration placeholders and are not yet feature-complete.


## Estado real de la migración (7 de diciembre de 2026)

- **Centro de mando:** interfaz React funcional con filtros, selección de señales y lectura de métricas.
- **Puente de datos:** lee el almacenamiento local heredado `stockpulse_demo_v1` en el mismo navegador/origen. Actualiza la vista periódicamente.
- **Radar de inventario:** vista React de lectura con existencias, entrantes, consumo, plazo, cobertura, alertas y valoración orientativa.
- **Proveedores:** vista React de lectura con fiabilidad, plazo, volumen de pedidos y retrasos registrados.
- **Centro de compras:** vista React de lectura con pedidos, unidades recibidas/pendientes y detección de pedidos vencidos.
- **Plan de compra:** cálculo orientativo de reposición por consumo, plazo, stock y entradas pendientes; no emite órdenes.
- **Solo lectura:** la vista React de inventario todavía no escribe cambios. Los flujos de edición, movimientos, compras y recepciones siguen en la aplicación clásica.
- **Módulos restantes:** automatizaciones, plan de compra, centro de compras, proveedores, ventas, insights, previsión, Data Desk, simulador y SaaS/conexiones todavía no tienen paridad funcional en React.
- **Persistencia:** el puente usa localStorage. No representa una conexión cloud, multiusuario, Supabase ni ERP.
- **Despliegue:** esta carpeta no se ha establecido todavía como raíz del proyecto Vercel existente.

La migración se considera completa por módulo únicamente cuando la vista React conserva sus reglas, validaciones, operaciones de escritura, persistencia, estados de error y pruebas de regresión. Una pantalla visual no cuenta como paridad funcional.
