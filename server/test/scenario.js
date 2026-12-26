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

async function check() {
  await waitFor(() => button('Sign in'), 'initial load')
  button('Create account').click()
  await waitFor(() => find('[autocomplete="new-password"]'), 'registration form')
  find('[name=email]').value = email
  find('[name=password]').value = crypto.randomUUID()
  button('Create account').click()
  const signedIn = () => button('Sign out on all devices') && find('p')?.textContent === email
  await waitFor(signedIn, 'registration')
  await refresh()
  await waitFor(signedIn, 'session restoration')
  button('Sign out on all devices').click()
  await waitFor(() => button('Sign in'), 'logout')
  await refresh()
  await waitFor(() => button('Sign in') && !find('[role=alert]'), 'anonymous refresh')
  output.textContent = 'passed'
}

check().catch(error => { output.textContent = error.message }).finally(() => fetch('/done'))
