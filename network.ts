import Peer, { type DataConnection } from 'peerjs'
import type { State, Input } from './world'
export type Packet = {
  start?: State
  state?: State
  input?: Input
  exit?: boolean
}
export class Room {
  peer: Peer
  channel?: DataConnection
  host: boolean
  code: string
  receive: (packet: Packet) => void = () => {}
  closed = false
  constructor(code: string, notify: (text: string, ready: boolean) => void) {
    this.host = !code
    this.code = code || String(Math.floor(Math.random() * 9000) + 1000)
    const options = {
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ],
      },
    }
    const id = 'neon-vice-89-' + this.code
    const p = (this.peer = this.host
      ? new Peer(id, options)
      : new Peer(options))
    const fail = (text: string) => {
      if (!this.closed) {
        notify(text, false)
        this.close()
      }
    }
    const limit = setTimeout(() => {
      if (!this.channel?.open && (!this.host || !p.open))
        fail('Время соединения истекло')
    }, 18000)
    p.on('close', () => clearTimeout(limit))
    const bind = (c: DataConnection) => {
      if (this.channel) {
        c.close()
        return
      }
      this.channel = c
      c.on('open', () => notify('Связь установлена', true))
      c.on('close', () => fail('Игрок отключился'))
      c.on('error', () => fail('Ошибка канала'))
      c.on('data', (v) => {
        if (v && typeof v === 'object') this.receive(v as Packet)
      })
    }
    p.on('open', () => {
      if (this.host) notify('Ожидание второго игрока…', false)
      else bind(p.connect(id, { reliable: true }))
    })
    p.on('connection', (c) => {
      if (this.host) bind(c)
      else c.close()
    })
    p.on('error', () => fail('Комната недоступна. Попробуйте ещё раз.'))
  }
  send(v: Packet) {
    if (this.channel?.open) this.channel.send(v)
  }
  close() {
    this.closed = true
    this.peer.destroy()
  }
}
