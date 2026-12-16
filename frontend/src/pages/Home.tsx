import React from 'react';
import { Link } from 'react-router-dom';

const ZapIcon = ({ size = 14 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
  </svg>
);

const GamepadIcon = ({ size = 13 }: { size?: number }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="6" x2="10" y1="11" y2="11" /><line x1="8" x2="8" y1="9" y2="13" />
    <line x1="15" x2="15.01" y1="12" y2="12" /><line x1="18" x2="18.01" y1="10" y2="10" />
    <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
  </svg>
);

const HistoryIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l4 2" />
  </svg>
);

const GiftIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13" />
    <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
    <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
  </svg>
);

function BoardGrid() {
  const cells = Array(32).fill(null);
  const letters: Record<number, { char: string; type: 'letter' | 'missing' }> = {
    18: { char: 'S', type: 'letter' },
    19: { char: 'O', type: 'letter' },
    20: { char: '', type: 'missing' },
    21: { char: 'A', type: 'letter' },
  };

  return (
    <div className="cyber-board-frame">
      <div className="cyber-board">
        {cells.map((_, i) => {
          const info = letters[i];
          const cls = ['cyber-cell'];
          if (info) {
            cls.push(info.type);
            if (info.type === 'letter') cls.push('letter');
          }
          return (
            <span key={i} className={cls.join(' ')} aria-hidden="true">
              {info?.char || ''}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <div className="cyber-root">
      <div className="cyber-bg" />

      {/* Header */}
      <header className="cyber-header">
        <Link to="/" className="cyber-brand" aria-label="Palavrinha Premiada">
          <img src="/logo.svg" alt="Palavrinha Premiada" style={{ height: '36px' }} />
        </Link>
        <nav className="cyber-nav">
          <Link to="/login" className="cyber-login-link">Entrar</Link>
          <Link to="/register" className="cyber-register-link">Cadastrar</Link>
        </nav>
      </header>

      {/* Hero */}
      <section className="cyber-hero">
        <span className="cyber-badge">
          <ZapIcon size={14} /> Jogo de palavras
        </span>
        <h1>Acerte a palavra e ganhe premios</h1>
        <p>Escolha a letra certa antes do tempo acabar e complete a sequencia. Jogue e concorra a premios reais.</p>
        <Link to="/register" className="cyber-hero-cta">Comecar agora</Link>
        <Link to="/login" className="cyber-mini-link">Entrar</Link>
        <Link to="/register" className="cyber-ghost-cta">Cadastrar →</Link>
      </section>

      {/* Game Card */}
      <Link to="/register" className="cyber-play-card" aria-label="Jogar Palavrinha agora">
        <div className="cyber-play-card-top">
          <span className="cyber-chip"><GamepadIcon /> Jogo Principal</span>
          <strong>Modo principal</strong>
        </div>
        <div className="cyber-play-card-copy">
          <small>PALAVRINHA PREMIADA</small>
          <h2>Complete a palavra antes do tempo acabar</h2>
          <p>Escolha a letra certa e avance na sequencia de palavras.</p>
        </div>

        <BoardGrid />

        <div className="cyber-options" aria-hidden="true">
          <span>P</span>
          <span>X</span>
          <span className="hot">R</span>
        </div>

        <div className="cyber-stats">
          <span><b>8s</b> por palavra</span>
          <span><b>Sequencia</b> de palavras</span>
          <span><b>3 opcoes</b> por rodada</span>
        </div>

        <div className="cyber-card-btn">
          <span>Entrar e jogar agora</span>
          <ZapIcon size={17} />
        </div>
      </Link>

      {/* Benefits */}
      <section className="cyber-benefits">
        <div>
          <ZapIcon size={18} />
          <strong>Simples</strong>
          <span>Complete 1 palavra entre 3 opcoes</span>
        </div>
        <div>
          <HistoryIcon />
          <strong>Instantaneo</strong>
          <span>Resultado imediato, sem espera</span>
        </div>
        <div>
          <GiftIcon />
          <strong>Premios</strong>
          <span>Ganhe dinheiro real acertando palavras</span>
        </div>
      </section>

      {/* Bottom section */}
      <section className="cyber-bottom">
        <span className="cyber-chip"><GamepadIcon /> Palavrinha Premiada</span>
        <h2>Interface neural para jogar com palavras</h2>
        <p>Acompanhe a rodada principal e o historico de partidas.</p>
        <Link to="/register" className="cyber-bottom-cta">Jogar agora</Link>
      </section>

      {/* Footer */}
      <footer className="cyber-footer">
        <span>Palavrinha Premiada</span>
        <div className="cyber-footer-links">
          <Link to="/terms">Termos de Uso</Link>
          <Link to="/privacy">Privacidade</Link>
        </div>
      </footer>
    </div>
  );
}
