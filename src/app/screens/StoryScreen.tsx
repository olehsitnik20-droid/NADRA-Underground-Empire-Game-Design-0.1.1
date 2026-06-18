import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, BookOpen, Check, Lock } from "lucide-react";
import { G } from "@/lib/constants";
import { STORY_BEATS } from "@/lib/constants";

export default function StoryScreen() {
  const [expanded, setExpanded] = useState<number | null>(null);
  const [read, setRead] = useState<Set<number>>(new Set([1, 2]));

  const toggleRead = (id: number) => {
    setRead((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="flex flex-col h-full" style={{ background: G.bg, paddingTop: 52, paddingBottom: 68 }}>
      <div className="flex-1 overflow-y-auto scroll-hide px-4 py-4">
        <div className="mb-4">
          <h2 className="text-lg font-bold" style={{ color: G.text }}>Story</h2>
          <p className="text-xs" style={{ color: G.muted }}>
            {read.size} / {STORY_BEATS.length} chapters read
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {STORY_BEATS.map((beat, index) => {
            const isRead = read.has(beat.id);
            const isLocked = !isRead && index > 0 && !read.has(STORY_BEATS[index - 1].id);
            const isExpanded = expanded === beat.id;

            return (
              <motion.div
                key={beat.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="rounded-xl overflow-hidden"
                style={{
                  background: G.card,
                  border: `1px solid ${isRead ? "rgba(0,194,255,.2)" : G.border}`,
                }}
              >
                <button
                  onClick={() => !isLocked && setExpanded(isExpanded ? null : beat.id)}
                  className="pressable w-full p-4 text-left"
                  disabled={isLocked}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{
                        width: 36,
                        height: 36,
                        background: isLocked
                          ? "rgba(255,255,255,.04)"
                          : isRead
                          ? "rgba(0,194,255,.15)"
                          : "rgba(212,175,55,.15)",
                        color: isLocked ? "#7A8299" : isRead ? "#00C2FF" : "#D4AF37",
                        fontWeight: 700,
                        fontSize: 14,
                      }}
                    >
                      {isLocked ? <Lock size={16} /> : isRead ? <Check size={16} /> : <BookOpen size={16} />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold" style={{ color: isLocked ? G.muted : G.text }}>
                          {beat.title}
                        </span>
                        <span className="text-xs" style={{ color: G.muted }}>
                          {beat.subtitle}
                        </span>
                      </div>
                      <p className="text-xs mt-1" style={{ color: G.muted }}>
                        {beat.chapter}
                      </p>
                    </div>
                    <ChevronRight
                      size={16}
                      style={{
                        color: G.muted,
                        transform: isExpanded ? "rotate(90deg)" : "rotate(0)",
                        transition: "transform .2s ease",
                      }}
                    />
                  </div>
                </button>

                <AnimatePresence>
                  {isExpanded && !isLocked && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      className="overflow-hidden"
                    >
                      <div className="px-4 pb-4 pt-0">
                        <div className="glass-dark rounded-xl p-4">
                          <p className="text-sm leading-relaxed" style={{ color: G.muted }}>
                            {beat.desc}
                          </p>
                          <button
                            onClick={() => toggleRead(beat.id)}
                            className="pressable mt-3 text-xs font-semibold"
                            style={{ color: isRead ? G.info : G.gold }}
                          >
                            {isRead ? "Mark as unread" : "Mark as read"}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
