import React from 'react';
import { Link } from 'react-router-dom';

export default function Terms() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="text-primary-600 text-sm font-medium hover:underline mb-6 inline-block">&larr; Voltar</Link>
        <div className="bg-white rounded-xl shadow-sm p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Termos de Uso</h1>
          <p className="text-sm text-gray-500 mb-8">Última atualização: Dezembro de 2026</p>

          <div className="prose prose-gray max-w-none space-y-6 text-sm leading-relaxed text-gray-700">
            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">1. Aceitação dos Termos</h2>
              <p>Ao acessar e utilizar a plataforma Palavrinha Premiada, você concorda com estes Termos de Uso. Se você não concordar com qualquer parte destes termos, não deverá utilizar nossos serviços.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">2. Descrição do Serviço</h2>
              <p>A Palavrinha Premiada é uma plataforma de jogos de palavras onde os usuários podem participar de desafios, competir e ganhar prêmios. A plataforma oferece diferentes modalidades de jogos com níveis de dificuldade variados.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">3. Elegibilidade</h2>
              <p>Para utilizar nossos serviços, você deve ter no mínimo 18 anos de idade e possuir capacidade civil plena. É de responsabilidade do usuário verificar se a legislação local permite a participação em jogos com premiação.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">4. Cadastro e Conta</h2>
              <p>O usuário é responsável por manter a confidencialidade de suas credenciais de acesso. Todas as atividades realizadas em sua conta são de sua responsabilidade. Informações falsas ou imprecisas podem resultar no bloqueio da conta.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">5. Depósitos e Saques</h2>
              <p>Os depósitos são processados via PIX e creditados após confirmação do pagamento. Os saques são processados mediante análise e aprovação, dentro do prazo estabelecido pela plataforma. A plataforma reserva-se o direito de solicitar documentação adicional para fins de verificação.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">6. Regras do Jogo</h2>
              <p>As regras de cada modalidade de jogo estão descritas na plataforma. Os prêmios são calculados com base em multiplicadores transparentes e publicados. Qualquer tentativa de fraude, uso de bots ou manipulação resultará no bloqueio imediato da conta e perda dos valores.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">7. Responsabilidade</h2>
              <p>A plataforma não se responsabiliza por perdas financeiras decorrentes da participação nos jogos. Jogue com responsabilidade e apenas com valores que você pode se dar ao luxo de perder.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">8. Conformidade Legal</h2>
              <p>A operação da plataforma está sujeita às leis e regulamentações brasileiras aplicáveis. Antes de habilitar pagamentos e premiações reais, verifique os requisitos legais e regulatórios vigentes, incluindo eventuais exigências de licenciamento junto aos órgãos competentes.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">9. Modificações</h2>
              <p>Reservamo-nos o direito de modificar estes termos a qualquer momento. As alterações entram em vigor após publicação na plataforma. O uso continuado após alterações constitui aceitação dos novos termos.</p>
            </section>

            <section>
              <h2 className="text-lg font-semibold text-gray-900 mb-2">10. Contato</h2>
              <p>Para dúvidas sobre estes termos, entre em contato através do sistema de suporte da plataforma.</p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
