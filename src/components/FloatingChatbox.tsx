import {MessageCircle, Send, TreePine, X} from 'lucide-react';
import {useEffect, useRef, useState, type FormEvent} from 'react';
import {getChatConsultantReply, type CartSummary} from '../utils/cartLogic';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

interface FloatingChatboxProps {
  cartSummary: CartSummary;
}

const QUICK_PROMPTS = [
  'Tư vấn chọn size',
  'Ưu đãi mua 2 áo tặng mũ',
  'Phí ship & đổi trả',
];

export function FloatingChatbox({cartSummary}: FloatingChatboxProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Xin chào! Shop Tiến Anh Quyết Chiến sẵn sàng tư vấn chọn size theo chiều cao/cân nặng, phối màu Giáng Sinh và ưu đãi Mua 2 áo tặng 1 Mũ Cao Bồi + Freeship ạ.',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({behavior: 'smooth'});
    }
  }, [messages, isOpen]);

  const sendMessage = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };

    const replyText = getChatConsultantReply(trimmed, cartSummary);
    const botMsg: ChatMessage = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      text: replyText,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <section
          role="dialog"
          aria-label="Chat tư vấn Shop Tiến Anh Quyết Chiến"
          className="w-[350px] max-w-[calc(100vw-2.5rem)] bg-[#121916] border border-[#263B30] rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Chat Header */}
          <div className="px-4 py-3.5 bg-[#0E1411] border-b border-[#23332A] text-[#EDF2EE] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <TreePine className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
              <div>
                <h3 className="font-display text-sm font-semibold">
                  Tư vấn Shop Tiến Anh Quyết Chiến
                </h3>
                <p className="text-[11px] text-[#A8BAB0]">
                  Hỗ trợ chọn size, màu áo & ưu đãi tặng mũ
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Thu gọn hộp chat tư vấn"
              className="p-1.5 text-[#A8BAB0] hover:text-[#EDF2EE] rounded-lg hover:bg-[#17211C] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div
            role="log"
            aria-live="polite"
            className="p-4 h-80 overflow-y-auto space-y-3 bg-[#0B0F0D]"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-[#1E5E42] text-white border border-[#2D7D59] rounded-br-sm'
                      : 'bg-[#121916] border border-[#23332A] text-[#EDF2EE] rounded-bl-sm'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Buttons */}
          <div className="px-3 py-2 bg-[#121916] border-t border-[#23332A] flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => sendMessage(prompt)}
                className="px-2.5 py-1 text-[11px] font-medium text-[#A8BAB0] bg-[#17211C] hover:bg-[#1D2D24] hover:text-[#EDF2EE] border border-[#263B30] rounded-md cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-[#121916] border-t border-[#23332A] flex items-center gap-2"
          >
            <label htmlFor="chat-input" className="sr-only">
              Nhập câu hỏi tư vấn
            </label>
            <input
              id="chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ví dụ: 1m72 65kg mặc size gì?"
              className="flex-1 h-9 px-3 text-xs sm:text-sm bg-[#0E1411] border border-[#263B30] rounded-lg text-[#EDF2EE] placeholder:text-[#7F9488] focus:outline-none focus:border-[#4ADE80]"
            />
            <button
              type="submit"
              aria-label="Gửi tin nhắn tư vấn"
              className="h-9 px-3 bg-[#1E5E42] hover:bg-[#257350] border border-[#2D7D59] text-white rounded-lg inline-flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Toggle Button at Bottom-Right */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Đóng chat tư vấn' : 'Mở chat tư vấn'}
        className="h-12 px-4 rounded-full bg-[#1E5E42] hover:bg-[#257350] border border-[#348560] text-white shadow-lg inline-flex items-center gap-2 text-sm font-semibold hover:scale-[1.03] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ADE80]"
      >
        {isOpen ? (
          <>
            <X className="w-5 h-5" aria-hidden="true" />
            <span>Đóng chat</span>
          </>
        ) : (
          <>
            <MessageCircle className="w-5 h-5 text-[#6EE7B7]" aria-hidden="true" />
            <span>Tư vấn</span>
          </>
        )}
      </button>
    </div>
  );
}
