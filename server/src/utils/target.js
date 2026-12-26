import { BlockList, isIP } from 'node:net'

export class BlockedTarget extends Error {}
export class ResolutionError extends Error {}

// Default deny outside current global IPv6 unicast. Exclude special-use
// assignments within it and provider endpoints that look like public IPs.
const global6 = new BlockList()
global6.addSubnet('2000::', 3, 'ipv6')
const special = new BlockList()
for (const cidr of [
  '0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','168.63.129.16/32',
  '169.254.0.0/16','172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.31.196.0/24',
  '192.52.193.0/24','192.88.99.0/24','192.168.0.0/16','192.175.48.0/24',
  '198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/4','240.0.0.0/4',
  '2001::/23','2001:db8::/32','2002::/16','2620:4f:8000::/48','3fff::/20'
]) {
  const [network, prefix] = cidr.split('/')
  special.addSubnet(network, Number(prefix), isIP(network) === 6 ? 'ipv6' : 'ipv4')
}

export function publicAddress(address) {
  if (typeof address !== 'string' || address.includes('%')) throw new BlockedTarget()
  if (isIP(address) === 6) {
    const ip = new URL('http://[' + address + ']').hostname.slice(1,-1)
    if (ip.startsWith('::ffff:') && ip.split(':').length === 5) {
      const words = ip.split(':').slice(-2).map(word => parseInt(word, 16))
      return publicAddress(words.flatMap(n => [n >> 8, n & 255]).join('.'))
    }
    if (global6.check(ip,'ipv6') && !special.check(ip,'ipv6')) return ip
  }
  if (isIP(address) === 4 && !special.check(address)) return address
  throw new BlockedTarget()
}

export const hostname = url => url.hostname.replace(/^\[|\]$/g, '')

export function parseTarget(value) {
  if (typeof value !== 'string' || value.length > 2048 || /[\s\\#\x00-\x1f\x7f]/u.test(value)) {
    throw new BlockedTarget()
  }
  const authority = /^https?:\/\/([^/?]+)/i.exec(value)?.[1]
  if (!authority || /[@%]|:$/.test(authority) || !URL.canParse(value)) throw new BlockedTarget()
  const url = new URL(value)
  if (url.port || url.username || url.password) throw new BlockedTarget()
  const host = hostname(url).replace(/\.$/, '')
  if (isIP(host)) {
    const ip = publicAddress(host)
    url.hostname = isIP(ip) === 6 ? '[' + ip + ']' : ip
  } else {
    if (host.length > 253 || !host.includes('.') ||
        host.split('.').some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)) ||
        /(^|\.)(localhost|local|internal|home|lan|arpa|onion|invalid|test|metadata|metadata\.azure\.com)$/.test(host)) {
      throw new BlockedTarget()
    }
    url.hostname = host
  }
  if (url.href.length > 2048) throw new BlockedTarget()
  return url
}
