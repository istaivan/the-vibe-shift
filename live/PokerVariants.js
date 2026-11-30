export const POKER_VARIANTS = [
    { name: "Texas Hold'em", type: "HIGH", description: "Standard high hand." },
    { name: "Omaha", type: "HIGH", description: "Standard high hand." },
    { name: "Razz", type: "LOW_A5", description: "Lowest A-5 hand wins." },
    { name: "Seven-Card Stud", type: "HIGH", description: "Standard high hand." },
    { name: "Five-Card Draw", type: "HIGH", description: "Standard high hand." },
    { name: "Badugi", type: "BADUGI", description: "4 cards, different suits and ranks." },
    { name: "Short Deck", type: "SHORT_DECK", description: "6-A only. Flush beats Full House." },
    { name: "Deuce-to-Seven", type: "LOW_27", description: "Lowest 2-7 hand wins." },
    { name: "Sökö", type: "SOKO", description: "Canadian Stud: 4-flushes and 4-straights count." },
    { name: "Manila", type: "SHORT_DECK", description: "7-A only. Flush beats Full House." },
    { name: "Mexican Stud", type: "HIGH", description: "Standard high hand." },
    { name: "Telesina", type: "HIGH", description: "Standard high hand." },
    { name: "Cincinnati", type: "HIGH", description: "Standard high hand." },
    { name: "Criss-Cross", type: "HIGH", description: "Standard high hand." },
    { name: "Iron Cross", type: "HIGH", description: "Standard high hand." },
    { name: "Killer", type: "HIGH", description: "Standard high hand." },
    { name: "Baseball", type: "WILD", wild: ["3", "9"], description: "3s and 9s are wild." },
    { name: "Follow the Queen", type: "HIGH", description: "Standard high hand." },
    { name: "Anaconda", type: "HIGH", description: "Standard high hand." },
    { name: "Big Lick", type: "HIGH", description: "Standard high hand." },
    { name: "Blood Alley", type: "HIGH", description: "Standard high hand." },
    { name: "Butcher Boy", type: "HIGH", description: "Standard high hand." },
    { name: "California Lowball", type: "LOW_A5", description: "Standard A-5 low." },
    { name: "Chicago High", type: "HIGH", description: "Standard high hand." },
    { name: "Dr. Pepper", type: "WILD", wild: ["2", "4", "10"], description: "2, 4, 10 are wild." },
    { name: "English Stud", type: "HIGH", description: "Standard high hand." },
    { name: "Five-O", type: "HIGH", description: "Standard high hand." },
    { name: "Four-Twenty", type: "WILD", wild: ["4", "2"], description: "4s and 2s are wild." },
    { name: "Guts", type: "HIGH", description: "Standard high hand." },
    { name: "In-Between", type: "HIGH", description: "Standard high hand." },
    { name: "I-Scream", type: "HIGH", description: "Standard high hand." },
    { name: "Lamebrain", type: "WILD", wild: ["7"], description: "7s are wild." },
    { name: "Midnight", type: "HIGH", description: "Standard high hand." },
    { name: "Murder", type: "HIGH", description: "Standard high hand." },
    { name: "Night Baseball", type: "WILD", wild: ["3", "9"], description: "3s and 9s wild." },
    { name: "One-Eyed Jacks", type: "WILD", wild: ["J"], description: "One-eyed jacks are wild." },
    { name: "Pass the Trash", type: "HIGH", description: "Standard high hand." },
    { name: "Pig", type: "HIGH", description: "Standard high hand." },
    { name: "Push", type: "HIGH", description: "Standard high hand." },
    { name: "Pyramid", type: "HIGH", description: "Standard high hand." },
    { name: "Roll Your Own", type: "HIGH", description: "Standard high hand." },
    { name: "Russian Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Seven-Twenty-Seven", type: "CLOSEST", target: 27, description: "Closest to 27." },
    { name: "Sheets", type: "HIGH", description: "Standard high hand." },
    { name: "Shotgun", type: "HIGH", description: "Standard high hand." },
    { name: "Spit in the Ocean", type: "HIGH", description: "Standard high hand." },
    { name: "Station Master", type: "HIGH", description: "Standard high hand." },
    { name: "Sudden Death", type: "HIGH", description: "Standard high hand." },
    { name: "Three-Card Brag", type: "BRAG", description: "3-card variant: Prial is best." },
    { name: "Tic-Tac-Toe", type: "HIGH", description: "Standard high hand." },
    { name: "Two-Thirty-One", type: "HIGH", description: "Standard high hand." },
    { name: "Wall Street", type: "HIGH", description: "Standard high hand." },
    { name: "Wild Widow", type: "HIGH", description: "Standard high hand." },
    { name: "Woolworth", type: "WILD", wild: ["5", "10"], description: "5s and 10s are wild." },
    { name: "Z-Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Pineapple", type: "HIGH", description: "Standard high hand." },
    { name: "Crazy Pineapple", type: "HIGH", description: "Standard high hand." },
    { name: "Courchevel", type: "HIGH", description: "Standard high hand." },
    { name: "Irish Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Greek Hold'em", type: "HIGH", description: "Standard high hand." },
    { name: "Spanish 21 Poker", type: "HIGH", description: "Standard high hand." },
    { name: "A-5 Lowball", type: "LOW_A5", description: "Ace to Five low." },
    { name: "2-7 Triple Draw", type: "LOW_27", description: "Deuce to Seven low." },
    { name: "Seven-Card Stud Hi-Lo", type: "HI_LO", description: "Split high and low." },
    { name: "Omaha Hi-Lo", type: "HI_LO", description: "Split high and low." },
    { name: "Hold'em 8-or-better", type: "HI_LO", description: "High-Low split." },
    { name: "Pineapple 8-or-better", type: "HI_LO", description: "High-Low split." },
    { name: "Double Draw Lowball", type: "LOW_27", description: "2-7 low." },
    { name: "Tri-Card Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Four-Card Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Let It Ride", type: "HIGH", description: "Standard high hand." },
    { name: "Caribbean Stud", type: "HIGH", description: "Standard high hand." },
    { name: "Mississippi Stud", type: "HIGH", description: "Standard high hand." },
    { name: "Fast Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Six-Plus Hold'em", type: "SHORT_DECK", description: "Flush beats Full House." },
    { name: "Royal Hold'em", type: "HIGH", description: "Standard high hand." },
    { name: "Turbo Poker", type: "HIGH", description: "Standard high hand." },
    { name: "All-In or Fold", type: "HIGH", description: "Standard high hand." },
    { name: "Flash Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Jackpot Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Championship Poker", type: "HIGH", description: "Standard high hand." },
    { name: "Baducy", type: "HI_LO", description: "Best high and best Badugi split." },
    { name: "Pai Gow Poker", type: "HIGH", description: "Standard high hand." },
];

