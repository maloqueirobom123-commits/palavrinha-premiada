import React from 'react';
import { Link } from 'react-router-dom';

export default function Privacy() {
  const sectionStyle: React.CSSProperties = { marginBottom: '1.5rem' };
  const h2Style: React.CSSProperties = { fontFamily: 'Orbitron, sans-serif', fontSize: '0.95rem', fontWeight: 600, color: '#00e5ff', marginBottom: '0.5rem' };
  const pStyle: React.CSSProperties = { color: '#8892b0', fontSize: '0.85rem', lineHeight: 1.7 };

  return (
    <div style={{ minHeight: '100vh', background: '#050611', padding: '3rem 1rem' }}>
      <div style={{ maxWidth: '48rem', margin: '0 auto' }}>
        <Link to="/" style={{ color: '#00e5ff', fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none', display: 'inline-block', marginBottom: '1.5rem' }}>&larr; Voltar</Link>
        <div style={{ background: 'rgba(10,15,30,.8)', border: '1px solid rgba(0,229,255,.1)', borderRadius: '1rem', padding: '2rem' }}>
          <h1 style={{ fontFamily: 'Orbitron, sans-serif', fontSize: '1.5rem', fontWeight: 700, color: '#e6f1ff', marginBottom: '0.5rem' }}>Politica de Privacidade</h1>
          <p style={{ fontSize: '0.8rem', color: '#4a5568', marginBottom: '2rem' }}>Ultima atualizacao: Dezembro de 2026</p>

          <section style={sectionStyle}><h2 style={h2Style}>1. Coleta de Dados</h2><p style={pStyle}>Coletamos as seguintes informacoes: nome completo, endereco de e-mail, numero de telefone, CPF, dados de transacoes financeiras e informacoes de uso da plataforma. Estes dados sao necessarios para a prestacao dos servicos e cumprimento de obrigacoes legais.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>2. Uso dos Dados</h2><p style={pStyle}>Seus dados pessoais sao utilizados para: criacao e gerenciamento de conta, processamento de transacoes financeiras, prevencao a fraudes, comunicacao sobre a plataforma, cumprimento de obrigacoes legais e regulatorias, e melhoria dos nossos servicos.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>3. Protecao dos Dados</h2><p style={pStyle}>Implementamos medidas de seguranca tecnicas e organizacionais para proteger seus dados, incluindo: criptografia de senhas, protecao contra acessos nao autorizados, monitoramento de atividades suspeitas e controle de acesso baseado em permissoes.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>4. Compartilhamento</h2><p style={pStyle}>Seus dados nao sao vendidos a terceiros. Podem ser compartilhados apenas com: provedores de servico de pagamento (para processamento de transacoes), autoridades competentes (quando exigido por lei), e prestadores de servico essenciais para a operacao da plataforma.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>5. Seus Direitos (LGPD)</h2><p style={pStyle}>Em conformidade com a Lei Geral de Protecao de Dados (Lei 13.709/2018), voce tem direito a: confirmar a existencia de tratamento, acessar seus dados, corrigir dados incompletos ou desatualizados, solicitar a anonimizacao ou eliminacao de dados desnecessarios, solicitar a portabilidade dos dados, e revogar o consentimento.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>6. Cookies</h2><p style={pStyle}>Utilizamos cookies e tecnologias similares para melhorar a experiencia do usuario, manter sessoes ativas e coletar dados de uso. Voce pode gerenciar as preferencias de cookies nas configuracoes do seu navegador.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>7. Retencao de Dados</h2><p style={pStyle}>Seus dados sao mantidos pelo tempo necessario para a prestacao dos servicos e cumprimento de obrigacoes legais. Dados financeiros sao retidos conforme exigencias regulatorias aplicaveis.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>8. Alteracoes</h2><p style={pStyle}>Esta politica pode ser atualizada periodicamente. Notificaremos sobre alteracoes significativas atraves da plataforma. O uso continuado apos alteracoes constitui aceitacao da politica atualizada.</p></section>
          <section style={sectionStyle}><h2 style={h2Style}>9. Contato</h2><p style={pStyle}>Para exercer seus direitos ou esclarecer duvidas sobre esta politica de privacidade, entre em contato atraves do sistema de suporte da plataforma.</p></section>
        </div>
      </div>
    </div>
  );
}
