import { Server, TransactionBuilder, Networks, Operation, Keypair } from '@stellar/stellar-sdk';

export default async function handler(req, res) {
  // 1. Initialize the Stellar Horizon Server for Testnet
  const server = new Server('https://horizon-testnet.stellar.org');
  
  // 2. Load your keys safely from environment variables
  const secretKey = process.env.QUEST_SECRET_KEY;
  if (!secretKey) {
    return res.status(500).json({ error: "Missing QUEST_SECRET_KEY environment variable." });
  }
  
  const sourceKeypair = Keypair.fromSecret(secretKey);
  const publicKey = sourceKeypair.publicKey();

  try {
    // 3. Fetch latest account details to get the sequence number
    const account = await server.loadAccount(publicKey);

    // 4. Build the transaction mapping your home domain
    const transaction = new TransactionBuilder(account, {
      fee: '100',
      networkPassphrase: Networks.TESTNET,
    })
      .addOperation(
        Operation.setOptions({
          homeDomain: 'stellar-quest-domain.vercel.app', // Replace with your actual Vercel domain
        })
      )
      .setTimeout(30)
      .build();

    // 5. Cryptographically sign the transaction
    transaction.sign(sourceKeypair);

    // 6. Submit to the ledger
    const result = await server.submitTransaction(transaction);

    // 7. Return success back to the browser
    return res.status(200).json({
      message: "Transaction successfully submitted!",
      hash: result.hash,
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Transaction failed",
      details: error.response?.data || error.message,
    });
  }
}
