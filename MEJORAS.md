# Primera etapa: diseño visual
- Paleta marfil, morado profundo y dorado; contraste del encabezado de restaurantes.
- Fotografías ilustrativas por categoría para registros sin imagen; se conservan las imágenes existentes. Las fotografías externas requieren conexión y no son fotografías verificadas de las sucursales o locales. Si fallan, se muestra una ilustración SVG local.
- No se modificaron SQL, autenticación, permisos ni coordenadas del mapa.
- El ZIP no incluye node_modules ni credenciales. En Windows, copiar el .env.local de la instalación original (si existe), ejecutar npm ci y npm run dev. No publicar .env.local.
- Validación pendiente: compilación y revisión visual en Windows; el entorno de revisión no tiene acceso a las dependencias de red y el ZIP original contiene binarios Windows.
