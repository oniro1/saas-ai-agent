;(function () {
  'use strict'

  // ─── Config ──────────────────────────────────────────────────────────────────
  var script = document.currentScript || (function () {
    var scripts = document.getElementsByTagName('script')
    return scripts[scripts.length - 1]
  })()

  var WIDGET_TOKEN = script.getAttribute('data-token') || ''
  var API_BASE = script.src.replace('/widget.js', '')

  if (!WIDGET_TOKEN) {
    console.warn('[AI Widget] Missing data-token attribute')
    return
  }

  // ─── State ───────────────────────────────────────────────────────────────────
  var state = {
    open: false,
    conversationId: null,
    visitorId: null,
    botName: 'Assistant',
    botTone: 'FRIENDLY',
    language: 'it',
    companyName: '',
    isStreaming: false,
    messages: [],
    _messagesEl: null,
    _input: null,
    _sendBtn: null,
    _container: null,
    _bubble: null,
    _botNameEl: null,
    _statusText: null,
  }

  // ─── Persistence (localStorage) ──────────────────────────────────────────────
  var LS_VISITOR_KEY = 'ai_widget_visitor_' + WIDGET_TOKEN
  var LS_CONV_KEY = 'ai_widget_conv_' + WIDGET_TOKEN

  function getOrCreateVisitorId() {
    var id = localStorage.getItem(LS_VISITOR_KEY)
    if (!id) {
      id = 'v-' + Math.random().toString(36).slice(2) + Date.now().toString(36)
      localStorage.setItem(LS_VISITOR_KEY, id)
    }
    return id
  }

  function getSavedConversationId() {
    return localStorage.getItem(LS_CONV_KEY)
  }

  function saveConversationId(id) {
    localStorage.setItem(LS_CONV_KEY, id)
  }

  function clearConversation() {
    localStorage.removeItem(LS_CONV_KEY)
    state.conversationId = null
    if (state._messagesEl) {
      state._messagesEl.innerHTML = ''
    }
    addBotMessage(getWelcomeMessage())
  }

  // ─── Styles ──────────────────────────────────────────────────────────────────
  var styles = `
    #ai-widget-root * {
      box-sizing: border-box;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, sans-serif;
      margin: 0;
      padding: 0;
    }

    #ai-widget-bubble {
      position: fixed;
      bottom: 24px;
      right: 24px;
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: #2563eb;
      color: white;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 16px rgba(37,99,235,0.4);
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      z-index: 99998;
    }

    #ai-widget-bubble:hover {
      transform: scale(1.05);
      box-shadow: 0 6px 20px rgba(37,99,235,0.5);
    }

    #ai-widget-bubble svg {
      width: 24px;
      height: 24px;
    }

    #ai-widget-container {
      position: fixed;
      bottom: 92px;
      right: 24px;
      width: 380px;
      max-width: calc(100vw - 48px);
      height: 560px;
      max-height: calc(100vh - 120px);
      background: white;
      border-radius: 16px;
      box-shadow: 0 8px 40px rgba(0,0,0,0.15);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      z-index: 99999;
      transform-origin: bottom right;
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease;
    }

    #ai-widget-container.ai-widget-hidden {
      transform: scale(0.85) translateY(8px);
      opacity: 0;
      pointer-events: none;
    }

    #ai-widget-header {
      background: #2563eb;
      color: white;
      padding: 16px 18px;
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    #ai-widget-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: rgba(255,255,255,0.2);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    #ai-widget-avatar svg {
      width: 20px;
      height: 20px;
    }

    #ai-widget-header-info {
      flex: 1;
      min-width: 0;
    }

    #ai-widget-bot-name {
      font-size: 15px;
      font-weight: 600;
      color: white;
    }

    #ai-widget-status {
      font-size: 12px;
      color: rgba(255,255,255,0.75);
      display: flex;
      align-items: center;
      gap: 4px;
    }

    #ai-widget-status-dot {
      width: 6px;
      height: 6px;
      background: #4ade80;
      border-radius: 50%;
    }

    #ai-widget-header-actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }

    #ai-widget-new-conv {
      background: none;
      border: none;
      color: rgba(255,255,255,0.8);
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      font-size: 11px;
      gap: 3px;
      transition: background 0.15s, color 0.15s;
    }

    #ai-widget-new-conv:hover {
      background: rgba(255,255,255,0.15);
      color: white;
    }

    #ai-widget-close {
      background: none;
      border: none;
      color: white;
      cursor: pointer;
      padding: 4px;
      border-radius: 6px;
      display: flex;
      align-items: center;
      transition: background 0.15s;
    }

    #ai-widget-close:hover {
      background: rgba(255,255,255,0.15);
    }

    #ai-widget-close svg, #ai-widget-new-conv svg {
      width: 18px;
      height: 18px;
    }

    #ai-widget-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: #f8fafc;
    }

    #ai-widget-messages::-webkit-scrollbar {
      width: 4px;
    }

    #ai-widget-messages::-webkit-scrollbar-thumb {
      background: #d1d5db;
      border-radius: 2px;
    }

    .ai-msg-row {
      display: flex;
      align-items: flex-end;
      gap: 8px;
    }

    .ai-msg-row.ai-msg-user {
      flex-direction: row-reverse;
    }

    .ai-msg-avatar {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 600;
    }

    .ai-msg-avatar.ai-bot {
      background: #ede9fe;
      color: #7c3aed;
    }

    .ai-msg-avatar.ai-user {
      background: #dbeafe;
      color: #2563eb;
    }

    .ai-msg-bubble {
      max-width: 75%;
      padding: 10px 14px;
      border-radius: 16px;
      font-size: 14px;
      line-height: 1.5;
      word-break: break-word;
    }

    .ai-msg-row.ai-msg-bot .ai-msg-bubble {
      background: white;
      color: #1f2937;
      border-radius: 4px 16px 16px 16px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
    }

    .ai-msg-row.ai-msg-user .ai-msg-bubble {
      background: #2563eb;
      color: white;
      border-radius: 16px 16px 4px 16px;
    }

    .ai-msg-time {
      font-size: 11px;
      opacity: 0.5;
      margin-top: 4px;
    }

    .ai-msg-row.ai-msg-user .ai-msg-time {
      text-align: right;
    }

    .ai-typing {
      display: flex;
      gap: 4px;
      padding: 10px 14px;
      background: white;
      border-radius: 4px 16px 16px 16px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
      width: fit-content;
    }

    .ai-typing span {
      width: 6px;
      height: 6px;
      background: #9ca3af;
      border-radius: 50%;
      animation: ai-bounce 1.2s infinite;
    }

    .ai-typing span:nth-child(2) { animation-delay: 0.2s; }
    .ai-typing span:nth-child(3) { animation-delay: 0.4s; }

    @keyframes ai-bounce {
      0%, 60%, 100% { transform: translateY(0); }
      30% { transform: translateY(-6px); }
    }

    #ai-widget-footer {
      border-top: 1px solid #e5e7eb;
      padding: 12px 14px;
      background: white;
      flex-shrink: 0;
    }

    #ai-widget-form {
      display: flex;
      gap: 8px;
      align-items: center;
    }

    #ai-widget-input {
      flex: 1;
      border: 1.5px solid #e5e7eb;
      border-radius: 12px;
      padding: 10px 14px;
      font-size: 14px;
      outline: none;
      transition: border-color 0.15s;
      resize: none;
      line-height: 1.4;
      max-height: 100px;
      min-height: 42px;
      color: #1f2937;
    }

    #ai-widget-input:focus {
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37,99,235,0.1);
    }

    #ai-widget-input::placeholder {
      color: #9ca3af;
    }

    #ai-widget-send {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: #2563eb;
      color: white;
      border: none;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      transition: background 0.15s, transform 0.1s;
    }

    #ai-widget-send:hover {
      background: #1d4ed8;
    }

    #ai-widget-send:active {
      transform: scale(0.95);
    }

    #ai-widget-send:disabled {
      background: #93c5fd;
      cursor: not-allowed;
      transform: none;
    }

    #ai-widget-send svg {
      width: 18px;
      height: 18px;
    }

    #ai-widget-branding {
      text-align: center;
      font-size: 11px;
      color: #9ca3af;
      padding: 6px 0 2px;
    }

    @media (max-width: 480px) {
      #ai-widget-container {
        bottom: 0;
        right: 0;
        left: 0;
        width: 100%;
        max-width: 100%;
        height: 100%;
        max-height: 100%;
        border-radius: 0;
      }

      #ai-widget-bubble {
        bottom: 16px;
        right: 16px;
      }
    }
  `

  // ─── Icons ───────────────────────────────────────────────────────────────────
  var chatIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
  var closeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
  var sendIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>'
  var botIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>'
  var newChatIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>'

  // ─── DOM helpers ─────────────────────────────────────────────────────────────
  function el(tag, attrs, children) {
    var elem = document.createElement(tag)
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'className') elem.className = attrs[k]
        else if (k === 'innerHTML') elem.innerHTML = attrs[k]
        else if (k === 'textContent') elem.textContent = attrs[k]
        else elem.setAttribute(k, attrs[k])
      })
    }
    if (children) {
      children.forEach(function (c) {
        if (c) elem.appendChild(c)
      })
    }
    return elem
  }

  function formatTime(date) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  // ─── Build DOM ───────────────────────────────────────────────────────────────
  function buildWidget() {
    // Inject styles
    var styleEl = el('style', { innerHTML: styles })
    document.head.appendChild(styleEl)

    // Root
    var root = el('div', { id: 'ai-widget-root' })

    // Bubble button
    var bubble = el('button', {
      id: 'ai-widget-bubble',
      'aria-label': 'Apri chat',
      innerHTML: chatIcon,
    })

    // Container
    var container = el('div', {
      id: 'ai-widget-container',
      className: 'ai-widget-hidden',
      role: 'dialog',
      'aria-label': 'Chat con ' + state.botName,
    })

    // Header
    var header = el('div', { id: 'ai-widget-header' })
    var avatar = el('div', { id: 'ai-widget-avatar', innerHTML: botIcon })
    var headerInfo = el('div', { id: 'ai-widget-header-info' })
    var botNameEl = el('div', { id: 'ai-widget-bot-name', textContent: state.botName })
    var statusEl = el('div', { id: 'ai-widget-status' })
    var statusDot = el('span', { id: 'ai-widget-status-dot' })
    var statusText = el('span', { textContent: 'Online' })
    statusEl.appendChild(statusDot)
    statusEl.appendChild(statusText)
    headerInfo.appendChild(botNameEl)
    headerInfo.appendChild(statusEl)

    var headerActions = el('div', { id: 'ai-widget-header-actions' })
    var newConvBtn = el('button', {
      id: 'ai-widget-new-conv',
      'aria-label': 'Nuova conversazione',
      title: 'Nuova conversazione',
      innerHTML: newChatIcon,
    })
    var closeBtn = el('button', {
      id: 'ai-widget-close',
      'aria-label': 'Chiudi chat',
      innerHTML: closeIcon,
    })
    headerActions.appendChild(newConvBtn)
    headerActions.appendChild(closeBtn)

    header.appendChild(avatar)
    header.appendChild(headerInfo)
    header.appendChild(headerActions)

    // Messages area
    var messagesEl = el('div', { id: 'ai-widget-messages' })

    // Footer
    var footer = el('div', { id: 'ai-widget-footer' })
    var form = el('form', { id: 'ai-widget-form' })
    var input = el('textarea', {
      id: 'ai-widget-input',
      placeholder: 'Scrivi un messaggio...',
      rows: '1',
      'aria-label': 'Messaggio',
    })
    var sendBtn = el('button', {
      id: 'ai-widget-send',
      type: 'submit',
      'aria-label': 'Invia',
      innerHTML: sendIcon,
    })
    form.appendChild(input)
    form.appendChild(sendBtn)
    var branding = el('div', {
      id: 'ai-widget-branding',
      textContent: 'Powered by AI Support Agent',
    })
    footer.appendChild(form)
    footer.appendChild(branding)

    container.appendChild(header)
    container.appendChild(messagesEl)
    container.appendChild(footer)

    root.appendChild(bubble)
    root.appendChild(container)
    document.body.appendChild(root)

    // ─── Event listeners ───────────────────────────────────────────────────────
    bubble.addEventListener('click', toggleWidget)
    closeBtn.addEventListener('click', toggleWidget)
    newConvBtn.addEventListener('click', function () {
      clearConversation()
    })

    form.addEventListener('submit', function (e) {
      e.preventDefault()
      handleSend()
    })

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    })

    // Auto-resize textarea
    input.addEventListener('input', function () {
      this.style.height = 'auto'
      this.style.height = Math.min(this.scrollHeight, 100) + 'px'
    })

    // Store refs
    state._messagesEl = messagesEl
    state._input = input
    state._sendBtn = sendBtn
    state._container = container
    state._bubble = bubble
    state._botNameEl = botNameEl
    state._statusText = statusText

    // Load existing conversation or show welcome
    if (state.conversationId) {
      loadConversationHistory(state.conversationId)
    } else {
      addBotMessage(getWelcomeMessage())
    }
  }

  function getWelcomeMessage() {
    var msgs = {
      it: 'Ciao! Sono ' + state.botName + ', il tuo assistente virtuale. Come posso aiutarti oggi?',
      en: 'Hello! I\'m ' + state.botName + ', your virtual assistant. How can I help you today?',
    }
    return msgs[state.language] || msgs['it']
  }

  // ─── Load conversation history ────────────────────────────────────────────────
  function loadConversationHistory(convId) {
    fetch(API_BASE + '/api/conversations/' + convId + '/messages')
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load history')
        return res.json()
      })
      .then(function (data) {
        if (!data.messages || data.messages.length === 0) {
          addBotMessage(getWelcomeMessage())
          return
        }
        var messages = data.messages.slice(-20)
        messages.forEach(function (msg) {
          if (msg.role === 'AI') {
            addBotMessage(msg.content)
          } else if (msg.role === 'USER') {
            addUserMessage(msg.content)
          }
        })
        scrollToBottom()
      })
      .catch(function () {
        addBotMessage(getWelcomeMessage())
      })
  }

  // ─── Toggle ──────────────────────────────────────────────────────────────────
  function toggleWidget() {
    state.open = !state.open
    if (state.open) {
      state._container.classList.remove('ai-widget-hidden')
      state._input.focus()
    } else {
      state._container.classList.add('ai-widget-hidden')
    }
  }

  // ─── Messages ────────────────────────────────────────────────────────────────
  function addBotMessage(text) {
    var row = document.createElement('div')
    row.className = 'ai-msg-row ai-msg-bot'

    var avatar = document.createElement('div')
    avatar.className = 'ai-msg-avatar ai-bot'
    avatar.textContent = state.botName.charAt(0).toUpperCase()

    var inner = document.createElement('div')
    var bubble = document.createElement('div')
    bubble.className = 'ai-msg-bubble'
    bubble.textContent = text

    var time = document.createElement('div')
    time.className = 'ai-msg-time'
    time.textContent = formatTime(new Date())

    inner.appendChild(bubble)
    inner.appendChild(time)
    row.appendChild(avatar)
    row.appendChild(inner)

    state._messagesEl.appendChild(row)
    scrollToBottom()

    return bubble // return for streaming
  }

  function addUserMessage(text) {
    var row = document.createElement('div')
    row.className = 'ai-msg-row ai-msg-user'

    var avatar = document.createElement('div')
    avatar.className = 'ai-msg-avatar ai-user'
    avatar.textContent = 'Tu'

    var inner = document.createElement('div')
    var bubble = document.createElement('div')
    bubble.className = 'ai-msg-bubble'
    bubble.textContent = text

    var time = document.createElement('div')
    time.className = 'ai-msg-time'
    time.textContent = formatTime(new Date())

    inner.appendChild(bubble)
    inner.appendChild(time)
    row.appendChild(inner)
    row.appendChild(avatar)

    state._messagesEl.appendChild(row)
    scrollToBottom()
  }

  function addTypingIndicator() {
    var row = document.createElement('div')
    row.className = 'ai-msg-row ai-msg-bot'
    row.id = 'ai-widget-typing'

    var avatar = document.createElement('div')
    avatar.className = 'ai-msg-avatar ai-bot'
    avatar.textContent = state.botName.charAt(0).toUpperCase()

    var typing = document.createElement('div')
    typing.className = 'ai-typing'
    typing.innerHTML = '<span></span><span></span><span></span>'

    row.appendChild(avatar)
    row.appendChild(typing)
    state._messagesEl.appendChild(row)
    scrollToBottom()
  }

  function removeTypingIndicator() {
    var typing = document.getElementById('ai-widget-typing')
    if (typing) typing.remove()
  }

  function scrollToBottom() {
    var el = state._messagesEl
    el.scrollTop = el.scrollHeight
  }

  // ─── Send message ─────────────────────────────────────────────────────────────
  function handleSend() {
    var text = state._input.value.trim()
    if (!text || state.isStreaming) return

    state._input.value = ''
    state._input.style.height = 'auto'
    state._sendBtn.disabled = true
    state.isStreaming = true

    addUserMessage(text)
    addTypingIndicator()

    sendToAPI(text)
  }

  function sendToAPI(text) {
    var body = {
      message: text,
      visitorId: state.visitorId,
      widgetToken: WIDGET_TOKEN,
    }
    if (state.conversationId) {
      body.conversationId = state.conversationId
    }

    fetch(API_BASE + '/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
      .then(function (response) {
        // Get conversation ID from header if present
        var convId = response.headers.get('X-Conversation-Id')
        if (convId) {
          state.conversationId = convId
          saveConversationId(convId)
        }

        if (!response.ok) {
          throw new Error('HTTP ' + response.status)
        }

        removeTypingIndicator()

        // Create bubble for streaming
        var bubble = addBotMessage('')
        var fullText = ''

        var reader = response.body.getReader()
        var decoder = new TextDecoder()
        var buffer = ''

        function read() {
          reader.read().then(function (result) {
            if (result.done) {
              finishStreaming()
              return
            }

            buffer += decoder.decode(result.value, { stream: true })
            var lines = buffer.split('\n')
            buffer = lines.pop() || '' // keep incomplete line

            lines.forEach(function (line) {
              if (line.startsWith('data: ')) {
                var data = line.slice(6).trim()
                if (data === '[DONE]') {
                  finishStreaming()
                  return
                }
                try {
                  var parsed = JSON.parse(data)
                  if (parsed.text) {
                    fullText += parsed.text
                    bubble.textContent = fullText
                    scrollToBottom()
                  }
                  if (parsed.error) {
                    bubble.textContent = getErrorMessage()
                    finishStreaming()
                  }
                } catch (e) {
                  // ignore parse errors
                }
              }
            })

            read()
          }).catch(function () {
            removeTypingIndicator()
            addBotMessage(getErrorMessage())
            finishStreaming()
          })
        }

        read()
      })
      .catch(function () {
        removeTypingIndicator()
        addBotMessage(getErrorMessage())
        finishStreaming()
      })
  }

  function finishStreaming() {
    state.isStreaming = false
    state._sendBtn.disabled = false
    state._input.focus()
    scrollToBottom()
  }

  function getErrorMessage() {
    var msgs = {
      it: 'Mi dispiace, si è verificato un errore. Riprova tra poco.',
      en: 'Sorry, an error occurred. Please try again.',
    }
    return msgs[state.language] || msgs['it']
  }

  // ─── Init ─────────────────────────────────────────────────────────────────────
  function init() {
    state.visitorId = getOrCreateVisitorId()
    var savedConvId = getSavedConversationId()
    if (savedConvId) {
      state.conversationId = savedConvId
    }

    // Fetch widget config
    fetch(API_BASE + '/api/widget/' + WIDGET_TOKEN)
      .then(function (res) {
        if (!res.ok) throw new Error('Invalid token')
        return res.json()
      })
      .then(function (config) {
        state.botName = config.botName || 'Assistant'
        state.botTone = config.botTone || 'FRIENDLY'
        state.language = config.language || 'it'
        state.companyName = config.companyName || ''

        buildWidget()

        // Update bot name in DOM
        if (state._botNameEl) {
          state._botNameEl.textContent = state.botName
        }
      })
      .catch(function (err) {
        console.warn('[AI Widget] Failed to load config:', err)
        // Build widget with defaults anyway
        buildWidget()
      })
  }

  // ─── Run ─────────────────────────────────────────────────────────────────────
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})()
