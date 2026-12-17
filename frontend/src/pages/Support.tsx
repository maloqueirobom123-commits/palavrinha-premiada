import React, { useState, useRef, useEffect } from 'react';

interface ChatMessage {
  id: number;
  from: 'user' | 'bot';
  text: string;
  time: string;
}

const FAQ: { keywords: string[]; answer: string }[] = [
  {
    keywords: ['deposito', 'depositar', 'pix', 'colocar dinheiro', 'adicionar saldo', 'creditar'],
    answer: 'Para depositar, va ate o menu "Depositos", escolha o valor (minimo R$ 20,00) e clique em "Depositar". Um QR Code PIX sera gerado. Escaneie com o app do seu banco ou copie o codigo. O saldo e creditado automaticamente apos a confirmacao do pagamento.',
  },
  {
    keywords: ['saque', 'sacar', 'retirar', 'transferir', 'receber'],
    answer: 'Para sacar, va ate "Saques" no menu. Informe o valor e sua chave PIX. Os saques sao processados em ate 24 horas uteis. O valor minimo para saque e R$ 20,00.',
  },
  {
    keywords: ['jogo', 'jogar', 'como joga', 'regras', 'palavra', 'palavrinha'],
    answer: 'O Palavrinha Premiada funciona como o Wordle! Voce tem 6 tentativas para adivinhar a palavra de 5 letras. Letras verdes estao na posicao correta, amarelas estao na palavra mas em posicao errada, e cinzas nao estao na palavra. Acerte a palavra e ganhe premios!',
  },
  {
    keywords: ['premio', 'ganhar', 'premiacao', 'quanto ganha', 'valor premio'],
    answer: 'Os premios variam conforme a aposta e a dificuldade. Quanto mais rapido voce acertar (menos tentativas), maior o premio! Confira os valores na tela do jogo antes de jogar.',
  },
  {
    keywords: ['conta', 'cadastro', 'registro', 'criar conta', 'registrar'],
    answer: 'Para criar sua conta, clique em "Criar conta" na tela de login. Preencha seu nome, email, telefone e senha. Apos o cadastro, voce ja pode fazer seu primeiro deposito e comecar a jogar!',
  },
  {
    keywords: ['senha', 'esqueci', 'recuperar', 'trocar senha', 'alterar senha'],
    answer: 'Se esqueceu sua senha, clique em "Esqueci minha senha" na tela de login. Um link de recuperacao sera enviado para seu email cadastrado. Se nao receber, verifique a caixa de spam.',
  },
  {
    keywords: ['seguro', 'seguranca', 'confiavel', 'fraude', 'golpe'],
    answer: 'Sim! O Palavrinha Premiada e totalmente seguro. Usamos criptografia em todas as transacoes, seus dados sao protegidos e os pagamentos sao processados via PIX com provedores homologados. Jogue tranquilo!',
  },
  {
    keywords: ['tempo', 'demora', 'quanto tempo', 'prazo', 'confirmacao'],
    answer: 'Depositos via PIX sao confirmados em segundos a poucos minutos. Saques sao processados em ate 24 horas uteis. Se passar desse prazo, entre em contato conosco.',
  },
  {
    keywords: ['problema', 'erro', 'bug', 'nao funciona', 'travou', 'nao carrega'],
    answer: 'Se esta com algum problema tecnico, tente: 1) Atualizar a pagina. 2) Limpar o cache do navegador. 3) Usar outro navegador. Se o problema persistir, descreva o erro aqui que vamos te ajudar!',
  },
  {
    keywords: ['contato', 'falar', 'humano', 'atendente', 'suporte humano', 'email'],
    answer: 'No momento nosso atendimento e automatizado. Se o robo nao conseguir resolver sua duvida, descreva seu problema em detalhes que nossa equipe ira analisar e responder o mais breve possivel.',
  },
  {
    keywords: ['telefone', 'celular', 'whatsapp', 'zap'],
    answer: 'Atualmente nosso atendimento e feito por aqui, pelo chat automatizado. Estamos trabalhando para disponibilizar mais canais em breve!',
  },
  {
    keywords: ['minimo', 'valor minimo', 'menor valor'],
    answer: 'O deposito minimo e de R$ 20,00 e o saque minimo tambem e de R$ 20,00.',
  },
  {
    keywords: ['maximo', 'valor maximo', 'limite'],
    answer: 'O deposito maximo por transacao e de R$ 5.000,00. Para valores maiores, voce pode fazer mais de um deposito.',
  },
];

