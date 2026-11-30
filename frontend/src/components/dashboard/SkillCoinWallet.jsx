
import { useState } from "react";
import {
  Coins,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Gift,
  BookOpen,
  GraduationCap,
  Sparkles,
  History,
  Compass,
} from "lucide-react";

const DEMO_TRANSACTIONS = [
  {
    id: 1,
    title: "Teaching session completed",
    description: "Shared your knowledge with a peer",
    amount: 100,
    type: "earned",
    date: "Today",
    icon: BookOpen,
  },
  {
    id: 2,
    title: "Learning session",
    description: "Learned a new skill from a peer",
    amount: -50,
    type: "spent",
    date: "Yesterday",
    icon: GraduationCap,
  },
  {
    id: 3,
    title: "Community contribution",
    description: "Helped another student",
    amount: 150,
    type: "earned",
    date: "2 days ago",
    icon: Gift,
  },
  {
    id: 4,
    title: "Learning session",
    description: "Completed a learning exchange",
    amount: -50,
    type: "spent",
    date: "3 days ago",
    icon: GraduationCap,
  },
  {
    id: 5,
    title: "Welcome bonus",
    description: "Welcome to the SkillSwap community",
    amount: 100,
    type: "earned",
    date: "5 days ago",
    icon: Sparkles,
  },
];

const SkillCoinWallet = ({ onExplore }) => {
  const [activeFilter, setActiveFilter] = useState("all");

  const balance = 250;
  const totalEarned = 350;
  const totalSpent = 100;
  const nextMilestone = 500;
const earningProgress = Math.min(
  (totalEarned / nextMilestone) * 100,
  100
);
const coinsToNextMilestone = Math.max(
  nextMilestone - totalEarned,
  0
);

  const filteredTransactions =
    activeFilter === "all"
      ? DEMO_TRANSACTIONS
      : DEMO_TRANSACTIONS.filter(
          (transaction) => transaction.type === activeFilter
        );

  return (
    <section className="skillcoin-page">

      {/* PAGE HEADING */}

      <div className="skillcoin-heading">
        <div>
          <span className="skillcoin-eyebrow">
            YOUR LEARNING CURRENCY
          </span>

          <h2>SkillCoin Wallet</h2>

          <p>
            Your knowledge has value. Earn by teaching,
            spend by learning, and keep growing.
          </p>
        </div>

        <div className="skillcoin-heading-icon">
          <Coins size={28} />
        </div>
      </div>

      {/* BALANCE CARD */}

      <div className="skillcoin-balance-card">

        <div className="skillcoin-balance-top">
          <span>AVAILABLE BALANCE</span>
          <Coins size={23} />
        </div>

        <div className="skillcoin-balance-value">
          <strong>{balance}</strong>
          <span>SC</span>
        </div>

        <p>Your SkillCoin balance</p>

        <div className="skillcoin-balance-footer">
          <span>
            <Sparkles size={15} />
            Knowledge is your currency
          </span>
          <span>SkillSwap Wallet</span>
        </div>

      </div>

      {/* STATISTICS */}

      <div className="skillcoin-stats">

        <article className="skillcoin-stat-card">
          <div className="skillcoin-stat-icon earned">
            <TrendingUp size={19} />
          </div>

          <span>Total earned</span>
          <strong>+{totalEarned} SC</strong>
          <small>Through teaching</small>
        </article>

        <article className="skillcoin-stat-card">
          <div className="skillcoin-stat-icon spent">
            <ArrowUpRight size={19} />
          </div>

          <span>Total spent</span>
          <strong>{totalSpent} SC</strong>
          <small>Through learning</small>
        </article>

      </div>

      {/* HOW IT WORKS */}
        {/* EARNING PROGRESS */}

<div className="skillcoin-progress-card">
  <div className="skillcoin-progress-heading">
    <div>
      <span className="skillcoin-eyebrow">
        YOUR ACHIEVEMENT
      </span>
      <h3>Keep growing your earnings</h3>
      <p>Every teaching session brings you closer to your next milestone.</p>
    </div>

    <div className="skillcoin-progress-icon">
      <TrendingUp size={21} />
    </div>
  </div>

  <div className="skillcoin-progress-numbers">
    <div>
      <strong>{totalEarned} SC</strong>
      <span>Total earned</span>
    </div>

    <div className="skillcoin-progress-target">
      <strong>{nextMilestone} SC</strong>
      <span>Next milestone</span>
    </div>
  </div>

  <div
    className="skillcoin-progress-track"
    role="progressbar"
    aria-valuenow={earningProgress}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-label="Progress towards next SkillCoin milestone"
  >
    <div
      className="skillcoin-progress-fill"
      style={{ width: `${earningProgress}%` }}
    />
  </div>

  <div className="skillcoin-progress-footer">
    <span>{Math.round(earningProgress)}% completed</span>
    <span>
      {coinsToNextMilestone === 0
        ? "Milestone achieved!"
        : `${coinsToNextMilestone} SC to go`}
    </span>
  </div>
</div>
      <div className="skillcoin-how-card">
        <div className="skillcoin-how-icon">
          <Sparkles size={21} />
        </div>

        <div className="skillcoin-how-content">
          <h3>Your knowledge is your currency.</h3>
          <p>
            Teach a skill to earn SkillCoins. Use your
            earned coins to learn something new.
          </p>
        </div>

        <button
          type="button"
          onClick={onExplore}
          className="skillcoin-explore-btn"
        >
          Explore skills
          <Compass size={15} />
        </button>
      </div>

      {/* TRANSACTION HISTORY */}

      <div className="skillcoin-history">

        <div className="skillcoin-history-heading">
          <div>
            <span className="skillcoin-eyebrow">
              WALLET ACTIVITY
            </span>
            <h3>Transaction history</h3>
          </div>

          <History size={21} />
        </div>

        <div className="skillcoin-filters">
          {["all", "earned", "spent"].map((filter) => (
            <button
              key={filter}
              type="button"
              className={
                activeFilter === filter ? "active" : ""
              }
              onClick={() => setActiveFilter(filter)}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </button>
          ))}
        </div>

        <div className="skillcoin-transaction-list">

          {filteredTransactions.length === 0 ? (
            <div className="skillcoin-empty">
              <Coins size={28} />
              <h4>No transactions yet</h4>
              <p>Your wallet activity will appear here.</p>
            </div>
          ) : (
            filteredTransactions.map((transaction) => {
              const Icon = transaction.icon;

              return (
                <article
                  className="skillcoin-transaction"
                  key={transaction.id}
                >
                  <div className="skillcoin-transaction-icon">
                    <Icon size={19} />
                  </div>

                  <div className="skillcoin-transaction-info">
                    <strong>{transaction.title}</strong>
                    <span>{transaction.description}</span>
                    <small>{transaction.date}</small>
                  </div>

                  <div
                    className={
                      transaction.type === "earned"
                        ? "skillcoin-amount earned"
                        : "skillcoin-amount spent"
                    }
                  >
                    {transaction.amount > 0 ? (
                      <ArrowDownLeft size={15} />
                    ) : (
                      <ArrowUpRight size={15} />
                    )}

                    {transaction.amount > 0 ? "+" : ""}
                    {transaction.amount} SC
                  </div>
                </article>
              );
            })
          )}

        </div>
      </div>

      <p className="skillcoin-demo-note">
        <Sparkles size={13} />
        Demo wallet — transaction data is currently illustrative.
      </p>

    </section>
  );
};

export default SkillCoinWallet;
