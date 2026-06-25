# 🏦 Mini World Bank - Karachi Edition

A complete React banking simulation game with stock trading, casino games, and admin controls.

## 🎮 Features

- **3 Players**: Asfand (Admin), Mahnoor, Mahtab
- **PIN-based Login**: 4-digit PIN authentication
- **Banking**: Add, deduct, and send money
- **Stock Market**: 12 stocks with live price updates every 6 seconds
- **Casino**: Slots, Blackjack, Dice, Spin the Wheel, Coin Flip
- **Admin Dashboard**: Approve payouts, apply taxes, give bonuses
- **Leaderboard**: Real-time net worth tracking
- **Persistent Storage**: All data saved to localStorage

## 🚀 Getting Started

### Local Development

```bash
npm install
npm start
```

The app will open at `http://localhost:3000`

### Player Credentials

| Player  | Emoji | PIN  | Admin | Starting Balance |
|---------|-------|------|-------|------------------|
| Asfand  | 👑    | 9090 | Yes   | ₭500             |
| Mahnoor | 🌸    | 1278 | No    | ₭500             |
| Mahtab  | ⚡    | 2716 | No    | ₭500             |

## 💰 Game Modes

### Admin (Asfand Only)
- View all accounts
- Approve/reject casino payouts
- Apply bank taxes
- Give bonuses to all players
- Set tax rates

### Regular Players
- Send money to other players
- Play casino games
- Trade stocks
- View transaction history
- Check leaderboard

## 🎰 Casino Games

- **Slots**: Match symbols for multipliers (3x-20x)
- **Blackjack**: Beat the dealer
- **Dice**: Guess high or low
- **Wheel**: Spin for random multipliers
- **Coin Flip**: 50/50 chance to double

## 📈 Stock Market

- 12 Karachi-themed stocks
- Prices update every 6 seconds
- Market events: Crashes, bull runs, bear modes
- Breaking news affects stock prices
- Buy/sell to build your portfolio

## 🛠️ Tech Stack

- React 18
- Tailwind CSS
- localStorage for persistence
- No external API calls

## 📱 Responsive Design

- Mobile-first approach
- Works on all screen sizes
- Max-width 440px for optimal mobile experience

## 💾 Data Persistence

All game state is automatically saved to browser localStorage:
- Player balances
- Transaction history
- Stock prices
- Casino payouts
- Notifications

## 🎯 Gameplay Tips

1. **For Asfand**: Approve payouts strategically to maintain balance
2. **For Mahnoor & Mahtab**: Trade stocks and play casino to grow your wealth
3. **Everyone**: Send money to strategic allies for collaborative gameplay
4. **Watch the news**: Stock prices move based on breaking headlines

## 📄 License

MIT
