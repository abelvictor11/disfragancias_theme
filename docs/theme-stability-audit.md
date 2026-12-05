# Auditoría de estabilidad del tema

Base de auditoría: staging `acc9432`. La promoción de los cambios ya validados (#217–#219) se gestiona aparte en el PR #220 a main. No trasladar plantillas ni configuración del editor entre ramas.

## Hallazgos y prioridades

| Prioridad | Evidencia en el código | Decisión |
| --- | --- | --- |
| Alta | En `assets/theme.js`, Slick aplica el breakpoint móvil de 320 px por encima de la configuración base. Los carruseles configurados con 1.5 pueden volver a 1. | El valor explícito gobierna tanto la base como el breakpoint móvil. Mantener el comportamiento antiguo cuando se elige «Por defecto del tema». |
| Alta | `assets/card-variant-media.js` programa escrituras de imagen y precio en distintos momentos; `assets/theme.js` también maneja el clic de variante. Son rutas compartidas por varias superficies. | Medir un clic y dos clics rápidos en home, colección, USF y wishlist. Consolidar la selección en un solo flujo por card después de verificar imagen, precio, enlace y compra rápida juntos. No eliminar temporizadores sin comprobar qué integraciones dependen de ellos. |
| Media | El hero usaba el índice de todos los bloques para elegir la primera imagen prioritaria y el punto activo. También mantenía temporizadores al retirar la sección en el editor. | Contar slides visibles, liberar temporizadores y respetar movimiento reducido. Controles con tamaño táctil fijo, foco visible y estado activo accesible. |
| Media | El hero emite un `img` de 900 px y un fondo separado de 2400 px. `loading=eager` en el `img` no prioriza el fondo que se usa en desktop. | Medir qué imagen solicita cada viewport; migrar a una sola imagen responsive con selección por dispositivo, conservando encuadre y altura. Priorizar únicamente el primer recurso visible. |
| Media | El cargador de secciones en `theme.js` vuelve a consultar el DOM y ejecuta `getBoundingClientRect` en cada scroll. Otros bloques ya usan `IntersectionObserver`. | Medir cantidad de llamadas y tareas largas. Migrar a observación por sección con registro de cargas, prueba de inserción dinámica y prueba en editor. |
| Media | `theme.js` y `base.css` pesan aproximadamente 337 KB y 199 KB en el repositorio, sin comprimir. También hay un `script_tag` condicional en `layout/theme.liquid`. | Inventariar rutas de uso, tamaño transferido y cobertura por página antes de dividir o diferir dependencias. No usar el tamaño del archivo como sustituto de la medición. |
| Media | La prueba de compra rápida extraía un bloque eliminado del código y fallaba antes de hacer una aserción de negocio. | Ejecutar el resolvedor actual y cubrir selección exacta y opciones no disponibles. |

## Consistencia de la tienda

Mantener tipografía de marca y fotografía de producto. Los componentes deben tener un contrato común: mismo orden de título, marca, precio, decant y acción en todas las cards; controles táctiles con área estable; foco visible, estado activo distinguible sin depender solo del color; ningún control duplicado que compita por la misma acción. Definir el contrato en los componentes compartidos tras comparar home, colección, búsqueda, wishlist, PDP y carrito.

## Puerta de salida antes de publicar

- Comparar producción y preview de staging, con la misma configuración de prueba, en 320, 375, 390, 768 y 1440 px. Incluir Safari móvil y edición de secciones en Shopify.
- Verificar primer render y estado tras cargar JS, abrir pestañas, cambiar orientación y cambiar variantes rápidamente. Comprobar 1.5 cards, foco y teclado, paginación USF y compra rápida hasta carrito.
- Capturar tres corridas móviles por versión en home, colección y PDP con las mismas condiciones; comparar mediana de LCP y CLS, tareas largas, solicitudes y bytes. Revisar INP con datos de campo si hay muestra suficiente.
- Ejecutar todas las pruebas JS y validar Liquid antes de abrir PRs independientes. No promover cambios de rendimiento sin evidencia visual y mediciones comparables.

Referencia: [Buenas prácticas de rendimiento para themes de Shopify](https://shopify.dev/docs/storefronts/themes/best-practices/performance).
