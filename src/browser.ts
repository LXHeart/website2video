import { chromium } from 'playwright'

// Every allowed site request is fulfilled by Node. All other networking hits a dead proxy.
export function launch() {
  return chromium.launch({
    chromiumSandbox:true, timeout:15000,
    env: Object.fromEntries(['PATH','HOME','LANG','TMPDIR','LD_LIBRARY_PATH']
      .filter(k=>process.env[k]).map(k=>[k,process.env[k]!])),
    args:['--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=<-loopback>',
      '--disable-background-networking','--disable-quic','--disable-extensions',
      '--force-webrtc-ip-handling-policy=disable_non_proxied_udp','--disable-dev-shm-usage']
  })
}