export class PokerEvaluator {
    static evaluate(hand, variant) {
        if (hand.length < 2) return null;

        const ranks = hand.map(c => this.getRankValue(c.rank, variant));
        const suits = hand.map(c => c.suit);

        // Handle Wild Cards — substitute wilds with the best possible rank
        const wilds = variant.wild || [];
        const isWildCard = (card) => wilds.includes(card.rank);
        const wildCount = hand.filter(c => isWildCard(c)).length;

        switch (variant.type) {
            case "WILD":
                return this.evalWild(ranks, suits, hand, variant);
            case "SOKO":
                return this.evalSoko(ranks, suits);
            case "HI_LO":
                return this.evalHiLo(ranks, suits);
            case "LOW_A5": return this.evalLowA5(ranks, suits);
            case "LOW_27": return this.evalLow27(ranks, suits);
            case "BADUGI": return this.evalBadugi(ranks, suits);
            case "SHORT_DECK": return this.evalShortDeck(ranks, suits);
            case "BRAG": return this.evalBrag(ranks, suits);
            case "CLOSEST": return this.evalClosest(ranks, variant.target);
            default: return this.evalHigh(ranks, suits);
        }
    }

    static getRankValue(rank, variant) {
        const order = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        if (variant && variant.type === "LOW_A5") {
            if (rank === 'A') return 1;
        }
        return order.indexOf(rank) + 2;
    }

