// Served only by the isolated browser test.
const frame = document.querySelector('iframe')
const output = document.querySelector('output')
const email = 'browser@example.test'
const find = selector => frame.contentDocument.querySelector(selector)
const button = label => [...frame.contentDocument.querySelectorAll('button')]
  .find(el => el.textContent === label && !el.matches(':disabled'))

async function waitFor(predicate, step) {
  for (let i = 0; i < 100; i++) {
    if (predicate()) return
    await new Promise(resolve => setTimeout(resolve, 40))
  }
  throw Error(step)
}

async function refresh() {
  const previous = frame.contentDocument
  frame.contentWindow.location.reload()
  await waitFor(() => frame.contentDocument !== previous, 'navigation')
}

const password = crypto.randomUUID()
async function login() {
  find('[name=email]').value = email
  find('[name=password]').value = password
  button('Sign in').click()
  await waitFor(() => button('Sign out on all devices'), 'login')
}

async function check() {
  await waitFor(() => button('Sign in'), 'initial load')
  layouts('login')
  button('Create account').click()
  await waitFor(() => find('[autocomplete="new-password"]'), 'registration form')
  find('[name=email]').value = email
  find('[name=password]').value = password
  layouts('registration')
  button('Show password').click()
  await waitFor(() => find('[name=password]').type === 'text', 'visibility')
  button('Create account').click()
  const signedIn = () => button('Sign out on all devices') && find('[aria-label="Account"]')?.textContent === email
  await waitFor(signedIn, 'registration')
  await refresh()
  await waitFor(signedIn, 'session restoration')
  button('Sign out on all devices').click()
  await waitFor(() => button('Sign in'), 'logout')
  await refresh()
  await waitFor(() => button('Sign in') && !find('[role=alert]'), 'anonymous refresh')
  if (find('form').checkValidity()) throw Error('required fields')
  await login()
  const original = frame.contentWindow.fetch
  frame.contentWindow.fetch = async (url, options) => url === '/api/auth/logout'
    ? new Response('{}', { status: 401 }) : original.call(frame.contentWindow, url, options)
  button('Sign out on all devices').click()
  await waitFor(() => button('Sign in') && find('[role=alert]'), 'session expiry')
  frame.contentWindow.fetch = original
  await login()
  await dashboard(0, 0, 0)
  await shell()
  await services()
  await incidents()
  const channel = new BroadcastChannel('opspulse-session')
  channel.postMessage('changed')
  channel.close()
  await waitFor(() => button('Sign in') && !find('.workspace'), 'cross-tab reset')
  output.textContent = 'passed'
}

check().catch(error => { output.textContent = error.message }).finally(() => fetch('/done'))

async function viewport(width) {
  frame.width = String(width)
  frame.height = '780'
  await waitFor(() => frame.clientWidth === width && frame.contentWindow.innerWidth === width &&
    Boolean(button('Menu')?.getClientRects().length) === (width <= 959), 'layout ' + width)
  layouts('workspace', [width])
}

function focused(node) {
  const doc = frame.contentDocument
  // A background headless document can retain its active element without
  // matching :focus. In a focused document require both signals.
  return node?.getClientRects().length && doc.activeElement === node &&
    (!doc.hasFocus() || node.matches(':focus'))
}

async function openDrawer(stage, beforeClick) {
  const trigger = button('Menu')
  trigger.focus()
  await waitFor(() => focused(trigger), stage + ' mobile trigger focus')
  beforeClick?.()
  trigger.click()
  await waitFor(() => trigger.getAttribute('aria-expanded') === 'true' &&
    find('dialog.drawer[open]:modal'), stage + ' drawer modal open')
  const close = find('dialog.drawer[open] button')
  await waitFor(() => close?.textContent === 'Close' && focused(close), stage + ' drawer focus')
  return close
}