const GREETINGS = ['oi', 'ola', 'eae', 'bom dia', 'boa tarde', 'boa noite', 'hey', 'hello', 'e ai', 'fala'];

function findAnswer(input: string): string {
  const lower = input.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  if (GREETINGS.some(g => lower.includes(g))) {
    return 'Ola! Eu sou o assistente virtual do Palavrinha Premiada. Como posso te ajudar? Voce pode perguntar sobre depositos, saques, como jogar, premios e muito mais!';
  }

  if (lower.includes('obrigad') || lower.includes('valeu') || lower.includes('brigado')) {
    return 'De nada! Se precisar de mais alguma coisa, e so perguntar. Estou aqui pra ajudar!';
  }

  let bestMatch: { score: number; answer: string } = { score: 0, answer: '' };

  for (const faq of FAQ) {
    let score = 0;
    for (const kw of faq.keywords) {
      const kwNorm = kw.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (lower.includes(kwNorm)) score += kwNorm.length;
    }
    if (score > bestMatch.score) {
      bestMatch = { score, answer: faq.answer };
    }
  }

  if (bestMatch.score > 0) return bestMatch.answer;

  return 'Desculpe, nao entendi sua pergunta. Tente perguntar sobre: depositos, saques, como jogar, premios, seguranca, ou problemas tecnicos. Se precisar de ajuda mais especifica, descreva sua duvida com mais detalhes!';
}

function formatTime() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

const quickQuestions = [
  'Como depositar?',
  'Como sacar?',
  'Como jogar?',
  'Quais os premios?',
  'E seguro?',
  'Valor minimo?',
];

