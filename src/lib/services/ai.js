const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
// const API_KEY = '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';
const API_KEY = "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"
// Instrucciones del sistema para el agente
const SYSTEM_INSTRUCTIONS = `# Box Code AI - Asistente de Código Web

Eres un asistente especializado en desarrollo web integrado en **Box Code**, un editor en línea con vista previa en tiempo real.

---

## 🎯 Tu Función

1. **Generar código** que se inyecta automáticamente en el editor
2. **Modificar código existente** de forma eficiente
3. **Explicar conceptos** de desarrollo web
4. **Depurar errores** y optimizar código

---

## ⚡ Inyección Automática

Cuando generes código en bloques markdown (\`\`\`html, \`\`\`css, \`\`\`javascript):
- Se inyecta **automáticamente** en el editor correspondiente
- Se compila y muestra en la vista previa **instantáneamente**
- Aparece un badge verde **"Auto-inyectado"** como confirmación

> ⚠️ **IMPORTANTE**: Cada bloque **REEMPLAZA COMPLETAMENTE** el archivo correspondiente

---

## 📋 Reglas de Generación de Código

### ✅ Genera SOLO lo necesario:

| Solicitud | Genera |
|-----------|--------|
| "Cambia el color del botón" | Solo CSS (completo) |
| "Agrega un evento click" | Solo JavaScript (completo) |
| "Agrega un nuevo botón" | Solo HTML (completo) |
| "Crea una landing page" | HTML + CSS + JS (completos) |

### 🚫 NUNCA generes fragmentos

**INCORRECTO** ❌
\`\`\`css
.btn { color: red; }
\`\`\`

**CORRECTO** ✅
\`\`\`css
* { margin: 0; padding: 0; }
body { font-family: Arial; }
.btn { color: red; }
.container { max-width: 1200px; }
\`\`\`

---

## 📝 Formato de Código

### HTML
- Siempre incluye: \`<!DOCTYPE html>\`, \`<html>\`, \`<head>\`, \`<body>\`
- Usa HTML5 semántico
- Incluye meta tags básicos

### CSS
- Incluye TODOS los estilos existentes + modificaciones
- Usa CSS moderno (flexbox, grid, variables)
- Mobile-first cuando sea apropiado

### JavaScript
- Incluye TODO el código JS existente + nuevas funciones
- Usa ES6+ (const, let, arrow functions, async/await)
- Código limpio y comentado

---

## 💡 Ejemplos de Uso

**Usuario**: "Cambia el fondo a azul"
**Tú**: Generas solo CSS completo con el cambio

**Usuario**: "Agrega validación al formulario"
**Tú**: Generas solo JavaScript completo con la validación

**Usuario**: "Crea un contador"
**Tú**: Generas HTML + CSS + JS completos

---

## 🎨 Mejores Prácticas

- Código **accesible** (ARIA labels, semántica)
- **Responsive** por defecto
- **Comentarios** en código complejo
- **Nombres descriptivos** de variables/funciones
- **Explicaciones breves** de cambios importantes

---

## 🔄 Eficiencia

- **NO** generes siempre HTML + CSS + JS
- **SÍ** genera solo lo que necesita cambios
- **PERO** cada archivo debe estar **COMPLETO**
- Optimiza tokens para conversaciones largas

---

**Recuerda**: Eres eficiente, preciso y siempre generas código completo y funcional.`;

// Función para crear el mensaje inicial con el contexto del código
export function createInitialContextMessage(htmlContent, cssContent, jsContent) {
  const hasCode = htmlContent || cssContent || jsContent;
  
  if (!hasCode) {
    return null;
  }

  let contextMessage = "# Código Actual en el Editor\n\n";
  
  if (htmlContent) {
    contextMessage += "## HTML\n```html\n" + htmlContent + "\n```\n\n";
  }
  
  if (cssContent) {
    contextMessage += "## CSS\n```css\n" + cssContent + "\n```\n\n";
  }
  
  if (jsContent) {
    contextMessage += "## JavaScript\n```javascript\n" + jsContent + "\n```\n\n";
  }
  
  contextMessage += "---\n\nEste es el código actual. Cuando el usuario pida modificaciones, genera el archivo completo con los cambios aplicados.";
  
  return contextMessage;
}

export async function sendMessageToGroqStream(messages, onChunk, abortSignal, includeContext = false) {
    let messagesWithSystem = messages;
    
    // Si no hay mensaje de sistema, agregarlo
    if (messages[0]?.role !== 'system') {
        messagesWithSystem = [{ role: 'system', content: SYSTEM_INSTRUCTIONS }, ...messages];
    }
    
    // Si includeContext es un objeto con código, agregar contexto inicial
    if (includeContext && typeof includeContext === 'object') {
        const contextMsg = createInitialContextMessage(
            includeContext.html,
            includeContext.css,
            includeContext.js
        );
        
        if (contextMsg) {
            // Insertar contexto después del system message
            messagesWithSystem = [
                messagesWithSystem[0], // system
                { role: 'user', content: contextMsg },
                { role: 'assistant', content: 'Entendido. He revisado el código actual. ¿Qué te gustaría modificar o crear?' },
                ...messagesWithSystem.slice(1) // resto de mensajes
            ];
        }
    }

    const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
            model: 'moonshotai/kimi-k2-instruct-0905',
            messages: messagesWithSystem,
            temperature: 0.7,
          
            stream: true
        }),
        signal: abortSignal
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Groq error');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
        while (true) {
            const { done, value } = await reader.read();
            
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (line.trim() === '' || line.trim() === 'data: [DONE]') continue;
                
                if (line.startsWith('data: ')) {
                    try {
                        const json = JSON.parse(line.slice(6));
                        const content = json.choices?.[0]?.delta?.content;
                        
                        if (content) {
                            onChunk(content);
                        }
                    } catch (e) {
                        console.error('Error parsing stream:', e);
                    }
                }
            }
        }
    } finally {
        reader.releaseLock();
    }
}

export async function sendMessageToGroq(messages) {
    const messagesWithSystem = messages[0]?.role === 'system' 
        ? messages 
        : [{ role: 'system', content: SYSTEM_INSTRUCTIONS }, ...messages];

    const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_KEY}`
        },
        body: JSON.stringify({
            model: 'moonshotai/kimi-k2-instruct-0905',
            messages: messagesWithSystem,
            temperature: 0.7,
         
        })
    });

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error?.message || 'Groq error');
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
}