async function shell() {
  const win = frame.contentWindow
  const doc = frame.contentDocument
  const mobile = win.matchMedia('(max-width: 959px)')
  const trace = []
  const record = label => trace.push(label + '@' + win.innerWidth)
  function onFocus(event) {
    const target = event.target
    record(target.closest('dialog') ? 'drawer-' + target.tagName : target.tagName)
  }
  function onBreakpoint() { record(mobile.matches ? 'mobile' : 'desktop') }
  let dashboardDelivered = false
  function onHash(event) {
    if (new URL(event.newURL).hash === '#dashboard') dashboardDelivered = true
    record('hash')
  }
  function onClose() { record('close') }
  doc.addEventListener('focusin', onFocus)
  doc.addEventListener('close', onClose, true)
  mobile.addEventListener('change', onBreakpoint)
  win.addEventListener('hashchange', onHash)
  try {
    await viewport(360)
    // Queue the default route's alias in the same task as the Menu click.
    // Existing metric nodes alone cannot prove that hashchange has run.
    if (win.location.hash) throw Error('expected initial bare Dashboard URL')
    const close = await openDrawer('initial', () => { win.location.hash = 'dashboard' })
    await waitFor(() => dashboardDelivered, 'Dashboard hash delivery')
    if (!close.closest('dialog.drawer[open]:modal') || !focused(close)) {
      throw Error('Dashboard alias dismissed drawer')
    }
    const last = find('dialog nav a:last-child')
    function tab(from, shiftKey) {
      const event = new frame.contentWindow.KeyboardEvent('keydown', {
        key: 'Tab', shiftKey, bubbles: true, cancelable: true
      })
      from.dispatchEvent(event)
      if (!event.defaultPrevented) throw Error('drawer tab boundary')
    }
    tab(close, true)
    if (!focused(last)) throw Error('reverse tab wrap')
    tab(last, false)
    if (!focused(close)) throw Error('forward tab wrap')
    button('Menu').focus()
    if (!focused(close)) throw Error('background accepted focus')
    await viewport(768)
    if (!focused(close)) throw Error('tablet drawer focus')
    // Exercise the native cancel path used by Escape, not a synthetic key's default action.
    find('dialog').requestClose()
    await waitFor(() => !find('dialog') && focused(button('Menu')), 'drawer cancel')
    await openDrawer('current page')
    find('dialog a[href="#dashboard"]').click()
    await waitFor(() => !find('dialog') && focused(find('h1')), 'explicit Dashboard selection')
    await openDrawer('before desktop resize')
    await viewport(1440)
    await waitFor(() => !find('dialog') && focused(find('h1')), 'desktop focus')
    await viewport(360)
    await openDrawer('before navigation')
    find('dialog a[href="#services"]').click()
    await waitFor(() => find('h1')?.textContent === 'Services' && !find('dialog') &&
      focused(find('h1')), 'services navigation')
    frame.contentWindow.history.back()
    await waitFor(() => find('h1')?.textContent === 'Dashboard' && focused(find('h1')), 'history back')
    await viewport(1440)
  } catch (error) {
    const active = doc.activeElement
    throw Error(error.message + ' width=' + win.innerWidth + ' mobile=' + mobile.matches +
      ' modal=' + Boolean(find('dialog:modal')) + ' active=' + active?.tagName +
      ' inside=' + Boolean(active?.closest('dialog')) + ' hasFocus=' + doc.hasFocus() +
      ' cssFocus=' + active?.matches(':focus') + ' events=' + trace.join(','))
  } finally {
    doc.removeEventListener('focusin', onFocus)
    doc.removeEventListener('close', onClose, true)
    mobile.removeEventListener('change', onBreakpoint)
    win.removeEventListener('hashchange', onHash)
  }
}

async function click(label) {
  await waitFor(() => button(label), label)
  button(label).click()
}
function fill(selector, value) {
  const node = find(selector)
  const prototype = Object.getPrototypeOf(node)
  Object.getOwnPropertyDescriptor(prototype, 'value').set.call(node, value)
  node.dispatchEvent(new frame.contentWindow.Event(node.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }))
}
async function services() {
  frame.contentWindow.location.hash = 'services'
  await click('Add service')
  await waitFor(() => find('[name=name]'), 'service fields')
  layouts('service form')
  fill('[name=name]', 'Billing')
  fill('[name=url]', 'https://example.org')
  await click('Save')
  await click('Billing')
  await edit()
  await waitFor(() => find('[name=name]'), 'edit service')
  fill('[name=name]', 'Payments')
  await click('Save')
  await waitFor(() => button('Payments'), 'saved edit')
  const original = frame.contentWindow.fetch
  let requests = 0
  frame.contentWindow.fetch = (url, options) => {
    if (url.endsWith('/check')) requests++
    return original.call(frame.contentWindow, url, options)
  }
  const check = button('Check now')
  check.click()
  check.click()
  await waitFor(() => find('[data-tone=offline]'), 'offline observation')
  if (requests !== 1) throw Error('duplicate check')
  await fetch('/fixtures', { method: 'POST' })
  frame.contentWindow.fetch = (url, options) => url.endsWith('/check')
    ? new Response('{}', { status: 429 }) : original.call(frame.contentWindow, url, options)
  await click('Check now')
  await waitFor(() => find('.notice')?.textContent.includes('capacity'), 'capacity feedback')
  frame.contentWindow.fetch = original
  await click('Refresh')
  await waitFor(() => button('Next'), 'service list')
  layouts('services')
  await click('Next')
  await waitFor(() => button('Payments') && button('Previous'), 'service pagination')
  fill('input[type=search]', 'Pay')
  fill('select', 'production')
  fill('.filters label:nth-child(3) select', 'offline')
  await waitFor(() => button('Payments') && find('main').textContent.includes('1 results'), 'filtered service')
}

