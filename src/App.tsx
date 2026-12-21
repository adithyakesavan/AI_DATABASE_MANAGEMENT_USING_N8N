/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, PanelLeft, SquarePen } from 'lucide-react';
import { ChatMessage, ChatSession } from './types/chat';
import {
  createChatTitle,
  createNewSession,
  generateSessionId,
  loadActiveSessionId,
  loadSessions,
  saveActiveSessionId,
  saveSessions,
} from './utils/storage';
import { sendChatMessage } from './services/webhook';
import { Sidebar } from './components/Sidebar';
import { EmptyState } from './components/EmptyState';
import { MessageList } from './components/MessageList';
import { ChatInput } from './components/ChatInput';

function getInitialState(): {
  sessions: ChatSession[];
  activeSession: ChatSession;
} {
  const saved = loadSessions().filter((s) => s.messages.length > 0);
  const savedActiveId = loadActiveSessionId();
  const matched = savedActiveId
    ? saved.find((s) => s.id === savedActiveId)
    : undefined;

  if (matched) {
    return { sessions: saved, activeSession: matched };
  }

  return { sessions: saved, activeSession: createNewSession() };
}

export default function App() {
  const initialRef = useRef<ReturnType<typeof getInitialState> | null>(null);
  if (!initialRef.current) {
    initialRef.current = getInitialState();
  }

  const [sessions, setSessions] = useState<ChatSession[]>(
    initialRef.current.sessions
  );
  const [activeSession, setActiveSession] = useState<ChatSession>(
    initialRef.current.activeSession
  );
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);

  const abortControllerRef = useRef<AbortController | null>(null);

  // Persist non-empty chat sessions in localStorage
  useEffect(() => {
    const nonEmpty = sessions.filter((s) => s.messages.length > 0);
    saveSessions(nonEmpty);
  }, [sessions]);

  // Persist active session id only if it exists in saved history
  useEffect(() => {
    const existsInHistory = sessions.some((s) => s.id === activeSession.id);
    saveActiveSessionId(existsInHistory ? activeSession.id : null);
  }, [activeSession.id, sessions]);

  // Clean up any in-flight request on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Close mobile sidebar with Escape key
  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileSidebarOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileSidebarOpen]);

  const cancelPendingRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  }, []);

  const upsertSession = useCallback((updated: ChatSession) => {
    setSessions((prev) => {
      const rest = prev.filter((s) => s.id !== updated.id);
      return [updated, ...rest].sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  const handleNewChat = useCallback(() => {
    cancelPendingRequest();
    const fresh = createNewSession();
    setActiveSession(fresh);
    setInputValue('');
  }, [cancelPendingRequest]);

  const handleSelectSession = useCallback(
    (id: string) => {
      if (id === activeSession.id) return;
      const target = sessions.find((s) => s.id === id);
      if (!target) return;
      cancelPendingRequest();
      setActiveSession(target);
      setInputValue('');
    },
    [activeSession.id, sessions, cancelPendingRequest]
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (id === activeSession.id) {
        cancelPendingRequest();
        setActiveSession(createNewSession());
        setInputValue('');
      }
    },
    [activeSession.id, cancelPendingRequest]
  );

  const sendMessage = useCallback(
    async (rawText: string, replaceErrorMessageId?: string) => {
      const text = rawText.trim();
      if (!text || isLoading) return;

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const now = Date.now();
      const baseMessages = replaceErrorMessageId
        ? activeSession.messages.filter((m) => m.id !== replaceErrorMessageId)
        : activeSession.messages;

      let nextMessages = baseMessages;
      let nextTitle = activeSession.title;

      if (!replaceErrorMessageId) {
        const userMessage: ChatMessage = {
          id: generateSessionId(),
          role: 'user',
          content: text,
          createdAt: now,
        };
        nextMessages = [...baseMessages, userMessage];
        if (baseMessages.length === 0) {
          nextTitle = createChatTitle(text);
        }
        setInputValue('');
      }

      const sessionWithUserMessage: ChatSession = {
        ...activeSession,
        title: nextTitle,
        messages: nextMessages,
        updatedAt: now,
      };

      setActiveSession(sessionWithUserMessage);
      upsertSession(sessionWithUserMessage);
      setIsLoading(true);

      try {
        const replyText = await sendChatMessage(
          text,
          sessionWithUserMessage.sessionId,
          controller.signal
        );

        if (controller.signal.aborted) return;

        const assistantMessage: ChatMessage = {
          id: generateSessionId(),
          role: 'assistant',
          content: replyText,
          createdAt: Date.now(),
        };

        const completedSession: ChatSession = {
          ...sessionWithUserMessage,
          messages: [...sessionWithUserMessage.messages, assistantMessage],
          updatedAt: Date.now(),
        };

        setActiveSession(completedSession);
        upsertSession(completedSession);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }

        const friendlyError =
          err instanceof TypeError
            ? 'Unable to reach the database chat server right now. Check your connection or try again in a moment.'
            : err instanceof Error
              ? err.message
              : 'Something went wrong while waiting for a response.';

        const errorMessage: ChatMessage = {
          id: generateSessionId(),
          role: 'assistant',
          content: friendlyError,
          createdAt: Date.now(),
          isError: true,
          retryPrompt: text,
        };

        const erroredSession: ChatSession = {
          ...sessionWithUserMessage,
          messages: [...sessionWithUserMessage.messages, errorMessage],
          updatedAt: Date.now(),
        };

        setActiveSession(erroredSession);
        upsertSession(erroredSession);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsLoading(false);
        }
      }
    },
    [activeSession, isLoading, upsertSession]
  );

  const handleRetry = useCallback(
    (prompt: string, errorMessageId: string) => {
      void sendMessage(prompt, errorMessageId);
    },
    [sendMessage]
  );

  const hasMessages = activeSession.messages.length > 0;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white text-slate-900">
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSession.id}
        isMobileOpen={isMobileSidebarOpen}
        isDesktopOpen={isDesktopSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onNewChat={handleNewChat}
        onSelectSession={handleSelectSession}
        onDeleteSession={handleDeleteSession}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {/* Minimal top header */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer button */}
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open chat history"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Desktop collapse/expand sidebar button */}
            <button
              type="button"
              onClick={() => setIsDesktopSidebarOpen((prev) => !prev)}
              aria-label={isDesktopSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              title={isDesktopSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 md:flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
            >
              <PanelLeft className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </button>

            <div className="flex min-w-0 items-center gap-2.5 pl-1">
              <span className="truncate text-[15px] font-semibold tracking-tight text-slate-900 whitespace-nowrap">
                Database Chat Assistant
              </span>
              <span
                className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                role="img"
                aria-label="Online"
                title="Online"
              />
            </div>
          </div>

          {/* Quick new-chat icon when sidebar is collapsed or on mobile */}
          <button
            type="button"
            onClick={handleNewChat}
            aria-label="Start new chat"
            title="New Chat"
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 ${
              isDesktopSidebarOpen ? 'md:hidden' : 'md:flex'
            }`}
          >
            <SquarePen className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </button>
        </header>

        {/* Chat viewport */}
        <main className="flex min-h-0 flex-1 flex-col">
          {hasMessages ? (
            <MessageList
              messages={activeSession.messages}
              isLoading={isLoading}
              onRetry={handleRetry}
            />
          ) : (
            <EmptyState
              onSelectPrompt={(prompt) => void sendMessage(prompt)}
              disabled={isLoading}
            />
          )}

          <ChatInput
            value={inputValue}
            onChange={setInputValue}
            onSubmit={(text) => void sendMessage(text)}
            isLoading={isLoading}
            focusTrigger={activeSession.id}
          />
        </main>
      </div>
    </div>
  );
}