    // NEW: Wild card evaluator — substitutes wilds with the best possible value
    static evalWild(ranks, suits, hand, variant) {
        const wilds = variant.wild || [];
        const isWild = (card) => wilds.includes(card.rank);

        const wildCount = hand.filter(c => isWild(c)).length;
        const nonWildRanks = hand.filter(c => !isWild(c)).map(c => this.getRankValue(c.rank, variant));
        const nonWildSuits = hand.filter(c => !isWild(c)).map(c => c.suit);

        if (wildCount === 0) return this.evalHigh(ranks, suits);

        // With wilds, compute best achievable hand
        const counts = {};
        nonWildRanks.forEach(r => counts[r] = (counts[r] || 0) + 1);
        const maxSame = Math.max(0, ...Object.values(counts));
        const totalSame = maxSame + wildCount;

        const hasNaturalFlush = this.checkFlush(nonWildSuits) && nonWildSuits.length >= 5;
        const hasNaturalStraight = this.checkStraight(nonWildRanks) && nonWildRanks.length >= 5;

        // Best achievable hands with wilds
        if (totalSame >= 5) return "Five of a Kind (Wild)";
        if (totalSame >= 4) return "Four of a Kind";
        if (hasNaturalFlush || nonWildSuits.length + wildCount >= 5) {
            if (hasNaturalStraight || nonWildRanks.length + wildCount >= 5) return "Straight Flush";
        }
        if (totalSame >= 3) {
            const pairs = Object.values(counts).filter(v => v >= 2).length;
            if (pairs >= 1 && totalSame === 3) return "Full House";
            return "Triple";
        }
        if (wildCount >= 2) return "Triple";
        // Single wild: can make a pair with any non-paired rank, or complete flush/straight
        const v = Object.values(counts);
        if (v.includes(2)) return "Triple"; // upgrade existing pair with one wild
        return "Pair"; // wild makes pair
    }

    // NEW: Soko / Canadian Stud — 4-card flush and 4-card straight are bonus hands
    static evalSoko(ranks, suits) {
        const counts = {};
        ranks.forEach(r => counts[r] = (counts[r] || 0) + 1);
        const v = Object.values(counts);
        const hasFlush = this.checkFlush(suits);
        const hasStraight = this.checkStraight(ranks);

        // Standard 5-card highs first
        if (hasFlush && hasStraight) return "Straight Flush";
        if (v.includes(4)) return "Four of a Kind";
        if (v.includes(3) && v.includes(2)) return "Full House";
        if (hasFlush) return "Flush";
        if (hasStraight) return "Straight";

        // Soko bonus: 4-card flush (any 4 same suit)
        const suitCounts = {};
        suits.forEach(s => suitCounts[s] = (suitCounts[s] || 0) + 1);
        if (Object.values(suitCounts).some(c => c >= 4)) return "Running Flush"; // maps to Triple trigger

        // Soko bonus: 4-card straight (any 4 consecutive)
        const unique = [...new Set(ranks)].sort((a, b) => a - b);
        for (let i = 0; i <= unique.length - 4; i++) {
            if (unique[i + 3] - unique[i] === 3) return "Near Miss"; // maps to Pair trigger
        }

        if (v.includes(3)) return "Triple";
        if (v.filter(x => x === 2).length >= 2) return "Two Pair";
        if (v.includes(2)) return "Pair";
        return "High Card";
    }

    // NEW: Hi-Lo evaluator — returns the better of high or low evaluation
    static evalHiLo(ranks, suits) {
        const high = this.evalHigh(ranks, suits);
        const low = this.evalLowA5(ranks, suits);

        // Map each to a tier for comparison
        const highTier = this.handTier(high);
        const lowTier = low ? 10 : 0; // Any qualifying low beats no-low

        // Return best for game trigger purposes
        if (lowTier > highTier) return low;
        return high;
    }

    static handTier(result) {
        const tiers = {
            "Straight Flush": 9, "Four of a Kind": 8, "Full House": 7,
            "Flush": 6, "Straight": 5, "Triple": 4, "Two Pair": 3,
            "Pair": 2, "High Card": 1
        };
        return tiers[result] || 0;
    }

