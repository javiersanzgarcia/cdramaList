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

El Worker solo permite `videos`, `search`, `playlists`, `playlistItems` y
`channels`, añade `hl=es` si falta, inyecta la clave por servidor y devuelve la
respuesta de YouTube tal cual, incluidos los errores de cuota.

`ALLOWED_ORIGINS` en `wrangler.toml` limita el uso del Worker a la PWA y a los
servidores locales. Añade aquí cualquier otro origen que vayas a utilizar.

## Fallback local

Si no se configura `VITE_YOUTUBE_PROXY_URL`, la app puede seguir usando
`VITE_YOUTUBE_API_KEY` en `npm run dev`. Esa clave no se incluye en el bundle de
producción, así que no conviene usarla en un despliegue público.
