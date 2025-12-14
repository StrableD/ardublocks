import CliArduinoGrpcClient from 'src/link/desktop/CliArduinoGrpcClient';

async function main() {
  const client = new CliArduinoGrpcClient();
  await client.init();
  console.log('Version:', await client.getVersion());
  console.log('Boards:', await client.listBoards());
}

main().catch(err => {
  console.error('Error in CLI client test:', err);
  process.exit(1);
});
