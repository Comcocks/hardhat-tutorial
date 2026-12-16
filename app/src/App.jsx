import { useState } from 'react'
import { ethers } from 'ethers'
import './App.css'

const ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function symbol() view returns (string)',
  'function transfer(address to, uint256 amount)',
  'event Transfer(address indexed from, address indexed to, uint256 amount)'
]
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS

function App() {
  const [account, setAccount] = useState('')
  const [tokens, setTokens] = useState('no')
  const [error, setError] = useState('')

  async function getConnection() {
    if (!window.ethereum) throw new Error('MetaMask is not installed')
    if (!ethers.utils.isAddress(CONTRACT_ADDRESS || '')) {
      throw new Error('Set VITE_CONTRACT_ADDRESS in app/.env.local')
    }
    const provider = new ethers.providers.Web3Provider(window.ethereum)
    const accounts = await provider.send('eth_requestAccounts', [])
    const network = await provider.getNetwork()
    if (network.chainId !== 31337) throw new Error('Select the Hardhat network')
    if (await provider.getCode(CONTRACT_ADDRESS) === '0x') {
      throw new Error('Token contract is not deployed at this address')
    }
    const signer = provider.getSigner()
    const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer)
    return { account: accounts[0], contract }
  }

  async function updateAccount() {
    setError('')
    try {
      const { account, contract } = await getConnection()
      const balance = await contract.balanceOf(account)
      setAccount(account)
      setTokens(balance.toString())
    } catch (err) {
      setError(err.reason || err.message)
    }
  }

  async function transferToken() {
    setError('')
    try {
      const address = document.getElementById('address').value.trim()
      const amount = document.getElementById('amount').value.trim()
      const { contract } = await getConnection()
      const trx = await contract.transfer(address, amount)
      await trx.wait()
      await updateAccount()
    } catch (err) {
      setError(err.reason || err.message)
    }
  }

  return (
    <>
      <h1>Token vending machine</h1>
      <h3>Current account {account} has {tokens} Tokens</h3>
      <button onClick={updateAccount}>Update Balance</button>
      <div>
        <label>Send to:
          <input type="text" id="address" />
        </label>
        <label>Amount:
          <input type="text" id="amount" />
        </label>
        <button onClick={transferToken}>Transfer</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </>
  )
}

export default App
