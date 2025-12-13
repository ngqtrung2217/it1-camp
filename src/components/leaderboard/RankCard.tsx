import React from "react";
import { motion } from "framer-motion";
import { Users, ArrowUp, ArrowDown } from "lucide-react";

interface RankCardProps {
  rank: number;
  name: string;
  score: number;
  memberCount: number;
  rankChange?: number;
  index: number;
}

export const RankCard: React.FC<RankCardProps> = ({
  rank,
  name,
  score,
  memberCount,
  rankChange,
  index,
}) => {
  const getRankIcon = () => {
    return (
      <span className="text-2xl font-bold text-foreground/50">#{rank}</span>
    );
  };

  const getRankStyle = () => {
    return "bg-background-secondary/50 border-border hover:border-neon-cyan/30 transition-colors";
  };

  const getRankChangeIndicator = () => {
    if (!rankChange || rankChange === 0) return null;

    if (rankChange > 0) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-1 text-neon-green"
        >
          <ArrowUp className="w-4 h-4" />
          <span className="text-sm font-bold">+{rankChange}</span>
        </motion.div>
      );
    }

    return (
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-1 text-neon-red"
      >
        <ArrowDown className="w-4 h-4" />
        <span className="text-sm font-bold">{rankChange}</span>
      </motion.div>
    );
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{
        layout: { duration: 0.5, type: "spring" },
        delay: index * 0.05,
      }}
      className={`flex items-center gap-6 p-6 rounded-xl border ${getRankStyle()}`}
    >
      <motion.div layout className="w-20 flex justify-center shrink-0">
        {getRankIcon()}
      </motion.div>

      <motion.div layout className="flex-1 min-w-0">
        <div className="flex items-center gap-3 mb-2">
          <h3 className="text-2xl font-medium" title={name}>
            {name}
          </h3>
          {getRankChangeIndicator()}
        </div>
        <div className="flex items-center gap-2 text-sm text-foreground/40">
          <Users className="w-4 h-4" />
          <span>{memberCount} members</span>
        </div>
      </motion.div>

      <motion.div layout className="text-right flex-shrink-0">
        <motion.p
          key={`score-${rank}-${score}`}
          initial={{ scale: 1.2, color: "#00E5FF" }}
          animate={{ scale: 1, color: "#00E5FF" }}
          transition={{ duration: 0.5 }}
          className="text-3xl font-bold"
        >
          {score || 0}
        </motion.p>
        <p className="text-xs text-foreground/30">points</p>
      </motion.div>
    </motion.div>
  );
};
