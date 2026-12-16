import React from 'react';
import { Link } from 'react-router-dom';

export default function Privacy() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="text-primary-600 text-sm font-medium hover:underline mb-6 inline-block">&larr; Voltar</Link>
        <div className="bg-white rounded-xl shadow-sm p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Política de Privacidade</h1>
          <p className="text-sm text-gray-500 mb-8">Última atualização: Dezembro de 2026</p>

          <div className="prose prose-gray max-w-none space-y-6 text-sm leading-relaxed text-gray-700">
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">1. Coleta de Dados</h2>
              <p>Coletamos as seguintes informações: nome completo, endereço de e-mail, número de telefone, CPF (quando informado), dados de transações financeiras e informações de uso da plataforma. Estes dados são necessários para a prestação dos serviços e cumprimento de obrigações legais.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">2. Uso dos Dados</h2>
              <p>Seus dados pessoais são utilizados para: criação e gerenciamento de conta, processamento de transações financeiras, prevenção a fraudes, comunicação sobre a plataforma, cumprimento de obrigações legais e regulatórias, e melhoria dos nossos serviços.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">3. Proteção dos Dados</h2>
              <p>Implementamos medidas de segurança técnicas e organizacionais para proteger seus dados, incluindo: criptografia de senhas, proteção contra acessos não autorizados, monitoramento de atividades suspeitas e controle de acesso baseado em permissões.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">4. Compartilhamento</h2>
              <p>Seus dados não são vendidos a terceiros. Podem ser compartilhados apenas com: provedores de serviço de pagamento (para processamento de transações), autoridades competentes (quando exigido por lei), e prestadores de serviço essenciais para a operação da plataforma.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">5. Seus Direitos (LGPD)</h2>
              <p>Em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você tem direito a: confirmar a existência de tratamento, acessar seus dados, corrigir dados incompletos ou desatualizados, solicitar a anonimização ou eliminação de dados desnecessários, solicitar a portabilidade dos dados, e revogar o consentimento.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">6. Cookies</h2>
              <p>Utilizamos cookies e tecnologias similares para melhorar a experiência do usuário, manter sessões ativas e coletar dados de uso. Você pode gerenciar as preferências de cookies nas configurações do seu navegador.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">7. Retenção de Dados</h2>
              <p>Seus dados são mantidos pelo tempo necessário para a prestação dos serviços e cumprimento de obrigações legais. Dados financeiros são retidos conforme exigências regulatórias aplicáveis.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">8. Alterações</h2>
              <p>Esta política pode ser atualizada periodicamente. Notificaremos sobre alterações significativas através da plataforma. O uso continuado após alterações constitui aceitação da política atualizada.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">9. Contato</h2>
              <p>Para exercer seus direitos ou esclarecer dúvidas sobre esta política de privacidade, entre em contato através do sistema de suporte da plataforma.</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
