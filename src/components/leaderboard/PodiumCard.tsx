import React from "react";
import { motion } from "framer-motion";
import { Crown, Medal, ArrowUp, ArrowDown } from "lucide-react";

interface PodiumCardProps {
  rank: 1 | 2 | 3;
  name: string;
  score: number;
  rankChange?: number;
  delay?: number;
}

export const PodiumCard: React.FC<PodiumCardProps> = ({
  rank,
  name,
  score,
  rankChange,
  delay = 0,
}) => {
  const getRankConfig = () => {
    switch (rank) {
      case 1:
        return {
          height: "h-80",
          borderColor: "border-yellow-500/60",
          borderWidth: "border-4",
          bgGradient: "from-yellow-500/30",
          numberBg: "bg-yellow-500/30",
          icon: (
            <Crown className="w-14 h-14 text-yellow-400 drop-shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
          ),
          iconSize: "w-24 h-24",
          medalColor: "text-yellow-400",
          textColor: "text-yellow-300",
          scoreSize: "text-6xl",
          scoreColor: "#FACC15",
          hasRotatingBg: true,
          topOffset: "-top-4",
        };
      case 2:
        return {
          height: "h-64",
          borderColor: "border-gray-400/40",
          borderWidth: "border-3",
          bgGradient: "from-gray-400/20",
          numberBg: "bg-gray-400/20",
          icon: (
            <Medal className="w-12 h-12 text-gray-400 drop-shadow-[0_0_8px_rgba(156,163,175,0.6)]" />
          ),
          iconSize: "w-20 h-20",
          medalColor: "text-gray-400",
          textColor: "text-gray-300",
          scoreSize: "text-5xl",
          scoreColor: "#9CA3AF",
          hasRotatingBg: false,
          topOffset: "-top-5",
        };
      case 3:
        return {
          height: "h-56",
          borderColor: "border-amber-600/40",
          borderWidth: "border-2",
          bgGradient: "from-amber-600/20",
          numberBg: "bg-amber-600/20",
          icon: (
            <Medal className="w-10 h-10 text-amber-600 drop-shadow-[0_0_6px_rgba(217,119,6,0.6)]" />
          ),
          iconSize: "w-20 h-20",
          medalColor: "text-amber-600",
          textColor: "text-amber-500",
          scoreSize: "text-4xl",
          scoreColor: "#D97706",
          hasRotatingBg: false,
          topOffset: "-top-5",
        };
    }
  };

  const config = getRankConfig();

  const getRankChangeIndicator = () => {
    if (!rankChange || rankChange === 0) return null;

    if (rankChange > 0) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-1 text-neon-green absolute -top-8 left-1/2 -translate-x-1/2"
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
        className="flex items-center gap-1 text-neon-red absolute -top-8 left-1/2 -translate-x-1/2"
      >
        <ArrowDown className="w-4 h-4" />
        <span className="text-sm font-bold">{rankChange}</span>
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, type: "spring" }}
      className="text-center relative"
    >
      {getRankChangeIndicator()}

      <motion.div
        animate={
          rank === 1
            ? {
                scale: [1, 1.02, 1],
                boxShadow: [
                  "0 0 20px rgba(234,179,8,0.4)",
                  "0 0 40px rgba(234,179,8,0.7)",
                  "0 0 20px rgba(234,179,8,0.4)",
                ],
              }
            : rankChange && rankChange > 0
            ? {
                scale: [1, 1.05, 1],
                boxShadow: [
                  `0 0 15px ${
                    rank === 2 ? "rgba(156,163,175,0.3)" : "rgba(217,119,6,0.3)"
                  }`,
                  `0 0 30px ${
                    rank === 2 ? "rgba(156,163,175,0.6)" : "rgba(217,119,6,0.6)"
                  }`,
                  `0 0 15px ${
                    rank === 2 ? "rgba(156,163,175,0.3)" : "rgba(217,119,6,0.3)"
                  }`,
                ],
              }
            : {}
        }
        transition={{
          duration: rank === 1 ? 3 : 2,
          repeat: rank === 1 ? Infinity : rankChange && rankChange > 0 ? 3 : 0,
        }}
        className={`bg-gradient-to-t ${config.bgGradient} to-transparent rounded-t-2xl p-6 ${config.borderWidth} ${config.borderColor} ${config.height} flex flex-col justify-end relative overflow-visible`}
      >
        {config.hasRotatingBg && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
            className="absolute inset-0 bg-gradient-to-br from-yellow-500/10 via-transparent to-amber-500/10"
          />
        )}

        {!config.hasRotatingBg && (
          <motion.div
            animate={{ opacity: [0.1, 0.2, 0.1] }}
            transition={{
              duration: 3,
              repeat: Infinity,
              delay: rank === 3 ? 1 : 0,
            }}
            className={`absolute inset-0 bg-gradient-to-br ${config.bgGradient} via-transparent to-transparent`}
          />
        )}

        {/* Rank Badge */}
        <div
          className={`absolute ${config.topOffset} left-1/2 -translate-x-1/2 ${config.iconSize} ${config.numberBg} rounded-full flex items-center justify-center border-4 border-background`}
        >
          {rank === 1 ? (
            config.icon
          ) : (
            <span className={`text-3xl font-bold ${config.textColor}`}>
              {rank}
            </span>
          )}
        </div>

        {/* Content */}
        <div className={`relative z-10 ${rank === 1 ? "mt-8" : "mt-6"} pb-2`}>
          {rank !== 1 && <div className="mb-2">{config.icon}</div>}
          <h3
            className={`${
              rank === 1 ? "text-2xl" : rank === 2 ? "text-xl" : "text-lg"
            } font-bold ${config.textColor} px-2 break-words leading-tight`}
            title={name}
          >
            {name}
          </h3>
          <motion.p
            key={`score-${score}`}
            initial={{ scale: 1.2, color: "#00E5FF" }}
            animate={{ scale: 1, color: config.scoreColor }}
            className={`${config.scoreSize} font-bold mt-2 mb-1`}
          >
            {score || 0}
          </motion.p>
          <p className="text-xs text-foreground/40 mb-1">points</p>
        </div>
      </motion.div>
    </motion.div>
  );
};
