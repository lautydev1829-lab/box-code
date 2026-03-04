import { html, css, js, compilar } from "../conponentes/editor/app"
import { marked } from 'marked';

// Renderer personalizado para markdown
const renderer = new marked.Renderer();

// Contador para IDs únicos de bloques de código
let codeBlockId = 0;

// Personalizar bloques de código
renderer.code = function(code, infostring, escaped) {
  const id = `code-block-${codeBlockId++}`;
  
  // Manejar diferentes formatos de parámetros
  let codeText = '';
  let lang = 'text';
  
  if (typeof code === 'string') {
    codeText = code;
    lang = infostring || 'text';
  } else if (code && typeof code === 'object') {
    // Marked v5+ pasa un objeto token
    codeText = code.text || code.raw || '';
    lang = code.lang || infostring || 'text';
  }
  
  // Inyección automática en el editor
  const language = lang.toLowerCase();
  if (['html', 'css', 'javascript', 'js'].includes(language)) {
    const cleanCode = codeText.trim();
    
    // Inyectar automáticamente según el lenguaje
    switch(language) {
      case 'html':
        html.set(cleanCode);
        break;
      case 'css':
        css.set(cleanCode);
        break;
      case 'javascript':
      case 'js':
        js.set(cleanCode);
        break;
    }
    
    // Compilar automáticamente después de un breve delay
    setTimeout(() => {
      compilar();
    }, 150);
  }
  
  const escapedCode = escapeHtml(codeText);
  
  // Determinar si es código insertable (html, css, js)
  const isInsertable = ['html', 'css', 'javascript', 'js'].includes(lang.toLowerCase());
  
  return `
    <div class="code-block-container" data-language="${lang}" data-code-id="${id}">
      <div class="code-block-header">
        <span class="code-language">${lang}</span>
        <div class="code-block-actions">
          ${isInsertable ? `
            <span class="auto-injected-badge" title="Código inyectado automáticamente">
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              Auto-inyectado
            </span>
          ` : ''}
          <button class="copy-button" onclick="copyCode('${id}')" aria-label="Copiar código">
            <svg class="copy-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
            <svg class="check-icon hidden" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </button>
        </div>
      </div>
      <pre class="code-block-content"><code id="${id}" class="language-${lang}">${escapedCode}</code></pre>
    </div>
  `;
};

// Personalizar código inline
renderer.codespan = function(code) {
  const codeText = typeof code === 'string' ? code : (code?.text || code?.raw || '');
  return `<code class="inline-code">${escapeHtml(codeText)}</code>`;
};

// Personalizar enlaces
renderer.link = function(href, title, text) {
  // Manejar formato de objeto token
  if (typeof href === 'object' && href !== null) {
    const token = href;
    href = token.href || '';
    title = token.title || '';
    text = token.text || '';
  }
  
  // Asegurar que todos sean strings
  href = String(href || '');
  title = String(title || '');
  text = String(text || '');
  
  const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
  return `<a href="${escapeHtml(href)}"${titleAttr} target="_blank" rel="noopener noreferrer" class="markdown-link">${text}</a>`;
};

// Personalizar listas
renderer.list = function(body, ordered, start) {
  // Manejar formato de objeto token
  if (typeof body === 'object' && body !== null) {
    const token = body;
    body = token.body || token.text || '';
    ordered = token.ordered;
    start = token.start;
  }
  
  body = String(body || '');
  const type = ordered ? 'ol' : 'ul';
  const startAttr = (ordered && start !== 1) ? ` start="${start}"` : '';
  return `<${type}${startAttr} class="markdown-list">${body}</${type}>`;
};

// Personalizar items de lista
renderer.listitem = function(text) {
  // Manejar formato de objeto token
  if (typeof text === 'object' && text !== null) {
    text = text.text || text.raw || '';
  }
  
  text = String(text || '');
  return `<li class="markdown-list-item">${text}</li>`;
};

// Personalizar encabezados
renderer.heading = function(text, level) {
  // Manejar formato de objeto token
  if (typeof text === 'object' && text !== null) {
    const token = text;
    text = token.text || token.raw || '';
    level = token.depth || level;
  }
  
  text = String(text || '');
  level = Number(level) || 1;
  return `<h${level} class="markdown-heading markdown-h${level}">${text}</h${level}>`;
};

// Personalizar blockquotes
renderer.blockquote = function(quote) {
  // Manejar formato de objeto token
  if (typeof quote === 'object' && quote !== null) {
    quote = quote.text || quote.raw || '';
  }
  
  quote = String(quote || '');
  return `<blockquote class="markdown-blockquote">${quote}</blockquote>`;
};