export default function Support() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, from: 'bot', text: 'Ola! Eu sou o PalaBot, assistente virtual do Palavrinha Premiada. Como posso te ajudar hoje?', time: formatTime() },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  let msgId = useRef(2);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages, typing]);

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    const userMsg: ChatMessage = { id: msgId.current++, from: 'user', text: text.trim(), time: formatTime() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setTyping(true);

    setTimeout(() => {
      const answer = findAnswer(text);
      const botMsg: ChatMessage = { id: msgId.current++, from: 'bot', text: answer, time: formatTime() };
      setMessages(prev => [...prev, botMsg]);
      setTyping(false);
    }, 600 + Math.random() * 800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)', maxHeight: '700px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <div style={{
          width: 44, height: 44, borderRadius: '50%',
          background: 'linear-gradient(135deg, #00e5ff 0%, #45ff9a 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: '0 0 20px rgba(0,229,255,0.3)',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#050611" strokeWidth={2.5}>
            <rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="9" cy="16" r="1.5" fill="#050611"/><circle cx="15" cy="16" r="1.5" fill="#050611"/><path d="M8 11V7a4 4 0 018 0v4"/>
          </svg>
        </div>
        <div>
          <h1 style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 700, fontSize: '1.1rem', color: '#f5f8ff', margin: 0 }}>PalaBot</h1>
          <p style={{ color: '#45ff9a', fontSize: '0.72rem', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#45ff9a', display: 'inline-block', animation: 'depositPulse 2s infinite' }} />
            Online
          </p>
        </div>
      </div>

      {/* Chat messages */}
      <div ref={chatRef} className="cyber-card" style={{
        flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.65rem',
        padding: '1rem', marginBottom: '0.75rem',
        scrollBehavior: 'smooth',
      }}>
        {messages.map((m) => (
          <div key={m.id} style={{
            display: 'flex', justifyContent: m.from === 'user' ? 'flex-end' : 'flex-start',
            animation: 'fadeSlideUp 0.3s ease',
          }}>
            <div style={{
              maxWidth: '80%', padding: '0.7rem 0.9rem', borderRadius: 14,
              borderTopLeftRadius: m.from === 'bot' ? 4 : 14,
              borderTopRightRadius: m.from === 'user' ? 4 : 14,
              background: m.from === 'user'
                ? 'linear-gradient(135deg, rgba(0,229,255,0.15), rgba(0,229,255,0.08))'
                : 'rgba(15,20,45,0.8)',
              border: `1px solid ${m.from === 'user' ? 'rgba(0,229,255,0.2)' : 'rgba(199,249,255,0.08)'}`,
            }}>
              {m.from === 'bot' && (
                <p style={{ color: '#45ff9a', fontSize: '0.65rem', fontWeight: 700, margin: '0 0 0.25rem', fontFamily: "'Orbitron', sans-serif" }}>PalaBot</p>
              )}
              <p style={{ color: '#e0f0ff', fontSize: '0.85rem', margin: 0, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{m.text}</p>
              <p style={{ color: 'rgba(199,249,255,0.25)', fontSize: '0.6rem', margin: '0.3rem 0 0', textAlign: m.from === 'user' ? 'right' : 'left' }}>{m.time}</p>
            </div>
          </div>
        ))}

        {typing && (
          <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
            <div style={{
              padding: '0.7rem 1.2rem', borderRadius: 14, borderTopLeftRadius: 4,
              background: 'rgba(15,20,45,0.8)', border: '1px solid rgba(199,249,255,0.08)',
              display: 'flex', gap: '0.3rem', alignItems: 'center',
            }}>
              <span className="typing-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: '#00e5ff', animation: 'typingBounce 1.4s infinite', animationDelay: '0s' }} />
              <span className="typing-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: '#00e5ff', animation: 'typingBounce 1.4s infinite', animationDelay: '0.2s' }} />
              <span className="typing-dot" style={{ width: 6, height: 6, borderRadius: '50%', background: '#00e5ff', animation: 'typingBounce 1.4s infinite', animationDelay: '0.4s' }} />
            </div>
          </div>
        )}
      </div>

      {/* Quick questions */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.6rem' }}>
        {quickQuestions.map((q) => (
          <button
            key={q}
            onClick={() => sendMessage(q)}
            style={{
              background: 'rgba(0,229,255,0.06)', border: '1px solid rgba(0,229,255,0.15)',
              borderRadius: 20, color: '#00e5ff', padding: '0.3rem 0.7rem', fontSize: '0.72rem',
              cursor: 'pointer', fontFamily: "'Chakra Petch', sans-serif", fontWeight: 600,
              transition: 'all 0.2s', whiteSpace: 'nowrap',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,229,255,0.12)'; e.currentTarget.style.borderColor = 'rgba(0,229,255,0.3)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,229,255,0.06)'; e.currentTarget.style.borderColor = 'rgba(0,229,255,0.15)'; }}
          >
            {q}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Digite sua pergunta..."
          className="cyber-input"
          style={{ flex: 1, paddingLeft: '0.85rem', margin: 0 }}
        />
        <button
          type="submit"
          disabled={!input.trim() || typing}
          style={{
            width: 48, height: 48, borderRadius: 12,
            background: input.trim() ? 'linear-gradient(135deg, #00e5ff, #45ff9a)' : 'rgba(199,249,255,0.06)',
            border: 'none', cursor: input.trim() ? 'pointer' : 'default',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s', flexShrink: 0,
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={input.trim() ? '#050611' : 'rgba(199,249,255,0.3)'} strokeWidth={2.5}>
            <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
          </svg>
        </button>
      </form>
    </div>
  );
}
