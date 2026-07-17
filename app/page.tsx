"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  MessageSquare,
  History,
  Plus,
  Trash2,
  AlertCircle,
  Menu,
  X,
  Send,
  RotateCcw,
  Cpu
} from "lucide-react";

import { Message, Session } from "./types";

// Helper to generate UUID
const generateId = () => Math.random().toString(36).substring(2, 15);

export default function Home() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [inputMessage, setInputMessage] = useState<string>("");
  const [isPending, setIsPending] = useState<boolean>(false);
  const [backendHealth, setBackendHealth] = useState<{ status: string; error?: string } | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentSession = sessions.find((s) => s.id === currentSessionId) || null;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [currentSession?.messages, isPending]);

  const checkHealth = async () => {
    try {
      const res = await fetch("/api/health");
      const data = await res.json();
      setBackendHealth(data);
    } catch (err: any) {
      setBackendHealth({ status: "unhealthy" });
    }
  };

  useEffect(() => {
    checkHealth();
    const saved = localStorage.getItem("closr_sessions");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSessions(parsed);
        if (parsed.length > 0) {
          setCurrentSessionId(parsed[0].id);
        }
      } catch (e) {
        console.error("Failed to parse sessions", e);
      }
    }
  }, []);

  const updateSessions = (newSessions: Session[]) => {
    setSessions(newSessions);
    localStorage.setItem("closr_sessions", JSON.stringify(newSessions));
  };

  const handleCreateSession = () => {
    const newSessionId = generateId();
    const newSession: Session = {
      id: newSessionId,
      name: "New Negotiation",
      messages: [],
      date: Date.now(),
    };

    const updated = [newSession, ...sessions];
    updateSessions(updated);
    setCurrentSessionId(newSessionId);
    setChatError(null);
    setIsSidebarOpen(false);
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = sessions.filter((s) => s.id !== id);
    updateSessions(filtered);
    if (currentSessionId === id) {
      if (filtered.length > 0) {
        setCurrentSessionId(filtered[0].id);
      } else {
        setCurrentSessionId(null);
      }
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const textToSend = inputMessage.trim();
    if (!textToSend || !currentSession || isPending) return;

    setChatError(null);

    const userMsg: Message = {
      id: generateId(),
      role: "user",
      content: textToSend,
      timestamp: Date.now(),
    };

    const currentMessages = [...currentSession.messages, userMsg];
    
    // Auto-generate session name from the first user message if it's currently named "New Negotiation"
    let sessionName = currentSession.name;
    if (sessionName === "New Negotiation" && currentSession.messages.length === 0) {
      const words = textToSend.split(" ");
      sessionName = words.slice(0, 4).join(" ") + (words.length > 4 ? "..." : "");
    }

    const step1Session: Session = {
      ...currentSession,
      name: sessionName,
      messages: currentMessages,
    };

    let updatedSessionsList = sessions.map((s) => (s.id === currentSession.id ? step1Session : s));
    setSessions(updatedSessionsList);
    setInputMessage("");
    setIsPending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          thread_id: currentSession.id,
          message: textToSend,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server returned error code ${response.status}`);
      }

      const data = await response.json();
      
      const clientMsg: Message = {
        id: generateId(),
        role: "client",
        content: data.response,
        timestamp: Date.now(),
      };

      const finalSession: Session = {
        ...step1Session,
        messages: [...currentMessages, clientMsg],
      };

      updatedSessionsList = sessions.map((s) => (s.id === currentSession.id ? finalSession : s));
      updateSessions(updatedSessionsList);
    } catch (err: any) {
      console.error("Chat error:", err);
      setChatError("Failed to connect to the negotiation agent. Make sure the backend server is running.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex flex-1 flex-col h-screen text-slate-900 dark:text-slate-105 overflow-hidden font-sans antialiased bg-slate-50 dark:bg-[#0b0f19]">
      
      {/* HEADER SECTION */}
      <header className="flex h-16 w-full items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-slate-900/60 backdrop-blur-md px-6 shrink-0 z-10">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 md:hidden"
            aria-label="Toggle Sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <Image
              src="/logo-light.png"
              alt="Closr Logo"
              width={160}
              height={48}
              style={{ height: "42px", width: "auto" }}
              className="dark:hidden"
              priority
            />
            <Image
              src="/logo-dark.png"
              alt="Closr Logo"
              width={160}
              height={48}
              style={{ height: "42px", width: "auto" }}
              className="hidden dark:block"
              priority
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800/50 border border-slate-200/50 dark:border-slate-700/30">
            <div className={`h-2 w-2 rounded-full ${backendHealth?.status === "healthy" ? "bg-emerald-500" : "bg-rose-500 animate-pulse"}`} />
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {backendHealth?.status === "healthy" ? "Backend Connected" : "Backend Offline"}
            </span>
            <button
              onClick={checkHealth}
              className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-400 hover:text-slate-600 transition-colors"
              title="Refresh Health"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>
      </header>

      {/* WORKSPACE AREA */}
      <div className="flex flex-1 w-full overflow-hidden relative">
        
        {/* SIDEBAR: Conversation History */}
        <aside className={`absolute inset-y-0 left-0 w-72 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 flex flex-col shrink-0 transition-transform duration-300 z-20 md:relative md:translate-x-0
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}
        >
          <div className="p-4 flex flex-col gap-3 shrink-0">
            <button
              onClick={handleCreateSession}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 text-white font-semibold text-xs transition-all cursor-pointer shadow-sm shadow-indigo-600/10"
            >
              <Plus className="h-4 w-4" />
              New Negotiation
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 pb-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest px-2 mb-2">
                <History className="h-3 w-3" />
                Conversations
              </div>
              
              {sessions.length === 0 ? (
                <div className="text-center py-8 px-4 text-xs text-slate-400 dark:text-slate-500 italic">
                  No previous sessions
                </div>
              ) : (
                <div className="space-y-1">
                  {sessions.map((session) => {
                    const isActive = session.id === currentSessionId;
                    
                    return (
                      <div
                        key={session.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setCurrentSessionId(session.id);
                          setChatError(null);
                          setIsSidebarOpen(false);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setCurrentSessionId(session.id);
                            setChatError(null);
                            setIsSidebarOpen(false);
                          }
                        }}
                        className={`w-full text-left p-3 rounded-xl border transition-all duration-150 flex items-center gap-2.5 group relative cursor-pointer
                          ${isActive
                            ? "bg-indigo-600/5 dark:bg-indigo-500/10 border-indigo-200 dark:border-indigo-800/50 shadow-xs"
                            : "bg-transparent border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/40"}`}
                      >
                        <MessageSquare className={`h-4 w-4 shrink-0 ${isActive ? "text-indigo-600 dark:text-indigo-450" : "text-slate-400"}`} />
                        <div className="flex-1 min-w-0 pr-6">
                          <p className="font-semibold text-xs truncate">
                            {session.name}
                          </p>
                        </div>

                        <button
                          onClick={(e) => handleDeleteSession(session.id, e)}
                          className="absolute right-2 top-2.5 p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-450 hover:text-rose-500 transition-all"
                          title="Delete Session"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Overlay backdrop for mobile sidebar */}
        {isSidebarOpen && (
          <div
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 z-10 md:hidden"
          />
        )}

        {/* CHAT DISPLAY AREA */}
        <main className="flex-1 flex flex-col bg-white dark:bg-slate-900/20 h-full overflow-hidden relative">
          
          {currentSession ? (
            <>
              {/* Header inside Chat Pane */}
              <div className="flex h-14 w-full items-center justify-between border-b border-slate-200/80 dark:border-slate-800/80 px-6 shrink-0 bg-white/20 dark:bg-slate-900/10">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Active Thread:
                  </h2>
                  <span className="font-bold text-xs truncate max-w-xs text-slate-800 dark:text-slate-200">
                    {currentSession.name}
                  </span>
                </div>
              </div>

              {/* Message Feed */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {currentSession.messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 dark:text-slate-500 space-y-2">
                    <Cpu className="h-10 w-10 text-indigo-500/80 mb-2" />
                    <p className="font-semibold text-sm">Negotiation Session Initialized</p>
                    <p className="text-xs max-w-xs">
                      Send a proposal or a message to start the negotiation practice with the backend client agent.
                    </p>
                  </div>
                ) : (
                  currentSession.messages.map((message) => {
                    const isClient = message.role === "client";
                    return (
                      <div
                        key={message.id}
                        className={`flex w-full animate-slide-up ${isClient ? "justify-start" : "justify-end"}`}
                      >
                        <div className={`flex items-start gap-2.5 max-w-[85%] sm:max-w-[70%] ${!isClient && "flex-row-reverse"}`}>
                          <div className={`h-8 w-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 select-none border border-slate-200 dark:border-slate-700
                            ${isClient
                              ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                              : "bg-slate-900 dark:bg-slate-200 text-white dark:text-slate-900"}`}
                          >
                            {isClient ? "C" : "Me"}
                          </div>

                          <div className="flex flex-col gap-1">
                            <div className={`rounded-xl px-4 py-3 whitespace-pre-wrap leading-relaxed text-xs shadow-2xs
                              ${isClient
                                ? "bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-850/30 text-slate-800 dark:text-slate-200 rounded-tl-xs"
                                : "bg-slate-900 dark:bg-slate-200 text-white dark:text-slate-900 rounded-tr-xs"}`}
                            >
                              {message.content}
                            </div>
                            <span className={`text-[9px] text-slate-400 dark:text-slate-500 mt-0.5 px-1 ${!isClient && "self-end"}`}>
                              {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {isPending && (
                  <div className="flex w-full justify-start animate-fade-in">
                    <div className="flex items-start gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-xs shrink-0 select-none text-slate-400">
                        C
                      </div>
                      <div className="bg-slate-100/50 dark:bg-slate-800/30 border border-slate-200/45 dark:border-slate-800/30 text-slate-400 rounded-xl rounded-tl-xs px-4 py-2.5 shadow-2xs flex items-center gap-1">
                        <span className="text-[11px] font-medium mr-1">Client agent is typing</span>
                        <span className="typing-dot"></span>
                        <span className="typing-dot"></span>
                        <span className="typing-dot"></span>
                      </div>
                    </div>
                  </div>
                )}

                {chatError && (
                  <div className="p-3.5 rounded-xl border border-rose-100 dark:border-rose-950/30 bg-rose-50/50 dark:bg-rose-950/10 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2 max-w-xl mx-auto">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{chatError}</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Chat Input Textbox */}
              <div className="p-4 border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900/20 shrink-0">
                <form onSubmit={handleSendMessage} className="flex gap-2 items-end">
                  <div className="relative flex-1 bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl focus-within:ring-2 focus-within:ring-indigo-500/10 focus-within:border-indigo-500 dark:focus-within:border-indigo-500 transition-all flex items-end">
                    <textarea
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage(e);
                        }
                      }}
                      placeholder="Type your negotiation proposal..."
                      rows={2}
                      className="flex-1 w-full bg-transparent border-0 outline-hidden py-3 px-4 resize-none text-xs placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isPending || !inputMessage.trim()}
                    className="h-11 w-11 bg-slate-900 dark:bg-slate-200 hover:bg-slate-800 dark:hover:bg-white disabled:bg-slate-200 dark:disabled:bg-slate-800 text-white dark:text-slate-900 disabled:text-slate-400 dark:disabled:text-slate-650 rounded-xl transition-all shrink-0 cursor-pointer flex items-center justify-center shadow-xs"
                    aria-label="Send message"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/50 dark:bg-slate-950/10">
              <div className="h-14 w-14 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900 rounded-2xl flex items-center justify-center text-indigo-600 text-2xl shadow-sm mb-4">
                💼
              </div>
              <h3 className="text-base font-bold tracking-tight">Practice Negotiation</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mt-2 leading-relaxed">
                Connect and practice with your backend client negotiation agent in real-time. Start a new session to begin.
              </p>
              <button
                onClick={handleCreateSession}
                className="mt-5 px-4 py-2 bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-750 text-white font-semibold text-xs rounded-xl transition-all shadow-sm cursor-pointer"
              >
                Create Session
              </button>
            </div>
          )}
        </main>

      </div>
    </div>
  );
}
