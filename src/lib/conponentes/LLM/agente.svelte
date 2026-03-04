<script>
import { Agente, historial, html, css, js } from "$lib/conponentes/editor/app"
import { sendMessageToGroqStream } from "$lib/services/ai"
import { renderMarkdown } from "$lib/services/rendermark"
import { onMount } from 'svelte'
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-bash';

let message = $state("");
let textarea;
let chatContainer;
let isLoading = $state(false);
let streamingContent = $state("");
let abortController = null;
let isFirstMessage = $state(true);

// Cargar historial y hacer scroll al final cuando se monta el componente
onMount(() => {
  setTimeout(() => {
    scrollToBottom();
    highlightCode();
  }, 100);
  
  // Verificar si hay historial, si no, es un chat nuevo
  if (!Array.isArray($historial) || $historial.length === 0) {
    isFirstMessage = true;
  } else {
    isFirstMessage = false;
  }
});

// Función para aplicar sintaxis de colores
function highlightCode() {
  setTimeout(() => {
    Prism.highlightAll();
  }, 50);
}

async function preguntar() {
  if (message.trim() === "" || isLoading) return;

  const userMessage = message;
  message = "";
  isLoading = true;
  streamingContent = "";
  
  abortController = new AbortController();

  historial.update((h) => {
    const current = Array.isArray(h) ? h : [];
    return [...current, { role: "user", content: userMessage }];
  });

  setTimeout(() => scrollToBottom(), 50);

  historial.update((h) => {
    const current = Array.isArray(h) ? h : [];
    return [...current, { role: "assistant", content: "", streaming: true }];
  });

  try {
    const currentHistory = Array.isArray($historial) ? $historial.filter(m => !m.streaming) : [];
    
    // Si es el primer mensaje, incluir contexto del código actual
    const includeContext = isFirstMessage ? {
      html: $html || '',
      css: $css || '',
      js: $js || ''
    } : false;
    
    // Marcar que ya no es el primer mensaje
    if (isFirstMessage) {
      isFirstMessage = false;
    }
    
    await sendMessageToGroqStream(currentHistory, (chunk) => {
      streamingContent += chunk;
      
      historial.update((h) => {
        const current = Array.isArray(h) ? h : [];
        const updated = [...current];
        if (updated.length > 0 && updated[updated.length - 1].streaming) {
          updated[updated.length - 1] = {
            role: "assistant",
            content: streamingContent,
            streaming: true
          };
        }
        return updated;
      });

      setTimeout(() => scrollToBottom(), 10);
    }, abortController.signal, includeContext);

    historial.update((h) => {
      const current = Array.isArray(h) ? h : [];
      const updated = [...current];
      if (updated.length > 0 && updated[updated.length - 1].streaming) {
        updated[updated.length - 1] = {
          role: "assistant",
          content: streamingContent
        };
      }
      return updated;
    });

    // Aplicar sintaxis de colores después de completar
    highlightCode();

  } catch (error) {
    if (error.name === 'AbortError') {
      historial.update((h) => {
        const current = Array.isArray(h) ? h : [];
        const updated = [...current];
        if (updated.length > 0 && updated[updated.length - 1].streaming) {
          updated[updated.length - 1] = {
            role: "assistant",
            content: streamingContent + "\n\n_[Respuesta cancelada]_"
          };
        }
        return updated;
      });
    } else {
      console.error("Error al comunicarse con Groq:", error);
      historial.update((h) => {
        const current = Array.isArray(h) ? h : [];
        const filtered = current.filter(m => !m.streaming);
        return [...filtered, { role: "assistant", content: "❌ Error: No se pudo obtener respuesta. Intenta de nuevo." }];
      });
    }
  } finally {
    isLoading = false;
    streamingContent = "";
    abortController = null;
  }
}

function scrollToBottom() {
  if (chatContainer) {
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }
}

function limpiarHistorial() {
  if (Array.isArray($historial) && $historial.length > 0) {
    if (confirm('¿Estás seguro de que quieres borrar todo el historial del chat? Esta acción no se puede deshacer.')) {
      historial.set([]);
      isFirstMessage = true; // Resetear para que el próximo mensaje incluya contexto
    }
  }
}

function cancelarPeticion() {
  if (abortController) {
    abortController.abort();
  }
}

$effect(() => {
  if (textarea && message !== undefined) {
    textarea.style.height = "auto";
    textarea.style.height = textarea.scrollHeight + "px";
  }
});

const handleKeyDown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    if (message.trim() !== "" && !isLoading) {
      e.preventDefault();
      preguntar();
    }
  }
};
</script>

