import {TryAgainSoonError} from '@pma-functions/shared/src/errors';
import {createTunnel} from 'tunnel-ssh';

const tunnelOptions = {
  autoClose: false,
};

const serverOptions = {
  // host: '127.0.0.1',
  port: 0, //3306,
};

const sshOptions = {
  host: '35.209.185.69',
  port: 22,
  username: 'ssh_tunnel',
  privateKey: process.env.SSH_KEY?.replace(/\\n/g, '\n') ?? '',
};

class Tunnel {
  private serverKey = (dstAddr: string, dstPort: any) => `${dstAddr}:${dstPort}`;
  private static tunnels: any = {};

  async initTunnel(dstAddr: string, dstPort: any) {
    try {
      const [tunnelServer, tunnelClient] = await createTunnel(tunnelOptions, serverOptions, sshOptions, {
        srcAddr: '127.0.0.1',
        srcPort: 0,
        dstAddr,
        dstPort,
      });

      console.log('Tunnel server listens on ', (tunnelServer.address() as any).port);
      const tunnelPort = (tunnelServer.address() as any).port;

      tunnelServer.on('error', (err: any) => {
        console.log('Tunnel client error', err);
      });
      tunnelServer.on('connection', (d: any) => {
        console.log('Tunnel server connection', d);
      });

      return {
        tunnelServer,
        tunnelClient,
        tunnelPort,
      };
    } catch (err) {
      console.error('tunnel error: ', err);
      if (err.message.includes('Connection lost before handshake')) {
        throw new TryAgainSoonError(err.message);
      }
      throw err;
    }
  }

  public async getTunnel(dstAddr: string, dstPort: any) {
    const key = this.serverKey(dstAddr, dstPort);
    let tunnel: any = Tunnel.tunnels[key];
    if (!tunnel || !tunnel.tunnelClient._sock.writable) {
      if (tunnel && !tunnel.tunnelClient._sock.writable) {
        console.warn('Tunnel is not writable, creating new tunnel');
      }
      tunnel = await this.initTunnel(dstAddr, dstPort);
      Tunnel.tunnels[key] = tunnel;
    }
    return tunnel;
  }
}

export default new Tunnel();
