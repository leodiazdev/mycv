# mycv

CV online de Leonardo Díaz, dibujado como un grafo de ramas de git.

- English (default): https://leodiazdev.github.io/mycv/
- Español: https://leodiazdev.github.io/mycv/es/

## Estructura

```
index.html            Versión en inglés (por defecto)
es/index.html         Versión en español
assets/css/styles.css Estilos (tema claro y oscuro)
assets/js/main.js     Grafo animado, mapa y selector de tema
assets/fonts/         Tipografías
assets/og-image.png   Imagen para compartir en redes
*.pdf                 CV descargable (ES / EN)
pdf/                  Fuente HTML de los PDF y script para regenerarlos
robots.txt, sitemap.xml
```

Sitio estático, sin build. Se publica con GitHub Pages desde la rama `main`, carpeta raíz.

Para probarlo en local:

```bash
python3 -m http.server 8000
```

## Regenerar los PDF

Editá `pdf/cv-es.html` o `pdf/cv-en.html` (estilos en `pdf/print.css`) y corré desde la raíz:

```bash
swift pdf/render.swift
```

Usa el WebKit de macOS y sobrescribe `Leonardo-Diaz-CV.pdf` y `Leonardo-Diaz-Resume.pdf`.
