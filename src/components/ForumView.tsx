import type {User} from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Lock,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  TreePine,
  UserCheck,
} from 'lucide-react';
import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import type {CustomerProfile} from '../services/customerService';
import {
  FORUM_MESSAGE_MAX_LEN,
  formatForumTime,
  validateForumMessageInput,
  type ForumBanRecord,
  type ForumMessage,
} from '../utils/profanityFilter';

interface ForumViewProps {
  user: User | null;
  customerProfile: CustomerProfile | null;
  isAdmin: boolean;
  messages: ForumMessage[];
  messagesLoading: boolean;
  messagesError: string | null;
  userBan: ForumBanRecord | null;
  allBans: ForumBanRecord[];
  onBackToStore: () => void;
  onOpenAuth: (tab?: 'login' | 'register') => void;
  onSendMessage: (content: string) => Promise<void>;
  onDeleteMessage: (messageId: string) => Promise<void>;
  onBanUser: (targetUid: string, targetUserName: string, messageIdToDelete?: string) => Promise<void>;
  onUnbanUser: (targetUid: string) => Promise<void>;
}

export function ForumView({
  user,
  customerProfile,
  isAdmin,
  messages,
  messagesLoading,
  messagesError,
  userBan,
  allBans,
  onBackToStore,
  onOpenAuth,
  onSendMessage,
  onDeleteMessage,
  onBanUser,
  onUnbanUser,
}: ForumViewProps) {
  const [content, setContent] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [showBanPanel, setShowBanPanel] = useState(false);
  const [confirmBanTarget, setConfirmBanTarget] = useState<{
    uid: string;
    name: string;
    messageId: string;
    deleteMsg: boolean;
  } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const prevCountRef = useRef<number>(0);

  useEffect(() => {
    if (messages.length > prevCountRef.current) {
      bottomRef.current?.scrollIntoView({behavior: 'smooth'});
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  const bannedUidSet = useMemo(() => new Set(allBans.map((b) => b.uid)), [allBans]);

  const displayName =
    customerProfile?.fullName || user?.displayName || user?.email?.split('@')[0] || 'Thành viên';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || userBan) return;

    const validationError = validateForumMessageInput(content);
    if (validationError) {
      setInputError(validationError);
      return;
    }

    setSending(true);
    setInputError(null);
    setActionFeedback(null);
    try {
      await onSendMessage(content);
      setContent('');
    } catch (err) {
      setInputError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Không thể gửi tin nhắn lúc này. Vui lòng thử lại.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleConfirmBan = async () => {
    if (!confirmBanTarget) return;
    try {
      await onBanUser(
        confirmBanTarget.uid,
        confirmBanTarget.name,
        confirmBanTarget.deleteMsg ? confirmBanTarget.messageId : undefined
      );
      setActionFeedback(`Đã chặn quyền chat của ${confirmBanTarget.name}.`);
      setConfirmBanTarget(null);
    } catch {
      setInputError('Không thể chặn người dùng này. Vui lòng thử lại.');
    }
  };

  const handleUnban = async (ban: ForumBanRecord) => {
    try {
      await onUnbanUser(ban.uid);
      setActionFeedback(`Đã bỏ chặn cho ${ban.userName}.`);
    } catch {
      setInputError('Không thể bỏ chặn lúc này.');
    }
  };

  return (
    <section
      id="dien-dan-chat"
      data-testid="forum-view"
      className="py-5 sm:py-7 bg-[#0B0F0D] min-h-[70vh]"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
        {/* Back button + Title Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#A8BAB0] hover:text-[#6EE7B7] cursor-pointer py-1 px-1 rounded"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Quay lại cửa hàng</span>
            </button>

            <div className="flex items-center gap-2 text-xs font-medium text-[#6EE7B7] uppercase tracking-wider">
              <TreePine className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Cộng đồng Shop Tiến Anh Quyết Chiến</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#EDF2EE] tracking-tight">
              Diễn đàn chat tổng
            </h1>
            <p className="text-sm text-[#A8BAB0] max-w-2xl">
              Giao lưu phối đồ, hỏi đáp kích thước và chia sẻ trải nghiệm cùng cộng đồng khách
              hàng. Yêu cầu đăng nhập để gửi tin nhắn và tự động lọc từ ngữ thiếu văn minh.
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              data-testid="forum-toggle-bans-btn"
              onClick={() => setShowBanPanel((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg border cursor-pointer whitespace-nowrap shrink-0 ${
                showBanPanel
                  ? 'bg-[#1E5E42] text-white border-[#348560]'
                  : 'bg-[#121916] text-[#EDF2EE] border-[#263B30] hover:border-[#3A6850]'
              }`}
            >
              <Ban className="w-4 h-4 text-rose-400" aria-hidden="true" />
              <span>Danh sách đã chặn ({allBans.length})</span>
            </button>
          )}
        </div>

        {/* Owner Banned Users Panel */}
        {isAdmin && showBanPanel && (
          <div
            data-testid="forum-bans-panel"
            className="bg-[#121916] border border-[#263B30] rounded-xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#EDF2EE]">
                  Quản lý thành viên bị chặn chat
                </h2>
                <p className="text-xs text-[#A8BAB0]">
                  Người dùng trong danh sách này không thể gửi tin nhắn mới vào diễn đàn.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBanPanel(false)}
                className="text-xs text-[#A8BAB0] hover:text-[#EDF2EE] px-2.5 py-1 rounded border border-[#263B30] cursor-pointer"
              >
                Thu gọn
              </button>
            </div>

            {allBans.length === 0 ? (
              <p className="text-sm text-[#7F9488] py-2">
                Hiện chưa có tài khoản nào bị chặn trong diễn đàn.
              </p>
            ) : (
              <ul className="divide-y divide-[#1D2A23]">
                {allBans.map((ban) => (
                  <li
                    key={ban.uid}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-[#EDF2EE]">{ban.userName}</p>
                      <p className="text-xs text-[#7F9488] tabular-nums">
                        {ban.reason || 'Vi phạm quy định trò chuyện'} ·{' '}
                        {formatForumTime(ban.createdAtMs)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleUnban(ban)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#6EE7B7] bg-[#17211C] hover:bg-[#1E5E42] hover:text-white border border-[#2C4738] rounded-lg cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Bỏ chặn</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {actionFeedback && (
          <div
            role="status"
            className="px-4 py-3 rounded-xl bg-[#173325] border border-[#2E6B4D] text-xs sm:text-sm text-[#6EE7B7] flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{actionFeedback}</span>
          </div>
        )}

        {/* Main Chat Panel */}
        <div className="bg-[#121916] border border-[#263B30] rounded-2xl overflow-hidden shadow-2xl flex flex-col">
          {/* Chat Panel Top Info Bar */}
          <div className="px-5 py-3.5 bg-[#0E1411] border-b border-[#23332A] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#A8BAB0]">
              <MessageSquare className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#EDF2EE]">Phòng chat chung</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{messages.length} tin nhắn gần nhất</span>
              <span className="hidden sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden sm:inline text-[#7F9488]">
                Bộ lọc chống chửi tục &amp; viết tắt đang bật
              </span>
            </div>

            {user ? (
              <div className="inline-flex items-center gap-1.5 text-xs text-[#6EE7B7]">
                {isAdmin && <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />}
                <span>
                  {isAdmin ? `Chủ shop: ${displayName}` : `Đang chat: ${displayName}`}
                </span>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#7F9488]">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chế độ chỉ xem (chưa đăng nhập)</span>
              </span>
            )}
          </div>

          {/* Message Feed */}
          <div
            role="log"
            aria-live="polite"
            data-testid="forum-messages-list"
            className="p-3.5 sm:p-5 h-[280px] sm:h-[340px] overflow-y-auto space-y-3.5 bg-[#0B0F0D]"
          >
            {messagesLoading && messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-[#7F9488]">
                Đang tải cuộc trò chuyện...
              </div>
            ) : messagesError ? (
              <div className="h-full flex items-center justify-center text-sm text-rose-400 text-center px-4">
                {messagesError}
              </div>
            ) : messages.length === 0 ? (
              <div
                data-testid="forum-empty-state"
                className="h-full flex flex-col items-center justify-center text-center space-y-2 text-[#7F9488] px-4"
              >
                <MessageSquare className="w-7 h-7 text-[#344B3E]" aria-hidden="true" />
                <p className="text-sm font-medium text-[#A8BAB0]">
                  Chưa có tin nhắn nào trong diễn đàn chat tổng.
                </p>
                <p className="text-xs">
                  Đăng nhập tài khoản để gửi lời chào Giáng Sinh đầu tiên tới mọi người!
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = Boolean(user && msg.authorUid === user.uid);
                const authorIsBanned = bannedUidSet.has(msg.authorUid);
                const canDelete = isAdmin || isMine;
                const canModerateAuthor = isAdmin && !isMine && !msg.isOwner;
                const isConfirmingThis = confirmBanTarget?.messageId === msg.messageId;

                return (
                  <div
                    key={msg.messageId}
                    data-testid={`forum-msg-${msg.messageId}`}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] sm:max-w-[78%] rounded-xl px-4 py-3 border space-y-1.5 ${
                        msg.isOwner
                          ? 'bg-[#152E22] border-[#2E6B4D] text-[#EDF2EE]'
                          : isMine
                            ? 'bg-[#173A2B] border-[#2D7D59] text-[#EDF2EE]'
                            : 'bg-[#121916] border-[#23332A] text-[#EDF2EE]'
                      }`}
                    >
                      {/* Message Metadata Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#EDF2EE]">
                            {msg.authorName}
                          </span>
                          {msg.isOwner && (
                            <>
                              <span className="text-[#435C4E]" aria-hidden="true">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-1 font-semibold text-[#6EE7B7]">
                                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Chủ shop</span>
                              </span>
                            </>
                          )}
                          {authorIsBanned && isAdmin && (
                            <>
                              <span className="text-[#435C4E]" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-rose-400 font-medium">Đã bị chặn</span>
                            </>
                          )}
                          <span className="text-[#435C4E]" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#7F9488] tabular-nums">
                            {formatForumTime(msg.createdAtMs)}
                          </span>
                        </div>

                        {(canDelete || canModerateAuthor) && (
                          <div className="flex items-center gap-2">
                            {canModerateAuthor && !authorIsBanned && (
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmBanTarget({
                                    uid: msg.authorUid,
                                    name: msg.authorName,
                                    messageId: msg.messageId,
                                    deleteMsg: true,
                                  })
                                }
                                aria-label={`Chặn tin nhắn của ${msg.authorName}`}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-300 hover:text-amber-200 px-1.5 py-0.5 rounded cursor-pointer"
                              >
                                <Ban className="w-3 h-3" aria-hidden="true" />
                                <span>Chặn</span>
                              </button>
                            )}
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => void onDeleteMessage(msg.messageId)}
                                aria-label={`Xóa tin nhắn của ${msg.authorName}`}
                                className="inline-flex items-center gap-1 text-[11px] text-[#7F9488] hover:text-rose-400 px-1.5 py-0.5 rounded cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" aria-hidden="true" />
                                <span>Xóa</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Message Content */}
                      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words text-[#E3ECE6]">
                        {msg.content}
                      </p>

                      {/* Owner Inline Ban Confirmation */}
                      {isConfirmingThis && confirmBanTarget && (
                        <div className="mt-2 pt-2.5 border-t border-[#263B30] space-y-2 text-xs">
                          <p className="text-amber-300 font-medium">
                            Chặn tài khoản &ldquo;{confirmBanTarget.name}&rdquo; không cho gửi tin
                            nhắn nữa?
                          </p>
                          <label className="inline-flex items-center gap-2 text-[#A8BAB0] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={confirmBanTarget.deleteMsg}
                              onChange={(e) =>
                                setConfirmBanTarget((prev) =>
                                  prev ? {...prev, deleteMsg: e.target.checked} : null
                                )
                              }
                              className="rounded border-[#334B3E] bg-[#0E1411] text-[#228B5A]"
                            />
                            <span>Xóa luôn tin nhắn này</span>
                          </label>
                          <div className="flex items-center gap-2 pt-0.5">
                            <button
                              type="button"
                              onClick={() => void handleConfirmBan()}
                              className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-md cursor-pointer"
                            >
                              Xác nhận chặn
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmBanTarget(null)}
                              className="px-3 py-1 bg-[#17211C] hover:bg-[#1D2D24] text-[#A8BAB0] border border-[#263B30] rounded-md cursor-pointer"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Composer Area */}
          <div className="p-4 sm:p-5 bg-[#121916] border-t border-[#23332A]">
            {!user ? (
              <div
                data-testid="forum-login-gate"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#0E1411] border border-[#263B30] rounded-xl p-4"
              >
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#EDF2EE]">
                      Bắt buộc đăng nhập để tham gia chat
                    </p>
                    <p className="text-xs text-[#A8BAB0]">
                      Vui lòng đăng nhập hoặc tạo tài khoản khách hàng để gửi tin nhắn vào diễn đàn
                      tổng.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    data-testid="forum-login-cta"
                    onClick={() => onOpenAuth('login')}
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Đăng nhập ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('register')}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-[#EDF2EE] bg-[#17211C] hover:bg-[#1D2D24] border border-[#263B30] rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    Đăng ký
                  </button>
                </div>
              </div>
            ) : userBan ? (
              <div
                data-testid="forum-banned-notice"
                role="alert"
                className="flex items-start gap-3 bg-rose-500/12 border border-rose-500/30 rounded-xl p-4 text-xs sm:text-sm text-rose-300"
              >
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Tài khoản của bạn hiện bị chủ shop tạm khóa quyền gửi tin nhắn.
                  </p>
                  <p className="text-xs text-rose-200/80">
                    Lý do: {userBan.reason || 'Vi phạm nội quy trò chuyện cộng đồng.'}
                  </p>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                data-testid="forum-composer-form"
                className="space-y-2.5"
                noValidate
              >
                <div className="flex items-center gap-2.5">
                  <label htmlFor="forum-message-input" className="sr-only">
                    Nội dung tin nhắn diễn đàn
                  </label>
                  <input
                    id="forum-message-input"
                    type="text"
                    maxLength={FORUM_MESSAGE_MAX_LEN}
                    value={content}
                    onChange={(e) => {
                      setContent(e.target.value);
                      if (inputError) setInputError(null);
                    }}
                    placeholder="Nhập tin nhắn trò chuyện... (bộ lọc chống chửi tục & viết tắt đang bật)"
                    className="flex-1 h-11 px-4 text-sm bg-[#0E1411] border border-[#263B30] rounded-xl text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    data-testid="forum-send-button"
                    className="h-11 px-5 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] disabled:opacity-60 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>{sending ? 'Đang gửi...' : 'Gửi'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  {inputError ? (
                    <p
                      role="alert"
                      data-testid="forum-profanity-alert"
                      className="text-rose-400 inline-flex items-center gap-1.5"
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{inputError}</span>
                    </p>
                  ) : (
                    <p className="text-[#7F9488]">
                      Lịch sự khi trao đổi — tin nhắn có từ thô tục hoặc viết tắt sẽ bị chặn tự
                      động.
                    </p>
                  )}
                  <span className="text-[#7F9488] tabular-nums ml-auto">
                    {content.trim().length}/{FORUM_MESSAGE_MAX_LEN}
                  </span>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
