;(() => {
  const box = document.getElementById('installation')
  const button = document.getElementById('install-app')
  const help = document.getElementById('install-help')
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return
  let pending
  box.hidden = false
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    pending = event
    help.hidden = true
    button.setAttribute('aria-expanded','false')
  })
  window.addEventListener('appinstalled', () => {
    pending = null
    box.hidden = true
  })
  button.onclick = async () => {
    if (!pending) {
      help.hidden = !help.hidden
      button.setAttribute('aria-expanded',String(!help.hidden))
      return
    }
    const prompt = pending
    pending = null
    try {
      await prompt.prompt()
      if ((await prompt.userChoice).outcome === 'accepted') box.hidden = true
    } catch {
      help.hidden = false
      button.setAttribute('aria-expanded','true')
    }
  }
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(() => {
      console.warn('Não foi possível registrar a biblioteca como aplicativo.')
    })
  }
})()
