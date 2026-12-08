# Genialme

Editor de presentaciones interactivas con ventanas modales. En la aplicación de escritorio, cada proyecto se guarda en el perfil local de Genialme.

## Desarrollo

```sh
npm ci
npm run dev
npm run check
```

Para abrir la versión de escritorio durante el desarrollo, ejecuta `npm run desktop`.

## Instalador y actualizaciones

Para compilar el instalador de Windows x64 sin publicarlo, ejecuta `npm run dist:win -- --publish never`. El instalador queda en `dist/`.

El repositorio de GitHub debe ser accesible públicamente para ofrecer actualizaciones a usuarios sin autenticación. Publica el código en `soydarwinruiz/genialme` y sube una etiqueta que coincida con la versión de `package.json` (por ejemplo, `v0.1.0`). GitHub Actions generará la publicación estable con el instalador, `latest.yml` y el archivo de actualización diferencial. Deja estos archivos juntos en la publicación.

Para publicar otra versión, aumenta la versión con `npm version patch`, revisa el commit y sube la rama y la nueva etiqueta. GitHub Actions necesita permiso de escritura sobre las publicaciones del repositorio.

En Windows, Genialme busca una versión más reciente al abrirse. También puedes usar **Ayuda → Buscar actualizaciones**. La descarga y el reinicio requieren confirmación. Las actualizaciones conservan el perfil local cuando se instala sobre la misma aplicación.

El instalador de este proyecto no tiene firma Authenticode. Para una distribución firmada, configura un certificado de firma y conserva la misma identidad del firmante en las publicaciones.
