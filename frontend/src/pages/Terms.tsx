import React from 'react';
import { Link } from 'react-router-dom';

export default function Terms() {
  const sectionStyle: React.CSSProperties = { marginBottom: '1.5rem' };
  const h2Style: React.CSSProperties = { fontFamily: 'Orbitron, sans-serif', fontSize: '0.95rem', fontWeight: 600, color: '#00e5ff', marginBottom: '0.5rem' };
  const pStyle: React.CSSProperties = { color: '#8892b0', fontSize: '0.85rem', lineHeight: 1.7 };

  return (
    <div style={{ minHeight: '100vh', background: '#050611', padding: '3rem 1rem' }}>
      <div style={{ maxWidth: '48rem', margin: '0 auto' }}>
        <Link to="/" style={{ color: '#00e5ff', fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none', display: 'inline-block', marginBottom: '1.5rem' }}>&larr; Voltar</Link>
        <div style={{ background: 'rgba(10,15,30,.8)', border: '1px solid rgba(0,229,255,.1)', borderRadius: '1rem', padding: '2rem' }}>
          <h1 style={{ fontFamily: 'Orbitron, sans-serif', fontSize: '1.5rem', fontWeight: 700, color: '#e6f1ff', marginBottom: '0.5rem' }}>Termos de Uso</h1>
          <p style={{ fontSize: '0.8rem', color: '#4a5568', marginBottom: '2rem' }}>Ultima atualizacao: Dezembro de 2026</p>

          <section style={sectionStyle}><h2 style={h2Style}>1. Aceitacao dos Termos</h2><p style={pStyle}>Ao acessar e utilizar a plataforma Palavrinha Premiada, voce concorda com estes Termos de Uso. Se voce nao concordar com qualquer parte destes termos, nao devera utilizar nossos servicos.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>2. Descricao do Servico</h2><p style={pStyle}>A Palavrinha Premiada e uma plataforma de jogos de palavras onde os usuarios podem participar de desafios, competir e ganhar premios. A plataforma oferece diferentes modalidades de jogos com niveis de dificuldade variados.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>3. Elegibilidade</h2><p style={pStyle}>Para utilizar nossos servicos, voce deve ter no minimo 18 anos de idade e possuir capacidade civil plena. E de responsabilidade do usuario verificar se a legislacao local permite a participacao em jogos com premiacao.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>4. Cadastro e Conta</h2><p style={pStyle}>O usuario e responsavel por manter a confidencialidade de suas credenciais de acesso. Todas as atividades realizadas em sua conta sao de sua responsabilidade. Informacoes falsas ou imprecisas podem resultar no bloqueio da conta.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>5. Depositos e Saques</h2><p style={pStyle}>Os depositos sao processados via PIX e creditados apos confirmacao do pagamento. Os saques sao processados mediante analise e aprovacao, dentro do prazo estabelecido pela plataforma. A plataforma reserva-se o direito de solicitar documentacao adicional para fins de verificacao.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>6. Regras do Jogo</h2><p style={pStyle}>As regras de cada modalidade de jogo estao descritas na plataforma. Os premios sao calculados com base em multiplicadores transparentes e publicados. Qualquer tentativa de fraude, uso de bots ou manipulacao resultara no bloqueio imediato da conta e perda dos valores.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>7. Responsabilidade</h2><p style={pStyle}>A plataforma nao se responsabiliza por perdas financeiras decorrentes da participacao nos jogos. Jogue com responsabilidade e apenas com valores que voce pode se dar ao luxo de perder.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>8. Conformidade Legal</h2><p style={pStyle}>A operacao da plataforma esta sujeita as leis e regulamentacoes brasileiras aplicaveis. Antes de habilitar pagamentos e premiacoes reais, verifique os requisitos legais e regulatorios vigentes, incluindo eventuais exigencias de licenciamento junto aos orgaos competentes.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>9. Modificacoes</h2><p style={pStyle}>Reservamo-nos o direito de modificar estes termos a qualquer momento. As alteracoes entram em vigor apos publicacao na plataforma. O uso continuado apos alteracoes constitui aceitacao dos novos termos.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>10. Contato</h2><p style={pStyle}>Para duvidas sobre estes termos, entre em contato atraves do sistema de suporte da plataforma.</p></section>
        </div>
      </div>
    </div>
  );
}
