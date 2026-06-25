import React, { useState, useEffect, useRef } from 'react';

// ============================================================================
// MINI WORLD BANK - KARACHI EDITION
// ============================================================================

const MiniWorldBank = () => {
  // ==================== STATE MANAGEMENT ====================
  const [gameState, setGameState] = useState(() => {
    const saved = localStorage.getItem('miniWorldBankState');
    if (saved) return JSON.parse(saved);

    return {
      players: {
        asfand: {
          name: 'Asfand',
          emoji: '👑',
          color: '#7C6FFF',
          pin: '9090',
          isAdmin: true,
          balance: 500,
          transactions: [],
          portfolio: {},
          creditScore: 500,
          loans: [],
          savings: [],
          achievements: [],
        },
        mahnoor: {
          name: 'Mahnoor',
          emoji: '🌸',
          color: '#FF6BA8',
          pin: '1278',
          isAdmin: false,
          balance: 500,
          transactions: [],
          portfolio: {},
          creditScore: 500,
          loans: [],
          savings: [],
          achievements: [],
        },
        mahtab: {
          name: 'Mahtab',
          emoji: '⚡',
          color: '#FFB830',
          pin: '2716',
          isAdmin: false,
          balance: 500,
          transactions: [],
          portfolio: {},
          creditScore: 500,
          loans: [],
          savings: [],
          achievements: [],
        },
      },
      currentUser: null,
      screen: 'login',
      stocks: initializeStocks(),
      marketMode: 'NORMAL',
      marketEventActive: null,
      bullTrendCounter: 0,
      bearTrendCounter: 0,
      notifications: [],
      pendingPayouts: [],
      bankTaxRate: 0,
      halted: {},
      newsHeadlineIndex: 0,
      lastNewsTime: Date.now(),
      sessionStartTime: Date.now(),
    };
  });

  const [pinInput, setPinInput] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [showModal, setShowModal] = useState(null);
  const [modalData, setModalData] = useState({});
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('info');
  const notificationEndRef = useRef(null);

  // ==================== INITIALIZE STOCKS ====================
  function initializeStocks() {
    const stocks = [
      { id: 'king', name: 'King Asfand Enterprises', emoji: '👑', playerId: 'asfand' },
      { id: 'asfand-co', name: 'Asfand & Co.', emoji: '🏢', playerId: 'asfand' },
      { id: 'mahnoor', name: 'Mahnoor Industries', emoji: '🌸', playerId: 'mahnoor' },
      { id: 'mahtab', name: 'Mahtab Power Corp', emoji: '⚡', playerId: 'mahtab' },
      { id: 'sharks', name: 'Karachi Sharks Ltd', emoji: '🦈', playerId: null },
      { id: 'dha', name: 'DHA Capital Group', emoji: '🌴', playerId: null },
      { id: 'clifton', name: 'Clifton Meme Stocks', emoji: '🔥', playerId: null },
      { id: 'defence', name: 'Defence Motors', emoji: '🏎️', playerId: null },
      { id: 'eats', name: 'Gulshan Eats Corp', emoji: '🍔', playerId: null },
      { id: 'pharma', name: 'Saddar Pharma Ltd', emoji: '💊', playerId: null },
      { id: 'heritage', name: 'Old City Heritage Fund', emoji: '🕌', playerId: null },
      { id: 'korangi', name: 'Korangi Tech Ventures', emoji: '🚀', playerId: null },
    ];

    return stocks.reduce((acc, stock) => {
      acc[stock.id] = {
        ...stock,
        price: Math.floor(Math.random() * 800) + 100,
        openPrice: Math.floor(Math.random() * 800) + 100,
        priceHistory: [Math.floor(Math.random() * 800) + 100],
        lastUpdateTime: Date.now(),
      };
      return acc;
    }, {});
  }

  // ==================== UTILITIES ====================
  const saveState = (newState) => {
    localStorage.setItem('miniWorldBankState', JSON.stringify(newState));
  };

  const showToast = (message, type = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => setToastMessage(''), 3000);
  };

  const addNotification = (message) => {
    const newNotification = {
      id: Date.now(),
      message,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameState((prev) => {
      const updated = {
        ...prev,
        notifications: [newNotification, ...prev.notifications].slice(0, 50),
      };
      saveState(updated);
      return updated;
    });
  };

  const addTransaction = (playerId, type, amount, reason) => {
    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[playerId].transactions.unshift({
        id: Date.now(),
        type,
        amount,
        reason,
        timestamp: new Date().toLocaleTimeString(),
        balance: updated.players[playerId].balance,
      });
      saveState(updated);
      return updated;
    });
  };

  const updateBalance = (playerId, amount, reason) => {
    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[playerId].balance += amount;
      addTransaction(playerId, amount > 0 ? 'credit' : 'debit', Math.abs(amount), reason);
      addNotification(`${updated.players[playerId].emoji} ${updated.players[playerId].name}: ${reason}`);
      saveState(updated);
      return updated;
    });
  };

  const getTotalNetWorth = (playerId) => {
    const player = gameState.players[playerId];
    let portfolioValue = 0;
    Object.entries(player.portfolio || {}).forEach(([stockId, shares]) => {
      if (gameState.stocks[stockId]) {
        portfolioValue += shares * gameState.stocks[stockId].price;
      }
    });
    return player.balance + portfolioValue;
  };

  // ==================== LOGIN ====================
  const handlePinInput = (digit) => {
    if (pinInput.length < 4) {
      setPinInput(pinInput + digit);
    }
  };

  const handlePinBackspace = () => {
    setPinInput(pinInput.slice(0, -1));
  };

  const handleLogin = () => {
    if (pinInput === selectedPlayer.pin) {
      setGameState((prev) => {
        const updated = { ...prev, currentUser: selectedPlayer.id, screen: selectedPlayer.isAdmin ? 'admin' : 'account' };
        saveState(updated);
        return updated;
      });
      setPinInput('');
      showToast('✅ Welcome!', 'success');
    } else {
      setPinInput('');
      showToast('❌ Wrong PIN! Try again.', 'error');
    }
  };

  // ==================== STOCK MARKET ====================
  useEffect(() => {
    const stockInterval = setInterval(() => {
      setGameState((prev) => {
        const updated = { ...prev };

        // Check for news headline trigger
        if (Date.now() - prev.lastNewsTime > 15000) {
          triggerNewsHeadline(updated);
          updated.lastNewsTime = Date.now();
          updated.newsHeadlineIndex = (prev.newsHeadlineIndex + 1) % 100;
        }

        // Check for market event
        if (Math.random() < 0.02) {
          const events = ['CRASH', 'BULL_RUN', 'BEAR_MODE', 'BULL_MODE'];
          const event = events[Math.floor(Math.random() * events.length)];
          updated.marketEventActive = event;
          updated.marketMode = event === 'CRASH' ? 'CRASH' : event === 'BULL_RUN' ? 'BULL_MODE' : event === 'BEAR_MODE' ? 'BEAR_MODE' : 'BULL_MODE';

          if (event === 'CRASH') {
            Object.keys(updated.stocks).forEach((stockId) => {
              const change = -(Math.random() * 0.2 + 0.3);
              updated.stocks[stockId].price = Math.max(10, Math.floor(updated.stocks[stockId].price * (1 + change)));
            });
            addNotification('📉 MARKET CRASH! All stocks dumping!');
          } else if (event === 'BULL_RUN') {
            updated.bullTrendCounter = 3;
            addNotification('📈 BULL RUN activated! Expect gains!');
          } else if (event === 'BEAR_MODE') {
            updated.bearTrendCounter = 60;
            addNotification('🐻 BEAR MODE active — caution advised');
          } else if (event === 'BULL_MODE') {
            updated.bullTrendCounter = 60;
            addNotification('🟢 BULL MODE — time to buy!');
          }
        }

        // Update stock prices
        Object.keys(updated.stocks).forEach((stockId) => {
          const stock = updated.stocks[stockId];
          let change = 0;

          if (updated.bearTrendCounter > 0) {
            change = -(Math.random() * 0.15);
          } else if (updated.bullTrendCounter > 0) {
            change = Math.random() * 0.15;
          } else {
            const isRare = Math.random() < 0.1;
            if (isRare) {
              change = Math.random() < 0.5 ? Math.random() * 0.4 + 0.4 : -(Math.random() * 0.4 + 0.4);
            } else {
              change = (Math.random() - 0.5) * 0.3;
            }
          }

          stock.price = Math.max(10, Math.floor(stock.price * (1 + change)));
          stock.priceHistory.push(stock.price);
          if (stock.priceHistory.length > 10) stock.priceHistory.shift();
        });

        // Stock correlations
        const kingPrice = updated.stocks.king.price;
        updated.stocks['asfand-co'].price = Math.max(10, Math.floor(updated.stocks['asfand-co'].price + (kingPrice - updated.stocks.king.openPrice) * 0.6));

        const dhaDumpTick = Math.random();
        if (dhaDumpTick < 0.3 && updated.stocks.dha.price > updated.stocks.dha.openPrice) {
          updated.stocks.defence.price = Math.max(10, Math.floor(updated.stocks.defence.price * 1.15));
        }

        // Decrement counters
        if (updated.bullTrendCounter > 0) updated.bullTrendCounter--;
        if (updated.bearTrendCounter > 0) updated.bearTrendCounter--;

        saveState(updated);
        return updated;
      });
    }, 6000);

    return () => clearInterval(stockInterval);
  }, []);

  const triggerNewsHeadline = (gameState) => {
    const headlines = {
      king: [
        { text: '👑 King Asfand Enterprises CEO spotted in Dubai on private jet 📈', change: 0.15 },
        { text: '👑 King Asfand Enterprises announces record quarterly profits', change: 0.2 },
        { text: '👑 King Asfand Enterprises under government investigation 📉', change: -0.15 },
        { text: '👑 King Asfand Enterprises signs deal with Saudi investors', change: 0.18 },
      ],
      'asfand-co': [
        { text: '🏢 Asfand & Co. launches new branch in Clifton', change: 0.12 },
        { text: '🏢 Asfand & Co. CFO resigns amid controversy 📉', change: -0.2 },
        { text: '🏢 Asfand & Co. wins national business award 📈', change: 0.15 },
      ],
      mahnoor: [
        { text: '🌸 Mahnoor Industries goes viral on Instagram 📈', change: 0.2 },
        { text: '🌸 Mahnoor Industries product recall issued 📉', change: -0.18 },
        { text: '🌸 Mahnoor Industries expands to UAE market', change: 0.14 },
      ],
      mahtab: [
        { text: '⚡ Mahtab Power Corp secures government energy contract 📈', change: 0.22 },
        { text: '⚡ Mahtab Power Corp plant catches fire 📉', change: -0.25 },
        { text: '⚡ Mahtab Power Corp announces dividend payout', change: 0.13 },
      ],
      sharks: [
        { text: '🦈 Karachi Sharks Ltd dominates Q3 earnings 📈', change: 0.18 },
        { text: '🦈 Karachi Sharks Ltd CEO arrested 📉', change: -0.22 },
        { text: '🦈 Karachi Sharks Ltd merges with DHA Capital', change: 0.16 },
      ],
      dha: [
        { text: '🌴 DHA Capital Group buys prime plot in Clifton 📈', change: 0.2 },
        { text: '🌴 DHA Capital Group faces property fraud allegations 📉', change: -0.18 },
        { text: '🌴 DHA Capital Group launches luxury apartments', change: 0.15 },
      ],
      clifton: [
        { text: '🔥 Clifton Meme Stocks trending on Twitter, up 80% 🚀', change: 0.4 },
        { text: '🔥 Clifton Meme Stocks — what even is this company? 📉', change: -0.3 },
        { text: '🔥 Clifton Meme Stocks endorsed by local influencer 📈', change: 0.25 },
      ],
      defence: [
        { text: '🏎️ Defence Motors unveils new electric vehicle 📈', change: 0.17 },
        { text: '🏎️ Defence Motors recalls 10,000 units 📉', change: -0.2 },
        { text: '🏎️ Defence Motors wins Karachi auto expo award', change: 0.14 },
      ],
      eats: [
        { text: '🍔 Gulshan Eats Corp opens 50 new locations 📈', change: 0.19 },
        { text: '🍔 Gulshan Eats Corp hit with food safety violation 📉', change: -0.16 },
        { text: '🍔 Gulshan Eats Corp partners with food delivery giant', change: 0.13 },
      ],
      pharma: [
        { text: '💊 Saddar Pharma Ltd gets FDA approval for new drug 📈', change: 0.22 },
        { text: '💊 Saddar Pharma Ltd patent expires, generics flood market 📉', change: -0.2 },
        { text: '💊 Saddar Pharma Ltd announces cancer treatment breakthrough', change: 0.18 },
      ],
      heritage: [
        { text: '🕌 Old City Heritage Fund backed by UNESCO grant 📈', change: 0.15 },
        { text: '🕌 Old City Heritage Fund faces funding crisis 📉', change: -0.18 },
        { text: '🕌 Old City Heritage Fund restoration project goes viral', change: 0.16 },
      ],
      korangi: [
        { text: '🚀 Korangi Tech Ventures raises ₭10M Series A 📈', change: 0.25 },
        { text: '🚀 Korangi Tech Ventures founder quits 📉', change: -0.22 },
        { text: '🚀 Korangi Tech Ventures launches AI product, stock surges', change: 0.28 },
      ],
    };

    const stockIds = Object.keys(headlines);
    const randomStockId = stockIds[Math.floor(Math.random() * stockIds.length)];
    const stockHeadlines = headlines[randomStockId];
    const headline = stockHeadlines[Math.floor(Math.random() * stockHeadlines.length)];

    const stock = gameState.stocks[randomStockId];
    const priceChange = stock.price * headline.change;
    stock.price = Math.max(10, Math.floor(stock.price + priceChange));

    addNotification(`📰 ${headline.text}`);
    return headline;
  };

  // ==================== CASINO ====================
  const playSlotMachine = (bet) => {
    const player = gameState.players[gameState.currentUser];
    if (player.balance < bet) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }

    const symbols = ['🍒', '🍋', '🍇', '⭐', '💎', '👑'];
    const reel1 = symbols[Math.floor(Math.random() * symbols.length)];
    const reel2 = symbols[Math.floor(Math.random() * symbols.length)];
    const reel3 = symbols[Math.floor(Math.random() * symbols.length)];

    let winMultiplier = 0;
    if (reel1 === reel2 && reel2 === reel3) {
      if (reel1 === '💎') winMultiplier = 10;
      else if (reel1 === '👑') winMultiplier = 20;
      else if (reel1 === '⭐') winMultiplier = 5;
      else winMultiplier = 3;
    } else if (reel1 === reel2 || reel2 === reel3 || reel1 === reel3) {
      winMultiplier = 1.5;
    }

    const payout = Math.floor(bet * winMultiplier);
    const result = `${reel1}${reel2}${reel3} - ${winMultiplier > 0 ? `Won ₭${payout}` : 'Lost'}`;

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance -= bet;
      if (payout > 0) {
        updated.pendingPayouts.push({
          id: Date.now(),
          playerId: gameState.currentUser,
          game: 'Slot Machine',
          bet,
          payout,
          result,
          status: 'pending',
        });
      }
      saveState(updated);
      return updated;
    });

    showToast(`🎰 ${result}`, payout > 0 ? 'success' : 'info');
    setShowModal(null);
  };

  const playBlackjack = (bet) => {
    const player = gameState.players[gameState.currentUser];
    if (player.balance < bet) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }

    const playerCard = Math.floor(Math.random() * 21) + 1;
    const dealerCard = Math.floor(Math.random() * 21) + 1;

    let result = '';
    let winMultiplier = 0;

    if (playerCard > 21) {
      result = 'Bust! You lose.';
    } else if (dealerCard > 21) {
      result = 'Dealer bust! You win!';
      winMultiplier = 2;
    } else if (playerCard > dealerCard) {
      result = 'You win!';
      winMultiplier = 2;
    } else if (playerCard === dealerCard) {
      result = 'Push! Money back.';
      winMultiplier = 1;
    } else {
      result = 'Dealer wins.';
    }

    const payout = Math.floor(bet * winMultiplier);

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance -= bet;
      if (payout > 0) {
        updated.pendingPayouts.push({
          id: Date.now(),
          playerId: gameState.currentUser,
          game: 'Blackjack',
          bet,
          payout,
          result,
          status: 'pending',
        });
      }
      saveState(updated);
      return updated;
    });

    showToast(`🃏 ${result}`, payout > 0 ? 'success' : 'info');
    setShowModal(null);
  };

  const playDiceRoll = (bet, choice) => {
    const player = gameState.players[gameState.currentUser];
    if (player.balance < bet) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }

    const roll = Math.floor(Math.random() * 6) + 1;
    const isWin = (choice === 'low' && roll <= 3) || (choice === 'high' && roll >= 4);
    const payout = isWin ? bet * 2 : 0;
    const result = `Rolled ${roll} - ${isWin ? 'Win!' : 'Lose'}`;

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance -= bet;
      if (payout > 0) {
        updated.pendingPayouts.push({
          id: Date.now(),
          playerId: gameState.currentUser,
          game: 'Dice Roll',
          bet,
          payout,
          result,
          status: 'pending',
        });
      }
      saveState(updated);
      return updated;
    });

    showToast(`🎲 ${result}`, isWin ? 'success' : 'info');
    setShowModal(null);
  };

  const playSpinWheel = (bet) => {
    const player = gameState.players[gameState.currentUser];
    if (player.balance < bet) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }

    const segments = ['💀 Lose', '2x', '💀 Lose', '3x', '💀 Lose', '5x', '1.5x', '💀 Lose'];
    const spinResult = segments[Math.floor(Math.random() * segments.length)];
    let winMultiplier = 0;

    if (spinResult === '2x') winMultiplier = 2;
    else if (spinResult === '3x') winMultiplier = 3;
    else if (spinResult === '5x') winMultiplier = 5;
    else if (spinResult === '1.5x') winMultiplier = 1.5;

    const payout = Math.floor(bet * winMultiplier);
    const result = `${spinResult} - ${winMultiplier > 0 ? `Won ₭${payout}` : 'Lost'}`;

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance -= bet;
      if (payout > 0) {
        updated.pendingPayouts.push({
          id: Date.now(),
          playerId: gameState.currentUser,
          game: 'Spin the Wheel',
          bet,
          payout,
          result,
          status: 'pending',
        });
      }
      saveState(updated);
      return updated;
    });

    showToast(`🎡 ${result}`, payout > 0 ? 'success' : 'info');
    setShowModal(null);
  };

  const playCoinFlip = (bet, choice) => {
    const player = gameState.players[gameState.currentUser];
    if (player.balance < bet) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }

    const result = Math.random() < 0.5 ? 'heads' : 'tails';
    const isWin = choice === result;
    const payout = isWin ? bet * 2 : 0;
    const resultText = `${isWin ? 'You called ' : 'Wrong! '}${result} - ${isWin ? 'Win!' : 'Lose'}`;

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance -= bet;
      if (payout > 0) {
        updated.pendingPayouts.push({
          id: Date.now(),
          playerId: gameState.currentUser,
          game: 'Coin Flip',
          bet,
          payout,
          resultText,
          status: 'pending',
        });
      }
      saveState(updated);
      return updated;
    });

    showToast(`🪙 ${resultText}`, isWin ? 'success' : 'info');
    setShowModal(null);
  };

  const approvePayout = (payoutId) => {
    setGameState((prev) => {
      const updated = { ...prev };
      const payout = updated.pendingPayouts.find((p) => p.id === payoutId);
      if (payout) {
        updated.players[payout.playerId].balance += payout.payout;
        addTransaction(payout.playerId, 'credit', payout.payout, `🎰 Casino Win`);
        payout.status = 'approved';
      }
      saveState(updated);
      return updated;
    });
    showToast('✅ Payout approved', 'success');
  };

  const rejectPayout = (payoutId) => {
    setGameState((prev) => {
      const updated = { ...prev };
      const payout = updated.pendingPayouts.find((p) => p.id === payoutId);
      if (payout) {
        addTransaction(payout.playerId, 'debit', payout.payout, `🎰 Casino Rejected`);
        payout.status = 'rejected';
      }
      saveState(updated);
      return updated;
    });
    showToast('❌ Payout rejected', 'info');
  };

  // ==================== STOCK TRADING ====================
  const buyStock = (stockId, shares) => {
    const player = gameState.players[gameState.currentUser];
    const stock = gameState.stocks[stockId];
    const cost = stock.price * shares;

    if (player.balance < cost) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance -= cost;
      updated.players[gameState.currentUser].portfolio[stockId] = (updated.players[gameState.currentUser].portfolio[stockId] || 0) + shares;
      addTransaction(gameState.currentUser, 'stock_buy', cost, `Bought ${shares} shares of ${stock.name}`);
      saveState(updated);
      return updated;
    });

    showToast(`✅ Bought ${shares} shares of ${stock.emoji} ${stock.name}`, 'success');
    setShowModal(null);
  };

  const sellStock = (stockId, shares) => {
    const player = gameState.players[gameState.currentUser];
    const stock = gameState.stocks[stockId];
    const proceeds = stock.price * shares;

    if ((player.portfolio[stockId] || 0) < shares) {
      showToast('❌ Not enough shares', 'error');
      return;
    }

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance += proceeds;
      updated.players[gameState.currentUser].portfolio[stockId] -= shares;
      if (updated.players[gameState.currentUser].portfolio[stockId] <= 0) {
        delete updated.players[gameState.currentUser].portfolio[stockId];
      }
      addTransaction(gameState.currentUser, 'stock_sell', proceeds, `Sold ${shares} shares of ${stock.name}`);
      saveState(updated);
      return updated;
    });

    showToast(`✅ Sold ${shares} shares of ${stock.emoji} ${stock.name}`, 'success');
    setShowModal(null);
  };

  // ==================== MONEY OPERATIONS ====================
  const addMoney = (amount, reason) => {
    if (amount <= 0) {
      showToast('❌ Enter a valid amount', 'error');
      return;
    }
    updateBalance(modalData.targetPlayer || gameState.currentUser, amount, `➕ ${reason}`);
    showToast('✅ Money added', 'success');
    setShowModal(null);
  };

  const deductMoney = (amount, reason) => {
    const player = gameState.players[modalData.targetPlayer || gameState.currentUser];
    if (amount <= 0) {
      showToast('❌ Enter a valid amount', 'error');
      return;
    }
    if (player.balance < amount) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }
    updateBalance(modalData.targetPlayer || gameState.currentUser, -amount, `➖ ${reason}`);
    showToast('✅ Money deducted', 'success');
    setShowModal(null);
  };

  const sendMoney = (recipientId, amount) => {
    const sender = gameState.players[gameState.currentUser];
    if (amount <= 0) {
      showToast('❌ Enter a valid amount', 'error');
      return;
    }
    if (sender.balance < amount) {
      showToast('❌ Insufficient balance', 'error');
      return;
    }

    setGameState((prev) => {
      const updated = { ...prev };
      updated.players[gameState.currentUser].balance -= amount;
      updated.players[recipientId].balance += amount;
      addTransaction(gameState.currentUser, 'send', amount, `Sent ₭${amount} to ${updated.players[recipientId].name}`);
      addTransaction(recipientId, 'receive', amount, `Received ₭${amount} from ${updated.players[gameState.currentUser].name}`);
      addNotification(`💸 ${updated.players[gameState.currentUser].name} sent ₭${amount} to ${updated.players[recipientId].name}`);
      saveState(updated);
      return updated;
    });

    showToast(`✅ Sent ₭${amount} to ${gameState.players[recipientId].name}`, 'success');
    setShowModal(null);
  };

  const applyBankTax = () => {
    if (gameState.bankTaxRate <= 0) {
      showToast('❌ Set a tax rate first', 'error');
      return;
    }

    setGameState((prev) => {
      const updated = { ...prev };
      Object.keys(updated.players).forEach((playerId) => {
        const taxAmount = Math.floor(updated.players[playerId].balance * (gameState.bankTaxRate / 100));
        updated.players[playerId].balance -= taxAmount;
        addTransaction(playerId, 'tax', taxAmount, `🏦 Tax Deduction (${gameState.bankTaxRate}%)`);
      });
      addNotification(`🏦 Bank Tax Applied: ${gameState.bankTaxRate}%`);
      saveState(updated);
      return updated;
    });

    showToast('✅ Tax applied', 'success');
  };

  const giveBonus = (amount) => {
    if (amount <= 0) {
      showToast('❌ Enter a valid amount', 'error');
      return;
    }

    setGameState((prev) => {
      const updated = { ...prev };
      Object.keys(updated.players).forEach((playerId) => {
        updated.players[playerId].balance += amount;
        addTransaction(playerId, 'bonus', amount, `🎁 Bonus from Bank`);
      });
      addNotification(`🎁 Bank gave ₭${amount} bonus to all players!`);
      saveState(updated);
      return updated;
    });

    showToast('✅ Bonus distributed', 'success');
    setShowModal(null);
  };

  // ==================== UI COMPONENTS ====================
  const LoginScreen = () => (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0A15] via-[#1a1a2e] to-[#0A0A15] flex flex-col items-center justify-center p-4">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-black mb-2 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
          🏦 MINI WORLD BANK
        </h1>
        <p className="text-xl text-gray-300">Karachi Edition</p>
      </div>

      {!selectedPlayer ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-2xl w-full mb-8">
          {Object.entries(gameState.players).map(([id, player]) => (
            <button
              key={id}
              onClick={() => setSelectedPlayer({ ...player, id })}
              className="p-6 rounded-2xl transition-all duration-300 transform hover:scale-105"
              style={{
                background: `linear-gradient(135deg, ${player.color}20, ${player.color}40)`,
                borderColor: player.color,
                border: '2px solid',
              }}
            >
              <div className="text-5xl mb-2">{player.emoji}</div>
              <div className="font-bold text-white text-lg">{player.name}</div>
              <div className="text-gray-300 text-sm">₭{player.balance}</div>
            </button>
          ))}
        </div>
      ) : (
        <div className="bg-[#1a1a2e] rounded-3xl p-8 max-w-md w-full border border-purple-500/20">
          <div className="text-center mb-6">
            <div className="text-6xl mb-2">{selectedPlayer.emoji}</div>
            <div className="text-2xl font-bold text-white">{selectedPlayer.name}</div>
            <button
              onClick={() => setSelectedPlayer(null)}
              className="text-sm text-gray-400 hover:text-white mt-2"
            >
              ← Change player
            </button>
          </div>

          <div className="text-center mb-6">
            <div className="text-4xl tracking-widest font-mono text-gray-400 mb-4">
              {pinInput.padEnd(4, '•')}
            </div>
            <p className="text-gray-500 text-sm">Enter your 4-digit PIN</p>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-4">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
              <button
                key={num}
                onClick={() => handlePinInput(String(num))}
                className="bg-gradient-to-br from-purple-600 to-purple-800 hover:from-purple-500 hover:to-purple-700 text-white font-bold py-4 rounded-lg transition-all"
              >
                {num}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handlePinInput('0')}
              className="bg-gradient-to-br from-purple-600 to-purple-800 hover:from-purple-500 hover:to-purple-700 text-white font-bold py-4 rounded-lg col-span-2 transition-all"
            >
              0
            </button>
            <button
              onClick={handlePinBackspace}
              className="bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-lg transition-all"
            >
              ⌫
            </button>
          </div>

          <button
            onClick={handleLogin}
            disabled={pinInput.length !== 4}
            className="w-full mt-6 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-400 hover:to-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-3 rounded-lg transition-all"
          >
            Login
          </button>
        </div>
      )}

      {toastMessage && (
        <div
          className={`fixed bottom-4 left-4 right-4 p-4 rounded-lg text-white font-semibold transition-all ${
            toastType === 'success'
              ? 'bg-green-600'
              : toastType === 'error'
              ? 'bg-red-600'
              : 'bg-blue-600'
          }`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );

  const AdminHomeScreen = () => {
    const totalSupply = Object.values(gameState.players).reduce((sum, p) => sum + p.balance, 0);
    const players = Object.entries(gameState.players);
    const richest = players.reduce((prev, [id, p]) => (getTotalNetWorth(id) > getTotalNetWorth(prev[0]) ? [id, p] : prev));

    const pendingCount = gameState.pendingPayouts.filter((p) => p.status === 'pending').length;

    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A0A15] via-[#1a1a2e] to-[#0A0A15] p-4 max-w-2xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-black text-purple-400">Admin Dashboard</h1>
          <button
            onClick={() => {
              setGameState((prev) => ({ ...prev, currentUser: null, screen: 'login' }));
              setPinInput('');
            }}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-all"
          >
            Logout
          </button>
        </div>

        {/* Treasury Card */}
        <div className="bg-gradient-to-br from-purple-900/40 to-blue-900/40 rounded-2xl p-6 mb-6 border border-purple-500/30">
          <div className="text-gray-300 text-sm mb-2">💰 Total Treasury</div>
          <div className="text-4xl font-bold text-white mb-4">₭{totalSupply}</div>
          <div className="flex h-4 rounded-full overflow-hidden">
            {players.map(([id, player]) => (
              <div
                key={id}
                style={{
                  width: `${(player.balance / totalSupply) * 100}%`,
                  backgroundColor: player.color,
                }}
              />
            ))}
          </div>
        </div>

        {/* Who's Winning */}
        {richest && (
          <div className="bg-gradient-to-br from-yellow-900/40 to-orange-900/40 rounded-2xl p-6 mb-6 border border-yellow-500/30">
            <div className="text-center">
              <div className="text-2xl mb-2">🏆 Who's Winning</div>
              <div className="text-3xl font-bold" style={{ color: richest[1].color }}>
                {richest[1].emoji} {richest[1].name}
              </div>
              <div className="text-gray-300 mt-2">
                Net Worth: ₭{getTotalNetWorth(richest[0])}
              </div>
            </div>
          </div>
        )}

        {/* Player Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {Object.entries(gameState.players).map(([id, player]) => (
            <div
              key={id}
              className="rounded-2xl p-4 border-2 transition-all"
              style={{
                background: `linear-gradient(135deg, ${player.color}20, ${player.color}10)`,
                borderColor: player.color,
              }}
            >
              <div className="text-3xl mb-2">{player.emoji}</div>
              <div className="font-bold text-white mb-1">{player.name}</div>
              <div className="text-sm text-gray-400 mb-3">₭{player.balance}</div>
              <div className="text-xs text-gray-500">
                Transactions: {player.transactions.length}
              </div>
            </div>
          ))}
        </div>

        {/* Pending Payouts */}
        {pendingCount > 0 && (
          <div className="bg-red-900/20 rounded-2xl p-6 mb-6 border border-red-500/30">
            <div className="text-red-400 font-bold mb-4">
              🎰 Pending Payouts ({pendingCount})
            </div>
            {gameState.pendingPayouts
              .filter((p) => p.status === 'pending')
              .map((payout) => (
                <div
                  key={payout.id}
                  className="bg-red-900/10 rounded-lg p-4 mb-3 flex justify-between items-center"
                >
                  <div>
                    <div className="font-semibold text-white">
                      {gameState.players[payout.playerId].emoji}{' '}
                      {gameState.players[payout.playerId].name}
                    </div>
                    <div className="text-sm text-gray-400">
                      {payout.game}: ₭{payout.bet} → ₭{payout.payout}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => approvePayout(payout.id)}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm transition-all"
                    >
                      ✅
                    </button>
                    <button
                      onClick={() => rejectPayout(payout.id)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1 rounded text-sm transition-all"
                    >
                      ❌
                    </button>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Admin Controls */}
        <div className="bg-blue-900/20 rounded-2xl p-6 mb-6 border border-blue-500/30">
          <div className="text-blue-400 font-bold mb-4">⚙️ Admin Controls</div>
          <div className="space-y-2">
            <button
              onClick={() => {
                const rate = prompt('Enter tax rate (%):', '5');
                if (rate) setGameState((prev) => ({ ...prev, bankTaxRate: parseInt(rate) }));
              }}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition-all text-sm"
            >
              Set Tax Rate ({gameState.bankTaxRate}%)
            </button>
            <button
              onClick={applyBankTax}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition-all text-sm"
            >
              Apply Tax Now
            </button>
            <button
              onClick={() => setShowModal('bonus')}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg transition-all text-sm"
            >
              Give Bonus to All
            </button>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setActiveTab('home')}
            className={`flex-1 py-3 rounded-lg font-bold transition-all ${
              activeTab === 'home'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            📊 Home
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex-1 py-3 rounded-lg font-bold transition-all ${
              activeTab === 'notifications'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            🔔 Feed
          </button>
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`flex-1 py-3 rounded-lg font-bold transition-all ${
              activeTab === 'leaderboard'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            🏆 Leaderboard
          </button>
        </div>

        {/* Notification Feed */}
        {activeTab === 'notifications' && (
          <div className="bg-[#1a1a2e] rounded-2xl p-6 border border-gray-500/20 max-h-96 overflow-y-auto">
            {gameState.notifications.length > 0 ? (
              gameState.notifications.map((notif) => (
                <div
                  key={notif.id}
                  className="py-3 border-b border-gray-700/50 text-sm"
                >
                  <div className="text-gray-300">{notif.message}</div>
                  <div className="text-gray-600 text-xs mt-1">{notif.timestamp}</div>
                </div>
              ))
            ) : (
              <div className="text-gray-500 text-center py-8">No notifications yet</div>
            )}
            <div ref={notificationEndRef} />
          </div>
        )}

        {/* Leaderboard */}
        {activeTab === 'leaderboard' && (
          <div className="bg-[#1a1a2e] rounded-2xl p-6 border border-gray-500/20">
            {Object.entries(gameState.players)
              .map(([id, player]) => ({
                id,
                ...player,
                netWorth: getTotalNetWorth(id),
              }))
              .sort((a, b) => b.netWorth - a.netWorth)
              .map((player, idx) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between py-3 border-b border-gray-700/50"
                  style={{ color: player.color }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold">
                      {idx === 0 ? '👑' : idx === 1 ? '🥈' : '��'}
                    </span>
                    <div>
                      <div className="font-bold">{player.name}</div>
                      <div className="text-sm text-gray-400">
                        ₭{player.balance} + ₭
                        {player.netWorth - player.balance} (stocks)
                      </div>
                    </div>
                  </div>
                  <div className="text-2xl font-bold">₭{player.netWorth}</div>
                </div>
              ))}
          </div>
        )}

        {/* Modal */}
        {showModal === 'bonus' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-purple-500/30">
              <h2 className="text-2xl font-bold text-white mb-4">Give Bonus</h2>
              <input
                type="number"
                placeholder="Amount (₭)"
                onChange={(e) => setModalData({ ...modalData, amount: parseInt(e.target.value) })}
                className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => giveBonus(modalData.amount)}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-bold transition-all"
                >
                  Give Bonus
                </button>
                <button
                  onClick={() => setShowModal(null)}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-bold transition-all"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const AccountScreen = () => {
    const player = gameState.players[gameState.currentUser];
    const transactions = player.transactions || [];

    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A0A15] via-[#1a1a2e] to-[#0A0A15] p-4 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <div className="text-5xl mb-2">{player.emoji}</div>
            <h1 className="text-3xl font-black" style={{ color: player.color }}>
              {player.name}
            </h1>
          </div>
          <button
            onClick={() => {
              setGameState((prev) => ({ ...prev, currentUser: null, screen: 'login' }));
              setPinInput('');
            }}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition-all"
          >
            Logout
          </button>
        </div>

        {/* Balance Card */}
        <div
          className="rounded-2xl p-6 mb-6 border-2 text-center"
          style={{
            background: `linear-gradient(135deg, ${player.color}30, ${player.color}10)`,
            borderColor: player.color,
          }}
        >
          <div className="text-gray-300 mb-2">Current Balance</div>
          <div className="text-5xl font-bold text-white mb-2">₭{player.balance}</div>
          <div className="text-sm text-gray-400">
            Net Worth: ₭{getTotalNetWorth(gameState.currentUser)}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          {player.isAdmin && (
            <>
              <button
                onClick={() => setShowModal('add')}
                className="bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-bold transition-all"
              >
                ➕ Add
              </button>
              <button
                onClick={() => setShowModal('deduct')}
                className="bg-red-600 hover:bg-red-700 text-white py-3 rounded-lg font-bold transition-all"
              >
                ➖ Deduct
              </button>
            </>
          )}
          <button
            onClick={() => setShowModal('send')}
            className="bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-lg font-bold transition-all"
          >
            💸 Send
          </button>
          <button
            onClick={() => setActiveTab('portfolio')}
            className="bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-bold transition-all"
          >
            📈 Portfolio
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 mb-6 overflow-x-auto">
          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-all ${
              activeTab === 'transactions'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            💳 Transactions
          </button>
          <button
            onClick={() => setActiveTab('portfolio')}
            className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-all ${
              activeTab === 'portfolio'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            📊 Portfolio
          </button>
          <button
            onClick={() => setActiveTab('market')}
            className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-all ${
              activeTab === 'market'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            📈 Market
          </button>
          <button
            onClick={() => setActiveTab('casino')}
            className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-all ${
              activeTab === 'casino'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            🎰 Casino
          </button>
          <button
            onClick={() => setActiveTab('leaderboard')}
            className={`px-4 py-2 rounded-lg font-bold whitespace-nowrap transition-all ${
              activeTab === 'leaderboard'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
            }`}
          >
            🏆 Leaderboard
          </button>
        </div>

        {/* Transactions Tab */}
        {activeTab === 'transactions' && (
          <div className="bg-[#1a1a2e] rounded-2xl p-6 border border-gray-500/20 max-h-96 overflow-y-auto">
            {transactions.length > 0 ? (
              transactions.map((txn) => (
                <div key={txn.id} className="py-3 border-b border-gray-700/50">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-white font-semibold">{txn.reason}</div>
                      <div className="text-xs text-gray-500">{txn.timestamp}</div>
                    </div>
                    <div
                      className="font-bold"
                      style={{
                        color: txn.type === 'credit' || txn.type === 'receive' ? '#4ade80' : '#ef4444',
                      }}
                    >
                      {txn.type === 'credit' || txn.type === 'receive' ? '+' : '-'}₭{txn.amount}
                    </div>
                  </div>
                  <div className="text-xs text-gray-600 mt-1">
                    Balance: ₭{txn.balance}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-gray-500 text-center py-8">No transactions</div>
            )}
          </div>
        )}

        {/* Portfolio Tab */}
        {activeTab === 'portfolio' && (
          <div className="bg-[#1a1a2e] rounded-2xl p-6 border border-gray-500/20">
            <div className="mb-4">
              <div className="text-gray-400 text-sm">Portfolio Value</div>
              <div className="text-3xl font-bold text-white">
                ₭
                {Object.entries(player.portfolio || {}).reduce((sum, [stockId, shares]) => {
                  return sum + (shares * gameState.stocks[stockId]?.price || 0);
                }, 0)}
              </div>
            </div>
            {Object.entries(player.portfolio || {}).length > 0 ? (
              Object.entries(player.portfolio).map(([stockId, shares]) => {
                const stock = gameState.stocks[stockId];
                const value = shares * stock.price;
                return (
                  <div key={stockId} className="py-3 border-b border-gray-700/50">
                    <div className="flex justify-between items-start mb-2">
                      <div className="font-semibold text-white">
                        {stock.emoji} {stock.name}
                      </div>
                      <button
                        onClick={() => {
                          setModalData({ stockId, action: 'sell' });
                          setShowModal('stock');
                        }}
                        className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition-all"
                      >
                        Sell
                      </button>
                    </div>
                    <div className="text-sm text-gray-400">
                      {shares} shares @ ₭{stock.price} = ₭{value}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-gray-500 text-center py-8">No stocks owned</div>
            )}
          </div>
        )}

        {/* Market Tab */}
        {activeTab === 'market' && (
          <div className="bg-[#1a1a2e] rounded-2xl p-6 border border-gray-500/20">
            <div className="mb-4 text-center">
              <div className="text-sm text-gray-400 mb-2">Market Status</div>
              <div className="text-lg font-bold">
                {gameState.marketMode === 'BULL_MODE'
                  ? '🟢 BULL MODE'
                  : gameState.marketMode === 'BEAR_MODE'
                  ? '🔴 BEAR MODE'
                  : gameState.marketMode === 'CRASH'
                  ? '💥 CRASH'
                  : '⚪ NORMAL'}
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto space-y-2">
              {Object.entries(gameState.stocks).map(([id, stock]) => {
                const change = ((stock.price - stock.openPrice) / stock.openPrice) * 100;
                const isUp = change >= 0;
                return (
                  <div
                    key={id}
                    className="bg-gray-900/50 rounded-lg p-3 flex justify-between items-center border border-gray-700/50"
                  >
                    <div className="flex-1">
                      <div className="font-semibold text-white">
                        {stock.emoji} {stock.name}
                      </div>
                      <div className="text-sm text-gray-400">₭{stock.price}</div>
                    </div>
                    <div className="text-right">
                      <div
                        className="font-bold"
                        style={{ color: isUp ? '#4ade80' : '#ef4444' }}
                      >
                        {isUp ? '📈' : '📉'} {change.toFixed(1)}%
                      </div>
                      <button
                        onClick={() => {
                          setModalData({ stockId: id, action: 'buy' });
                          setShowModal('stock');
                        }}
                        className="text-xs bg-green-600 hover:bg-green-700 text-white px-2 py-1 rounded mt-1 transition-all"
                      >
                        Buy
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Casino Tab */}
        {activeTab === 'casino' && (
          <div className="bg-[#1a1a2e] rounded-2xl p-6 border border-gray-500/20">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setShowModal('slots')}
                className="bg-gradient-to-br from-purple-600 to-purple-800 hover:from-purple-500 hover:to-purple-700 text-white py-6 rounded-lg font-bold transition-all"
              >
                🎰<br />Slots
              </button>
              <button
                onClick={() => setShowModal('blackjack')}
                className="bg-gradient-to-br from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white py-6 rounded-lg font-bold transition-all"
              >
                🃏<br />Blackjack
              </button>
              <button
                onClick={() => setShowModal('dice')}
                className="bg-gradient-to-br from-green-600 to-green-800 hover:from-green-500 hover:to-green-700 text-white py-6 rounded-lg font-bold transition-all"
              >
                🎲<br />Dice
              </button>
              <button
                onClick={() => setShowModal('wheel')}
                className="bg-gradient-to-br from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700 text-white py-6 rounded-lg font-bold transition-all"
              >
                🎡<br />Wheel
              </button>
              <button
                onClick={() => setShowModal('coin')}
                className="bg-gradient-to-br from-yellow-600 to-yellow-800 hover:from-yellow-500 hover:to-yellow-700 text-white py-6 rounded-lg font-bold transition-all col-span-2"
              >
                🪙 Coin Flip
              </button>
            </div>
          </div>
        )}

        {/* Leaderboard Tab */}
        {activeTab === 'leaderboard' && (
          <div className="bg-[#1a1a2e] rounded-2xl p-6 border border-gray-500/20">
            {Object.entries(gameState.players)
              .map(([id, p]) => ({
                id,
                ...p,
                netWorth: getTotalNetWorth(id),
              }))
              .sort((a, b) => b.netWorth - a.netWorth)
              .map((p, idx) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-3 border-b border-gray-700/50"
                  style={{ color: p.color }}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl font-bold">
                      {idx === 0 ? '👑' : idx === 1 ? '🥈' : '🥉'}
                    </span>
                    <div>
                      <div className="font-bold">{p.name}</div>
                      <div className="text-sm text-gray-400">₭{p.netWorth}</div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Modals */}
        {showModal === 'add' && (
          <Modal
            title="Add Money"
            onClose={() => setShowModal(null)}
            onSubmit={(amount) => addMoney(amount, 'Deposit')}
          />
        )}

        {showModal === 'deduct' && (
          <Modal
            title="Deduct Money"
            onClose={() => setShowModal(null)}
            onSubmit={(amount) => deductMoney(amount, 'Withdrawal')}
          />
        )}

        {showModal === 'send' && (
          <SendMoneyModal onClose={() => setShowModal(null)} />
        )}

        {showModal === 'stock' && (
          <StockModal
            stockId={modalData.stockId}
            action={modalData.action}
            onClose={() => setShowModal(null)}
          />
        )}

        {showModal === 'slots' && (
          <BetModal
            title="Slot Machine"
            onBet={(amount) => playSlotMachine(amount)}
            onClose={() => setShowModal(null)}
          />
        )}

        {showModal === 'blackjack' && (
          <BetModal
            title="Blackjack"
            onBet={(amount) => playBlackjack(amount)}
            onClose={() => setShowModal(null)}
          />
        )}

        {showModal === 'dice' && (
          <DiceModal onClose={() => setShowModal(null)} />
        )}

        {showModal === 'wheel' && (
          <BetModal
            title="Spin the Wheel"
            onBet={(amount) => playSpinWheel(amount)}
            onClose={() => setShowModal(null)}
          />
        )}

        {showModal === 'coin' && (
          <CoinFlipModal onClose={() => setShowModal(null)} />
        )}
      </div>
    );
  };

  // ==================== MODALS ====================
  const Modal = ({ title, onClose, onSubmit }) => {
    const [amount, setAmount] = useState('');
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-purple-500/30">
          <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
          <input
            type="number"
            placeholder="Amount (₭)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => onSubmit(parseInt(amount))}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Confirm
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  const SendMoneyModal = ({ onClose }) => {
    const [recipientId, setRecipientId] = useState('');
    const [amount, setAmount] = useState('');

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-purple-500/30">
          <h2 className="text-2xl font-bold text-white mb-4">Send Money</h2>
          <select
            value={recipientId}
            onChange={(e) => setRecipientId(e.target.value)}
            className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
          >
            <option value="">Select recipient</option>
            {Object.entries(gameState.players)
              .filter(([id]) => id !== gameState.currentUser)
              .map(([id, player]) => (
                <option key={id} value={id}>
                  {player.emoji} {player.name}
                </option>
              ))}
          </select>
          <input
            type="number"
            placeholder="Amount (₭)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => sendMoney(recipientId, parseInt(amount))}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Send
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  const StockModal = ({ stockId, action, onClose }) => {
    const [shares, setShares] = useState('');
    const stock = gameState.stocks[stockId];

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-purple-500/30">
          <h2 className="text-2xl font-bold text-white mb-4">
            {action === 'buy' ? 'Buy' : 'Sell'} {stock.name}
          </h2>
          <div className="bg-gray-900/50 rounded-lg p-3 mb-4">
            <div className="text-gray-400 text-sm">Current Price</div>
            <div className="text-2xl font-bold text-white">₭{stock.price}</div>
          </div>
          <input
            type="number"
            placeholder="Number of shares"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
          />
          <div className="text-gray-400 text-sm mb-4">
            Total: ₭{shares ? parseInt(shares) * stock.price : 0}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() =>
                action === 'buy'
                  ? buyStock(stockId, parseInt(shares))
                  : sellStock(stockId, parseInt(shares))
              }
              className={`flex-1 text-white py-2 rounded-lg font-bold transition-all ${
                action === 'buy'
                  ? 'bg-green-600 hover:bg-green-700'
                  : 'bg-red-600 hover:bg-red-700'
              }`}
            >
              {action === 'buy' ? 'Buy' : 'Sell'}
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  const BetModal = ({ title, onBet, onClose }) => {
    const [bet, setBet] = useState('');

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-purple-500/30">
          <h2 className="text-2xl font-bold text-white mb-4">{title}</h2>
          <input
            type="number"
            placeholder="Bet amount (₭)"
            value={bet}
            onChange={(e) => setBet(e.target.value)}
            className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
          />
          <div className="flex gap-2">
            <button
              onClick={() => {
                onBet(parseInt(bet));
              }}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Play
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  const DiceModal = ({ onClose }) => {
    const [bet, setBet] = useState('');
    const [choice, setChoice] = useState('');

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-purple-500/30">
          <h2 className="text-2xl font-bold text-white mb-4">Roll the Dice</h2>
          <input
            type="number"
            placeholder="Bet amount (₭)"
            value={bet}
            onChange={(e) => setBet(e.target.value)}
            className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
          />
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setChoice('low')}
              className={`flex-1 py-2 rounded-lg font-bold transition-all ${
                choice === 'low'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
              }`}
            >
              Low (1-3)
            </button>
            <button
              onClick={() => setChoice('high')}
              className={`flex-1 py-2 rounded-lg font-bold transition-all ${
                choice === 'high'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
              }`}
            >
              High (4-6)
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => playDiceRoll(parseInt(bet), choice)}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Roll
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  const CoinFlipModal = ({ onClose }) => {
    const [bet, setBet] = useState('');
    const [choice, setChoice] = useState('');

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-purple-500/30">
          <h2 className="text-2xl font-bold text-white mb-4">Coin Flip</h2>
          <input
            type="number"
            placeholder="Bet amount (₭)"
            value={bet}
            onChange={(e) => setBet(e.target.value)}
            className="w-full bg-gray-700/50 text-white px-4 py-2 rounded-lg mb-4 border border-gray-600 outline-none"
          />
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setChoice('heads')}
              className={`flex-1 py-2 rounded-lg font-bold transition-all ${
                choice === 'heads'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
              }`}
            >
              Heads
            </button>
            <button
              onClick={() => setChoice('tails')}
              className={`flex-1 py-2 rounded-lg font-bold transition-all ${
                choice === 'tails'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
              }`}
            >
              Tails
            </button>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => playCoinFlip(parseInt(bet), choice)}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Flip
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-600 hover:bg-gray-700 text-white py-2 rounded-lg font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  // ==================== RENDER ====================
  return (
    <div className="font-sans">
      {gameState.screen === 'login' && <LoginScreen />}
      {gameState.screen === 'admin' && <AdminHomeScreen />}
      {gameState.screen === 'account' && <AccountScreen />}

      {toastMessage && (
        <div
          className={`fixed bottom-4 left-4 right-4 p-4 rounded-lg text-white font-semibold transition-all z-40 ${
            toastType === 'success'
              ? 'bg-green-600'
              : toastType === 'error'
              ? 'bg-red-600'
              : 'bg-blue-600'
          }`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default MiniWorldBank;
