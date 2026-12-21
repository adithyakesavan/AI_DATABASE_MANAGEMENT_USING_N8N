import { MessageSquare, Plus, Trash2, X } from 'lucide-react';
import { ChatSession } from '../types/chat';

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string;
  isMobileOpen: boolean;
  isDesktopOpen: boolean;
  onCloseMobile: () => void;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
}

interface SessionGroup {
  label: string;
  items: ChatSession[];
}

function groupSessionsByDate(sessions: ChatSession[]): SessionGroup[] {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfLastWeek = startOfToday - 7 * 24 * 60 * 60 * 1000;

  const today: ChatSession[] = [];
  const yesterday: ChatSession[] = [];
  const lastWeek: ChatSession[] = [];
  const older: ChatSession[] = [];

  for (const session of sessions) {
    if (session.messages.length === 0) continue;
    if (session.updatedAt >= startOfToday) {
      today.push(session);
    } else if (session.updatedAt >= startOfYesterday) {
      yesterday.push(session);
    } else if (session.updatedAt >= startOfLastWeek) {
      lastWeek.push(session);
    } else {
      older.push(session);
    }
  }

  return [
    { label: 'Today', items: today },
    { label: 'Yesterday', items: yesterday },
    { label: 'Previous 7 days', items: lastWeek },
    { label: 'Older', items: older },
  ].filter((group) => group.items.length > 0);
}

export function Sidebar({
  sessions,
  activeSessionId,
  isMobileOpen,
  isDesktopOpen,
  onCloseMobile,
  onNewChat,
  onSelectSession,
  onDeleteSession,
}: SidebarProps) {
  const groups = groupSessionsByDate(sessions);

  const sidebarContent = (
    <div className="flex h-full w-[264px] flex-col bg-slate-50 border-r border-slate-200/80">
      {/* Top action bar */}
      <div className="flex items-center gap-2 p-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] font-medium text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:bg-slate-100/70 hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 whitespace-nowrap"
        >
          <Plus className="h-4 w-4 text-slate-700" strokeWidth={2} />
          <span>New Chat</span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-900 md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Saved chat list */}
      <nav
        aria-label="Chat history"
        className="flex-1 overflow-y-auto px-2.5 pb-4 pt-1"
      >
        {groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-200/60 text-slate-400">
              <MessageSquare className="h-4 w-4" />
            </div>
            <p className="text-[13px] font-medium text-slate-600">
              No saved chats yet
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-slate-400">
              Your conversations are saved automatically in this browser.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {groups.map((group) => (
              <div key={group.label}>
                <h2 className="mb-1.5 px-2.5 text-[11.5px] font-medium text-slate-400">
                  {group.label}
                </h2>
                <ul className="space-y-0.5">
                  {group.items.map((session) => {
                    const isActive = session.id === activeSessionId;
                    return (
                      <li key={session.id} className="group relative">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSession(session.id);
                            onCloseMobile();
                          }}
                          className={`flex w-full cursor-pointer items-center gap-2.5 rounded-lg py-2 pl-2.5 pr-9 text-left text-[13.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 ${
                            isActive
                              ? 'bg-slate-200/75 font-medium text-slate-950'
                              : 'text-slate-700 hover:bg-slate-200/45 hover:text-slate-900'
                          }`}
                        >
                          <MessageSquare
                            className={`h-3.5 w-3.5 shrink-0 ${
                              isActive ? 'text-slate-700' : 'text-slate-400'
                            }`}
                          />
                          <span className="truncate">{session.title}</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteSession(session.id);
                          }}
                          aria-label={`Delete chat: ${session.title}`}
                          title="Delete chat"
                          className={`absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-all hover:bg-slate-300/60 hover:text-red-600 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 ${
                            isActive
                              ? 'opacity-70 hover:opacity-100'
                              : 'opacity-100 md:opacity-0 md:group-hover:opacity-100'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 transition-[width] duration-200 ease-out md:block ${
          isDesktopOpen ? 'w-[264px]' : 'w-0 overflow-hidden'
        }`}
        aria-hidden={!isDesktopOpen}
      >
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Chat history drawer"
        >
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px] transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
