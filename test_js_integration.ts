import { SentinelXClient } from './sentinelx-js-sdk/src';

async function main() {
  console.log('Testing SentinelX JS SDK Integration...');

  const client = new SentinelXClient('http://localhost:8000');

  const authSuccess = await client.registerProject({
    project_id: 'redrainbow-node-02',
    api_key: 'test_key_abc'
  });

  if (authSuccess) {
    console.log('Successfully registered with SentinelX!');

    console.log('Sending heartbeat...');
    await client.sendHeartbeat({
      project_id: 'redrainbow-node-02',
      status: 'healthy',
      timestamp: new Date().toISOString(),
      active_connections: 5,
      metrics: { scan_queue: 12 }
    });
    console.log('Heartbeat sent.');

    console.log('Sending security event...');
    await client.sendSecurityEvent({
      project_id: 'redrainbow-node-02',
      event_type: 'vulnerability_found',
      severity: 'high',
      details: { cve: 'CVE-2023-1234', package: 'openssl' }
    });
    console.log('Security event sent.');

  } else {
    console.error('Failed to register.');
  }
}

main().catch(console.error);
