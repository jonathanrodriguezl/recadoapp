import { escaparHtml } from './markdown.ts'

/** HTML limpio y compatible con clientes de correo para la newsletter. */
export function plantillaCorreo({
  titulo,
  contenidoHtml,
  url,
}: {
  titulo: string
  contenidoHtml: string
  url: string
}): string {
  const tituloSeguro = escaparHtml(titulo)
  const urlSegura = escaparHtml(url)

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${tituloSeguro}</title>
    <style>
      .contenido p { margin: 0 0 18px; }
      .contenido h2, .contenido h3 { margin: 28px 0 12px; font-size: 21px; line-height: 1.3; color: #171717; }
      .contenido blockquote { margin: 0 0 18px; padding-left: 16px; border-left: 3px solid #dddddd; color: #555555; }
      .contenido ul, .contenido ol { margin: 0 0 18px; padding-left: 22px; }
      .contenido li { margin-bottom: 6px; }
      .contenido a { color: #171717; }
      .contenido code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; background: #f3f3f3; padding: 1px 5px; border-radius: 4px; }
    </style>
  </head>
  <body style="margin:0;padding:0;background:#ffffff;color:#171717;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
      <tr>
        <td align="center" style="padding:40px 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
            <tr>
              <td style="padding-bottom:28px;">
                <h1 style="margin:0;font-size:28px;line-height:1.25;font-weight:650;letter-spacing:-0.02em;color:#171717;">${tituloSeguro}</h1>
              </td>
            </tr>
            <tr>
              <td class="contenido" style="font-size:17px;line-height:1.7;color:#333333;">
                ${contenidoHtml}
              </td>
            </tr>
            <tr>
              <td style="padding-top:32px;">
                <a href="${urlSegura}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#171717;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;">Leer en la web</a>
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;">
                <p style="margin:24px 0 0;padding-top:24px;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#8a8a8a;">
                  Recibes este correo porque te suscribiste a las reflexiones.<br>
                  <a href="${urlSegura}" style="color:#8a8a8a;">${urlSegura}</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

/**
 * HTML de una campaña de correo masivo: mismo esqueleto limpio que la newsletter, sin el botón
 * «Leer en la web» (la campaña no tiene página propia) y con el nombre del sitio en el pie si se conoce.
 */
export function plantillaCampana({
  titulo,
  contenidoHtml,
  nombreSitio = '',
  urlSitio = '',
}: {
  titulo: string
  contenidoHtml: string
  nombreSitio?: string
  urlSitio?: string
}): string {
  const tituloSeguro = escaparHtml(titulo)
  const nombreSitioSeguro = escaparHtml(nombreSitio)
  const urlSegura = escaparHtml(urlSitio)
  const procedencia = nombreSitioSeguro ? ` a ${nombreSitioSeguro}` : ''
  // JRL: sin URL del sitio no se dibuja un enlace vacío
  const enlaceSitio = urlSegura
    ? `<br>\n                  <a href="${urlSegura}" style="color:#8a8a8a;">${urlSegura}</a>`
    : ''

  return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${tituloSeguro}</title>
    <style>
      .contenido p { margin: 0 0 18px; }
      .contenido h1, .contenido h2, .contenido h3 { margin: 28px 0 12px; font-size: 21px; line-height: 1.3; color: #171717; }
      .contenido blockquote { margin: 0 0 18px; padding-left: 16px; border-left: 3px solid #dddddd; color: #555555; }
      .contenido ul, .contenido ol { margin: 0 0 18px; padding-left: 22px; }
      .contenido li { margin-bottom: 6px; }
      .contenido a { color: #171717; }
      .contenido code { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 14px; background: #f3f3f3; padding: 1px 5px; border-radius: 4px; }
    </style>
  </head>
  <body style="margin:0;padding:0;background:#ffffff;color:#171717;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
      <tr>
        <td align="center" style="padding:40px 20px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
            <tr>
              <td style="padding-bottom:28px;">
                <h1 style="margin:0;font-size:28px;line-height:1.25;font-weight:650;letter-spacing:-0.02em;color:#171717;">${tituloSeguro}</h1>
              </td>
            </tr>
            <tr>
              <td class="contenido" style="font-size:17px;line-height:1.7;color:#333333;">
                ${contenidoHtml}
              </td>
            </tr>
            <tr>
              <td style="padding-top:24px;">
                <p style="margin:24px 0 0;padding-top:24px;border-top:1px solid #eeeeee;font-size:12px;line-height:1.6;color:#8a8a8a;">
                  Recibes este correo porque te suscribiste${procedencia}.${enlaceSitio}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}