<main class="{$Agente ? 'flex':'hidden'} relative h-full w-full flex-col bg-[#131314] font-['Inter',sans-serif] overflow-hidden">
  <!-- Header -->
  <section class="p-3 sm:p-4 flex items-center justify-between bg-[#131314] z-10 border-b border-white/5 flex-shrink-0">
    <div class="flex items-center gap-2 sm:gap-3 min-w-0">
      <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center bg-gradient-to-r from-[#4285f4] via-[#9b72cb] to-[#d96570] flex-shrink-0">
        <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="sm:w-[14px] sm:h-[14px]">
          <path d="M12 3l-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3z"></path>
        </svg>
      </div>
      <span class="text-sm sm:text-lg font-medium gemini-text tracking-wide truncate">Box Code AI ✨</span>
      {#if Array.isArray($historial) && $historial.length > 0}
        <span class="text-xs text-green-500/70 flex items-center gap-1 flex-shrink-0" title="Chat guardado">
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
        </span>
      {/if}
    </div>
    <div class="flex items-center gap-1 sm:gap-2 flex-shrink-0">
      <button onclick={limpiarHistorial} class="text-zinc-400 hover:text-white transition-colors w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:bg-[#1e1f20] flex items-center justify-center" aria-label="Limpiar historial">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="sm:w-[18px] sm:h-[18px]">
          <path d="M3 6h18"></path>
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
        </svg>
      </button>
      <button onclick={() => Agente.set(false)} class="text-zinc-400 hover:text-white transition-colors w-8 h-8 sm:w-9 sm:h-9 rounded-full hover:bg-[#1e1f20] flex items-center justify-center" aria-label="Cerrar chat">
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="sm:w-[18px] sm:h-[18px]">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
  </section>
  
  <!-- Messages Area -->
  <section bind:this={chatContainer} class="flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6 pb-32 sm:pb-40">
    {#if !Array.isArray($historial) || $historial.length === 0}
      <div class="flex justify-start gap-3 sm:gap-4 fade-in mb-6">
        <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex-shrink-0 flex items-center justify-center bg-gradient-to-r from-[#4285f4] via-[#9b72cb] to-[#d96570]">
          <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="sm:w-[14px] sm:h-[14px]">
            <path d="M12 3l-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3z"></path>
          </svg>
        </div>
        <div class="text-[#e3e3e3] text-sm sm:text-[15px] leading-relaxed pt-1 flex-1 min-w-0">
          <p class="mb-2">¡Hola! 👋 Soy tu asistente de código.</p>
          <p class="mb-2">Puedo ayudarte a crear y modificar HTML, CSS y JavaScript. El código se inyecta automáticamente en el editor.</p>
          <p class="text-zinc-400 text-xs sm:text-sm">💡 Tip: En tu primer mensaje, compartiré el código actual del editor para que puedas pedirme modificaciones específicas.</p>
        </div>
      </div>
    {:else}
      {#each $historial as msg, i (i)}
        <div class="flex {msg.role === 'user' ? 'justify-end' : 'justify-start gap-3 sm:gap-4'} fade-in mb-4 sm:mb-6">
          {#if msg.role === 'user'}
            <div class="bg-[#1e1f20] text-[#e3e3e3] rounded-2xl sm:rounded-3xl px-4 py-2.5 sm:px-5 sm:py-3 max-w-[90%] sm:max-w-[85%] text-sm sm:text-[15px] leading-relaxed break-words">
              {msg.content}
            </div>
          {:else}
            <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex-shrink-0 flex items-center justify-center bg-gradient-to-r from-[#4285f4] via-[#9b72cb] to-[#d96570]">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="sm:w-[14px] sm:h-[14px]">
                <path d="M12 3l-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3z"></path>
              </svg>
            </div>
            <div class="text-[#e3e3e3] text-sm sm:text-[15px] leading-relaxed pt-1 flex-1 min-w-0 overflow-hidden">
              {#if msg.streaming && !msg.content}
                <div class="typing-dots text-zinc-500 font-bold tracking-widest pl-1">
                  <span>.</span><span>.</span><span>.</span>
                </div>
              {:else}
                <div class="prose-custom">
                  {@html renderMarkdown(msg.content || '')}
                </div>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    {/if}
  </section>

  <!-- Input Section -->
  <div class=" bottom-0 left-0 right-0 p-3 sm:p-4 bg-gradient-to-t from-[#131314] via-[#131314] to-transparent pt-8 sm:pt-10 flex-shrink-0">
    <div class="max-w-3xl mx-auto relative bg-[#1e1f20] rounded-3xl sm:rounded-[32px] p-2 pr-3 sm:pr-4 flex items-end gap-1.5 sm:gap-2 focus-within:bg-[#252628] transition-colors">
      <div class="flex-1 relative min-w-0">
        <textarea
          bind:this={textarea}
          bind:value={message}
          onkeydown={handleKeyDown}
          rows="1"
          placeholder="Pregúntale a Box Code AI..."
          class="w-full bg-transparent border-0 ring-0 outline-0 p-2.5 sm:p-3 pl-3 sm:pl-4 resize-none outline-none text-sm sm:text-[15px] text-[#e3e3e3] max-h-32 sm:max-h-40 placeholder-zinc-500"
        ></textarea>
      </div>
      
      <div class="flex items-center gap-1 h-10 sm:h-12 pb-1 flex-shrink-0">
        {#if isLoading}
          <button 
            onclick={cancelarPeticion}
            class="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-full text-zinc-400 hover:bg-[#333537] transition-all"
            title="Detener"
            aria-label="Cancelar"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" class="sm:w-4 sm:h-4">
              <rect x="6" y="6" width="12" height="12" rx="2"></rect>
            </svg>
          </button>
        {/if}
        
        <button 
          onclick={preguntar}
          disabled={message.trim() === "" || isLoading}
          class="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-full transition-all {message.trim() !== '' && !isLoading ? 'text-white bg-white/10 hover:bg-white/20' : 'text-zinc-400 hover:bg-[#333537]'} disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Enviar"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="sm:w-[18px] sm:h-[18px]">
            <line x1="22" y1="2" x2="11" y2="13"></line>
            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
          </svg>
        </button>
      </div>
    </div>
    <p class="text-[10px] sm:text-[11px] text-zinc-500 mt-2 sm:mt-3 text-center px-2">
      Box Code AI puede cometer errores. Verifica el código generado.
    </p>
  </div>
</main>

<style>
  /* Gradiente tipo Gemini */
  .gemini-text {
    background: linear-gradient(74deg, #4285f4 0, #9b72cb 9%, #d96570 20%, #d96570 24%, #9b72cb 35%, #4285f4 44%, #9b72cb 50%, #d96570 56%, #131314 75%, #131314 100%);
    background-size: 400% 100%;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  /* Animación fade-in */
  .fade-in {
    animation: fadeIn 0.3s ease-out;
  }

  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  /* Typing dots animation */
  .typing-dots span {
    animation: blink 1.4s infinite both;
    font-size: 1.2rem;
    line-height: 1;
  }

  .typing-dots span:nth-child(2) {
    animation-delay: 0.2s;
  }

  .typing-dots span:nth-child(3) {
    animation-delay: 0.4s;
  }

  @keyframes blink {
    0% { opacity: 0.2; }
    20% { opacity: 1; }
    100% { opacity: 0.2; }
  }

  /* Scrollbar personalizado */
  main ::-webkit-scrollbar {
    width: 6px;
  }

  main ::-webkit-scrollbar-thumb {
    background: #333537;
    border-radius: 10px;
  }

  main ::-webkit-scrollbar-track {
    background: transparent;
  }

  /* Estilos para el markdown */
  :global(.prose-custom) {
    color: #e3e3e3;
    line-height: 1.6;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }

  :global(.prose-custom p) {
    margin: 0.75rem 0;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }

  :global(.prose-custom strong) {
    color: #ffffff;
    font-weight: 600;
  }

  :global(.prose-custom em) {
    color: #d4d4d8;
  }

  :global(.prose-custom a) {
    color: #4285f4;
    text-decoration: none;
    transition: color 0.2s;
  }

  :global(.prose-custom a:hover) {
    color: #5a9fff;
    text-decoration: underline;
  }

  /* Bloques de código */
  :global(.prose-custom .code-block-container) {
    margin: 1rem 0;
    border-radius: 8px;
    overflow: hidden;
    background: #1a1a1b;
    border: 1px solid rgba(255, 255, 255, 0.05);
  }

  @media (min-width: 640px) {
    :global(.prose-custom .code-block-container) {
      border-radius: 12px;
    }
  }

  :global(.prose-custom .code-block-header) {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.5rem 0.75rem;
    background: rgba(255, 255, 255, 0.03);
    border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  @media (min-width: 640px) {
    :global(.prose-custom .code-block-header) {
      padding: 0.75rem 1rem;
      flex-wrap: nowrap;
    }
  }

  :global(.prose-custom .code-language) {
    font-size: 0.7rem;
    font-weight: 600;
    text-transform: uppercase;
    color: #9b72cb;
    letter-spacing: 0.05em;
  }

  @media (min-width: 640px) {
    :global(.prose-custom .code-language) {
      font-size: 0.75rem;
    }
  }

  :global(.prose-custom .code-block-actions) {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-shrink: 0;
  }

  :global(.prose-custom .auto-injected-badge) {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.65rem;
    color: #22c55e;
    background: rgba(34, 197, 94, 0.1);
    padding: 0.2rem 0.4rem;
    border-radius: 6px;
    border: 1px solid rgba(34, 197, 94, 0.2);
    white-space: nowrap;
  }

  @media (min-width: 640px) {
    :global(.prose-custom .auto-injected-badge) {
      font-size: 0.7rem;
      padding: 0.25rem 0.5rem;
    }
  }

  :global(.prose-custom .copy-button) {
    background: transparent;
    border: none;
    color: #a1a1aa;
    cursor: pointer;
    padding: 0.25rem;
    border-radius: 4px;
    transition: all 0.2s;
    display: flex;
    align-items: center;
    flex-shrink: 0;
  }

  :global(.prose-custom .copy-button:hover) {
    background: rgba(255, 255, 255, 0.05);
    color: #e4e4e7;
  }

  :global(.prose-custom .code-block-content) {
    margin: 0;
    padding: 0.75rem;
    overflow-x: auto;
    background: #1a1a1b;
  }

  @media (min-width: 640px) {
    :global(.prose-custom .code-block-content) {
      padding: 1rem;
    }
  }

  :global(.prose-custom .code-block-content code) {
    font-family: 'Fira Code', 'Consolas', 'Monaco', monospace;
    font-size: 0.8rem;
    line-height: 1.5;
    color: #e3e3e3;
  }

  @media (min-width: 640px) {
    :global(.prose-custom .code-block-content code) {
      font-size: 0.875rem;
    }
  }

  /* Prism.js override para tema oscuro */
  :global(.prose-custom pre[class*="language-"]) {
    margin: 0;
    padding: 0;
    background: transparent !important;
  }

  :global(.prose-custom code[class*="language-"]) {
    background: transparent !important;
    text-shadow: none !important;
  }

  /* Código inline */
  :global(.prose-custom .inline-code) {
    background: rgba(155, 114, 203, 0.15);
    color: #d4a5ff;
    padding: 0.15rem 0.4rem;
    border-radius: 4px;
    font-family: 'Fira Code', 'Consolas', 'Monaco', monospace;
    font-size: 0.85em;
    border: 1px solid rgba(155, 114, 203, 0.2);
    word-break: break-all;
  }

  /* Listas */
  :global(.prose-custom ul),
  :global(.prose-custom ol) {
    margin: 0.75rem 0;
    padding-left: 1.25rem;
  }

  @media (min-width: 640px) {
    :global(.prose-custom ul),
    :global(.prose-custom ol) {
      padding-left: 1.5rem;
    }
  }

  :global(.prose-custom li) {
    margin: 0.25rem 0;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }

  /* Encabezados */
  :global(.prose-custom h1),
  :global(.prose-custom h2),
  :global(.prose-custom h3),
  :global(.prose-custom h4) {
    color: #ffffff;
    font-weight: 600;
    margin: 1.25rem 0 0.75rem 0;
    word-wrap: break-word;
    overflow-wrap: break-word;
  }

  :global(.prose-custom h1) { font-size: 1.35rem; }
  :global(.prose-custom h2) { font-size: 1.15rem; }
  :global(.prose-custom h3) { font-size: 1.05rem; }
  :global(.prose-custom h4) { font-size: 0.95rem; }

  @media (min-width: 640px) {
    :global(.prose-custom h1) { font-size: 1.5rem; }
    :global(.prose-custom h2) { font-size: 1.25rem; }
    :global(.prose-custom h3) { font-size: 1.1rem; }
    :global(.prose-custom h4) { font-size: 1rem; }
  }

  /* Blockquotes */
  :global(.prose-custom blockquote) {
    border-left: 3px solid #4285f4;
    padding-left: 1rem;
    margin: 1rem 0;
    color: #a1a1aa;
    font-style: italic;
  }

  /* Tablas */
  :global(.prose-custom .table-wrapper) {
    overflow-x: auto;
    margin: 1rem 0;
    -webkit-overflow-scrolling: touch;
  }

  :global(.prose-custom table) {
    width: 100%;
    min-width: 300px;
    border-collapse: collapse;
    font-size: 0.8rem;
  }

  @media (min-width: 640px) {
    :global(.prose-custom table) {
      font-size: 0.875rem;
    }
  }

  :global(.prose-custom th),
  :global(.prose-custom td) {
    padding: 0.4rem;
    border: 1px solid rgba(255, 255, 255, 0.1);
    text-align: left;
    word-wrap: break-word;
  }

  @media (min-width: 640px) {
    :global(.prose-custom th),
    :global(.prose-custom td) {
      padding: 0.5rem;
    }
  }

  :global(.prose-custom th) {
    background: rgba(255, 255, 255, 0.05);
    font-weight: 600;
    color: #ffffff;
  }

  /* Línea horizontal */
  :global(.prose-custom hr) {
    border: none;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    margin: 1.5rem 0;
  }
</style>
