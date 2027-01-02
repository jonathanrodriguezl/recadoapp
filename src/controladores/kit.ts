import { GoogleGenAI } from '@google/genai'
import {
  ESQUEMA_KIT,
  SISTEMA_KIT,
  instruccionKit,
  revisarKit,
  type KitRedes,
} from '../modelos/kit.ts'

// JRL: mismo modelo flash verificado en la app (gemini-2.5-flash ya no está disponible en la cuenta)
const MODELO_POR_DEFECTO = 'gemini-3.8-flash'

export async function generarKit(entrada: {
  title: string
  content: string
}): Promise<KitRedes> {
  const clave = process.env.GEMINI_API_KEY
  if (!clave) throw new Error('Falta GEMINI_API_KEY en el servidor')

  const modelo = process.env.GEMINI_MODEL?.trim() || MODELO_POR_DEFECTO
  const cliente = new GoogleGenAI({ apiKey: clave })

  const respuesta = await cliente.interactions.create(
    {
      model: modelo,
      system_instruction: SISTEMA_KIT,
      input: [{ type: 'text', text: instruccionKit(entrada) }],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ESQUEMA_KIT,
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    },
    { timeout: 60_000, maxRetries: 1 },
  )

  const kit = revisarKit(respuesta.output_text ?? '')
  if (!kit) throw new Error('La IA devolvió un kit con formato inválido')

  return kit
}
