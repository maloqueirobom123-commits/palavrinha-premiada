import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="bg-gradient-to-br from-primary-600 via-primary-700 to-accent-700 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <nav className="flex justify-between items-center mb-16">
            <span className="text-2xl font-bold tracking-tight">Palavrinha <span className="text-accent-200">Premiada</span></span>
            <div className="flex gap-3">
              <Link to="/login" className="px-5 py-2 rounded-lg border border-white/30 hover:bg-white/10 transition-colors text-sm font-medium">Entrar</Link>
              <Link to="/register" className="px-5 py-2 rounded-lg bg-white text-primary-700 hover:bg-gray-100 transition-colors text-sm font-medium">Cadastrar</Link>
            </div>
          </nav>

          <div className="text-center max-w-3xl mx-auto pb-20">
            <h1 className="text-4xl sm:text-6xl font-extrabold leading-tight mb-6">
              Descubra a palavra e <span className="text-accent-300">ganhe premios</span>
            </h1>
            <p className="text-lg sm:text-xl text-white/80 mb-10 max-w-2xl mx-auto">
              Teste seu vocabulario, desafie sua mente e concorra a premios reais. Simples, divertido e recompensador.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register" className="px-8 py-4 rounded-xl bg-white text-primary-700 font-bold text-lg hover:bg-gray-100 transition-colors shadow-lg">
                Comece Agora
              </Link>
              <Link to="/login" className="px-8 py-4 rounded-xl border-2 border-white/40 font-bold text-lg hover:bg-white/10 transition-colors">
                Ja tenho conta
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-center mb-12">Como Funciona</h2>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { step: '1', title: 'Cadastre-se', desc: 'Crie sua conta gratuitamente em segundos.' },
              { step: '2', title: 'Deposite e Jogue', desc: 'Faca um deposito via PIX e escolha um jogo para participar.' },
              { step: '3', title: 'Acerte e Ganhe', desc: 'Descubra a palavra correta e receba seu premio na hora.' },
            ].map((item) => (
              <div key={item.step} className="card text-center hover:shadow-md transition-shadow">
                <div className="w-14 h-14 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-2xl font-bold mx-auto mb-4">{item.step}</div>
                <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="text-3xl font-bold text-center mb-12">Por que jogar conosco?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: '🔒', title: 'Seguro', desc: 'Seus dados e transacoes protegidos.' },
              { icon: '⚡', title: 'PIX Instantaneo', desc: 'Depositos e saques via PIX.' },
              { icon: '🎯', title: 'Justo', desc: 'Regras claras e transparentes.' },
              { icon: '🏆', title: 'Premios Reais', desc: 'Ganhe dinheiro de verdade.' },
            ].map((f) => (
              <div key={f.title} className="card text-center hover:shadow-md transition-shadow">
                <span className="text-4xl mb-3 block">{f.icon}</span>
                <h3 className="font-semibold mb-1">{f.title}</h3>
                <p className="text-gray-600 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-gradient-to-r from-primary-600 to-accent-600 text-white text-center">
        <div className="max-w-2xl mx-auto px-4">
          <h2 className="text-3xl font-bold mb-4">Pronto para comecar?</h2>
          <p className="text-white/80 mb-8">Crie sua conta agora e jogue sua primeira partida.</p>
          <Link to="/register" className="inline-block px-8 py-4 rounded-xl bg-white text-primary-700 font-bold text-lg hover:bg-gray-100 transition-colors shadow-lg">
            Criar Conta Gratis
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <span className="font-bold text-white">Palavrinha Premiada</span>
          <div className="flex gap-6 text-sm">
            <Link to="/terms" className="hover:text-white transition-colors">Termos de Uso</Link>
            <Link to="/privacy" className="hover:text-white transition-colors">Politica de Privacidade</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