    static evalHigh(ranks, suits) {
        const counts = {};
        ranks.forEach(r => counts[r] = (counts[r] || 0) + 1);
        const v = Object.values(counts);

        const hasFlush = this.checkFlush(suits);
        const hasStraight = this.checkStraight(ranks);

        if (hasFlush && hasStraight) return "Straight Flush";
        if (v.includes(4)) return "Four of a Kind";
        if (v.includes(3) && v.includes(2)) return "Full House";
        if (hasFlush) return "Flush";
        if (hasStraight) return "Straight";
        if (v.includes(3)) return "Triple";
        if (v.filter(x => x === 2).length >= 2) return "Two Pair";
        if (v.includes(2)) return "Pair";
        return "High Card";
    }

    static evalLowA5(ranks, suits) {
        const unique = [...new Set(ranks)].sort((a, b) => a - b);
        if (unique.length >= 5 && unique[4] <= 5) return "Wheel (Best Low)";
        if (unique.length >= 5) return "Low Hand";
        return null;
    }

    static evalLow27(ranks, suits) {
        const hasFlush = this.checkFlush(suits);
        const hasStraight = this.checkStraight(ranks);
        if (hasFlush || hasStraight) return "Bad Low (Straight/Flush)";
        const unique = [...new Set(ranks)].sort((a, b) => a - b);
        if (unique.length >= 5 && unique[4] === 7 && unique[0] === 2) return "Seven-Low (Best)";
        return "Low Hand";
    }

    static evalBadugi(ranks, suits) {
        const seenRanks = new Set();
        const seenSuits = new Set();
        let count = 0;
        for (let i = 0; i < ranks.length; i++) {
            if (!seenRanks.has(ranks[i]) && !seenSuits.has(suits[i])) {
                seenRanks.add(ranks[i]);
                seenSuits.add(suits[i]);
                count++;
            }
        }
        if (count === 4) return "Badugi!";
        if (count === 3) return "3-Card Badugi";
        return null;
    }

    static evalShortDeck(ranks, suits) {
        const counts = {};
        ranks.forEach(r => counts[r] = (counts[r] || 0) + 1);
        const v = Object.values(counts);
        const hasFlush = this.checkFlush(suits);
        const hasStraight = this.checkStraight(ranks);

        if (hasFlush && hasStraight) return "Straight Flush";
        if (v.includes(4)) return "Four of a Kind";
        if (hasFlush) return "Flush";
        if (v.includes(3) && v.includes(2)) return "Full House";
        if (hasStraight) return "Straight";
        if (v.includes(3)) return "Triple";
        return "High Card";
    }

    static evalBrag(ranks, suits) {
        if (ranks.length < 3) return null;
        const subset = ranks.slice(-3);
        if (subset[0] === subset[1] && subset[1] === subset[2]) return "Prial (Best)";
        if (this.checkFlush(suits.slice(-3)) && this.checkStraight(subset)) return "Running Flush";
        if (this.checkStraight(subset)) return "Run";
        if (this.checkFlush(suits.slice(-3))) return "Flush";
        return "Brag High";
    }

    static evalClosest(ranks, target) {
        const sum = ranks.reduce((a, b) => a + (b > 10 ? 10 : b), 0);
        if (sum === target) return "Bullseye!";
        if (Math.abs(target - sum) < 3) return "Near Miss";
        return null;
    }

    static checkFlush(suits) {
        if (suits.length < 5) return false;
        const counts = {};
        suits.forEach(s => counts[s] = (counts[s] || 0) + 1);
        return Object.values(counts).some(v => v >= 5);
    }

    static checkStraight(ranks) {
        if (ranks.length < 5) return false;
        const unique = [...new Set(ranks)].sort((a, b) => a - b);
        for (let i = 0; i <= unique.length - 5; i++) {
            if (unique[i + 4] - unique[i] === 4) return true;
        }
        if (unique.includes(14) && unique.includes(2) && unique.includes(3) && unique.includes(4) && unique.includes(5)) return true;
        return false;
    }
}
