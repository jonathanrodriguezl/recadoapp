import { GoogleGenAI } from '@google/genai'
import {
  ESQUEMA_PULIDO,
  SISTEMA_PULIDO,
  instruccionPulido,
  revisarPulido,
  type PropuestaPulido,
} from '../modelos/ia'

// JRL: gemini-2.5-flash devuelve 404 en cuentas nuevas; usamos el mismo flash que pidelowa. Se puede cambiar por GEMINI_MODEL
const MODELO_POR_DEFECTO = 'gemini-3.8-flash'

export async function pulirTexto(entrada: {
  title: string
  content: string
}): Promise<PropuestaPulido> {
  const clave = process.env.GEMINI_API_KEY
  if (!clave) throw new Error('Falta GEMINI_API_KEY en el servidor')

  const modelo = process.env.GEMINI_MODEL?.trim() || MODELO_POR_DEFECTO

  // JRL: la clave solo vive en el servidor; nunca se expone al navegador
  const cliente = new GoogleGenAI({ apiKey: clave })

  const respuesta = await cliente.interactions.create(
    {
      model: modelo,
      system_instruction: SISTEMA_PULIDO,
      input: [{ type: 'text', text: instruccionPulido(entrada) }],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ESQUEMA_PULIDO,
      },
      generation_config: { thinking_level: 'low' },
      store: false,
    },
    { timeout: 45_000, maxRetries: 1 },
  )

  const propuesta = revisarPulido(respuesta.output_text ?? '')
  if (!propuesta) throw new Error('La IA devolvió una respuesta con formato inválido')

  return propuesta
}
