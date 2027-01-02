/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. MODIFY AT YOUR OWN RISK. */
import config from '@payload-config'
import '@payloadcms/next/css'
import { getPayload, type ServerFunctionClient } from 'payload'
import { handleServerFunctions, RootLayout } from '@payloadcms/next/layouts'
import React from 'react'

import { ACENTO_POR_DEFECTO, colorSobreAcento, normalizarHex } from '@/modelos/color'
import { importMap } from './admin/importMap.js'
import './custom.css'

type Args = {
  children: React.ReactNode
}

const serverFunction: ServerFunctionClient = async function (args) {
  'use server'
  return handleServerFunctions({
    ...args,
    config,
    importMap,
  })
}

async function leerAcento(): Promise<{ acento: string; sobre: string }> {
  try {
    const payload = await getPayload({ config })
    const sitio = (await payload.findGlobal({
      slug: 'sitio',
      depth: 0,
      overrideAccess: true,
    })) as unknown as { acento?: unknown }
    const acento = normalizarHex(sitio?.acento) ?? ACENTO_POR_DEFECTO
    return { acento, sobre: colorSobreAcento(acento) }
  } catch {
    return { acento: ACENTO_POR_DEFECTO, sobre: colorSobreAcento(ACENTO_POR_DEFECTO) }
  }
}

const Layout = async ({ children }: Args) => {
  const { acento, sobre } = await leerAcento()
  return (
    <RootLayout config={config} importMap={importMap} serverFunction={serverFunction}>
      <style
        dangerouslySetInnerHTML={{
          __html: `:root{--reflex-acento:${acento};--reflex-sobre-acento:${sobre};}`,
        }}
      />
      {children}
    </RootLayout>
  )
}

export default Layout
