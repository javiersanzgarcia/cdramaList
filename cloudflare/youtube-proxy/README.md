# Proxy de YouTube para CdramaList

Worker de Cloudflare que guarda la clave de YouTube Data API v3 como secreto y
responde a las consultas de la PWA. La clave nunca aparece en el bundle ni en
las peticiones del navegador.

## Despliegue

```bash
cd cloudflare/youtube-proxy
npx wrangler login
npx wrangler secret put YOUTUBE_API_KEY
npx wrangler deploy
```

Después, configura la URL pública del Worker (por ejemplo,
`https://cdramalist-youtube-proxy.TU-SUBDOMINIO.workers.dev`) como
`VITE_YOUTUBE_PROXY_URL`:

- En local, en `.env`.
- En GitHub Pages, como variable de repositorio en
  **Settings → Secrets and variables → Actions → Variables**.

El endpoint es `POST /` con este cuerpo JSON:

```json
{
  "endpoint": "search",
  "params": { "part": "snippet", "q": "drama" }
}
```

El Worker solo permite `videos`, `search`, `playlists`, `playlistItems`,
`channels`, `channelSections` y `commentThreads`, añade `hl=es` si falta,
inyecta la clave por servidor y devuelve la respuesta de YouTube tal cual,
incluidos los errores de cuota.

`ALLOWED_ORIGINS` en `wrangler.toml` limita el uso del Worker a la PWA y a los
servidores locales. Añade aquí cualquier otro origen que vayas a utilizar. La
cabecera `Origin` no es autenticación: un cliente ajeno al navegador puede
enviarla, así que trata la URL del Worker como pública.

## Cuota y abuso

La clave ahora se usa desde Cloudflare, no desde el navegador: la restricción
por referrers de Google Cloud ya no se aplica. La protección real es:

1. Habilitar **YouTube Data API v3** en el mismo proyecto de Google Cloud al
   que pertenece la clave y restringir la clave solo a esa API. Si YouTube
   responde `Permission denied on the service`, falta este paso.
2. Poner un **cupo diario** bajo y **alertas de facturación/cuota** en el
   proyecto de Google Cloud.
3. Añadir una regla de **Rate Limiting** de Cloudflare sobre el hostname del
   Worker (por IP) si prevés tráfico ajeno a la PWA.

El Worker lleva además un límite interno de 600 peticiones por IP y minuto, con
`Retry-After` al superarlo. El margen existe porque «Actualizar todas las
favoritas» puede enviar varias centenas de peticiones en un solo lote (incluidas
las lecturas del comentario principal y de las secciones del canal); bajarlo
rompería esa función. El contador es en memoria y se reinicia al redesplegar:
sirve para contener picos, no como medida de seguridad.

## Fallback local

Si no se configura `VITE_YOUTUBE_PROXY_URL`, la app puede seguir usando
`VITE_YOUTUBE_API_KEY` en `npm run dev`. Esa clave no se incluye en el bundle de
producción, así que no conviene usarla en un despliegue público.
