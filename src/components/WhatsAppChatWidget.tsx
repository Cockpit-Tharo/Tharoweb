"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import styles from "./WhatsAppChatWidget.module.css";
import { siteConfig } from "@/data/siteConfig";
import { MessageSquare, X, ArrowUpRight, Send, Loader2 } from "lucide-react";
import {
  CoreWidgetMessage,
  fetchWidgetMessages,
  getSalesWorkspaceSlug,
  sendWidgetMessage,
  startWidgetSession,
} from "@/lib/tharoCoreClient";

const WIDGET_TOKEN_KEY = "tharo_site_widget_token";

export default function WhatsAppChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("10:30 AM");

  const [visitorName, setVisitorName] = useState("");
  const [visitorPhone, setVisitorPhone] = useState("");
  const [initialQuestion, setInitialQuestion] = useState("");
  const [visitorToken, setVisitorToken] = useState<string | null>(null);
  const [messages, setMessages] = useState<CoreWidgetMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [busy, setBusy] = useState(false);
  const [widgetNotice, setWidgetNotice] = useState<string | null>(null);

  const salesSlug = getSalesWorkspaceSlug();

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem(WIDGET_TOKEN_KEY);
    if (!saved) return;
    const t = setTimeout(() => setVisitorToken(saved), 0);
    return () => clearTimeout(t);
  }, []);

  const syncMessages = useCallback(async () => {
    if (!salesSlug || !visitorToken || !isOpen) return;
    try {
      const res = await fetchWidgetMessages(salesSlug, visitorToken);
      setMessages(res.messages || []);
    } catch {
      // Clear expired widget token cleanly
      if (typeof window !== "undefined") {
        window.localStorage.removeItem(WIDGET_TOKEN_KEY);
      }
      setVisitorToken(null);
    }
  }, [salesSlug, visitorToken, isOpen]);

  useEffect(() => {
    if (!isOpen || !visitorToken || !salesSlug) return;
    const initialSync = setTimeout(() => {
      void syncMessages();
    }, 0);
    const timer = setInterval(() => {
      void syncMessages();
    }, 6000);
    return () => {
      clearTimeout(initialSync);
      clearInterval(timer);
    };
  }, [isOpen, visitorToken, salesSlug, syncMessages]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const chips = [
    {
      label: "Salon OS & Demo",
      text: "Hi Tharo Technologies team, I want to see a live Salon OS WhatsApp demo.",
    },
    {
      label: "Pro & Ultra Pricing",
      text: "Hi Tharo Technologies team, I want to understand Pro & Ultra plans for my business.",
    },
    {
      label: "WhatsApp Coexistence Setup",
      text: "Hi Tharo Technologies team, can I connect my existing WhatsApp Business number?",
    },
  ];

  const handleChipClick = (msgText: string) => {
    if (salesSlug && !visitorToken) {
      setInitialQuestion(msgText);
      return;
    }
    const targetUrl = `https://wa.me/${siteConfig.contact.whatsappNumber}?text=${encodeURIComponent(
      msgText
    )}`;
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  const handleStartLiveChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!salesSlug || busy) return;
    const digits = visitorPhone.replace(/\D/g, "");
    if (digits.length < 8 || digits.length > 15) {
      setWidgetNotice("Enter an 8 to 15 digit WhatsApp number.");
      return;
    }
    setWidgetNotice(null);
    setBusy(true);
    try {
      const res = await startWidgetSession(salesSlug, {
        name: visitorName.trim() || "Website Visitor",
        phone: digits,
        message: initialQuestion.trim() || "Interested in Tharo OS",
      });
      setVisitorToken(res.visitorToken);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(WIDGET_TOKEN_KEY, res.visitorToken);
      }
      await fetchWidgetMessages(salesSlug, res.visitorToken).then((r) =>
        setMessages(r.messages || [])
      );
      setInitialQuestion("");
    } catch {
      const targetUrl = `https://wa.me/${siteConfig.contact.whatsappNumber}?text=${encodeURIComponent(
        initialQuestion.trim() || siteConfig.contact.whatsappDefaultMessage
      )}`;
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    } finally {
      setBusy(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!salesSlug || !visitorToken || !replyText.trim() || busy) return;
    const content = replyText.trim();
    setBusy(true);
    try {
      await sendWidgetMessage(salesSlug, visitorToken, content);
      setReplyText("");
      await syncMessages();
    } catch {
      setWidgetNotice("Could not send message right now.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.widgetContainer}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className={styles.chatWindow}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
          >
            {/* Header (Zero green online dots or clutter) */}
            <div className={styles.windowHeader}>
              <div className={styles.headerProfile}>
                <div className={styles.avatar}>
                  <MessageSquare size={20} color="#008069" />
                </div>
                <div className={styles.profileInfo}>
                  <div className={styles.profileNameRow}>
                    <span className={styles.profileName}>{siteConfig.brandName}</span>
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                      <circle cx="8" cy="8" r="8" fill="#ffffff" />
                      <path
                        d="M4.5 8.2L6.8 10.5L11.5 5.8"
                        stroke="#008069"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <span className={styles.profileStatus}>Engineering &amp; Onboarding Desk</span>
                </div>
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
              >
                <X size={16} />
              </button>
            </div>

            {/* Chat Messages Body */}
            <div className={styles.chatBody}>
              <div className={styles.datePill}>TODAY</div>

              <div className={styles.bubbleContainer}>
                <svg viewBox="0 0 8 13" className={styles.bubbleTail}>
                  <path
                    fill="#ffffff"
                    d="M1.533 3.568L8 12.193V0H2.812C1.042 0 .474 1.769 1.533 3.568z"
                  />
                </svg>
                <div className={styles.messageBubble}>
                  <p className={styles.messageText}>
                    Hello. Ask about Salon OS, WhatsApp Business Coexistence onboarding, or pricing.
                  </p>
                  <div className={styles.messageMeta}>
                    <span>{currentTime}</span>
                  </div>
                </div>
              </div>

              {messages.map((m, i) =>
                m.direction === "inbound" ? (
                  <div key={m._id || i} className={styles.visitorBubble}>
                    {m.content}
                  </div>
                ) : (
                  <div key={m._id || i} className={styles.bubbleContainer}>
                    <div className={styles.messageBubble}>
                      <p className={styles.messageText}>{m.content}</p>
                    </div>
                  </div>
                )
              )}

              {!visitorToken && (
                <div className={styles.chipsContainer}>
                  <span className={styles.chipsLabel}>Quick topics:</span>
                  {chips.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={styles.chipBtn}
                      onClick={() => handleChipClick(chip.text)}
                    >
                      <span>{chip.label}</span>
                      <ArrowUpRight size={13} />
                    </button>
                  ))}
                </div>
              )}

              {salesSlug && !visitorToken && (
                <form onSubmit={handleStartLiveChat} className={styles.quickLeadForm}>
                  <input
                    type="text"
                    placeholder="Your name"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                    className={styles.quickLeadInput}
                  />
                  <input
                    type="tel"
                    required
                    placeholder="WhatsApp number (+91...)"
                    value={visitorPhone}
                    onChange={(e) => setVisitorPhone(e.target.value)}
                    className={styles.quickLeadInput}
                  />
                  <input
                    type="text"
                    placeholder="Question or business type"
                    value={initialQuestion}
                    onChange={(e) => setInitialQuestion(e.target.value)}
                    className={styles.quickLeadInput}
                  />
                  {widgetNotice && (
                    <span style={{ fontSize: "0.72rem", color: "#991b1b" }}>{widgetNotice}</span>
                  )}
                  <button type="submit" disabled={busy} className={styles.quickLeadSubmit}>
                    {busy ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Send size={13} />
                    )}
                    <span>Start Conversation</span>
                  </button>
                </form>
              )}

              {salesSlug && visitorToken && (
                <form onSubmit={handleSendReply} className={styles.liveReplyRow}>
                  <input
                    type="text"
                    placeholder="Type a follow-up..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className={styles.quickLeadInput}
                  />
                  <button
                    type="submit"
                    disabled={busy || !replyText.trim()}
                    className={styles.quickLeadSubmit}
                    style={{ padding: "0 0.75rem", flexShrink: 0 }}
                  >
                    <Send size={13} />
                  </button>
                </form>
              )}
            </div>

            {/* Action Footer */}
            <div className={styles.windowFooter}>
              <a
                href={siteConfig.contact.whatsappDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.startChatCta}
              >
                <Send size={15} />
                <span>Message on WhatsApp</span>
              </a>
              <span className={styles.footerNote}>Official Meta Cloud API Infrastructure</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Trigger Button (Zero artificial notification dots) */}
      <button
        type="button"
        className={`${styles.triggerBtn} ${isOpen ? styles.triggerActive : ""}`}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close WhatsApp chat" : "Open WhatsApp chat"}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <X size={26} />
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                <path
                  d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.884 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.335-1.662c1.746.953 3.71 1.456 5.71 1.457h.005c6.554 0 11.89-5.335 11.893-11.893a11.82 11.82 0 00-3.48-8.413z"
                  fill="white"
                />
              </svg>
            </motion.div>
          )}
        </AnimatePresence>
      </button>
    </div>
  );
}
