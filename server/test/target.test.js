import test from 'node:test'
import assert from 'node:assert/strict'
import { parseTarget, publicAddress } from '../src/utils/target.js'
import { resolveTarget } from '../src/services/resolveTarget.js'

test('normalize public URLs and reject ambiguous authority or local names', () => {
  assert.equal(parseTarget('HTTPS://BÜCHER.de.:443/path').href, 'https://xn--bcher-kva.de/path')
  for (const value of ['ftp://example.org','http://example.org:443','https://example.org:80',
    'http://user@example.org','http://@example.org','http://example.org/#x','http:///example.org',
    'http://localhost.', 'http://metadata.google.internal','http://metadata.azure.com',
    'http://127.1','http://0x7f000001','http://[::ffff:7f00:1]','http://[fe80::1%25eth0]']) {
    assert.throws(() => parseTarget(value), undefined, value)
  }
})

test('address policy rejects special networks and normalizes mapped IPv4', () => {
  for (const ip of ['0.0.0.0','10.0.0.1','100.100.100.200','127.1.2.3','169.254.169.254',
    '168.63.129.16','172.31.0.1','192.0.2.1','192.168.0.1','198.18.1.1','203.0.113.1',
    '224.1.1.1','255.255.255.255','::','::1','::ffff:10.0.0.1','::ffff:a9fe:a9fe',
    '64:ff9b::1','fc00::1','fe80::1','ff02::1','2001:db8::1','2002::1','3fff::1','invalid']) {
    assert.throws(() => publicAddress(ip), undefined, ip)
  }
  assert.equal(publicAddress('::ffff:808:808'),'8.8.8.8')
  assert.equal(publicAddress('2606:4700:4700::1111'),'2606:4700:4700::1111')
})

test('both DNS families must finish safely before selection', async () => {
  const resolve = (a,aaaa) => resolveTarget(parseTarget('https://example.org'), new AbortController().signal,
    () => ({ resolve4: async () => a, resolve6: async () => aaaa, cancel() {} }))
  assert.equal(await resolve(['8.8.8.8'],[]),'8.8.8.8')
  for (const pair of [[[],[]],[['8.8.8.8','127.0.0.1'],[]],[['8.8.8.8'],['::1']],
    [Array(33).fill('8.8.8.8'),[]]]) await assert.rejects(resolve(...pair))
})
