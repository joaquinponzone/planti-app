/**
 * De dónde puede cargar cosas la página. Todo sale del propio sitio: las fuentes
 * las sirve Next y el script de Analytics, Vercel desde el mismo dominio.
 *
 * `unsafe-inline` queda porque Next y `next-themes` escriben scripts en el HTML.
 * Evitarlo pide un nonce por pedido, que obliga a renderizar todo en el momento
 * (ver D-023). En desarrollo, React usa `eval` y Analytics carga su script de
 * debug desde otro dominio.
 *
 * Sin `upgrade-insecure-requests`: rompe probar desde el celular por HTTP en la
 * red local, y en producción Vercel ya fuerza HTTPS.
 */
function contentSecurityPolicy(isDev) {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' https://va.vercel-scripts.com" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ")
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy(process.env.NODE_ENV === "development") },
          // Lo mismo que `frame-ancestors`, para navegadores viejos.
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Los enlaces de los emails llevan el token en la URL: no sale hacia otros sitios.
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ]
  },
}

export default nextConfig
