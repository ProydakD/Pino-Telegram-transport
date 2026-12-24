import { once } from 'node:events';
import type { ClientRequest } from 'node:http';
import { request, type RequestOptions } from 'node:https';
import { isIP } from 'node:net';
import { connect as connectTls, type TLSSocket } from 'node:tls';
import { Agent, type AgentConnectOpts } from 'agent-base';
import { openHttpTunnel } from './http-connect';
import { connectSocks5 } from './socks5';
import type { RequestDeadline } from './utils';

interface ProxyAttempt {
  signal?: AbortSignal;
  deadline?: RequestDeadline;
  afterProxyAddress?: string;
}

export class TelegramProxyAgent extends Agent {
  readonly #proxy: URL;
  readonly #attempts = new WeakMap<ClientRequest, ProxyAttempt>();
  readonly #pending = new Set<AbortController>();
  #closed = false;

  constructor(proxy: URL) {
    super({ keepAlive: true, maxFreeSockets: 1 });
    // Агент обслуживает только HTTPS. Не даём agent-base определять протокол по стеку ошибок.
    this.protocol = 'https:';
    this.defaultPort = 443;
    this.#proxy = proxy;
  }

  getProxyUrl(): URL {
    return this.#proxy;
  }

  createRequest(
    url: string,
    { deadline, afterProxyAddress, ...options }: RequestOptions & ProxyAttempt,
  ): ClientRequest {
    if (this.#closed) throw new Error('Прокси-агент закрыт');
    const { signal } = options;
    signal?.throwIfAborted();
    const { protocol, hostname, port, pathname, search } = new URL(url);
    // Node 18.12 переносит href и pathname из URL в отладочный вывод агента.
    // Токен нужен только в пути запроса, а не в параметрах подключения.
    const req = request({
      ...options,
      agent: this,
      protocol,
      hostname: hostname.replace(/^\[|\]$/g, ''),
      port,
      path: pathname + search,
    });
    // Node привязывает signal к ClientRequest, но не передаёт его агенту.
    // agent-base вызывает connect асинхронно, после регистрации сигнала.
    this.#attempts.set(req, { signal, deadline, afterProxyAddress });
    return req;
  }

  async connect(req: ClientRequest, options: AgentConnectOpts) {
    if (this.#closed) throw new Error('Прокси-агент закрыт');
    const attempt = this.#attempts.get(req) ?? {};
    const { signal } = attempt;
    signal?.throwIfAborted();

    const handshake = new AbortController();
    const abort = () => handshake.abort(signal?.reason);
    signal?.addEventListener('abort', abort, { once: true });
    this.#pending.add(handshake);
    try {
      const socket = await this.#openTunnel(options, handshake.signal, attempt);
      if (handshake.signal.aborted) {
        socket.destroy();
        handshake.signal.throwIfAborted();
      }
      return socket;
    } finally {
      // Установленный туннель может обслуживать другие запросы. Сигнал первого
      // запроса больше не должен прерывать соединение с прокси.
      signal?.removeEventListener('abort', abort);
      this.#pending.delete(handshake);
    }
  }

  destroy(): void {
    this.#closed = true;
    // Agent.destroy видит только сокеты, уже переданные HTTP-клиенту.
    for (const handshake of this.#pending) handshake.abort();
    super.destroy();
  }

  async #openTunnel(
    options: AgentConnectOpts,
    signal: AbortSignal,
    { deadline, afterProxyAddress }: ProxyAttempt,
  ) {
    if (!options.secureEndpoint || !options.host) throw new Error('Прокси требует HTTPS-адрес');
    const { host, port, servername } = options;
    const target = { host, port };
    const socket = this.#proxy.protocol.startsWith('socks5')
      ? await connectSocks5(this.#proxy, target, signal, deadline)
      : await openHttpTunnel(this.#proxy, target, signal, afterProxyAddress);
    let secureSocket: TLSSocket | undefined;
    try {
      signal.throwIfAborted();
      // Выбор IP для прокси и SOCKS CONNECT не меняет TLS-имя Bot API.
      secureSocket = connectTls({
        ...options,
        path: undefined,
        servername: servername ?? (isIP(host) ? undefined : host),
        socket,
      });
      // Иначе HTTP-клиент может принять входящие байты TLS за данные до запроса.
      await once(secureSocket, 'secureConnect', { signal });
      return secureSocket;
    } catch (error) {
      (secureSocket ?? socket).destroy();
      throw error;
    }
  }
}