async function incidents() {
  await waitFor(() => find('a[href^="#incidents/report/"]'), 'report action')
  find('a[href^="#incidents/report/"]').click()
  await waitFor(() => find('dialog select[name=serviceId]')?.selectedOptions[0]?.textContent.includes('Payments'), 'preset')
  await click('Cancel')
  await waitFor(() => !find('dialog') && find('main').textContent.includes('No matches'), 'cancel report')
  await click('Report Incident')
  await waitFor(() => find('dialog [name=title]'), 'incident form')
  layouts('incident form')
  const dialogButton = label => [...find('dialog').querySelectorAll('button')]
    .find(node => node.textContent === label && !node.disabled)
  await waitFor(() => dialogButton('Next services'), 'picker pages')
  dialogButton('Next services').click()
  const option = () => [...find('dialog [name=serviceId]').options].find(o => o.textContent.includes('Payments'))
  await waitFor(option, 'second page')
  const id = option().value
  fill('dialog [name=serviceId]', id)
  dialogButton('Previous services').click()
  await waitFor(() => dialogButton('Next services') && find('dialog [name=serviceId]').value === id, 'retained choice')
  fill('[name=title]', 'Timeout')
  fill('[name=severity]', 'critical')
  await click('Save')
  for (const status of ['investigating', 'resolved', 'open']) {
    await click('Timeout')
    await edit()
    await waitFor(() => find('[name=status]'), 'incident edit')
    fill('[name=status]', status)
    if (status === 'resolved') {
      await waitFor(() => find('[name=resolutionNotes]'), 'notes')
      fill('[name=resolutionNotes]', 'Restored')
    }
    await click('Save')
    await waitFor(() => !find('dialog') && find('[data-tone=' + status + ']'), status)
    layouts('incidents')
    await dashboard(11, 1, status === 'resolved' ? 0 : 1)
    frame.contentWindow.location.hash = 'incidents'
    await waitFor(() => button('Timeout'), 'return to incidents')
  }
  frame.contentWindow.location.hash = 'services/' + id
  await click('Delete')
  await click('Confirm delete')
  await waitFor(() => !find('dialog'), 'remove service')
  frame.contentWindow.location.hash = 'incidents'
  await waitFor(() => find('tbody')?.textContent.includes('Payments (deleted service)'), 'retained history')
  await click('Timeout')
  await click('Delete')
  await click('Confirm delete')
  await waitFor(() => !find('dialog') && find('main').textContent.includes('No matches'), 'remove incident')
  await dashboard(10, 0, 0)
  frame.contentWindow.location.hash = 'services'
  await waitFor(() => button('Check now'), 'check after return')
  const original = frame.contentWindow.fetch
  let release
  const gate = new Promise(resolve => { release = resolve })
  let sent = 0
  frame.contentWindow.fetch = async (url, options) => {
    if (url.endsWith('/check')) {
      sent++
      await gate
    }
    return original.call(frame.contentWindow, url, options)
  }
  await click('Check now')
  await waitFor(() => sent === 1, 'pending check')
  await dashboard(10, 0, 0)
  frame.contentWindow.location.hash = 'services'
  await click('Check now')
  await waitFor(() => find('.notice')?.textContent.includes('in progress'), 'navigation lock')
  release()
  await waitFor(() => find('[data-tone=offline]'), 'late check refresh')
  if (sent !== 1) throw Error('duplicate across pages')
  frame.contentWindow.fetch = original
}

async function dashboard(services, incidents, active) {
  // The initial bare URL already renders Dashboard. Exercise its alias in shell().
  if (frame.contentWindow.location.hash) frame.contentWindow.location.hash = 'dashboard'
  const metrics = { Services: services, Incidents: incidents, Active: active,
    Resolved: incidents - active, 'Critical active': active }
  await waitFor(() => Object.entries(metrics).every(([label, n]) =>
    find('[data-metric="' + label + '"]')?.textContent === String(n)), 'dashboard totals')
  layouts('dashboard')
  if (services === 11 && !find('section a[href^="#services/"]')?.textContent.includes('Payments')) {
    throw Error('recent check')
  }
}

async function edit() {
  await waitFor(() => button('Edit'), 'details')
  layouts('details')
  await click('Edit')
}

function layouts(step, widths = [360, 768, 1440]) {
  for (const width of widths) {
    frame.width = String(width)
    frame.height = '780'
    const root = frame.contentDocument.documentElement
    if (frame.clientWidth !== width || root.scrollWidth > root.clientWidth + 1) {
      throw Error(step + ' overflows at ' + width)
    }
    const dialog = find('dialog[open]')
    if (dialog && dialog.scrollWidth > dialog.clientWidth + 1) throw Error(step + ' dialog overflow at ' + width)
  }
}
