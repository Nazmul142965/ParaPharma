import { Bot, MessageCircle, Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { navigate, paths } from '../../../app/router';
import { PRODUCT_VARIANTS, PRODUCTS } from '../../../data/catalog';
import { searchCatalog } from '../../../domain/rules';
import { getOrderStatusLabel } from '../../../shared/lib/format';
import { useApp } from '../../../state';

interface Msg {
  from: 'bot' | 'user';
  text: string;
  links?: Array<{ label: string; to: string }>;
}

const GREETING: Msg = {
  from: 'bot',
  text: 'Hi! Ask me to find a medicine (e.g. “napa কোথায় পাব?”) or about your order. I never suggest doses or substitutes.',
};

/**
 * Round 1 demo assistant: answers from the app's own catalogue and order data
 * with simple rules. The product phase replaces this with a multilingual model
 * grounded in the same search and stock data (not a plain prompt wrapper).
 */
export function ChatAssistant() {
  const { state } = useApp();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight });
  }, [msgs, open]);

  const answer = (q: string): Msg => {
    const t = q.toLowerCase();
    if (/\b(dose|dosage|how many|mg per)\b|কত(টা|গুলো)? খাব|ডোজ/.test(t)) {
      return { from: 'bot', text: 'I can’t advise on doses. Please follow your prescription or ask the pharmacist when you pick up your order.' };
    }
    if (/order|অর্ডার|track|কোথায় আমার/.test(t)) {
      const o = state.orders[0];
      if (!o) return { from: 'bot', text: 'You have no orders yet.' };
      return {
        from: 'bot',
        text: `Your latest order ${o.orderNumber} (${o.variantDisplayName}) is: ${getOrderStatusLabel(o.status)}.`,
        links: [{ label: 'Open tracking', to: paths.order(o.id) }],
      };
    }
    const cleaned = t.replace(/কোথায় পাব|কোথায়|পাব|where|find|buy|get|can i|i need|\?/g, ' ').trim();
    const res = searchCatalog(cleaned, PRODUCTS, PRODUCT_VARIANTS);
    if (cleaned && res.excludedMatches.length > 0 && res.eligibleMatches.length === 0) {
      return { from: 'bot', text: `${res.excludedMatches[0].product.brandName} is not sold on ParaPharma (${res.excludedMatches[0].matchReason}). Please buy it at a pharmacy counter.` };
    }
    if (cleaned && res.eligibleMatches.length > 0 && res.eligibleMatches.length < PRODUCTS.length) {
      return {
        from: 'bot',
        text: `I found ${res.eligibleMatches.length} match${res.eligibleMatches.length > 1 ? 'es' : ''}. Pick one, then choose the exact strength to see nearby stock.`,
        links: res.eligibleMatches.slice(0, 4).map((m) => ({ label: `${m.product.brandName} (${m.product.genericName})`, to: paths.medicine(m.product.id) })),
      };
    }
    return { from: 'bot', text: 'Sorry, I didn’t catch that. Try a medicine name like “Seclo” or “নাপা”, or ask “where is my order?”.' };
  };

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setMsgs((m) => [...m, { from: 'user', text: q }, answer(q)]);
    setInput('');
  };

  return (
    <>
      {open && (
        <div className="chat-panel" role="dialog" aria-label="ParaPharma assistant">
          <div className="chat-head">
            <span className="choice-icon" style={{ width: 34, height: 34 }}><Bot size={18} /></span>
            <div className="grow">
              <strong>ParaPharma assistant</strong>
              <div className="subtle">Demo · finds medicines &amp; orders</div>
            </div>
            <button className="btn btn-ghost btn-sm" aria-label="Close chat" onClick={() => setOpen(false)}><X size={16} /></button>
          </div>
          <div className="chat-body" ref={bodyRef}>
            {msgs.map((m, i) => (
              <div key={i} className={`msg msg-${m.from}`}>
                {m.text}
                {m.links && (
                  <div>
                    {m.links.map((l) => (
                      <button key={l.to} className="chip" onClick={() => { navigate(l.to); setOpen(false); }}>{l.label}</button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <form className="chat-input" onSubmit={send}>
            <input className="input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Type in English or বাংলা" aria-label="Message" />
            <button className="btn btn-primary" type="submit" aria-label="Send"><Send size={16} /></button>
          </form>
        </div>
      )}
      <button className="chat-fab" aria-label={open ? 'Close assistant' : 'Open assistant'} onClick={() => setOpen((v) => !v)}>
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>
    </>
  );
}
