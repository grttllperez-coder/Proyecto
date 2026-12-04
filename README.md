# Parque Tezontle — prototipo académico

## Ejecutar en Windows
Node.js 24 recomendado. Descomprimir, abrir la carpeta en VS Code, ejecutar `npm ci` y `npm run dev`. Abrir la URL de Vite. No requiere `.env.local` para el catálogo local.

## Administración de demostración
Solo en servidor de desarrollo Vite: admin@parquetezontle.com / admin123. Permite agregar, editar y eliminar registros locales; los cambios se guardan en localStorage. No es autenticación segura ni compartida. No usar datos reales. En compilación publicada no se permite el rol administrador de demostración.

## Pendientes
- Plano oficial, directorio, horarios, locales y promociones verificados. El esquema por niveles evita superposición pero no representa geometría real.
- Fotografías de sucursales con autorización. Se mantienen imágenes externas ilustrativas y fichas SVG locales de respaldo.
- Supabase Auth, políticas RLS, CRUD remoto, solicitudes reales y reportes. Los formularios existentes siguen siendo simulados.
- Compilación y pruebas en Windows. El entorno de preparación carece de dependencias nativas y del SDK de Supabase; no se certifica ejecución.

## Supabase (posteriormente)
Crear `.env.local` a partir de `.env.example`, usando únicamente clave pública. La conexión de lectura existente se conserva; la edición y autenticación simuladas quedan deshabilitadas al configurar Supabase.

## Actualización del directorio (diciembre 2026)
223 registros por nivel, incluidos nombres repetidos conservados provisionalmente. La lista de 56 se interpreta como Primer Nivel. Las categorías son orientativas. Las fichas SVG son tarjetas tipográficas propias, no logotipos ni fotos oficiales. Los cuatro planos son capturas proporcionadas del directorio oficial (https://www.parquetezontle.com.mx/directorio/); revisar permisos antes de publicar. Los marcadores son aproximados y solo se incluyen en establecimientos identificados visualmente. No hay rutas físicas verificadas. Horarios, teléfonos, precios, promociones y locales disponibles no se inventan; promociones y locales empiezan vacíos. La base SQL anterior permanece como referencia histórica, no sincronizada con este catálogo. El modo local usa una nueva clave de almacenamiento; la administración sigue siendo de demostración. Para ejecutar: npm ci, npm run dev. No se pudo compilar en el entorno de entrega porque faltan dependencias en caché.
