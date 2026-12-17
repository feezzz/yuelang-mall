import { useState } from 'react';
import { Headset, Send, X } from 'lucide-react';
import { useMall } from '../store/MallContext';

interface ChatMsg {
  id: number;
  sender: 'bot' | 'user';
  text: string;
}

const FAQ_ANSWERS: { q: string; a: string }[] = [
  {
    q: '儿童泳衣尺码怎么选？',
    a: '少儿训练泳衣建议按实际身高+体重偏高一档选择：例如身高135cm、体型标准选140cm；若用于比赛选快速泳衣，可按贴身合体码选择。',
  },
  {
    q: '俱乐部团购怎么报价？',
    a: '俱乐部及学校常训队满 15 件即享团采阶梯价，支持队徽热转印/硅胶泳帽定制印字，点击首页底部「团购/定制」可一键留资获取价目表！',
  },
  {
    q: '发什么快递？多久到？',
    a: '我们从成都、重庆、西安三大直营仓就近直发，默认顺丰或中通，16:00前下单当日发，西南/西北核心城市次日达。',
  },
  {
    q: '支持7天无理由换码吗？',
    a: '支持！保持吊牌完整、未下水试穿（请隔内衣试穿），7天内可免费退换尺码，会员更享优先极速换货。',
  },
];

export function CustomerServiceModal() {
  const { activeModal, setActiveModal } = useMall();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 1,
      sender: 'bot',
      text: '您好！我是跃浪体育专属装备顾问小浪 🏊‍♂️ 请问需要选码建议、器材搭配，还是俱乐部团购咨询呢？',
    },
  ]);

  if (activeModal.type !== 'service') return null;

  const sendMessage = (text: string, forcedReply?: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const matchedFaq = FAQ_ANSWERS.find(
      (f) => trimmed.includes(f.q.slice(0, 4)) || f.q === trimmed,
    );
    const replyText =
      forcedReply ??
      matchedFaq?.a ??
      '已收到您的问题！演示模式下，您可以点选下方常见问题快捷回复，或留下手机号由人工装备顾问 10 分钟内回电。';

    setMessages((prev) => [
      ...prev,
      { id: Date.now(), sender: 'user', text: trimmed },
      { id: Date.now() + 1, sender: 'bot', text: replyText },
    ]);
    setInput('');
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-black/50 animate-fade-in"
      onClick={() => setActiveModal({ type: 'none' })}
    >
      <div
        className="flex h-[74%] w-full flex-col rounded-t-2xl bg-[#F5F6F8] animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between rounded-t-2xl bg-[#140B8C] px-4 py-3 text-white">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#A9F92E] text-[#140B8C]">
              <Headset size={15} strokeWidth={2.4} />
            </span>
            <div>
              <div className="text-[13.5px] font-bold">跃浪在线装备顾问</div>
              <div className="text-[10px] text-indigo-200">服务时间 09:00 - 22:00 · 实时响应</div>
            </div>
          </div>
          <button
            type="button"
            aria-label="关闭客服窗口"
            onClick={() => setActiveModal({ type: 'none' })}
            className="rounded-full p-1 text-white/80 hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </div>

        {/* Messages */}
        <div className="no-scrollbar flex-1 space-y-3 overflow-y-auto p-3.5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-[12px] leading-relaxed shadow-2xs ${
                  m.sender === 'user'
                    ? 'rounded-br-xs bg-[#140B8C] text-white'
                    : 'rounded-bl-xs bg-white text-slate-800'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
        </div>

        {/* Quick FAQ Chips */}
        <div className="flex flex-wrap gap-1.5 border-t border-slate-200/70 bg-white px-3 pt-2.5 pb-1.5">
          {FAQ_ANSWERS.map((faq) => (
            <button
              key={faq.q}
              type="button"
              onClick={() => sendMessage(faq.q, faq.a)}
              className="rounded-full bg-[#EEF1FF] px-2.5 py-1 text-[10.5px] font-medium text-[#140B8C] transition-colors hover:bg-indigo-100"
            >
              {faq.q}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex items-center gap-2 bg-white px-3 pt-1 pb-3.5"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="输入身高体重或想咨询的商品..."
            className="flex-1 rounded-full bg-[#F3F4F6] px-3.5 py-2 text-[12px] text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="发送消息"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E12B38] text-white"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