// Personalizar tablas
renderer.table = function(header, body) {
  // Manejar formato de objeto token
  if (typeof header === 'object' && header !== null) {
    const token = header;
    header = token.header || '';
    body = token.body || body || '';
  }
  
  header = String(header || '');
  body = String(body || '');
  return `<div class="table-wrapper"><table class="markdown-table"><thead>${header}</thead><tbody>${body}</tbody></table></div>`;
};

// Personalizar párrafos
renderer.paragraph = function(text) {
  // Manejar formato de objeto token
  if (typeof text === 'object' && text !== null) {
    text = text.text || text.raw || '';
  }
  
  text = String(text || '');
  return `<p>${text}</p>`;
};

// Personalizar texto en negrita
renderer.strong = function(text) {
  // Manejar formato de objeto token
  if (typeof text === 'object' && text !== null) {
    text = text.text || text.raw || '';
  }
  
  text = String(text || '');
  return `<strong>${text}</strong>`;
};

// Personalizar texto en cursiva
renderer.em = function(text) {
  // Manejar formato de objeto token
  if (typeof text === 'object' && text !== null) {
    text = text.text || text.raw || '';
  }
  
  text = String(text || '');
  return `<em>${text}</em>`;
};

// Personalizar texto tachado
renderer.del = function(text) {
  // Manejar formato de objeto token
  if (typeof text === 'object' && text !== null) {
    text = text.text || text.raw || '';
  }
  
  text = String(text || '');
  return `<del>${text}</del>`;
};

// Personalizar saltos de línea
renderer.br = function() {
  return '<br>';
};

// Personalizar líneas horizontales
renderer.hr = function() {
  return '<hr class="markdown-hr">';
};

// Función auxiliar para escapar HTML
function escapeHtml(text) {
  // Asegurarse de que text sea un string
  if (text === null || text === undefined) return '';
  if (typeof text !== 'string') {
    text = String(text);
  }
  
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

// Configurar marked con el renderer personalizado
marked.setOptions({
  renderer: renderer,
  breaks: true,
  gfm: true,
  headerIds: false,
  mangle: false
});

// Función para renderizar markdown
export function renderMarkdown(content) {
  if (!content) return '';
  return marked(content);
}

// Función para copiar código (se inyecta en el window global)
if (typeof window !== 'undefined') {
  window.copyCode = async function(id) {
    const codeElement = document.getElementById(id);
    if (!codeElement) return;
    
    const button = codeElement.closest('.code-block-container').querySelector('.copy-button');
    const copyIcon = button.querySelector('.copy-icon');
    const checkIcon = button.querySelector('.check-icon');
    
    try {
      await navigator.clipboard.writeText(codeElement.textContent);
      
      // Mostrar check icon
      copyIcon.classList.add('hidden');
      checkIcon.classList.remove('hidden');
      
      // Volver al icono de copiar después de 2 segundos
      setTimeout(() => {
        copyIcon.classList.remove('hidden');
        checkIcon.classList.add('hidden');
      }, 2000);
    } catch (err) {
      console.error('Error al copiar:', err);
    }
  };
  
  // Función para insertar código en el editor
  window.insertCodeToEditor = function(id, lang) {
    const codeElement = document.getElementById(id);
    if (!codeElement) return;
    
    const code = codeElement.textContent.trim();
    const language = lang.toLowerCase();
    
    // Insertar según el lenguaje
    switch(language) {
      case 'html':
        html.set(code);
        break;
      case 'css':
        css.set(code);
        break;
      case 'javascript':
      case 'js':
        js.set(code);
        break;
    }
    
    // Compilar automáticamente después de un breve delay
    setTimeout(() => {
      compilar();
    }, 100);
    
    // Feedback visual
    const button = codeElement.closest('.code-block-container').querySelector('.insert-button');
    const originalText = button.innerHTML;
    button.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <polyline points="20 6 9 17 4 12"></polyline>
      </svg>
      <span class="button-text">Insertado</span>
    `;
    button.style.background = 'rgba(34, 197, 94, 0.2)';
    button.style.borderColor = 'rgba(34, 197, 94, 0.3)';
    button.style.color = 'rgb(34, 197, 94)';
    
    setTimeout(() => {
      button.innerHTML = originalText;
      button.style.background = '';
      button.style.borderColor = '';
      button.style.color = '';
    }, 2000);
  };
}

export default renderMarkdown;
